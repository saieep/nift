"use client";

import { useState } from "react";
import {
  Box,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  Typography,
} from "@mui/material";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import CloseIcon from "@mui/icons-material/Close";

export function HelpMenu() {
  const [open, setOpen] = useState(false);

  function handleOpen() {
    setOpen(true);
  }

  function handleClose() {
    setOpen(false);
  }

  return (
    <>
      <IconButton
        onClick={handleOpen}
        aria-label="Help"
        aria-haspopup="dialog"
        aria-expanded={open}
        sx={{
          color: "text.primary",
          minWidth: 44,
          minHeight: 44,
          display: { xs: "none", sm: "inline-flex" },
        }}
      >
        <HelpOutlineIcon />
      </IconButton>
      <Dialog
        open={open}
        onClose={handleClose}
        onKeyDown={(e) => {
          if (e.key === "Escape") handleClose();
        }}
        aria-labelledby="help-dialog-title"
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle id="help-dialog-title" sx={{ pr: 6 }}>
          How NIFT Crew works
          <IconButton
            aria-label="Close help"
            onClick={handleClose}
            sx={{ position: "absolute", right: 8, top: 8 }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers>
          <Box component="ul" sx={{ m: 0, pl: 2.5, "& li": { mb: 1.25 } }}>
            <Typography component="li" variant="body2">
              Browse the campus feed for people, shoot posts, and open requests.
              Use the header search Filter control for department or role.
            </Typography>
            <Typography component="li" variant="body2">
              Post a shoot or create a typed request when you need a model,
              photographer, makeup, editor, or gear.
            </Typography>
            <Typography component="li" variant="body2">
              Apply, chat privately about a request, and leave reviews when a
              shoot wraps.
            </Typography>
            <Typography component="li" variant="body2">
              Mentors must be a higher tier (senior); you can have one. Buddies
              are peers or juniors — you can have several.
            </Typography>
          </Box>
          <Typography variant="body2" color="text.secondary" mt={2}>
            Questions or account help? Email{" "}
            <Box component="span" sx={{ color: "secondary.main", fontWeight: 600 }}>
              crew@nift.ac.in
            </Box>{" "}
            from your campus address.
          </Typography>
        </DialogContent>
      </Dialog>
    </>
  );
}
