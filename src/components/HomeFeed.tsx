"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Alert,
  Box,
  Button,
  Chip,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import FavoriteIcon from "@mui/icons-material/Favorite";
import FavoriteBorderIcon from "@mui/icons-material/FavoriteBorder";
import IconButton from "@mui/material/IconButton";
import { compareFeedItems, postHasImage } from "@/lib/feed-sort";
import { REQUEST_TYPE_LABELS, ROLE_LABELS } from "@/lib/roles";
import { StatusChip } from "@/components/StatusChip";
import { UserAvatar } from "@/components/UserAvatar";
import {
  ImageLightbox,
  lightboxTriggerProps,
  type LightboxImage,
} from "@/components/ImageLightbox";
import { mediaUrl } from "@/lib/media";
import { brandColors, tokens } from "@/theme";
import type { RequestStatus, RequestType, Role } from "@prisma/client";

const cardHoverSx = {
  transition: "border-color 0.15s, box-shadow 0.15s",
  "&:hover": {
    borderColor: "primary.main",
    boxShadow: brandColors.glowSoft,
  },
} as const;

type Member = {
  id: string;
  firstName: string;
  lastName: string;
  department: string;
  semester: number;
  avatarPath: string | null;
  createdAt?: string;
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
  | { kind: "post"; bucket: number; at: number; data: Post }
  | { kind: "member"; bucket: number; at: number; data: Member }
  | { kind: "request"; bucket: number; at: number; data: RequestCard };

export function HomeFeed({ currentUserId }: { currentUserId: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlQ = searchParams.get("q") || "";
  const urlRole = searchParams.get("role") || "";
  const urlDepartment = searchParams.get("department") || "";
  const [members, setMembers] = useState<Member[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [requests, setRequests] = useState<RequestCard[]>([]);
  const [caption, setCaption] = useState("");
  const [files, setFiles] = useState<FileList | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const composerRef = useRef<HTMLFormElement | null>(null);
  const captionRef = useRef<HTMLTextAreaElement | null>(null);
  const lightboxOpenerRef = useRef<HTMLElement | null>(null);
  const [lightbox, setLightbox] = useState<{
    postId: string;
    index: number;
  } | null>(null);

  async function load(
    nextQ = urlQ,
    nextRole = urlRole,
    nextDepartment = urlDepartment
  ) {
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
    void load(urlQ, urlRole, urlDepartment);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlQ, urlRole, urlDepartment]);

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

  const hasActiveFilters = Boolean(urlQ || urlRole || urlDepartment);

  const items = useMemo<FeedItem[]>(() => {
    const list: FeedItem[] = [
      ...posts.map((p) => ({
        kind: "post" as const,
        bucket: postHasImage(p.assets) ? 0 : 1,
        at: new Date(p.createdAt).getTime(),
        data: p,
      })),
      ...members.map((m, i) => ({
        kind: "member" as const,
        bucket: 1,
        at: m.createdAt
          ? new Date(m.createdAt).getTime()
          : Date.now() - (i + 1) * 1000,
        data: m,
      })),
      ...requests.map((r) => ({
        kind: "request" as const,
        bucket: 1,
        at: new Date(r.createdAt).getTime(),
        data: r,
      })),
    ];
    return list.sort(compareFeedItems);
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

  const lightboxPost = lightbox
    ? posts.find((p) => p.id === lightbox.postId) || null
    : null;
  const lightboxImages: LightboxImage[] = (lightboxPost?.assets || [])
    .filter((a) => a.kind === "IMAGE")
    .map((a) => {
      const src = mediaUrl(a.path) || "";
      return {
        id: a.id,
        src,
        thumbnailSrc: src,
        alt: lightboxPost?.caption
          ? `${lightboxPost.author.firstName}'s shoot — ${lightboxPost.caption.slice(0, 80)}`
          : `${lightboxPost?.author.firstName || "Member"}'s shoot photo`,
      };
    });

  function openPostLightbox(post: Post, assetId: string, el: HTMLElement | null) {
    const images = post.assets.filter((a) => a.kind === "IMAGE");
    const idx = images.findIndex((a) => a.id === assetId);
    if (idx < 0) return;
    lightboxOpenerRef.current = el;
    setLightbox({ postId: post.id, index: idx });
  }

  return (
    <Stack spacing={1.5}>
      <Box>
        <Typography variant="h5" mb={0.25}>
          Campus feed
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Image posts stay on top. Use header search to filter by people, department, or role.
        </Typography>
        {hasActiveFilters && (
          <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap mt={1}>
            {urlQ && <Chip size="small" label={`Search: ${urlQ}`} />}
            {urlDepartment && <Chip size="small" label={`Dept: ${urlDepartment}`} />}
            {urlRole && (
              <Chip
                size="small"
                label={`Role: ${ROLE_LABELS[urlRole as Role] || urlRole}`}
              />
            )}
            <Chip
              size="small"
              variant="outlined"
              label="Clear filters"
              component={Link}
              href="/feed"
              clickable
            />
          </Stack>
        )}
      </Box>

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
                  ...cardHoverSx,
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
                    if (a.kind === "VIDEO") {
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
                          <video
                            src={src}
                            controls
                            style={{ width: "100%", maxHeight: 420, display: "block" }}
                          />
                        </Box>
                      );
                    }
                    return (
                      <Box
                        key={a.id}
                        {...lightboxTriggerProps({
                          label: `Open photo by ${name}`,
                          onOpen: (el) => openPostLightbox(p, a.id, el),
                        })}
                        sx={{
                          borderRadius: 2,
                          overflow: "hidden",
                          bgcolor: "background.default",
                          maxHeight: 420,
                          cursor: "zoom-in",
                          "&:focus-visible": {
                            outline: `2px solid ${tokens.blue.soft}`,
                            outlineOffset: 2,
                          },
                        }}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={src}
                          alt={`Photo by ${name}`}
                          style={{ width: "100%", maxHeight: 420, objectFit: "cover", display: "block" }}
                        />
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
                  ...cardHoverSx,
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
                      borderColor: tokens.border.subtle,
                      "&:hover": {
                        borderColor: "primary.main",
                        boxShadow: brandColors.glowSoft,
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
                ...cardHoverSx,
                "&:hover": {
                  ...cardHoverSx["&:hover"],
                  bgcolor: "action.hover",
                },
              }}
            >
              <Stack direction="row" spacing={1} alignItems="center" mb={0.75} flexWrap="wrap" useFlexGap>
                <Chip
                  size="small"
                  label={REQUEST_TYPE_LABELS[r.type]}
                  variant="outlined"
                  sx={{
                    color: "text.primary",
                    borderColor: tokens.border.strong,
                    bgcolor: "background.default",
                  }}
                />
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

      <ImageLightbox
        open={Boolean(lightbox && lightboxImages.length > 0)}
        images={lightboxImages}
        index={lightbox?.index ?? 0}
        onIndexChange={(i) => {
          if (!lightbox) return;
          setLightbox({ postId: lightbox.postId, index: i });
        }}
        onClose={() => setLightbox(null)}
        returnFocusRef={lightboxOpenerRef}
        author={
          lightboxPost
            ? {
                name: `${lightboxPost.author.firstName} ${lightboxPost.author.lastName}`,
                avatarPath: lightboxPost.author.avatarPath,
              }
            : null
        }
        caption={lightboxPost?.caption}
        like={
          lightboxPost
            ? {
                likedByMe: lightboxPost.likedByMe,
                likeCount: lightboxPost.likeCount,
                onToggle: () => toggleLike(lightboxPost),
              }
            : null
        }
      />
    </Stack>
  );
}
