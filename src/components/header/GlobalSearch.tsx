"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Box,
  Chip,
  Dialog,
  DialogContent,
  IconButton,
  InputAdornment,
  List,
  ListItemButton,
  ListItemText,
  TextField,
  Typography,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import { REQUEST_TYPE_LABELS, ROLE_LABELS } from "@/lib/roles";
import type { RequestType, Role } from "@prisma/client";

type SearchResults = {
  people: {
    id: string;
    firstName: string;
    lastName: string;
    department: string;
    roles: { role: Role }[];
  }[];
  requests: {
    id: string;
    title: string;
    type: RequestType;
    status: string;
  }[];
  posts: {
    id: string;
    caption: string;
    author: { id: string; firstName: string; lastName: string };
  }[];
};

export function GlobalSearch({ mobileIconOnly = false }: { mobileIconOnly?: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [results, setResults] = useState<SearchResults>({
    people: [],
    requests: [],
    posts: [],
  });

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(async () => {
      if (!q.trim()) {
        setResults({ people: [], requests: [], posts: [] });
        return;
      }
      const res = await fetch(`/api/search?q=${encodeURIComponent(q.trim())}`);
      if (!res.ok) return;
      setResults(await res.json());
    }, 200);
    return () => clearTimeout(t);
  }, [q, open]);

  function go(href: string) {
    setOpen(false);
    setQ("");
    router.push(href);
  }

  return (
    <>
      {mobileIconOnly ? (
        <IconButton
          aria-label="Search"
          onClick={() => setOpen(true)}
          sx={{ minWidth: 44, minHeight: 44, display: { xs: "inline-flex", md: "none" } }}
        >
          <SearchIcon />
        </IconButton>
      ) : (
        <TextField
          size="small"
          placeholder="Search people, requests, posts"
          value=""
          onClick={() => setOpen(true)}
          onFocus={(e) => {
            e.target.blur();
            setOpen(true);
          }}
          sx={{
            display: { xs: "none", md: "block" },
            minWidth: 260,
            maxWidth: 360,
            flex: 1,
            "& .MuiOutlinedInput-root": {
              bgcolor: "rgba(255,253,248,0.85)",
              cursor: "pointer",
            },
          }}
          InputProps={{
            readOnly: true,
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" />
              </InputAdornment>
            ),
          }}
        />
      )}

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        fullWidth
        maxWidth="sm"
        PaperProps={{ sx: { mt: { xs: 2, md: 8 }, verticalAlign: "top" } }}
      >
        <DialogContent sx={{ pt: 2 }}>
          <TextField
            autoFocus
            fullWidth
            size="small"
            placeholder="Search people, requests, shoot posts"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
            }}
          />
          <Box mt={1.5}>
            {!q.trim() && (
              <Typography variant="body2" color="text.secondary" px={1}>
                Type to search campus members, requests, and posts.
              </Typography>
            )}
            {q.trim() && (
              <List dense>
                <Typography variant="caption" color="text.secondary" px={2}>
                  People
                </Typography>
                {results.people.length === 0 && (
                  <ListItemText sx={{ px: 2 }} secondary="No people" />
                )}
                {results.people.map((p) => (
                  <ListItemButton key={p.id} onClick={() => go(`/profile/${p.id}`)}>
                    <ListItemText
                      primary={`${p.firstName} ${p.lastName}`}
                      secondary={
                        <Box component="span" sx={{ display: "flex", gap: 0.5, flexWrap: "wrap", mt: 0.5 }}>
                          <Chip size="small" label={p.department} />
                          {p.roles.slice(0, 2).map((r) => (
                            <Chip key={r.role} size="small" label={ROLE_LABELS[r.role]} />
                          ))}
                        </Box>
                      }
                    />
                  </ListItemButton>
                ))}

                <Typography variant="caption" color="text.secondary" px={2} mt={1} display="block">
                  Requests
                </Typography>
                {results.requests.length === 0 && (
                  <ListItemText sx={{ px: 2 }} secondary="No requests" />
                )}
                {results.requests.map((r) => (
                  <ListItemButton key={r.id} onClick={() => go(`/requests/${r.id}`)}>
                    <ListItemText
                      primary={r.title}
                      secondary={`${REQUEST_TYPE_LABELS[r.type]} · ${r.status.toLowerCase()}`}
                    />
                  </ListItemButton>
                ))}

                <Typography variant="caption" color="text.secondary" px={2} mt={1} display="block">
                  Shoot posts
                </Typography>
                {results.posts.length === 0 && (
                  <ListItemText sx={{ px: 2 }} secondary="No posts" />
                )}
                {results.posts.map((p) => (
                  <ListItemButton
                    key={p.id}
                    onClick={() => go(`/profile/${p.author.id}`)}
                  >
                    <ListItemText
                      primary={p.caption || "Untitled shoot"}
                      secondary={`${p.author.firstName} ${p.author.lastName}`}
                    />
                  </ListItemButton>
                ))}
              </List>
            )}
          </Box>
        </DialogContent>
      </Dialog>
    </>
  );
}
