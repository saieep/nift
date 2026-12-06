"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Alert,
  Box,
  Button,
  Chip,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import { UserAvatar } from "@/components/UserAvatar";

type Person = {
  id: string;
  firstName: string;
  lastName: string;
  department: string;
  avatarPath: string | null;
};

type MentorRow = {
  id: string;
  kind: "BUDDY" | "MENTOR";
  status: string;
  fromUser?: Person;
  toUser?: Person;
};

export function NetworkClient({ currentUserId }: { currentUserId: string }) {
  const [sent, setSent] = useState<MentorRow[]>([]);
  const [received, setReceived] = useState<MentorRow[]>([]);
  const [accepted, setAccepted] = useState<MentorRow[]>([]);
  const [error, setError] = useState("");

  async function load() {
    const res = await fetch("/api/mentor-requests");
    if (!res.ok) {
      setError("Could not load network");
      return;
    }
    const data = await res.json();
    setSent(data.sent || []);
    setReceived(data.received || []);
    setAccepted(data.accepted || []);
  }

  useEffect(() => {
    void load();
  }, []);

  async function respond(id: string, action: "accept" | "decline" | "leave" | "cancel") {
    setError("");
    const res = await fetch(`/api/mentor-requests/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Update failed");
      return;
    }
    await load();
  }

  const buddies = accepted.filter((a) => a.kind === "BUDDY");
  const mentors = accepted.filter((a) => a.kind === "MENTOR");

  function other(row: MentorRow) {
    return row.fromUser?.id === currentUserId ? row.toUser : row.fromUser || row.toUser;
  }

  return (
    <Stack spacing={1.5}>
      <Typography variant="h5">Buddy / mentor</Typography>
      {error && <Alert severity="error">{error}</Alert>}

      <Paper sx={{ p: 1.5 }}>
        <Typography fontWeight={700} mb={1}>
          Current mentors
        </Typography>
        <Stack spacing={1}>
          {mentors.length === 0 && (
            <Typography variant="body2" color="text.secondary">
              No mentors yet. Request one from a profile or suggested people.
            </Typography>
          )}
          {mentors.map((m) => {
            const p = other(m);
            if (!p) return null;
            const name = `${p.firstName} ${p.lastName}`;
            return (
              <Stack key={m.id} direction="row" spacing={1} alignItems="center">
                <UserAvatar name={name} avatarPath={p.avatarPath} />
                <Box sx={{ flex: 1 }}>
                  <Typography component={Link} href={`/profile/${p.id}`} fontWeight={600} sx={{ textDecoration: "none", color: "inherit" }}>
                    {name}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" display="block">
                    {p.department}
                  </Typography>
                </Box>
                <Chip size="small" label="Mentor" />
                <Button size="small" sx={{ minHeight: 36 }} onClick={() => respond(m.id, "leave")}>
                  Leave
                </Button>
              </Stack>
            );
          })}
        </Stack>
      </Paper>

      <Paper sx={{ p: 1.5 }}>
        <Typography fontWeight={700} mb={1}>
          Current buddies
        </Typography>
        <Stack spacing={1}>
          {buddies.length === 0 && (
            <Typography variant="body2" color="text.secondary">
              No buddies yet.
            </Typography>
          )}
          {buddies.map((m) => {
            const p = other(m);
            if (!p) return null;
            const name = `${p.firstName} ${p.lastName}`;
            return (
              <Stack key={m.id} direction="row" spacing={1} alignItems="center">
                <UserAvatar name={name} avatarPath={p.avatarPath} />
                <Box sx={{ flex: 1 }}>
                  <Typography component={Link} href={`/profile/${p.id}`} fontWeight={600} sx={{ textDecoration: "none", color: "inherit" }}>
                    {name}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" display="block">
                    {p.department}
                  </Typography>
                </Box>
                <Chip size="small" label="Buddy" color="secondary" />
                <Button size="small" sx={{ minHeight: 36 }} onClick={() => respond(m.id, "leave")}>
                  Leave
                </Button>
              </Stack>
            );
          })}
        </Stack>
      </Paper>

      <Paper sx={{ p: 1.5 }}>
        <Typography fontWeight={700} mb={1}>
          Incoming requests
        </Typography>
        <Stack spacing={1.25}>
          {received.filter((r) => r.status === "PENDING").length === 0 && (
            <Typography variant="body2" color="text.secondary">
              No pending incoming requests.
            </Typography>
          )}
          {received
            .filter((r) => r.status === "PENDING")
            .map((r) => {
              const p = r.fromUser!;
              const name = `${p.firstName} ${p.lastName}`;
              return (
                <Box key={r.id}>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <UserAvatar name={name} avatarPath={p.avatarPath} />
                    <Box sx={{ flex: 1 }}>
                      <Typography fontWeight={600}>{name}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {r.kind.toLowerCase()} request
                      </Typography>
                    </Box>
                  </Stack>
                  <Stack direction="row" spacing={1} mt={1}>
                    <Button variant="contained" size="small" sx={{ minHeight: 40 }} onClick={() => respond(r.id, "accept")}>
                      Accept
                    </Button>
                    <Button size="small" sx={{ minHeight: 40 }} onClick={() => respond(r.id, "decline")}>
                      Decline
                    </Button>
                  </Stack>
                </Box>
              );
            })}
        </Stack>
      </Paper>

      <Paper sx={{ p: 1.5 }}>
        <Typography fontWeight={700} mb={1}>
          Sent
        </Typography>
        <Stack spacing={1}>
          {sent.length === 0 && (
            <Typography variant="body2" color="text.secondary">
              You have not sent any requests yet.
            </Typography>
          )}
          {sent.map((r) => {
            const p = r.toUser!;
            const name = `${p.firstName} ${p.lastName}`;
            return (
              <Stack key={r.id} direction="row" spacing={1} alignItems="center">
                <UserAvatar name={name} avatarPath={p.avatarPath} size={36} />
                <Box sx={{ flex: 1 }}>
                  <Typography fontWeight={600}>{name}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {r.kind.toLowerCase()} · {r.status.toLowerCase()}
                  </Typography>
                </Box>
                {r.status === "PENDING" && (
                  <Button size="small" sx={{ minHeight: 36 }} onClick={() => respond(r.id, "cancel")}>
                    Cancel
                  </Button>
                )}
              </Stack>
            );
          })}
        </Stack>
      </Paper>
    </Stack>
  );
}
