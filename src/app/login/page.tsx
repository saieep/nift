"use client";

import { FormEvent, Suspense, useMemo, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Alert,
  Box,
  Button,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

function safeCallbackUrl(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) {
    return "/feed";
  }
  if (raw === "/" || raw.startsWith("/login") || raw.startsWith("/register")) {
    return "/feed";
  }
  return raw;
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = useMemo(
    () => safeCallbackUrl(searchParams.get("callbackUrl")),
    [searchParams]
  );
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const form = new FormData(e.currentTarget);
    const res = await signIn("credentials", {
      email: String(form.get("email") || ""),
      password: String(form.get("password") || ""),
      redirect: false,
    });
    setLoading(false);
    if (res?.error) {
      setError("Invalid email or password. Use an @nift.ac.in account.");
      return;
    }
    router.push(callbackUrl);
    router.refresh();
  }

  return (
    <Box maxWidth={440} mx="auto">
      <Stack alignItems="center" spacing={1.25} mb={2.5}>
        <Box
          component="img"
          src="/brand/nift-crew-logo.svg"
          alt="NIFT Crew"
          sx={{ width: 72, height: 72, borderRadius: 2.5 }}
        />
        <Typography variant="h4" textAlign="center">
          Log in to NIFT Crew
        </Typography>
        <Typography color="text.secondary" textAlign="center">
          Campus accounts only (@nift.ac.in).
        </Typography>
      </Stack>
      <Paper sx={{ p: 3 }}>
        <Stack component="form" spacing={2} onSubmit={onSubmit}>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField name="email" label="Email" type="email" required fullWidth />
          <TextField name="password" label="Password" type="password" required fullWidth />
          <Button type="submit" variant="contained" disabled={loading}>
            {loading ? "Signing in…" : "Sign in"}
          </Button>
        </Stack>
      </Paper>
      <Typography mt={2} variant="body2" textAlign="center">
        No account? <Link href="/register">Register</Link>
      </Typography>
    </Box>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<Box maxWidth={440} mx="auto" />}>
      <LoginForm />
    </Suspense>
  );
}
