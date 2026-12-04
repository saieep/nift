"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Badge,
  Box,
  Button,
  IconButton,
  Menu,
  MenuItem,
  Stack,
  Typography,
} from "@mui/material";
import NotificationsNoneIcon from "@mui/icons-material/NotificationsNone";

type Notification = {
  id: string;
  type: string;
  title: string;
  body: string;
  href: string | null;
  readAt: string | null;
  createdAt: string;
};

export function NotificationsMenu({ refreshKey }: { refreshKey?: string }) {
  const router = useRouter();
  const [anchor, setAnchor] = useState<null | HTMLElement>(null);
  const [items, setItems] = useState<Notification[]>([]);
  const [unread, setUnread] = useState(0);

  const load = useCallback(async () => {
    const res = await fetch("/api/notifications");
    if (!res.ok) return;
    const data = await res.json();
    setItems(data.notifications || []);
    setUnread(data.unreadCount || 0);
  }, []);

  useEffect(() => {
    void load();
  }, [load, refreshKey]);

  async function markRead(id: string, href?: string | null) {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "read", id }),
    });
    await load();
    if (href) router.push(href);
    setAnchor(null);
  }

  async function markAll() {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "read_all" }),
    });
    await load();
  }

  return (
    <>
      <IconButton
        aria-label="Notifications"
        onClick={(e) => {
          setAnchor(e.currentTarget);
          void load();
        }}
        sx={{ minWidth: 44, minHeight: 44 }}
      >
        <Badge badgeContent={unread} color="secondary" max={99}>
          <NotificationsNoneIcon />
        </Badge>
      </IconButton>
      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
        PaperProps={{ sx: { width: 340, maxWidth: "92vw" } }}
      >
        <Box px={2} py={1} display="flex" justifyContent="space-between" alignItems="center">
          <Typography fontWeight={700}>Notifications</Typography>
          <Button size="small" onClick={() => void markAll()} disabled={!unread}>
            Mark all read
          </Button>
        </Box>
        {items.length === 0 && (
          <MenuItem disabled>
            <Typography variant="body2">No notifications yet</Typography>
          </MenuItem>
        )}
        {items.map((n) => (
          <MenuItem
            key={n.id}
            onClick={() => void markRead(n.id, n.href)}
            sx={{
              alignItems: "flex-start",
              whiteSpace: "normal",
              bgcolor: n.readAt ? "transparent" : "rgba(196,92,38,0.08)",
              py: 1.25,
            }}
          >
            <Stack spacing={0.25}>
              <Typography variant="body2" fontWeight={n.readAt ? 500 : 700}>
                {n.title}
              </Typography>
              {n.body && (
                <Typography variant="caption" color="text.secondary">
                  {n.body}
                </Typography>
              )}
              <Typography variant="caption" color="text.secondary">
                {new Date(n.createdAt).toLocaleString()}
              </Typography>
            </Stack>
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}
