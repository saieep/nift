"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  FormControlLabel,
  FormGroup,
  Paper,
  Rating,
  Stack,
  Switch,
  TextField,
  Typography,
} from "@mui/material";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import LinkIcon from "@mui/icons-material/Link";
import { ALL_ROLES, ROLE_LABELS } from "@/lib/roles";
import { UserAvatar } from "@/components/UserAvatar";
import {
  ImageLightbox,
  lightboxTriggerProps,
  type LightboxImage,
} from "@/components/ImageLightbox";
import { mediaUrl } from "@/lib/media";
import { semesterToTier, validateMentorBuddyRelation } from "@/lib/tiers";
import { tokens } from "@/theme";
import type { Role } from "@prisma/client";

type ShareLink = {
  id: string;
  token: string;
  path: string;
  createdAt: string;
  url?: string;
};

type Asset = { id: string; path: string; mimeType: string; kind: "IMAGE" | "VIDEO" };
type Gear = { id: string; name: string; description: string; available: boolean };
type Review = {
  id: string;
  stars: number;
  text: string;
  fromUser: { firstName: string; lastName: string };
};
type RelationPerson = {
  id: string;
  firstName: string;
  lastName: string;
  avatarPath: string | null;
  department?: string;
};
type Relation = {
  id: string;
  kind: "BUDDY" | "MENTOR";
  status: string;
  fromUser: RelationPerson;
  toUser: RelationPerson;
};

type Props = {
  editable: boolean;
  currentUserId: string;
  viewerSemester?: number;
  viewerHasMentor?: boolean;
  /** Kinds already PENDING/ACCEPTED from viewer → this profile */
  viewerLinkedKinds?: Array<"BUDDY" | "MENTOR">;
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    department: string;
    semester: number;
    avatarPath: string | null;
    roles: { role: Role }[];
    portfolio: { bio: string; assets: Asset[] } | null;
    ownedGear: Gear[];
    reviewsReceived: Review[];
  };
  averageStars: number | null;
  relations: Relation[];
};

