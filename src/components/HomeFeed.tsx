"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Alert,
  Box,
  Button,
  Chip,
  FormControl,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import FavoriteIcon from "@mui/icons-material/Favorite";
import FavoriteBorderIcon from "@mui/icons-material/FavoriteBorder";
import IconButton from "@mui/material/IconButton";
import { ALL_ROLES, REQUEST_TYPE_LABELS, ROLE_LABELS } from "@/lib/roles";
import { StatusChip } from "@/components/StatusChip";
import { UserAvatar } from "@/components/UserAvatar";
import { mediaUrl } from "@/lib/media";
import { brandColors } from "@/theme";
import type { RequestStatus, RequestType, Role } from "@prisma/client";

type Member = {
  id: string;
  firstName: string;
  lastName: string;
  department: string;
  semester: number;
  avatarPath: string | null;
  roles: { role: Role }[];
  portfolio: { bio: string } | null;
};

type Post = {
  id: string;
  caption: string;
  createdAt: string;
  authorId: string;
  author: {
    id: string;
    firstName: string;
    lastName: string;
    department: string;
    avatarPath: string | null;
  };
  assets: { id: string; path: string; kind: "IMAGE" | "VIDEO" }[];
  likeCount: number;
  likedByMe: boolean;
};

type RequestCard = {
  id: string;
  title: string;
  type: RequestType;
  status: RequestStatus;
  createdAt: string;
  owner: {
    id: string;
    firstName: string;
    lastName: string;
    avatarPath: string | null;
  };
  _count: { applications: number };
};

type FeedItem =
  | { kind: "post"; at: number; data: Post }
  | { kind: "member"; at: number; data: Member }
  | { kind: "request"; at: number; data: RequestCard };

