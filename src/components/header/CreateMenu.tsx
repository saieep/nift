"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import AssignmentOutlinedIcon from "@mui/icons-material/AssignmentOutlined";
import PhotoCameraOutlinedIcon from "@mui/icons-material/PhotoCameraOutlined";
import { ComposePostDialog } from "@/components/ComposePostDialog";

export function CreateMenu({ onPosted }: { onPosted?: () => void }) {
  const router = useRouter();
  const [anchor, setAnchor] = useState<null | HTMLElement>(null);
  const [composeOpen, setComposeOpen] = useState(false);

  return (
    <>
      <IconButton
        aria-label="Create"
        color="primary"
        onClick={(e) => setAnchor(e.currentTarget)}
        sx={{ minWidth: 44, minHeight: 44 }}
      >
        <AddIcon />
      </IconButton>
      <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)}>
        <MenuItem
          onClick={() => {
            setAnchor(null);
            router.push("/requests/new");
          }}
        >
          <ListItemIcon>
            <AssignmentOutlinedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>New request</ListItemText>
        </MenuItem>
        <MenuItem
          onClick={() => {
            setAnchor(null);
            setComposeOpen(true);
          }}
        >
          <ListItemIcon>
            <PhotoCameraOutlinedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>New shoot post</ListItemText>
        </MenuItem>
      </Menu>
      <ComposePostDialog
        open={composeOpen}
        onClose={() => setComposeOpen(false)}
        onCreated={() => {
          setComposeOpen(false);
          onPosted?.();
          router.refresh();
          if (typeof window !== "undefined" && window.location.pathname === "/") {
            router.push("/");
          }
        }}
      />
    </>
  );
}
