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
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  ClickAwayListener,
  FormControl,
  InputAdornment,
  InputLabel,
  List,
  ListItemButton,
  ListItemText,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import TuneIcon from "@mui/icons-material/Tune";
import { buildCampusFeedHref, buildSearchHref } from "@/lib/feed-sort";
import { ALL_ROLES, REQUEST_TYPE_LABELS, ROLE_LABELS } from "@/lib/roles";
import { UserAvatar } from "@/components/UserAvatar";
import { brandColors, tokens } from "@/theme";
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

function flattenResults(data: SearchResults | null, filters: { q: string; role: string; department: string }): FlatItem[] {
  if (!data) return [];
  const items: FlatItem[] = [];
  const feedHref = buildCampusFeedHref(filters);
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
      href: feedHref,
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
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const listId = useId();
  const urlQ = searchParams.get("q") || "";
  const urlRole = searchParams.get("role") || "";
  const urlDepartment = searchParams.get("department") || "";

  const [query, setQuery] = useState(urlQ);
  const [role, setRole] = useState(urlRole);
  const [department, setDepartment] = useState(urlDepartment);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SearchResults | null>(null);
  const [activeIndex, setActiveIndex] = useState(-1);
  const localInputRef = useRef<HTMLInputElement | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Ignore ClickAway while the Role menu is open (portaled menus receive the
  // mouse-up outside the listener child and would otherwise close the panel).
  const roleMenuOpenRef = useRef(false);

  const filters = {
    q: query.trim(),
    role: role.trim(),
    department: department.trim(),
  };
  const flat = flattenResults(results, filters);
  const hasQuery = query.trim().length > 0;
  const hasCampusFilters = Boolean(filters.role || filters.department);
  const hasAnyFilter = Boolean(filters.q || filters.role || filters.department);
  const shortcutLabel =
    typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform)
      ? "⌘K"
      : "Ctrl K";

  useEffect(() => {
    setQuery(urlQ);
    setRole(urlRole);
    setDepartment(urlDepartment);
  }, [urlQ, urlRole, urlDepartment]);

  const setInputRef = useCallback(
    (node: HTMLInputElement | null) => {
      localInputRef.current = node;
      if (inputRef) {
        (inputRef as React.MutableRefObject<HTMLInputElement | null>).current = node;
      }
    },
    [inputRef]
  );

  const runSearch = useCallback(async (q: string, nextRole: string, nextDepartment: string) => {
    const trimmed = q.trim();
    if (!trimmed && !nextRole.trim() && !nextDepartment.trim()) {
      setResults(null);
      setLoading(false);
      return;
    }
    // Typeahead still needs a text query; role/dept alone apply via feed.
    if (!trimmed) {
      setResults(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const params = new URLSearchParams({ q: trimmed, scope: "typeahead" });
      if (nextRole.trim()) params.set("role", nextRole.trim());
      if (nextDepartment.trim()) params.set("department", nextDepartment.trim());
      const res = await fetch(`/api/search?${params.toString()}`);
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
      void runSearch(query, role, department);
    }, 220);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query, role, department, runSearch]);

  function closePanel() {
    setOpen(false);
    setFiltersOpen(false);
    setActiveIndex(-1);
    onClose?.();
  }

  function applyToFeed() {
    closePanel();
    router.push(buildCampusFeedHref(filters));
  }

  function goToSeeAll() {
    if (!hasQuery && !hasCampusFilters) return;
    closePanel();
    if (hasQuery) {
      router.push(buildSearchHref(filters));
    } else {
      router.push(buildCampusFeedHref(filters));
    }
  }

  function clearCampusFilters() {
    setRole("");
    setDepartment("");
    if (pathname === "/feed" || pathname === "/search") {
      router.push(
        pathname === "/feed"
          ? buildCampusFeedHref({ q: query })
          : buildSearchHref({ q: query })
      );
    }
  }

  function activateItem(index: number) {
    const item = flat[index];
    if (!item) return;
    closePanel();
    router.push(item.href);
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Escape") {
      e.preventDefault();
      closePanel();
      localInputRef.current?.blur();
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) setOpen(true);
      setActiveIndex((i) => {
        const total = flat.length + (query.trim() ? 1 : 0);
        if (total === 0) return -1;
        return (i + 1) % total;
      });
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => {
        const total = flat.length + (query.trim() ? 1 : 0);
        if (total === 0) return -1;
        return i <= 0 ? total - 1 : i - 1;
      });
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      if (activeIndex >= 0 && activeIndex < flat.length) {
        activateItem(activeIndex);
      } else if (query.trim()) {
        goToSeeAll();
      } else if (role.trim() || department.trim()) {
        applyToFeed();
      }
    }
  }

  const showDropdown = open;
  const filterCount = [role, department].filter(Boolean).length;
  // Footer row is only for text search "see all" — avoid duplicating Apply to feed.
  const showSeeAll = hasQuery;

  function isInsideMuiPortal(target: EventTarget | null) {
    if (!(target instanceof Element)) return false;
    return Boolean(
      target.closest(
        [
          ".MuiModal-root",
          ".MuiPopover-root",
          ".MuiMenu-root",
          ".MuiBackdrop-root",
          ".MuiAutocomplete-popper",
        ].join(", ")
      )
    );
  }

  return (
    <ClickAwayListener
      onClickAway={(event) => {
        if (roleMenuOpenRef.current) return;
        if (isInsideMuiPortal(event.target)) return;
        // composedPath covers cases where target is detached / backdrop.
        const path =
          typeof event.composedPath === "function" ? event.composedPath() : [];
        if (
          path.some(
            (node) =>
              node instanceof Element &&
              (node.classList?.contains("MuiModal-root") ||
                node.classList?.contains("MuiPopover-root") ||
                node.classList?.contains("MuiMenu-root") ||
                node.classList?.contains("MuiBackdrop-root"))
          )
        ) {
          return;
        }
        setOpen(false);
        setFiltersOpen(false);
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
              : activeIndex === flat.length && showSeeAll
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
                ) : (
                  <Stack direction="row" spacing={0.5} alignItems="center">
                    {filterCount > 0 && (
                      <Chip
                        size="small"
                        label={String(filterCount)}
                        variant="outlined"
                        sx={{
                          height: 22,
                          minWidth: 22,
                          color: "text.primary",
                          borderColor: tokens.border.strong,
                          bgcolor: "background.default",
                          "& .MuiChip-label": {
                            px: 0.75,
                            fontWeight: 700,
                            color: "primary.main",
                          },
                        }}
                      />
                    )}
                    <Button
                      size="small"
                      onMouseDown={(e) => {
                        // Keep dropdown open when toggling filters from the search field.
                        e.preventDefault();
                      }}
                      onClick={() => {
                        setOpen(true);
                        setFiltersOpen((v) => !v);
                      }}
                      startIcon={<TuneIcon sx={{ fontSize: 16 }} />}
                      aria-label="Campus feed filters"
                      aria-expanded={filtersOpen}
                      sx={{
                        minHeight: 28,
                        minWidth: compact ? 36 : undefined,
                        px: compact ? 0.75 : 1,
                        color: filterCount > 0 ? "secondary.main" : "text.secondary",
                        fontSize: 12,
                      }}
                    >
                      {compact ? "" : "Filter"}
                    </Button>
                    {!compact && (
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
                    )}
                  </Stack>
                )}
              </InputAdornment>
            ),
            sx: {
              borderRadius: 999,
              bgcolor: "background.paper",
              boxShadow: brandColors.glowSoft,
              "& fieldset": { borderColor: tokens.border.strong },
              "&:hover fieldset": { borderColor: "primary.main" },
              "&.Mui-focused fieldset": { borderColor: "primary.main" },
              "&.Mui-focused": {
                boxShadow: brandColors.glowStrong,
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
              maxHeight: 480,
              overflow: "auto",
              borderRadius: 2,
            }}
            id={listId}
          >
            {(filtersOpen || hasCampusFilters || !hasQuery) && (
              <Box
                px={1.5}
                py={1.25}
                sx={{ borderBottom: "1px solid", borderColor: "divider" }}
                onMouseDown={() => {
                  // Keep the panel open when focusing Department/Role (search input blurs).
                  setOpen(true);
                  setFiltersOpen(true);
                }}
              >
                <Typography variant="caption" color="text.secondary" fontWeight={700} display="block" mb={1}>
                  Campus feed filters
                </Typography>
                <Stack spacing={1}>
                  <TextField
                    size="small"
                    label="Department"
                    value={department}
                    onChange={(e) => {
                      setDepartment(e.target.value);
                      setOpen(true);
                      setFiltersOpen(true);
                    }}
                    onFocus={() => {
                      setOpen(true);
                      setFiltersOpen(true);
                    }}
                    fullWidth
                    placeholder="e.g. Fashion Design"
                    inputProps={{ "aria-label": "Filter by department" }}
                  />
                  <FormControl size="small" fullWidth>
                    <InputLabel id={`${listId}-role`}>Role</InputLabel>
                    <Select
                      labelId={`${listId}-role`}
                      label="Role"
                      value={role}
                      onChange={(e) => {
                        setRole(e.target.value);
                        setOpen(true);
                        setFiltersOpen(true);
                      }}
                      onOpen={() => {
                        roleMenuOpenRef.current = true;
                        setOpen(true);
                        setFiltersOpen(true);
                      }}
                      onClose={() => {
                        roleMenuOpenRef.current = false;
                      }}
                      MenuProps={{
                        // Keep the menu in-tree so mouse-up on options does not
                        // count as click-away. listbox role lives on results List
                        // only, so Role options stay outside that listbox.
                        disablePortal: true,
                        PaperProps: {
                          sx: { maxHeight: 280 },
                        },
                      }}
                    >
                      <MenuItem value="">All roles</MenuItem>
                      {ALL_ROLES.map((r) => (
                        <MenuItem key={r} value={r}>
                          {ROLE_LABELS[r]}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                  <Stack direction="row" spacing={1}>
                    <Button
                      variant="contained"
                      size="small"
                      onClick={applyToFeed}
                      disabled={!hasAnyFilter}
                      sx={{ minHeight: 36, flex: 1 }}
                    >
                      Apply to feed
                    </Button>
                    {(hasCampusFilters || hasQuery) && (
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={() => {
                          setQuery("");
                          clearCampusFilters();
                          if (pathname === "/feed") {
                            closePanel();
                            router.push("/feed");
                          }
                        }}
                        sx={{ minHeight: 36 }}
                      >
                        Clear
                      </Button>
                    )}
                  </Stack>
                </Stack>
              </Box>
            )}

            {!loading && hasQuery && flat.length === 0 && (
              <Box px={2} py={1.5}>
                <Typography variant="body2" color="text.secondary">
                  No results for “{query.trim()}”
                </Typography>
              </Box>
            )}
            <List dense disablePadding role="listbox" aria-label="Search results">
              {flat.map((item, index) => (
                <ListItemButton
                  key={item.key}
                  id={`${listId}-item-${index}`}
                  selected={activeIndex === index}
                  component={Link}
                  href={item.href}
                  onClick={closePanel}
                  sx={{
                    minHeight: 48,
                    alignItems: "flex-start",
                    py: 1,
                    "&.Mui-selected": {
                      backgroundImage: "none",
                      bgcolor: "action.selected",
                      color: "text.primary",
                      "&:hover": {
                        backgroundImage: "none",
                        bgcolor: "action.hover",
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
              {showSeeAll && (
                <ListItemButton
                  id={`${listId}-see-all`}
                  selected={activeIndex === flat.length}
                  onClick={() => goToSeeAll()}
                  sx={{
                    minHeight: 44,
                    borderTop: "1px solid",
                    borderColor: "divider",
                    "&.Mui-selected": {
                      backgroundImage: "none",
                      bgcolor: "action.selected",
                      color: "secondary.main",
                      "&:hover": {
                        backgroundImage: "none",
                        bgcolor: "action.hover",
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
