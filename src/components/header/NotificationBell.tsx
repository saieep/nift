"use client";

import { useCallback, useEffect, useState, type MouseEvent } from "react";
import Link from "next/link";
import {
  Badge,
  Box,
  Divider,
  IconButton,
  ListItemText,
  Menu,
  MenuItem,
  Typography,
} from "@mui/material";
import NotificationsNoneOutlinedIcon from "@mui/icons-material/NotificationsNoneOutlined";
import ChatBubbleOutlineIcon from "@mui/icons-material/ChatBubbleOutline";
import PeopleOutlineIcon from "@mui/icons-material/PeopleOutline";
import AssignmentOutlinedIcon from "@mui/icons-material/AssignmentOutlined";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";

type NotificationItem = {
  id: string;
  type: "message" | "mentor" | "application_new" | "application_status";
  title: string;
  body: string;
  href: string;
  createdAt: string;
};

const LAST_SEEN_KEY = "nift.notifications.lastSeen";

function getLastSeen(): number {
  if (typeof window === "undefined") return 0;
  const raw = window.localStorage.getItem(LAST_SEEN_KEY);
  const n = raw ? Number(raw) : 0;
  return Number.isFinite(n) ? n : 0;
}

function setLastSeen(ts: number) {
  window.localStorage.setItem(LAST_SEEN_KEY, String(ts));
}

function iconFor(type: NotificationItem["type"]) {
  switch (type) {
    case "message":
      return <ChatBubbleOutlineIcon fontSize="small" />;
    case "mentor":
      return <PeopleOutlineIcon fontSize="small" />;
    case "application_new":
      return <AssignmentOutlinedIcon fontSize="small" />;
    case "application_status":
      return <CheckCircleOutlineIcon fontSize="small" />;
  }
}

export function NotificationBell() {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [lastSeen, setLastSeenState] = useState(0);
  const [highlightSince, setHighlightSince] = useState(0);
  const open = Boolean(anchor);

  const load = useCallback(async () => {
    const res = await fetch("/api/notifications");
    if (!res.ok) return;
    const data = await res.json();
    setItems(data.items || []);
  }, []);

  useEffect(() => {
    const seen = getLastSeen();
    setLastSeenState(seen);
    setHighlightSince(seen);
    void load();
  }, [load]);

  const unreadCount = open
    ? 0
    : items.filter((item) => new Date(item.createdAt).getTime() > lastSeen)
        .length;

  function handleOpen(e: MouseEvent<HTMLElement>) {
    setAnchor(e.currentTarget);
    setHighlightSince(lastSeen);
    const now = Date.now();
    setLastSeen(now);
    setLastSeenState(now);
  }

  function handleClose() {
    setAnchor(null);
  }

  return (
    <>
      <IconButton
        onClick={handleOpen}
        aria-label={
          unreadCount > 0
            ? `Notifications, ${unreadCount} unread`
            : "Notifications"
        }
        aria-haspopup="menu"
        aria-expanded={open}
        sx={{ color: "text.primary", minWidth: 44, minHeight: 44 }}
      >
        <Badge
          badgeContent={unreadCount > 9 ? "9+" : unreadCount || undefined}
          color="secondary"
          overlap="circular"
          sx={{
            "& .MuiBadge-badge": {
              fontSize: 10,
              minWidth: 16,
              height: 16,
              bgcolor: "primary.main",
              color: "background.default",
            },
          }}
        >
          <NotificationsNoneOutlinedIcon />
        </Badge>
      </IconButton>
      <Menu
        anchorEl={anchor}
        open={open}
        onClose={handleClose}
        onKeyDown={(e) => {
          if (e.key === "Escape") handleClose();
        }}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        slotProps={{
          paper: { sx: { width: 320, maxWidth: "calc(100vw - 24px)", mt: 1 } },
          list: { "aria-label": "Notifications" },
        }}
      >
        <Box px={2} py={1}>
          <Typography fontWeight={700}>Notifications</Typography>
        </Box>
        <Divider />
        {items.length === 0 && (
          <Box px={2} py={2}>
            <Typography variant="body2" color="text.secondary">
              You&apos;re all caught up.
            </Typography>
          </Box>
        )}
        {items.map((item) => {
          const isNew = new Date(item.createdAt).getTime() > highlightSince;
          return (
            <MenuItem
              key={item.id}
              component={Link}
              href={item.href}
              onClick={handleClose}
              sx={{
                alignItems: "flex-start",
                minHeight: 56,
                gap: 1,
                bgcolor: isNew ? "rgba(224,36,123,0.06)" : undefined,
              }}
            >
              <Box sx={{ color: "text.secondary", mt: 0.5 }}>{iconFor(item.type)}</Box>
              <ListItemText
                primary={item.title}
                secondary={item.body}
                primaryTypographyProps={{ fontWeight: isNew ? 700 : 600, noWrap: true }}
                secondaryTypographyProps={{
                  sx: {
                    display: "-webkit-box",
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: "vertical",
                    overflow: "hidden",
                  },
                }}
              />
            </MenuItem>
          );
        })}
      </Menu>
    </>
  );
}
