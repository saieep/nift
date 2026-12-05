"use client";

import { useState, type MouseEvent } from "react";
import Link from "next/link";
import {
  Box,
  ButtonBase,
  Divider,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Typography,
} from "@mui/material";
import PersonOutlineIcon from "@mui/icons-material/PersonOutline";
import LogoutOutlinedIcon from "@mui/icons-material/LogoutOutlined";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import { signOut } from "next-auth/react";
import { UserAvatar } from "@/components/UserAvatar";

type Props = {
  name: string;
  avatarPath?: string | null;
  compact?: boolean;
};

export function UserMenu({ name, avatarPath, compact }: Props) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const open = Boolean(anchor);

  function handleOpen(e: MouseEvent<HTMLElement>) {
    setAnchor(e.currentTarget);
  }

  function handleClose() {
    setAnchor(null);
  }

  return (
    <>
      <ButtonBase
        onClick={handleOpen}
        aria-label="Account menu"
        aria-haspopup="menu"
        aria-expanded={open}
        sx={{
          display: "inline-flex",
          alignItems: "center",
          gap: 0.75,
          borderRadius: 999,
          px: { xs: 0.25, sm: 0.75 },
          py: 0.25,
          minHeight: 44,
          color: "#fff",
          "&:hover": { bgcolor: "rgba(255,255,255,0.08)" },
        }}
      >
        <UserAvatar name={name} avatarPath={avatarPath} size={compact ? 32 : 34} />
        {!compact && (
          <Typography
            variant="body2"
            fontWeight={600}
            noWrap
            sx={{
              display: { xs: "none", md: "block" },
              maxWidth: 120,
              color: "#fff",
            }}
          >
            {name}
          </Typography>
        )}
        <KeyboardArrowDownIcon
          sx={{
            fontSize: 18,
            color: "rgba(255,255,255,0.85)",
            display: { xs: "none", sm: "block" },
          }}
        />
      </ButtonBase>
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
          paper: { sx: { minWidth: 200, mt: 1 } },
          list: { "aria-label": "Account" },
        }}
      >
        <Box px={2} py={1}>
          <Typography fontWeight={700} noWrap>
            {name}
          </Typography>
        </Box>
        <Divider />
        <MenuItem
          component={Link}
          href="/profile"
          onClick={handleClose}
          sx={{ minHeight: 44 }}
        >
          <ListItemIcon>
            <PersonOutlineIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText primary="Profile" />
        </MenuItem>
        <Divider />
        <MenuItem
          onClick={() => {
            handleClose();
            void signOut({ redirectTo: "/" });
          }}
          sx={{ minHeight: 44 }}
        >
          <ListItemIcon>
            <LogoutOutlinedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText primary="Sign out" />
        </MenuItem>
      </Menu>
    </>
  );
}
