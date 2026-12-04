"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  FormControl,
  FormControlLabel,
  FormGroup,
  FormLabel,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { ALL_ROLES, ROLE_LABELS } from "@/lib/roles";
import type { Role } from "@prisma/client";

export default function RegisterPage() {
  const router = useRouter();
  const [roles, setRoles] = useState<Role[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function toggleRole(role: Role) {
    setRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]
    );
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    if (roles.length === 0) {
      setError("Select at least one role interest.");
      return;
    }
    setLoading(true);
    const form = new FormData(e.currentTarget);
    const payload = {
      email: String(form.get("email") || ""),
      password: String(form.get("password") || ""),
      firstName: String(form.get("firstName") || ""),
      lastName: String(form.get("lastName") || ""),
      department: String(form.get("department") || ""),
      semester: Number(form.get("semester") || 1),
      roles,
    };
    const res = await fetch("/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Registration failed");
      return;
    }
    router.push("/login");
  }

  return (
    <Box maxWidth={560} mx="auto">
      <Typography variant="h4" mb={1}>
        Join NIFT Crew
      </Typography>
      <Typography color="text.secondary" mb={3}>
        Name, department, semester, and role interests. Email must end with @nift.ac.in.
      </Typography>
      <Paper sx={{ p: 3 }}>
        <Stack component="form" spacing={2} onSubmit={onSubmit}>
          {error && <Alert severity="error">{error}</Alert>}
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
            <TextField name="firstName" label="First name" required fullWidth />
            <TextField name="lastName" label="Last name" required fullWidth />
          </Stack>
          <TextField name="email" label="Email (@nift.ac.in)" type="email" required fullWidth />
          <TextField
            name="password"
            label="Password (min 8)"
            type="password"
            required
            fullWidth
            inputProps={{ minLength: 8 }}
          />
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
            <TextField name="department" label="Department" required fullWidth />
            <TextField
              name="semester"
              label="Semester"
              type="number"
              required
              fullWidth
              inputProps={{ min: 1, max: 10 }}
              defaultValue={1}
            />
          </Stack>
          <FormControl component="fieldset">
            <FormLabel component="legend">Role interests</FormLabel>
            <FormGroup row>
              {ALL_ROLES.map((role) => (
                <FormControlLabel
                  key={role}
                  control={
                    <Checkbox
                      checked={roles.includes(role)}
                      onChange={() => toggleRole(role)}
                    />
                  }
                  label={ROLE_LABELS[role]}
                />
              ))}
            </FormGroup>
          </FormControl>
          <Button type="submit" variant="contained" disabled={loading}>
            {loading ? "Creating…" : "Create account"}
          </Button>
        </Stack>
      </Paper>
      <Typography mt={2} variant="body2">
        Already registered? <Link href="/login">Log in</Link>
      </Typography>
    </Box>
  );
}
