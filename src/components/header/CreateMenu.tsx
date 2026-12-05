"use client";

import { useState, type MouseEvent } from "react";
import Link from "next/link";
import {
  Button,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import CameraAltOutlinedIcon from "@mui/icons-material/CameraAltOutlined";
import AssignmentOutlinedIcon from "@mui/icons-material/AssignmentOutlined";
import PhotoLibraryOutlinedIcon from "@mui/icons-material/PhotoLibraryOutlined";
import { brandColors } from "@/theme";

const items = [
  {
    href: "/feed#composer",
    label: "Post a shoot",
    icon: <CameraAltOutlinedIcon fontSize="small" />,
  },
  {
    href: "/requests/new",
    label: "New request",
    icon: <AssignmentOutlinedIcon fontSize="small" />,
  },
  {
    href: "/profile",
    label: "Share portfolio",
    icon: <PhotoLibraryOutlinedIcon fontSize="small" />,
  },
];

type Props = {
  variant?: "button" | "icon" | "fab";
};

export function CreateMenu({ variant = "button" }: Props) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const open = Boolean(anchor);

  function handleOpen(e: MouseEvent<HTMLElement>) {
    setAnchor(e.currentTarget);
  }

  function handleClose() {
    setAnchor(null);
  }

  const menu = (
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
        list: { "aria-label": "Create actions" },
      }}
    >
      {items.map((item) => (
        <MenuItem
          key={item.href}
          component={Link}
          href={item.href}
          onClick={handleClose}
          sx={{ minHeight: 44 }}
        >
          <ListItemIcon>{item.icon}</ListItemIcon>
          <ListItemText primary={item.label} />
        </MenuItem>
      ))}
    </Menu>
  );

  if (variant === "fab") {
    return (
      <>
        <IconButton
          onClick={handleOpen}
          aria-label="Create"
          aria-haspopup="menu"
          aria-expanded={open}
          sx={{
            position: "fixed",
            right: 16,
            bottom: 80,
            zIndex: 1190,
            width: 52,
            height: 52,
            color: "#fff",
            backgroundImage: brandColors.gradient,
            boxShadow: "0 8px 20px rgba(224,36,123,0.35)",
            display: { xs: "inline-flex", md: "none" },
            "&:hover": {
              backgroundImage: `linear-gradient(135deg, #C71E6B 0%, #E85A28 100%)`,
            },
          }}
        >
          <AddIcon />
        </IconButton>
        {menu}
      </>
    );
  }

  return (
    <>
      <Button
        onClick={handleOpen}
        aria-label="Create"
        aria-haspopup="menu"
        aria-expanded={open}
        startIcon={<AddIcon />}
        sx={{
          minHeight: 40,
          px: 1.75,
          color: "#fff",
          backgroundImage: brandColors.gradient,
          whiteSpace: "nowrap",
          display: { xs: "none", sm: "inline-flex" },
          "&:hover": {
            backgroundImage: `linear-gradient(135deg, #C71E6B 0%, #E85A28 100%)`,
            boxShadow: "0 6px 18px rgba(224,36,123,0.28)",
          },
        }}
      >
        Create
      </Button>
      {menu}
    </>
  );
}
