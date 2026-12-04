"use client";

import { useState } from "react";
import Link from "next/link";
import {
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
} from "@mui/material";
import PersonOutlineIcon from "@mui/icons-material/PersonOutline";
import LogoutIcon from "@mui/icons-material/Logout";
import { signOut } from "next-auth/react";
import { UserAvatar } from "@/components/UserAvatar";

export function AvatarMenu({
  name,
  avatarPath,
}: {
  name: string;
  avatarPath?: string | null;
}) {
  const [anchor, setAnchor] = useState<null | HTMLElement>(null);

  return (
    <>
      <IconButton
        aria-label="Account menu"
        onClick={(e) => setAnchor(e.currentTarget)}
        sx={{ p: 0.5, minWidth: 44, minHeight: 44 }}
      >
        <UserAvatar name={name} avatarPath={avatarPath} size={36} />
      </IconButton>
      <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)}>
        <MenuItem
          component={Link}
          href="/profile"
          onClick={() => setAnchor(null)}
        >
          <ListItemIcon>
            <PersonOutlineIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>My profile</ListItemText>
        </MenuItem>
        <MenuItem
          onClick={() => {
            setAnchor(null);
            void signOut({ callbackUrl: "/login" });
          }}
        >
          <ListItemIcon>
            <LogoutIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Sign out</ListItemText>
        </MenuItem>
      </Menu>
    </>
  );
}
