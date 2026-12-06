"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Box,
  CircularProgress,
  ClickAwayListener,
  InputAdornment,
  List,
  ListItemButton,
  ListItemText,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import { REQUEST_TYPE_LABELS, ROLE_LABELS } from "@/lib/roles";
import { UserAvatar } from "@/components/UserAvatar";
import type { Role, RequestType } from "@prisma/client";

export type SearchResults = {
  people: {
    id: string;
    firstName: string;
    lastName: string;
    department: string;
    semester: number;
    avatarPath: string | null;
    roles: { role: Role }[];
  }[];
  requests: {
    id: string;
    title: string;
    type: RequestType;
    status: string;
    owner: {
      id: string;
      firstName: string;
      lastName: string;
      avatarPath: string | null;
    };
  }[];
  posts: {
    id: string;
    caption: string;
    author: {
      id: string;
      firstName: string;
      lastName: string;
      avatarPath: string | null;
    };
  }[];
  gear: {
    id: string;
    name: string;
    description: string;
    available: boolean;
    user: {
      id: string;
      firstName: string;
      lastName: string;
      avatarPath: string | null;
      department: string;
    };
  }[];
  query: string;
};

type FlatItem = {
  key: string;
  href: string;
  primary: string;
  secondary: string;
  avatarName?: string;
  avatarPath?: string | null;
};

function flattenResults(data: SearchResults | null): FlatItem[] {
  if (!data) return [];
  const items: FlatItem[] = [];
  for (const p of data.people) {
    items.push({
      key: `person-${p.id}`,
      href: `/profile/${p.id}`,
      primary: `${p.firstName} ${p.lastName}`,
      secondary: `${p.department} · ${p.roles.map((r) => ROLE_LABELS[r.role]).join(", ") || "Member"}`,
      avatarName: `${p.firstName} ${p.lastName}`,
      avatarPath: p.avatarPath,
    });
  }
  for (const r of data.requests) {
    items.push({
      key: `req-${r.id}`,
      href: `/requests/${r.id}`,
      primary: r.title,
      secondary: `${REQUEST_TYPE_LABELS[r.type]} · ${r.owner.firstName} ${r.owner.lastName}`,
      avatarName: `${r.owner.firstName} ${r.owner.lastName}`,
      avatarPath: r.owner.avatarPath,
    });
  }
  for (const p of data.posts) {
    const caption = p.caption.trim() || "Shoot post";
    items.push({
      key: `post-${p.id}`,
      href: `/feed?q=${encodeURIComponent(data.query)}`,
      primary: caption.length > 60 ? `${caption.slice(0, 57)}…` : caption,
      secondary: `Post · ${p.author.firstName} ${p.author.lastName}`,
      avatarName: `${p.author.firstName} ${p.author.lastName}`,
      avatarPath: p.author.avatarPath,
    });
  }
  for (const g of data.gear) {
    items.push({
      key: `gear-${g.id}`,
      href: `/profile/${g.user.id}#gear`,
      primary: g.name,
      secondary: `Gear · ${g.user.firstName} ${g.user.lastName}${g.available ? "" : " · unavailable"}`,
      avatarName: `${g.user.firstName} ${g.user.lastName}`,
      avatarPath: g.user.avatarPath,
    });
  }
  return items;
}

type Props = {
  compact?: boolean;
  autoFocus?: boolean;
  onClose?: () => void;
  inputRef?: React.RefObject<HTMLInputElement | null>;
};

