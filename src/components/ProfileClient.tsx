"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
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
import { ALL_ROLES, ROLE_LABELS } from "@/lib/roles";
import type { Role } from "@prisma/client";

type Asset = { id: string; path: string; mimeType: string; kind: "IMAGE" | "VIDEO" };
type Gear = { id: string; name: string; description: string; available: boolean };
type Review = {
  id: string;
  stars: number;
  text: string;
  fromUser: { firstName: string; lastName: string };
};

type Props = {
  editable: boolean;
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    department: string;
    semester: number;
    roles: { role: Role }[];
    portfolio: { bio: string; assets: Asset[] } | null;
    ownedGear: Gear[];
    reviewsReceived: Review[];
  };
  averageStars: number | null;
};

export function ProfileClient({ editable, user, averageStars }: Props) {
  const router = useRouter();
  const [bio, setBio] = useState(user.portfolio?.bio || "");
  const [roles, setRoles] = useState<Role[]>(user.roles.map((r) => r.role));
  const [gearName, setGearName] = useState("");
  const [gearDesc, setGearDesc] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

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

  return (
    <Stack spacing={3}>
      {error && <Alert severity="error">{error}</Alert>}
      {message && <Alert severity="success">{message}</Alert>}

      <Paper sx={{ p: 3 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="start" gap={2}>
          <Box>
            <Typography variant="h4">
              {user.firstName} {user.lastName}
            </Typography>
            <Typography color="text.secondary">
              {user.department} · Sem {user.semester}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {user.email}
            </Typography>
          </Box>
          {averageStars != null && (
            <Stack alignItems="flex-end">
              <Rating value={averageStars} precision={0.1} readOnly />
              <Typography variant="caption">{averageStars.toFixed(1)} avg</Typography>
            </Stack>
          )}
        </Stack>
        <Stack direction="row" spacing={1} mt={2} flexWrap="wrap">
          {user.roles.map((r) => (
            <Chip key={r.role} label={ROLE_LABELS[r.role]} size="small" />
          ))}
        </Stack>
      </Paper>

      {editable && (
        <Paper sx={{ p: 3 }} component="form" onSubmit={saveProfile}>
          <Typography variant="h6" mb={2}>
            Edit profile
          </Typography>
          <Stack spacing={2}>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <TextField name="firstName" label="First name" defaultValue={user.firstName} required fullWidth />
              <TextField name="lastName" label="Last name" defaultValue={user.lastName} required fullWidth />
            </Stack>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <TextField name="department" label="Department" defaultValue={user.department} required fullWidth />
              <TextField
                name="semester"
                label="Semester"
                type="number"
                defaultValue={user.semester}
                required
                fullWidth
              />
            </Stack>
            <TextField
              label="Bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              multiline
              minRows={3}
              fullWidth
            />
            <FormGroup row>
              {ALL_ROLES.map((role) => (
                <FormControlLabel
                  key={role}
                  control={
                    <Checkbox
                      checked={roles.includes(role)}
                      onChange={() =>
                        setRoles((prev) =>
                          prev.includes(role)
                            ? prev.filter((r) => r !== role)
                            : [...prev, role]
                        )
                      }
                    />
                  }
                  label={ROLE_LABELS[role]}
                />
              ))}
            </FormGroup>
            <Button type="submit" variant="contained">
              Save profile
            </Button>
          </Stack>
        </Paper>
      )}

      <Paper sx={{ p: 3 }}>
        <Typography variant="h6" mb={1}>
          Portfolio
        </Typography>
        {!editable && (
          <Typography color="text.secondary" mb={2}>
            {user.portfolio?.bio || "No bio yet."}
          </Typography>
        )}
        {editable && (
          <Typography variant="body2" color="text.secondary" mb={2}>
            Upload at least one photo/video before applying to requests.
          </Typography>
        )}
        <Stack direction="row" flexWrap="wrap" gap={1.5} mb={2}>
          {(user.portfolio?.assets || []).map((a) => (
            <Box
              key={a.id}
              sx={{
                width: 120,
                height: 120,
                borderRadius: 2,
                overflow: "hidden",
                border: "1px solid rgba(26,58,74,0.12)",
                bgcolor: "#ddd",
              }}
            >
              {a.kind === "VIDEO" ? (
                <video src={`/api/uploads/${a.path}`} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={`/api/uploads/${a.path}`}
                  alt=""
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              )}
            </Box>
          ))}
        </Stack>
        {editable && (
          <Button variant="outlined" component="label">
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

      <Paper sx={{ p: 3 }}>
        <Typography variant="h6" mb={2}>
          Gear I own
        </Typography>
        <Stack spacing={1.5} mb={2}>
          {user.ownedGear.length === 0 && (
            <Typography color="text.secondary">No gear listed.</Typography>
          )}
          {user.ownedGear.map((g) => (
            <Stack key={g.id} direction="row" justifyContent="space-between" alignItems="center" gap={2}>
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
                  <Button size="small" onClick={() => removeGear(g.id)}>
                    Remove
                  </Button>
                </Stack>
              )}
            </Stack>
          ))}
        </Stack>
        {editable && (
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
            <TextField
              label="Gear name"
              value={gearName}
              onChange={(e) => setGearName(e.target.value)}
              fullWidth
            />
            <TextField
              label="Description"
              value={gearDesc}
              onChange={(e) => setGearDesc(e.target.value)}
              fullWidth
            />
            <Button variant="contained" onClick={addGear} disabled={!gearName}>
              Add
            </Button>
          </Stack>
        )}
      </Paper>

      <Paper sx={{ p: 3 }}>
        <Typography variant="h6" mb={2}>
          Reviews received
        </Typography>
        <Stack spacing={1.5}>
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
    </Stack>
  );
}
