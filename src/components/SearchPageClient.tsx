"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { REQUEST_TYPE_LABELS, ROLE_LABELS } from "@/lib/roles";
import { UserAvatar } from "@/components/UserAvatar";
import type { SearchResults } from "@/components/header/GlobalSearch";

export function SearchPageClient() {
  const router = useRouter();
  const params = useSearchParams();
  const initialQ = params.get("q") || "";
  const [q, setQ] = useState(initialQ);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SearchResults | null>(null);

  useEffect(() => {
    setQ(initialQ);
  }, [initialQ]);

  useEffect(() => {
    const query = initialQ.trim();
    if (!query) {
      setResults(null);
      return;
    }
    let cancelled = false;
    async function run() {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(query)}&scope=page`
        );
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as SearchResults;
        if (!cancelled) setResults(data);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void run();
    return () => {
      cancelled = true;
    };
  }, [initialQ]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const next = q.trim();
    router.push(next ? `/search?q=${encodeURIComponent(next)}` : "/search");
  }

  const empty =
    results &&
    results.people.length === 0 &&
    results.requests.length === 0 &&
    results.posts.length === 0 &&
    results.gear.length === 0;

  return (
    <Stack spacing={1.5}>
      <Paper sx={{ p: 1.5 }}>
        <Typography variant="h5" mb={0.5}>
          Search
        </Typography>
        <Typography variant="body2" color="text.secondary" mb={1.5}>
          People, open requests, shoot posts, and gear across campus.
        </Typography>
        <Stack component="form" direction={{ xs: "column", sm: "row" }} spacing={1} onSubmit={submit}>
          <TextField
            size="small"
            fullWidth
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search people, shoots, requests, gear"
            aria-label="Search query"
          />
          <Button type="submit" variant="contained" sx={{ minHeight: 40, whiteSpace: "nowrap" }}>
            Search
          </Button>
          {initialQ && (
            <Button
              component={Link}
              href={`/feed?q=${encodeURIComponent(initialQ)}`}
              variant="outlined"
              sx={{ minHeight: 40, whiteSpace: "nowrap" }}
            >
              Open in feed
            </Button>
          )}
        </Stack>
      </Paper>

      {loading && (
        <Paper sx={{ p: 3, display: "flex", justifyContent: "center" }}>
          <CircularProgress size={28} />
        </Paper>
      )}

      {!loading && !initialQ && (
        <Paper sx={{ p: 2 }}>
          <Typography color="text.secondary">
            Type a name, department, role, request title, or gear item.
          </Typography>
        </Paper>
      )}

      {!loading && empty && (
        <Paper sx={{ p: 2 }}>
          <Typography color="text.secondary">
            No results for “{initialQ}”.
          </Typography>
        </Paper>
      )}

      {!loading && results && results.people.length > 0 && (
        <Section title="People">
          {results.people.map((p) => {
            const name = `${p.firstName} ${p.lastName}`;
            return (
              <ResultRow
                key={p.id}
                href={`/profile/${p.id}`}
                avatarName={name}
                avatarPath={p.avatarPath}
                title={name}
                subtitle={`${p.department} · Sem ${p.semester}`}
                chips={p.roles.map((r) => ROLE_LABELS[r.role])}
              />
            );
          })}
        </Section>
      )}

      {!loading && results && results.requests.length > 0 && (
        <Section title="Requests">
          {results.requests.map((r) => (
            <ResultRow
              key={r.id}
              href={`/requests/${r.id}`}
              avatarName={`${r.owner.firstName} ${r.owner.lastName}`}
              avatarPath={r.owner.avatarPath}
              title={r.title}
              subtitle={`${REQUEST_TYPE_LABELS[r.type]} · ${r.owner.firstName} ${r.owner.lastName}`}
            />
          ))}
        </Section>
      )}

      {!loading && results && results.posts.length > 0 && (
        <Section title="Shoot posts">
          {results.posts.map((p) => (
            <ResultRow
              key={p.id}
              href={`/feed?q=${encodeURIComponent(initialQ)}`}
              avatarName={`${p.author.firstName} ${p.author.lastName}`}
              avatarPath={p.author.avatarPath}
              title={p.caption.trim() || "Shoot post"}
              subtitle={`${p.author.firstName} ${p.author.lastName}`}
            />
          ))}
        </Section>
      )}

      {!loading && results && results.gear.length > 0 && (
        <Section title="Gear">
          {results.gear.map((g) => (
            <ResultRow
              key={g.id}
              href={`/profile/${g.user.id}#gear`}
              avatarName={`${g.user.firstName} ${g.user.lastName}`}
              avatarPath={g.user.avatarPath}
              title={g.name}
              subtitle={`${g.user.firstName} ${g.user.lastName} · ${g.user.department}${
                g.available ? "" : " · unavailable"
              }`}
            />
          ))}
        </Section>
      )}
    </Stack>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Paper sx={{ p: 1.5 }}>
      <Typography fontWeight={700} mb={1}>
        {title}
      </Typography>
      <Stack spacing={1}>{children}</Stack>
    </Paper>
  );
}

function ResultRow({
  href,
  avatarName,
  avatarPath,
  title,
  subtitle,
  chips,
}: {
  href: string;
  avatarName: string;
  avatarPath?: string | null;
  title: string;
  subtitle: string;
  chips?: string[];
}) {
  return (
    <Stack
      component={Link}
      href={href}
      direction="row"
      spacing={1.25}
      alignItems="flex-start"
      sx={{
        textDecoration: "none",
        color: "inherit",
        p: 1,
        borderRadius: 2,
        "&:hover": {
          bgcolor: "action.hover",
          borderColor: "primary.main",
          boxShadow: "0 0 16px rgba(0,180,255,0.2)",
        },
      }}
    >
      <UserAvatar name={avatarName} avatarPath={avatarPath} size={40} />
      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Typography fontWeight={700} noWrap>
          {title}
        </Typography>
        <Typography variant="body2" color="text.secondary" noWrap>
          {subtitle}
        </Typography>
        {chips && chips.length > 0 && (
          <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap mt={0.75}>
            {chips.map((c) => (
              <Chip key={c} size="small" label={c} />
            ))}
          </Stack>
        )}
      </Box>
    </Stack>
  );
}