export function GlobalSearch({ compact, autoFocus, onClose, inputRef }: Props) {
  const router = useRouter();
  const listId = useId();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SearchResults | null>(null);
  const [activeIndex, setActiveIndex] = useState(-1);
  const localInputRef = useRef<HTMLInputElement | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flat = flattenResults(results);
  const hasQuery = query.trim().length > 0;
  const shortcutLabel =
    typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform)
      ? "⌘K"
      : "Ctrl K";

  const setInputRef = useCallback(
    (node: HTMLInputElement | null) => {
      localInputRef.current = node;
      if (inputRef) {
        (inputRef as React.MutableRefObject<HTMLInputElement | null>).current = node;
      }
    },
    [inputRef]
  );

  const runSearch = useCallback(async (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) {
      setResults(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}&scope=typeahead`);
      if (!res.ok) {
        setResults(null);
        return;
      }
      const data = (await res.json()) as SearchResults;
      setResults(data);
      setActiveIndex(-1);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!query.trim()) {
      setResults(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    debounceRef.current = setTimeout(() => {
      void runSearch(query);
    }, 220);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query, runSearch]);

  function goToSeeAll() {
    const q = query.trim();
    if (!q) return;
    setOpen(false);
    onClose?.();
    router.push(`/search?q=${encodeURIComponent(q)}`);
  }

  function activateItem(index: number) {
    const item = flat[index];
    if (!item) return;
    setOpen(false);
    onClose?.();
    router.push(item.href);
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
      setActiveIndex(-1);
      onClose?.();
      localInputRef.current?.blur();
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) setOpen(true);
      setActiveIndex((i) => {
        const max = flat.length; // include "see all" as last
        if (max === 0 && !hasQuery) return -1;
        const total = flat.length + (hasQuery ? 1 : 0);
        return total === 0 ? -1 : (i + 1) % total;
      });
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => {
        const total = flat.length + (hasQuery ? 1 : 0);
        if (total === 0) return -1;
        return i <= 0 ? total - 1 : i - 1;
      });
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      const total = flat.length + (hasQuery ? 1 : 0);
      if (activeIndex >= 0 && activeIndex < flat.length) {
        activateItem(activeIndex);
      } else if (activeIndex === flat.length || (activeIndex < 0 && hasQuery)) {
        goToSeeAll();
      } else if (total === 0 && hasQuery) {
        goToSeeAll();
      }
    }
  }

  const showDropdown = open && hasQuery;

  return (
    <ClickAwayListener
      onClickAway={() => {
        setOpen(false);
        setActiveIndex(-1);
      }}
    >
      <Box sx={{ position: "relative", width: "100%", minWidth: 0 }}>
        <TextField
          inputRef={setInputRef}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          autoFocus={autoFocus}
          placeholder="Search people, shoots, requests, gear"
          size="small"
          fullWidth
          aria-label="Global search"
          aria-autocomplete="list"
          aria-controls={showDropdown ? listId : undefined}
          aria-expanded={showDropdown}
          aria-activedescendant={
            activeIndex >= 0 && activeIndex < flat.length
              ? `${listId}-item-${activeIndex}`
              : activeIndex === flat.length
                ? `${listId}-see-all`
                : undefined
          }
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon sx={{ color: "text.secondary", fontSize: 20 }} />
              </InputAdornment>
            ),
            endAdornment: (
              <InputAdornment position="end">
                {loading ? (
                  <CircularProgress size={16} sx={{ mr: 0.5 }} />
                ) : !compact ? (
                  <Box
                    component="kbd"
                    sx={{
                      display: { xs: "none", md: "inline-flex" },
                      alignItems: "center",
                      px: 0.75,
                      py: 0.25,
                      borderRadius: 1,
                      border: "1px solid",
                      borderColor: "divider",
                      bgcolor: "background.paper",
                      color: "text.secondary",
                      fontSize: 11,
                      fontFamily: "inherit",
                      lineHeight: 1.2,
                      whiteSpace: "nowrap",
                    }}
                  >
                    {shortcutLabel}
                  </Box>
                ) : null}
              </InputAdornment>
            ),
            sx: {
              borderRadius: 999,
              bgcolor: "background.paper",
              boxShadow: "0 0 14px rgba(0,180,255,0.12)",
              "& fieldset": { borderColor: "rgba(0,180,255,0.22)" },
              "&:hover fieldset": { borderColor: "rgba(0,180,255,0.4)" },
              "&.Mui-focused fieldset": { borderColor: "primary.main" },
              "&.Mui-focused": {
                boxShadow: "0 0 18px rgba(0,180,255,0.28), 0 0 28px rgba(123,92,255,0.12)",
              },
            },
          }}
          sx={{
            "& .MuiInputBase-root": {
              minHeight: compact ? 40 : 42,
              fontSize: 14,
            },
          }}
        />

        {showDropdown && (
          <Paper
            elevation={8}
            sx={{
              position: "absolute",
              top: "calc(100% + 6px)",
              left: 0,
              right: 0,
              zIndex: 1400,
              maxHeight: 420,
              overflow: "auto",
              borderRadius: 2,
            }}
            role="listbox"
            id={listId}
          >
            {!loading && flat.length === 0 && (
              <Box px={2} py={1.5}>
                <Typography variant="body2" color="text.secondary">
                  No results for “{query.trim()}”
                </Typography>
              </Box>
            )}
            <List dense disablePadding>
              {flat.map((item, index) => (
                <ListItemButton
                  key={item.key}
                  id={`${listId}-item-${index}`}
                  selected={activeIndex === index}
                  component={Link}
                  href={item.href}
                  onClick={() => {
                    setOpen(false);
                    onClose?.();
                  }}
                  sx={{
                    minHeight: 48,
                    alignItems: "flex-start",
                    py: 1,
                    "&.Mui-selected": {
                      backgroundImage: "none",
                      bgcolor: "rgba(224,36,123,0.1)",
                      color: "text.primary",
                      "&:hover": {
                        backgroundImage: "none",
                        bgcolor: "rgba(224,36,123,0.16)",
                      },
                    },
                  }}
                >
                  {item.avatarName && (
                    <Box mr={1.25} mt={0.25}>
                      <UserAvatar
                        name={item.avatarName}
                        avatarPath={item.avatarPath}
                        size={32}
                      />
                    </Box>
                  )}
                  <ListItemText
                    primary={item.primary}
                    secondary={item.secondary}
                    primaryTypographyProps={{ fontWeight: 600, noWrap: true }}
                    secondaryTypographyProps={{ noWrap: true }}
                  />
                </ListItemButton>
              ))}
              {hasQuery && (
                <ListItemButton
                  id={`${listId}-see-all`}
                  selected={activeIndex === flat.length}
                  onClick={goToSeeAll}
                  sx={{
                    minHeight: 44,
                    borderTop: "1px solid",
                    borderColor: "divider",
                    "&.Mui-selected": {
                      backgroundImage: "none",
                      bgcolor: "rgba(224,36,123,0.1)",
                      color: "secondary.main",
                      "&:hover": {
                        backgroundImage: "none",
                        bgcolor: "rgba(224,36,123,0.16)",
                      },
                    },
                  }}
                >
                  <ListItemText
                    primary={`See all results for “${query.trim()}”`}
                    primaryTypographyProps={{ fontWeight: 600, color: "secondary.main" }}
                  />
                </ListItemButton>
              )}
            </List>
            {results && flat.length > 0 && (
              <Stack direction="row" spacing={1} px={2} pb={1.25} flexWrap="wrap" useFlexGap>
                <Typography variant="caption" color="text.secondary">
                  {results.people.length} people
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  ·
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {results.requests.length} requests
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  ·
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {results.posts.length} posts
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  ·
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {results.gear.length} gear
                </Typography>
              </Stack>
            )}
          </Paper>
        )}
      </Box>
    </ClickAwayListener>
  );
}

export function focusGlobalSearch(ref: React.RefObject<HTMLInputElement | null>) {
  ref.current?.focus();
  ref.current?.select();
}
