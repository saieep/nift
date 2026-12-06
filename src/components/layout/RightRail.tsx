"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Badge,
  Box,
  Button,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import { UserAvatar } from "@/components/UserAvatar";

type Peer = {
  id: string;
  firstName: string;
  lastName: string;
  avatarPath?: string | null;
  department?: string;
};

type Thread = {
  id: string;
  requestTitle: string;
  peer: Peer;
  lastMessage: { body: string; createdAt: string } | null;
  unread: number;
};

type Pending = {
  id: string;
  kind: "BUDDY" | "MENTOR";
  fromUser: Peer;
};

type Suggested = Peer & { roles?: { role: string }[] };

export function RightRail({
  threads,
  pendingMentor,
  suggested,
  onRespond,
}: {
  threads: Thread[];
  pendingMentor: Pending[];
  suggested: Suggested[];
  onRespond?: (id: string, action: "accept" | "decline") => void;
}) {
  const router = useRouter();

  async function requestBuddy(userId: string, kind: "BUDDY" | "MENTOR") {
    const res = await fetch("/api/mentor-requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ toUserId: userId, kind }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      window.alert(data.error || "Could not send buddy request");
      return;
    }
    router.refresh();
  }

  return (
    <Stack spacing={1.5}>
      <Paper sx={{ p: 1.5 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
          <Typography fontWeight={700}>Messages</Typography>
          <Button component={Link} href="/chat" size="small">
            All
          </Button>
        </Stack>
        <Stack spacing={1}>
          {threads.length === 0 && (
            <Typography variant="body2" color="text.secondary">
              No threads yet — apply to a request to start chatting.
            </Typography>
          )}
          {threads.map((t) => {
            const name = `${t.peer.firstName} ${t.peer.lastName}`;
            return (
              <Box
                key={t.id}
                component={Link}
                href={`/chat/${t.id}`}
                sx={{
                  display: "flex",
                  gap: 1,
                  alignItems: "center",
                  textDecoration: "none",
                  color: "inherit",
                  p: 0.75,
                  borderRadius: 1.5,
                  minHeight: 52,
                  "&:hover": { bgcolor: "action.hover" },
                }}
              >
                <Badge color="secondary" badgeContent={t.unread || 0} invisible={!t.unread}>
                  <UserAvatar name={name} avatarPath={t.peer.avatarPath} size={40} />
                </Badge>
                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Typography fontWeight={t.unread ? 700 : 600} noWrap variant="body2">
                    {name}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" noWrap display="block">
                    {t.lastMessage?.body || t.requestTitle}
                  </Typography>
                </Box>
              </Box>
            );
          })}
        </Stack>
      </Paper>

      {pendingMentor.length > 0 && (
        <Paper sx={{ p: 1.5 }}>
          <Typography fontWeight={700} mb={1}>
            Pending requests
          </Typography>
          <Stack spacing={1.25}>
            {pendingMentor.map((p) => {
              const name = `${p.fromUser.firstName} ${p.fromUser.lastName}`;
              return (
                <Box key={p.id}>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <UserAvatar name={name} avatarPath={p.fromUser.avatarPath} size={36} />
                    <Box sx={{ minWidth: 0, flex: 1 }}>
                      <Typography variant="body2" fontWeight={600} noWrap>
                        {name}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        wants to be your {p.kind.toLowerCase()}
                      </Typography>
                    </Box>
                  </Stack>
                  <Stack direction="row" spacing={1} mt={1}>
                    <Button
                      size="small"
                      variant="contained"
                      sx={{ minHeight: 36 }}
                      onClick={() => onRespond?.(p.id, "accept")}
                    >
                      Accept
                    </Button>
                    <Button
                      size="small"
                      variant="outlined"
                      sx={{ minHeight: 36 }}
                      onClick={() => onRespond?.(p.id, "decline")}
                    >
                      Decline
                    </Button>
                  </Stack>
                </Box>
              );
            })}
          </Stack>
        </Paper>
      )}

      <Paper sx={{ p: 1.5 }}>
        <Typography fontWeight={700} mb={1}>
          Suggested people
        </Typography>
        <Stack spacing={1.25}>
          {suggested.map((s) => {
            const name = `${s.firstName} ${s.lastName}`;
            return (
              <Stack key={s.id} direction="row" spacing={1} alignItems="center">
                <UserAvatar name={name} avatarPath={s.avatarPath} size={36} />
                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Typography
                    component={Link}
                    href={`/profile/${s.id}`}
                    variant="body2"
                    fontWeight={600}
                    noWrap
                    sx={{ textDecoration: "none", color: "inherit", display: "block" }}
                  >
                    {name}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" noWrap>
                    {s.department}
                  </Typography>
                </Box>
                <Button
                  size="small"
                  color="primary"
                  sx={{ minHeight: 36, fontWeight: 700 }}
                  onClick={() => requestBuddy(s.id, "BUDDY")}
                >
                  Buddy
                </Button>
              </Stack>
            );
          })}
        </Stack>
      </Paper>
    </Stack>
  );
}
