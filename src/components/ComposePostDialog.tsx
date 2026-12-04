"use client";

import { FormEvent, useState } from "react";
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

export function ComposePostDialog({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated?: () => void;
}) {
  const [caption, setCaption] = useState("");
  const [files, setFiles] = useState<FileList | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!files?.length) {
      setError("Add at least one photo or video");
      return;
    }
    setLoading(true);
    const fd = new FormData();
    fd.set("caption", caption);
    Array.from(files).forEach((f) => fd.append("files", f));
    const res = await fetch("/api/posts", { method: "POST", body: fd });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Could not post");
      return;
    }
    setCaption("");
    setFiles(null);
    onCreated?.();
    onClose();
  }

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <form onSubmit={submit}>
        <DialogTitle>Share a photoshoot</DialogTitle>
        <DialogContent>
          <Stack spacing={1.5} mt={0.5}>
            {error && <Alert severity="error">{error}</Alert>}
            <TextField
              label="Caption"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              fullWidth
              multiline
              minRows={2}
            />
            <Button variant="outlined" component="label" sx={{ minHeight: 44, alignSelf: "flex-start" }}>
              Add media
              <input
                hidden
                type="file"
                accept="image/*,video/*"
                multiple
                onChange={(e) => setFiles(e.target.files)}
              />
            </Button>
            <Typography variant="caption" color="text.secondary">
              {files?.length ? `${files.length} file(s) selected` : "Images or video required"}
            </Typography>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={loading} sx={{ minHeight: 40 }}>
            {loading ? "Posting…" : "Post"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
