"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AppBar,
  Box,
  Button,
  Container,
  Stack,
  Toolbar,
  Typography,
} from "@mui/material";
import { signOut, useSession } from "next-auth/react";

const links = [
  { href: "/board", label: "Board" },
  { href: "/requests/new", label: "New request" },
  { href: "/chat", label: "Chat" },
  { href: "/profile", label: "Profile" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data } = useSession();
  const authed = Boolean(data?.user);

  return (
    <Box
      sx={{
        minHeight: "100vh",
        background:
          "radial-gradient(1200px 500px at 10% -10%, rgba(196,92,38,0.12), transparent), radial-gradient(900px 400px at 100% 0%, rgba(26,58,74,0.12), transparent), linear-gradient(180deg, #f7f3ec 0%, #ebe4d7 100%)",
      }}
    >
      <AppBar
        position="sticky"
        color="transparent"
        elevation={0}
        sx={{
          backdropFilter: "blur(10px)",
          borderBottom: "1px solid rgba(26,58,74,0.08)",
          backgroundColor: "rgba(247,243,236,0.85)",
        }}
      >
        <Toolbar sx={{ gap: 2, flexWrap: "wrap" }}>
          <Typography
            component={Link}
            href={authed ? "/board" : "/"}
            variant="h6"
            sx={{ color: "primary.main", textDecoration: "none", mr: 1 }}
          >
            NIFT
          </Typography>
          {authed &&
            links.map((l) => (
              <Button
                key={l.href}
                component={Link}
                href={l.href}
                color={pathname.startsWith(l.href) ? "secondary" : "primary"}
                size="small"
              >
                {l.label}
              </Button>
            ))}
          <Box sx={{ flexGrow: 1 }} />
          {authed ? (
            <Stack direction="row" spacing={1} alignItems="center">
              <Typography variant="body2" color="text.secondary">
                {data?.user.firstName} {data?.user.lastName}
              </Typography>
              <Button size="small" onClick={() => signOut({ callbackUrl: "/login" })}>
                Sign out
              </Button>
            </Stack>
          ) : (
            <Stack direction="row" spacing={1}>
              <Button component={Link} href="/login" size="small">
                Log in
              </Button>
              <Button component={Link} href="/register" variant="contained" size="small">
                Register
              </Button>
            </Stack>
          )}
        </Toolbar>
      </AppBar>
      <Container maxWidth="md" sx={{ py: 4 }}>
        {children}
      </Container>
    </Box>
  );
}
