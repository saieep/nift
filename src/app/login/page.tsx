"use client";

import { FormEvent, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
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

export default function LoginPage() {
  const router = useRouter();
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
    router.push("/board");
    router.refresh();
  }

  return (
    <Box maxWidth={440} mx="auto">
      <Typography variant="h4" mb={1}>
        Log in
      </Typography>
      <Typography color="text.secondary" mb={3}>
        NIFT campus accounts only (@nift.ac.in).
      </Typography>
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
      <Typography mt={2} variant="body2">
        No account? <Link href="/register">Register</Link>
      </Typography>
    </Box>
  );
}