export function ProfileClient({
  editable,
  currentUserId,
  viewerSemester,
  viewerHasMentor = false,
  viewerLinkedKinds = [],
  user,
  averageStars,
  relations,
}: Props) {
  const router = useRouter();
  const [bio, setBio] = useState(user.portfolio?.bio || "");
  const [roles, setRoles] = useState<Role[]>(user.roles.map((r) => r.role));
  const [gearName, setGearName] = useState("");
  const [gearDesc, setGearDesc] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const lightboxOpenerRef = useRef<HTMLElement | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const displayName = `${user.firstName} ${user.lastName}`;
  const portfolioImages: LightboxImage[] = (user.portfolio?.assets || [])
    .filter((a) => a.kind === "IMAGE")
    .map((a) => {
      const src = mediaUrl(a.path) || "";
      return {
        id: a.id,
        src,
        thumbnailSrc: src,
        alt: `${displayName} portfolio photo`,
      };
    });
  const [shareLinks, setShareLinks] = useState<ShareLink[]>([]);
  const [shareBusy, setShareBusy] = useState(false);

  const name = `${user.firstName} ${user.lastName}`;
  const accepted = relations.filter((r) => r.status === "ACCEPTED");
  const buddies = accepted.filter((r) => r.kind === "BUDDY");
  const mentors = accepted.filter((r) => r.kind === "MENTOR");
  const userTier = semesterToTier(user.semester);
  const canRequestBuddy =
    viewerSemester != null &&
    !viewerLinkedKinds.includes("BUDDY") &&
    validateMentorBuddyRelation({
      kind: "BUDDY",
      fromSemester: viewerSemester,
      toSemester: user.semester,
    }).ok;
  const canRequestMentor =
    viewerSemester != null &&
    !viewerHasMentor &&
    !viewerLinkedKinds.includes("MENTOR") &&
    validateMentorBuddyRelation({
      kind: "MENTOR",
      fromSemester: viewerSemester,
      toSemester: user.semester,
    }).ok;

  function other(rel: Relation) {
    return rel.fromUser.id === user.id ? rel.toUser : rel.fromUser;
  }

  async function leaveRelation(id: string) {
    setError("");
    const res = await fetch(`/api/mentor-requests/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "leave" }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Could not leave");
      return;
    }
    setMessage("Connection ended");
    router.refresh();
  }

  function absoluteShareUrl(link: ShareLink) {
    if (link.url) return link.url;
    if (typeof window === "undefined") return link.path;
    return `${window.location.origin}${link.path}`;
  }

  async function loadShareLinks() {
    if (!editable) return;
    const res = await fetch("/api/portfolio/share-link");
    if (!res.ok) return;
    const data = await res.json();
    setShareLinks(data.links || []);
  }

  useEffect(() => {
    void loadShareLinks();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editable, user.id]);

  useEffect(() => {
    if (!editable) return;
    function scrollShare() {
      if (typeof window === "undefined") return;
      if (window.location.hash !== "#share") return;
      document.getElementById("share")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    scrollShare();
    window.addEventListener("hashchange", scrollShare);
    return () => window.removeEventListener("hashchange", scrollShare);
  }, [editable]);

  async function createShareLink() {
    setError("");
    setMessage("");
    setShareBusy(true);
    const res = await fetch("/api/portfolio/share-link", { method: "POST" });
    setShareBusy(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Could not create share link");
      return;
    }
    const data = await res.json();
    const link = data.link as ShareLink;
    setShareLinks((prev) => [link, ...prev]);
    setMessage("Share link created — copy it to send in chat");
    try {
      await navigator.clipboard.writeText(absoluteShareUrl(link));
      setMessage("Share link created and copied");
    } catch {
      /* clipboard may be blocked */
    }
  }

  async function copyShareLink(link: ShareLink) {
    setError("");
    try {
      await navigator.clipboard.writeText(absoluteShareUrl(link));
      setMessage("Share link copied");
    } catch {
      setError("Could not copy — select the link manually");
    }
  }

  async function revokeShareLink(link: ShareLink) {
    setError("");
    setShareBusy(true);
    const res = await fetch("/api/portfolio/share-link", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: link.id }),
    });
    setShareBusy(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Could not revoke link");
      return;
    }
    setShareLinks((prev) => prev.filter((l) => l.id !== link.id));
    setMessage("Share link revoked");
  }

  async function saveProfile(e: FormEvent) {
    e.preventDefault();
    setError("");
    const form = e.target as HTMLFormElement;
    const fd = new FormData(form);
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        firstName: fd.get("firstName"),
        lastName: fd.get("lastName"),
        department: fd.get("department"),
        semester: Number(fd.get("semester")),
        bio,
        roles,
      }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Save failed");
      return;
    }
    setMessage("Profile saved");
    router.refresh();
  }

  async function uploadAvatar(file: File) {
    setError("");
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/profile/avatar", { method: "POST", body: fd });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Avatar upload failed");
      return;
    }
    setMessage("Profile picture updated");
    router.refresh();
  }

  async function uploadAsset(file: File) {
    setError("");
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/portfolio/upload", { method: "POST", body: fd });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Upload failed");
      return;
    }
    setMessage("Portfolio asset uploaded");
    router.refresh();
  }

  async function addGear() {
    setError("");
    const res = await fetch("/api/gear", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: gearName, description: gearDesc }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Could not add gear");
      return;
    }
    setGearName("");
    setGearDesc("");
    router.refresh();
  }

  async function toggleGear(gear: Gear) {
    await fetch("/api/gear", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: gear.id, available: !gear.available }),
    });
    router.refresh();
  }

  async function removeGear(id: string) {
    await fetch(`/api/gear?id=${id}`, { method: "DELETE" });
    router.refresh();
  }

  async function sendRelation(kind: "BUDDY" | "MENTOR") {
    setError("");
    const res = await fetch("/api/mentor-requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ toUserId: user.id, kind }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Request failed");
      return;
    }
    setMessage(`${kind === "BUDDY" ? "Buddy" : "Mentor"} request sent`);
    router.refresh();
  }

  return (
    <Stack spacing={1.5}>
      {error && <Alert severity="error">{error}</Alert>}
      {message && <Alert severity="success">{message}</Alert>}

      <Paper sx={{ p: 1.5 }}>
        <Stack direction="row" spacing={1.5} alignItems="flex-start">
          <Stack alignItems="center" spacing={1}>
            <UserAvatar name={name} avatarPath={user.avatarPath} size={84} />
            {editable && (
              <Button component="label" size="small" sx={{ minHeight: 36 }}>
                Change
                <input
                  hidden
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void uploadAvatar(f);
                  }}
                />
              </Button>
            )}
          </Stack>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Stack direction="row" justifyContent="space-between" gap={1} flexWrap="wrap">
              <Box>
                <Typography variant="h5">{name}</Typography>
                <Typography color="text.secondary">
                  {user.department} · Sem {user.semester}
                  {userTier != null ? ` · Tier ${userTier}` : ""}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {user.email}
                </Typography>
              </Box>
              {averageStars != null && (
                <Stack alignItems="flex-end">
                  <Rating value={averageStars} precision={0.1} readOnly size="small" />
                  <Typography variant="caption">{averageStars.toFixed(1)} avg</Typography>
                </Stack>
              )}
            </Stack>
            <Stack direction="row" spacing={0.5} mt={1} flexWrap="wrap" useFlexGap>
              {user.roles.map((r) => (
                <Chip key={r.role} label={ROLE_LABELS[r.role]} size="small" />
              ))}
            </Stack>
            {!editable && user.id !== currentUserId && (
              <Stack direction="row" spacing={1} mt={1.25} flexWrap="wrap" useFlexGap>
                {canRequestBuddy && (
                  <Button variant="contained" size="small" sx={{ minHeight: 40 }} onClick={() => sendRelation("BUDDY")}>
                    Request buddy
                  </Button>
                )}
                {canRequestMentor && (
                  <Button variant="outlined" size="small" sx={{ minHeight: 40 }} onClick={() => sendRelation("MENTOR")}>
                    Request mentor
                  </Button>
                )}
                {!canRequestBuddy && !canRequestMentor && (
                  <Typography variant="caption" color="text.secondary">
                    {viewerLinkedKinds.includes("BUDDY") ||
                    viewerLinkedKinds.includes("MENTOR")
                      ? "Request already sent or accepted for this classmate."
                      : viewerHasMentor
                        ? "You already have a mentor. Leave them first to request another."
                        : "No eligible buddy or mentor request for this classmate’s tier."}
                  </Typography>
                )}
              </Stack>
            )}
          </Box>
        </Stack>
      </Paper>

      <Paper sx={{ p: 1.5 }}>
        <Typography fontWeight={700} mb={1}>
          Buddy / mentor
        </Typography>
        <Stack spacing={1}>
          {mentors.length === 0 && buddies.length === 0 && (
            <Typography variant="body2" color="text.secondary">
              No accepted buddy or mentor links yet.
            </Typography>
          )}
          {mentors.map((m) => {
            const p = other(m);
            const n = `${p.firstName} ${p.lastName}`;
            const canLeave =
              m.fromUser.id === currentUserId || m.toUser.id === currentUserId;
            return (
              <Stack key={m.id} direction="row" spacing={1} alignItems="center">
                <UserAvatar name={n} avatarPath={p.avatarPath} size={36} />
                <Typography
                  component={Link}
                  href={`/profile/${p.id}`}
                  variant="body2"
                  fontWeight={600}
                  sx={{ textDecoration: "none", color: "inherit", flex: 1 }}
                >
                  {n}
                </Typography>
                <Chip size="small" label="Mentor" />
                {canLeave && (
                  <Button size="small" sx={{ minHeight: 36 }} onClick={() => leaveRelation(m.id)}>
                    Leave
                  </Button>
                )}
              </Stack>
            );
          })}
          {buddies.map((m) => {
            const p = other(m);
            const n = `${p.firstName} ${p.lastName}`;
            const canLeave =
              m.fromUser.id === currentUserId || m.toUser.id === currentUserId;
            return (
              <Stack key={m.id} direction="row" spacing={1} alignItems="center">
                <UserAvatar name={n} avatarPath={p.avatarPath} size={36} />
                <Typography
                  component={Link}
                  href={`/profile/${p.id}`}
                  variant="body2"
                  fontWeight={600}
                  sx={{ textDecoration: "none", color: "inherit", flex: 1 }}
                >
                  {n}
                </Typography>
                <Chip size="small" label="Buddy" color="secondary" />
                {canLeave && (
                  <Button size="small" sx={{ minHeight: 36 }} onClick={() => leaveRelation(m.id)}>
                    Leave
                  </Button>
                )}
              </Stack>
            );
          })}
        </Stack>
      </Paper>

      {editable && (
        <Paper sx={{ p: 1.5 }} component="form" onSubmit={saveProfile}>
          <Typography fontWeight={700} mb={1.25}>
            Edit profile
          </Typography>
          <Stack spacing={1.25}>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.25}>
              <TextField name="firstName" label="First name" defaultValue={user.firstName} required fullWidth size="small" />
              <TextField name="lastName" label="Last name" defaultValue={user.lastName} required fullWidth size="small" />
            </Stack>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.25}>
              <TextField name="department" label="Department" defaultValue={user.department} required fullWidth size="small" />
              <TextField
                name="semester"
                label="Semester (1–8)"
                type="number"
                defaultValue={user.semester}
                required
                fullWidth
                size="small"
                inputProps={{ min: 1, max: 8 }}
              />
            </Stack>
            <TextField label="Bio" value={bio} onChange={(e) => setBio(e.target.value)} multiline minRows={3} fullWidth size="small" />
            <FormGroup row>
              {ALL_ROLES.map((role) => (
                <FormControlLabel
                  key={role}
                  control={
                    <Checkbox
                      checked={roles.includes(role)}
                      onChange={() =>
                        setRoles((prev) =>
                          prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]
                        )
                      }
                    />
                  }
                  label={ROLE_LABELS[role]}
                />
              ))}
            </FormGroup>
            <Button type="submit" variant="contained" sx={{ minHeight: 44 }}>
              Save profile
            </Button>
          </Stack>
        </Paper>
      )}

      {editable && (
        <Paper id="share" sx={{ p: 1.5, scrollMarginTop: 80 }}>
          <Stack direction="row" alignItems="center" spacing={1} mb={1}>
            <LinkIcon fontSize="small" color="action" />
            <Typography fontWeight={700}>Share portfolio</Typography>
          </Stack>
          <Typography variant="body2" color="text.secondary" mb={1.25}>
            Create a read-only link anyone can open (even logged out). Paste it in chat to share a preview.
          </Typography>
          <Button
            variant="contained"
            onClick={() => void createShareLink()}
            disabled={shareBusy || !(user.portfolio?.assets?.length)}
            sx={{ minHeight: 44, mb: 1.25 }}
          >
            {shareBusy ? "Working…" : "Create share link"}
          </Button>
          {!(user.portfolio?.assets?.length) && (
            <Typography variant="caption" color="text.secondary" display="block" mb={1}>
              Upload portfolio media first.
            </Typography>
          )}
          <Stack spacing={1}>
            {shareLinks.length === 0 && (
              <Typography variant="body2" color="text.secondary">
                No active share links.
              </Typography>
            )}
            {shareLinks.map((link) => (
              <Stack
                key={link.id}
                direction={{ xs: "column", sm: "row" }}
                spacing={1}
                alignItems={{ sm: "center" }}
                sx={{
                  p: 1,
                  borderRadius: 2,
                  border: "1px solid",
                  borderColor: "divider",
                }}
              >
                <Typography
                  variant="body2"
                  sx={{ flex: 1, wordBreak: "break-all", fontFamily: "monospace", fontSize: 12 }}
                >
                  {absoluteShareUrl(link)}
                </Typography>
                <Stack direction="row" spacing={1}>
                  <Button
                    size="small"
                    startIcon={<ContentCopyIcon />}
                    onClick={() => void copyShareLink(link)}
                    sx={{ minHeight: 40 }}
                  >
                    Copy
                  </Button>
                  <Button
                    size="small"
                    color="inherit"
                    onClick={() => void revokeShareLink(link)}
                    disabled={shareBusy}
                    sx={{ minHeight: 40 }}
                  >
                    Revoke
                  </Button>
                </Stack>
              </Stack>
            ))}
          </Stack>
        </Paper>
      )}

      <Paper sx={{ p: 1.5 }}>
        <Typography fontWeight={700} mb={1}>
          Portfolio
        </Typography>
        {!editable && (
          <Typography color="text.secondary" mb={1.25}>
            {user.portfolio?.bio || "No bio yet."}
          </Typography>
        )}
        {editable && (
          <Typography variant="body2" color="text.secondary" mb={1.25}>
            Upload at least one photo/video before applying to requests.
          </Typography>
        )}
        <Stack direction="row" flexWrap="wrap" gap={1} mb={1.25}>
          {(user.portfolio?.assets || []).map((a) => {
            const src = mediaUrl(a.path) || "";
            if (a.kind === "VIDEO") {
              return (
                <Box
                  key={a.id}
                  sx={{
                    width: 112,
                    height: 112,
                    borderRadius: 2,
                    overflow: "hidden",
                    border: "1px solid",
                    borderColor: "divider",
                    bgcolor: "background.default",
                  }}
                >
                  <video src={src} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                </Box>
              );
            }
            const imageIndex = portfolioImages.findIndex((img) => img.id === a.id);
            return (
              <Box
                key={a.id}
                {...lightboxTriggerProps({
                  label: `Open portfolio photo by ${displayName}`,
                  onOpen: (el) => {
                    lightboxOpenerRef.current = el;
                    setLightboxIndex(imageIndex < 0 ? 0 : imageIndex);
                  },
                })}
                sx={{
                  width: 112,
                  height: 112,
                  borderRadius: 2,
                  overflow: "hidden",
                  border: "1px solid",
                  borderColor: "divider",
                  bgcolor: "background.default",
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
                  alt={`${displayName} portfolio photo`}
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              </Box>
            );
          })}
        </Stack>
        {editable && (
          <Button variant="outlined" component="label" sx={{ minHeight: 44 }}>
            Upload media
            <input
              hidden
              type="file"
              accept="image/*,video/*"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void uploadAsset(f);
              }}
            />
          </Button>
        )}
      </Paper>

      <Paper id="gear" sx={{ p: 1.5 }}>
        <Typography fontWeight={700} mb={1}>
          Gear I own
        </Typography>
        <Stack spacing={1} mb={1.25}>
          {user.ownedGear.length === 0 && (
            <Typography color="text.secondary">No gear listed.</Typography>
          )}
          {user.ownedGear.map((g) => (
            <Stack key={g.id} direction="row" justifyContent="space-between" alignItems="center" gap={1}>
              <Box>
                <Typography fontWeight={600}>
                  {g.name} {!g.available && "(unavailable)"}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {g.description}
                </Typography>
              </Box>
              {editable && (
                <Stack direction="row" spacing={1} alignItems="center">
                  <FormControlLabel
                    control={<Switch checked={g.available} onChange={() => toggleGear(g)} />}
                    label="Available"
                  />
                  <Button size="small" onClick={() => removeGear(g.id)} sx={{ minHeight: 36 }}>
                    Remove
                  </Button>
                </Stack>
              )}
            </Stack>
          ))}
        </Stack>
        {editable && (
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
            <TextField label="Gear name" value={gearName} onChange={(e) => setGearName(e.target.value)} fullWidth size="small" />
            <TextField label="Description" value={gearDesc} onChange={(e) => setGearDesc(e.target.value)} fullWidth size="small" />
            <Button variant="contained" onClick={addGear} disabled={!gearName} sx={{ minHeight: 40 }}>
              Add
            </Button>
          </Stack>
        )}
      </Paper>

      <Paper sx={{ p: 1.5 }}>
        <Typography fontWeight={700} mb={1}>
          Reviews received
        </Typography>
        <Stack spacing={1}>
          {user.reviewsReceived.length === 0 && (
            <Typography color="text.secondary">No reviews yet.</Typography>
          )}
          {user.reviewsReceived.map((r) => (
            <Box key={r.id}>
              <Stack direction="row" spacing={1} alignItems="center">
                <Typography fontWeight={600}>
                  {r.fromUser.firstName} {r.fromUser.lastName}
                </Typography>
                <Rating value={r.stars} size="small" readOnly />
              </Stack>
              <Typography variant="body2">{r.text}</Typography>
            </Box>
          ))}
        </Stack>
      </Paper>

      {lightboxIndex !== null && portfolioImages.length > 0 && (
        <ImageLightbox
          open
          images={portfolioImages}
          index={lightboxIndex}
          onIndexChange={setLightboxIndex}
          onClose={() => setLightboxIndex(null)}
          returnFocusRef={lightboxOpenerRef}
          author={{
            name: displayName,
            avatarPath: user.avatarPath,
          }}
          caption={user.portfolio?.bio || undefined}
        />
      )}
    </Stack>
  );
}
