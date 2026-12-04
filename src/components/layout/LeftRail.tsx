"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Box,
  Chip,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import AssignmentOutlinedIcon from "@mui/icons-material/AssignmentOutlined";
import PhotoLibraryOutlinedIcon from "@mui/icons-material/PhotoLibraryOutlined";
import PeopleOutlineIcon from "@mui/icons-material/PeopleOutline";
import BuildOutlinedIcon from "@mui/icons-material/BuildOutlined";
import { ROLE_LABELS } from "@/lib/roles";
import { UserAvatar } from "@/components/UserAvatar";
import type { Role } from "@prisma/client";

export type SidebarMe = {
  id: string;
  firstName: string;
  lastName: string;
  department: string;
  semester: number;
  avatarPath: string | null;
  roles: { role: Role }[];
  ownedGear: { id: string; name: string }[];
  _count: { ownedRequests: number; posts: number };
};

/** Left rail shortcuts only — create / search / sign-out live in the header. */
const nav = [
  { href: "/board", label: "Requests", icon: <AssignmentOutlinedIcon fontSize="small" /> },
  { href: "/requests/mine", label: "My requests", icon: <AssignmentOutlinedIcon fontSize="small" /> },
  { href: "/profile", label: "Portfolio", icon: <PhotoLibraryOutlinedIcon fontSize="small" /> },
  { href: "/network", label: "Buddy / mentor", icon: <PeopleOutlineIcon fontSize="small" /> },
  { href: "/profile#gear", label: "Gear I own", icon: <BuildOutlinedIcon fontSize="small" /> },
];

export function LeftRail({
  me,
  onNavigate,
}: {
  me: SidebarMe | null;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  if (!me) return null;

  const name = `${me.firstName} ${me.lastName}`;

  return (
    <Stack spacing={1.5}>
      <Paper sx={{ p: 1.5, overflow: "hidden" }}>
        <Stack direction="row" spacing={1.25} alignItems="center">
          <UserAvatar name={name} avatarPath={me.avatarPath} size={52} />
          <Box sx={{ minWidth: 0 }}>
            <Typography
              component={Link}
              href="/profile"
              onClick={onNavigate}
              fontWeight={700}
              sx={{ textDecoration: "none", color: "inherit", display: "block" }}
              noWrap
            >
              {name}
            </Typography>
            <Typography variant="body2" color="text.secondary" noWrap>
              {me.department} · Sem {me.semester}
            </Typography>
          </Box>
        </Stack>
        <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap mt={1.25}>
          {me.roles.slice(0, 3).map((r) => (
            <Chip key={r.role} size="small" label={ROLE_LABELS[r.role]} />
          ))}
        </Stack>
        <Stack direction="row" spacing={2} mt={1.25}>
          <Typography variant="caption" color="text.secondary">
            {me._count.ownedRequests} requests
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {me._count.posts} posts
          </Typography>
        </Stack>
      </Paper>

      <Paper sx={{ py: 0.5 }}>
        <List dense disablePadding>
          {nav.map((item) => {
            const selected =
              pathname === item.href ||
              (item.href !== "/profile" && pathname.startsWith(`${item.href}/`)) ||
              (item.href === "/profile" && pathname === "/profile");
            return (
              <ListItemButton
                key={item.href}
                component={Link}
                href={item.href}
                selected={selected}
                onClick={onNavigate}
                sx={{ minHeight: 44, borderRadius: 1, mx: 0.5 }}
              >
                <ListItemIcon sx={{ minWidth: 36 }}>{item.icon}</ListItemIcon>
                <ListItemText primary={item.label} />
              </ListItemButton>
            );
          })}
        </List>
      </Paper>
    </Stack>
  );
}
