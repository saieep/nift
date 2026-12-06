"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Box,
  Button,
  Chip,
  Divider,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import HomeOutlinedIcon from "@mui/icons-material/HomeOutlined";
import AssignmentOutlinedIcon from "@mui/icons-material/AssignmentOutlined";
import PhotoLibraryOutlinedIcon from "@mui/icons-material/PhotoLibraryOutlined";
import PeopleOutlineIcon from "@mui/icons-material/PeopleOutline";
import BuildOutlinedIcon from "@mui/icons-material/BuildOutlined";
import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";
import { ROLE_LABELS } from "@/lib/roles";
import { UserAvatar } from "@/components/UserAvatar";
import type { Role } from "@prisma/client";

export type SidebarMe = {
  id: string;
  firstName: string;
  lastName: string;
  department: string;
  semester: number;
  tier?: number | null;
  avatarPath: string | null;
  roles: { role: Role }[];
  ownedGear: { id: string; name: string }[];
  _count: { ownedRequests: number; posts: number };
};

const nav = [
  { href: "/feed", label: "Home", icon: <HomeOutlinedIcon fontSize="small" /> },
  { href: "/board", label: "Requests", icon: <AssignmentOutlinedIcon fontSize="small" /> },
  { href: "/requests/mine", label: "My requests", icon: <AssignmentOutlinedIcon fontSize="small" /> },
  { href: "/profile", label: "Portfolio", icon: <PhotoLibraryOutlinedIcon fontSize="small" /> },
  { href: "/network", label: "Buddy / mentor", icon: <PeopleOutlineIcon fontSize="small" /> },
  { href: "/profile#gear", label: "Gear I own", icon: <BuildOutlinedIcon fontSize="small" /> },
];

export function LeftRail({ me }: { me: SidebarMe | null }) {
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
              fontWeight={700}
              sx={{ textDecoration: "none", color: "inherit", display: "block" }}
              noWrap
            >
              {name}
            </Typography>
            <Typography variant="body2" color="text.secondary" noWrap>
              {me.department} · Sem {me.semester}
              {me.tier != null ? ` · Tier ${me.tier}` : ""}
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
              item.href === "/feed"
                ? pathname === "/feed"
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <ListItemButton
                key={item.href}
                component={Link}
                href={item.href}
                selected={selected}
                sx={{ minHeight: 44, borderRadius: 1, mx: 0.5 }}
              >
                <ListItemIcon sx={{ minWidth: 36 }}>{item.icon}</ListItemIcon>
                <ListItemText primary={item.label} />
              </ListItemButton>
            );
          })}
        </List>
        <Divider sx={{ my: 0.5 }} />
        <Box px={1.5} pb={1.25} pt={0.5}>
          <Button
            component={Link}
            href="/requests/new"
            fullWidth
            variant="contained"
            startIcon={<AddCircleOutlineIcon />}
            sx={{ minHeight: 44 }}
          >
            New request
          </Button>
        </Box>
        {me.ownedGear.length > 0 && (
          <Box px={1.5} pb={1.25}>
            <Typography variant="caption" color="text.secondary">
              Gear
            </Typography>
            {me.ownedGear.map((g) => (
              <Typography key={g.id} variant="body2" noWrap>
                {g.name}
              </Typography>
            ))}
          </Box>
        )}
      </Paper>
    </Stack>
  );
}