export function HomeFeed({ currentUserId }: { currentUserId: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlQ = searchParams.get("q") || "";
  const [q, setQ] = useState(urlQ);
  const [role, setRole] = useState("");
  const [department, setDepartment] = useState("");
  const [members, setMembers] = useState<Member[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [requests, setRequests] = useState<RequestCard[]>([]);
  const [caption, setCaption] = useState("");
  const [files, setFiles] = useState<FileList | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const composerRef = useRef<HTMLFormElement | null>(null);
  const captionRef = useRef<HTMLTextAreaElement | null>(null);

  async function load(nextQ = q, nextRole = role, nextDepartment = department) {
    setLoading(true);
    const params = new URLSearchParams();
    if (nextQ) params.set("q", nextQ);
    if (nextRole) params.set("role", nextRole);
    if (nextDepartment) params.set("department", nextDepartment);
    const res = await fetch(`/api/feed?${params.toString()}`);
    setLoading(false);
    if (!res.ok) {
      setError("Could not load feed");
      return;
    }
    const data = await res.json();
    setMembers(data.members || []);
    setPosts(
      (data.posts || []).map((p: Post) => ({
        ...p,
        likeCount: typeof p.likeCount === "number" ? p.likeCount : 0,
        likedByMe: Boolean(p.likedByMe),
      }))
    );
    setRequests(data.requests || []);
  }

  useEffect(() => {
    setQ(urlQ);
    void load(urlQ, role, department);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlQ]);

  useEffect(() => {
    function focusComposer() {
      if (typeof window === "undefined") return;
      if (window.location.hash !== "#composer") return;
      composerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      requestAnimationFrame(() => captionRef.current?.focus());
    }
    focusComposer();
    window.addEventListener("hashchange", focusComposer);
    return () => window.removeEventListener("hashchange", focusComposer);
  }, []);

  const items = useMemo<FeedItem[]>(() => {
    const list: FeedItem[] = [
      ...posts.map((p) => ({
        kind: "post" as const,
        at: new Date(p.createdAt).getTime(),
        data: p,
      })),
      ...members.map((m, i) => ({
        kind: "member" as const,
        at: Date.now() - i * 1000,
        data: m,
      })),
      ...requests.map((r) => ({
        kind: "request" as const,
        at: new Date(r.createdAt).getTime(),
        data: r,
      })),
    ];
    return list.sort((a, b) => b.at - a.at);
  }, [posts, members, requests]);

  async function createPost(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!files?.length) {
      setError("Add at least one photo or video");
      return;
    }
    const fd = new FormData();
    fd.set("caption", caption);
    Array.from(files).forEach((f) => fd.append("files", f));
    const res = await fetch("/api/posts", { method: "POST", body: fd });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Could not post");
      return;
    }
    setCaption("");
    setFiles(null);
    (e.target as HTMLFormElement).reset();
    await load();
    router.refresh();
  }

  async function deletePost(id: string) {
    const res = await fetch(`/api/posts/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Delete failed");
      return;
    }
    await load();
  }

  async function toggleLike(post: Post) {
    const nextLiked = !post.likedByMe;
    setPosts((prev) =>
      prev.map((p) =>
        p.id === post.id
          ? {
              ...p,
              likedByMe: nextLiked,
              likeCount: Math.max(0, p.likeCount + (nextLiked ? 1 : -1)),
            }
          : p
      )
    );

    const res = await fetch(`/api/posts/${post.id}/like`, {
      method: nextLiked ? "POST" : "DELETE",
    });
    if (!res.ok) {
      setPosts((prev) =>
        prev.map((p) =>
          p.id === post.id
            ? {
                ...p,
                likedByMe: post.likedByMe,
                likeCount: post.likeCount,
              }
            : p
        )
      );
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Could not update like");
      return;
    }
    const data = await res.json().catch(() => ({}));
    if (typeof data.likeCount === "number" && typeof data.likedByMe === "boolean") {
      setPosts((prev) =>
        prev.map((p) =>
          p.id === post.id
            ? { ...p, likeCount: data.likeCount, likedByMe: data.likedByMe }
            : p
        )
      );
    }
  }

  return (
    <Stack spacing={1.5}>
      <Paper sx={{ p: 1.5 }}>
        <Typography variant="h5" mb={0.5}>
          Campus feed
        </Typography>
        <Typography variant="body2" color="text.secondary" mb={1.5}>
          Browse members, shoot posts, and open request highlights.
        </Typography>
        <Stack
          component="form"
          spacing={1}
          onSubmit={(e) => {
            e.preventDefault();
            void load();
          }}
        >
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
            <TextField
              size="small"
              label="Search people"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              fullWidth
            />
            <TextField
              size="small"
              label="Department"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              fullWidth
            />
            <FormControl size="small" fullWidth>
              <InputLabel id="role-filter">Role</InputLabel>
              <Select
                labelId="role-filter"
                label="Role"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              >
                <MenuItem value="">All roles</MenuItem>
                {ALL_ROLES.map((r) => (
                  <MenuItem key={r} value={r}>
                    {ROLE_LABELS[r]}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <Button type="submit" variant="contained" sx={{ minHeight: 40, whiteSpace: "nowrap" }}>
              Filter
            </Button>
          </Stack>
        </Stack>
      </Paper>

      <Paper
        id="composer"
        ref={composerRef}
        sx={{ p: 1.5, scrollMarginTop: 80 }}
        component="form"
        onSubmit={createPost}
      >
        <Typography fontWeight={700} mb={1}>
          Share a photoshoot
        </Typography>
        {error && (
          <Alert severity="error" sx={{ mb: 1 }}>
            {error}
          </Alert>
        )}
        <TextField
          label="Caption"
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          fullWidth
          multiline
          minRows={2}
          sx={{ mb: 1 }}
          inputRef={captionRef}
        />
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1} alignItems={{ sm: "center" }}>
          <Button variant="outlined" component="label" sx={{ minHeight: 44 }}>
            Add media
            <input
              hidden
              type="file"
              accept="image/*,video/*"
              multiple
              onChange={(e) => setFiles(e.target.files)}
            />
          </Button>
          <Typography variant="caption" color="text.secondary" sx={{ flex: 1 }}>
            {files?.length ? `${files.length} file(s) selected` : "Images or video"}
          </Typography>
          <Button type="submit" variant="contained" sx={{ minHeight: 44 }}>
            Post
          </Button>
        </Stack>
      </Paper>

      {loading && (
        <Paper sx={{ p: 2 }}>
          <Typography color="text.secondary">Loading feed…</Typography>
        </Paper>
      )}

      {!loading &&
        items.map((item) => {
          if (item.kind === "post") {
            const p = item.data;
            const name = `${p.author.firstName} ${p.author.lastName}`;
            return (
              <Paper
                key={`post-${p.id}`}
                sx={{
                  p: 1.5,
                  transition: "border-color 0.15s, box-shadow 0.15s",
                  "&:hover": {
                    borderColor: "primary.main",
                    boxShadow: "0 0 16px rgba(0,180,255,0.2)",
                  },
                }}
              >
                <Stack direction="row" spacing={1.25} alignItems="center" mb={1}>
                  <UserAvatar name={name} avatarPath={p.author.avatarPath} />
                  <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Typography
                      component={Link}
                      href={`/profile/${p.author.id}`}
                      fontWeight={700}
                      sx={{ textDecoration: "none", color: "inherit" }}
                    >
                      {name}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" display="block">
                      Shoot post · {new Date(p.createdAt).toLocaleString()}
                    </Typography>
                  </Box>
                  {p.authorId === currentUserId && (
                    <Button
                      size="small"
                      color="inherit"
                      startIcon={<DeleteOutlineIcon />}
                      onClick={() => deletePost(p.id)}
                      sx={{ minHeight: 40 }}
                    >
                      Delete
                    </Button>
                  )}
                </Stack>
                {p.caption && (
                  <Typography mb={1} sx={{ whiteSpace: "pre-wrap" }}>
                    {p.caption}
                  </Typography>
                )}
                <Stack spacing={1}>
                  {p.assets.map((a) => {
                    const src = mediaUrl(a.path) || "";
                    return (
                      <Box
                        key={a.id}
                        sx={{
                          borderRadius: 2,
                          overflow: "hidden",
                          bgcolor: "background.default",
                          maxHeight: 420,
                        }}
                      >
                        {a.kind === "VIDEO" ? (
                          <video
                            src={src}
                            controls
                            style={{ width: "100%", maxHeight: 420, display: "block" }}
                          />
                        ) : (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={src}
                            alt=""
                            style={{ width: "100%", maxHeight: 420, objectFit: "cover", display: "block" }}
                          />
                        )}
                      </Box>
                    );
                  })}
                </Stack>
                <Stack direction="row" alignItems="center" spacing={0.5} mt={1}>
                  <IconButton
                    aria-label={p.likedByMe ? "Unlike post" : "Like post"}
                    aria-pressed={p.likedByMe}
                    onClick={() => toggleLike(p)}
                    size="small"
                    sx={{
                      color: p.likedByMe ? brandColors.purple : "text.secondary",
                      minWidth: 40,
                      minHeight: 40,
                    }}
                  >
                    {p.likedByMe ? <FavoriteIcon fontSize="small" /> : <FavoriteBorderIcon fontSize="small" />}
                  </IconButton>
                  <Typography variant="body2" color="text.secondary">
                    {p.likeCount}
                  </Typography>
                </Stack>
              </Paper>
            );
          }

          if (item.kind === "member") {
            const m = item.data;
            const name = `${m.firstName} ${m.lastName}`;
            return (
              <Paper
                key={`member-${m.id}`}
                sx={{
                  p: 1.5,
                  transition: "border-color 0.15s, box-shadow 0.15s",
                  "&:hover": {
                    borderColor: "primary.main",
                    boxShadow: "0 0 16px rgba(0,180,255,0.2)",
                  },
                }}
              >
                <Stack direction="row" spacing={1.25} alignItems="flex-start">
                  <UserAvatar name={name} avatarPath={m.avatarPath} size={48} />
                  <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Typography
                      component={Link}
                      href={`/profile/${m.id}`}
                      fontWeight={700}
                      sx={{ textDecoration: "none", color: "inherit" }}
                    >
                      {name}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {m.department} · Sem {m.semester}
                    </Typography>
                    {m.portfolio?.bio && (
                      <Typography variant="body2" mt={0.75} sx={{ display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                        {m.portfolio.bio}
                      </Typography>
                    )}
                    <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap mt={1}>
                      {m.roles.map((r) => (
                        <Chip key={r.role} size="small" label={ROLE_LABELS[r.role]} />
                      ))}
                    </Stack>
                  </Box>
                  <Button
                    component={Link}
                    href={`/profile/${m.id}`}
                    size="small"
                    variant="outlined"
                    sx={{
                      minHeight: 40,
                      color: "text.primary",
                      borderColor: "rgba(245,247,255,0.35)",
                      "&:hover": {
                        borderColor: "primary.main",
                        boxShadow: "0 0 12px rgba(0,180,255,0.2)",
                      },
                    }}
                  >
                    View
                  </Button>
                </Stack>
              </Paper>
            );
          }

          const r = item.data;
          return (
            <Paper
              key={`req-${r.id}`}
              component={Link}
              href={`/requests/${r.id}`}
              sx={{
                p: 1.5,
                textDecoration: "none",
                color: "inherit",
                display: "block",
                "&:hover": {
                  bgcolor: "action.hover",
                  borderColor: "primary.main",
                  boxShadow: "0 0 16px rgba(0,180,255,0.2)",
                },
              }}
            >
              <Stack direction="row" spacing={1} alignItems="center" mb={0.75} flexWrap="wrap" useFlexGap>
                <Chip size="small" label={REQUEST_TYPE_LABELS[r.type]} color="secondary" variant="outlined" />
                <StatusChip status={r.status} />
                <Typography variant="caption" color="text.secondary">
                  {r._count.applications} applications
                </Typography>
              </Stack>
              <Typography fontWeight={700}>{r.title}</Typography>
              <Stack direction="row" spacing={1} alignItems="center" mt={0.75}>
                <UserAvatar
                  name={`${r.owner.firstName} ${r.owner.lastName}`}
                  avatarPath={r.owner.avatarPath}
                  size={28}
                />
                <Typography variant="body2" color="text.secondary">
                  {r.owner.firstName} {r.owner.lastName}
                </Typography>
              </Stack>
            </Paper>
          );
        })}
    </Stack>
  );
}
