"use client";

import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  FormControl,
  FormControlLabel,
  FormGroup,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { ALL_REQUEST_TYPES, REQUEST_TYPE_LABELS } from "@/lib/roles";
import { MODEL_GENDER_OPTIONS } from "@/lib/gender";
import type { RequestType } from "@prisma/client";

const EQUIPMENT_CHECKS = [
  "tripod",
  "gimbal",
  "reflector",
  "RGB lights",
  "lenses",
  "card size",
];

export default function NewRequestPage() {
  const router = useRouter();
  const [type, setType] = useState<RequestType>("MODEL");
  const [gender, setGender] = useState("");
  const [equipment, setEquipment] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const fields = useMemo(() => type, [type]);

  function toggleEq(item: string) {
    setEquipment((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const form = new FormData(e.currentTarget);
    const title = String(form.get("title") || "");
    let requirements: Record<string, unknown> = {};

    if (type === "MODEL") {
      if (!gender) {
        setError("Gender is required for model requests");
        setLoading(false);
        return;
      }
      requirements = {
        gender,
        size: form.get("size"),
        height: form.get("height"),
        features: form.get("features"),
        experience: form.get("experience"),
      };
    } else if (type === "PHOTOGRAPHER") {
      requirements = {
        experience: form.get("experience"),
        cameraModel: form.get("cameraModel"),
        equipment,
        style: form.get("style"),
        portfolioNote: form.get("portfolioNote"),
      };
    } else if (type === "MAKEUP") {
      requirements = {
        experience: form.get("experience"),
        brand: form.get("brand"),
        strongPoints: form.get("strongPoints"),
        style: form.get("style"),
        productList: form.get("productList"),
      };
    } else if (type === "EDITOR") {
      requirements = {
        media: form.get("media"),
        experience: form.get("experience"),
        softwares: form.get("softwares"),
        portfolioNote: form.get("portfolioNote"),
      };
    } else {
      requirements = {
        needed: form.get("needed"),
        dates: form.get("dates"),
        notes: form.get("notes"),
      };
    }

    const res = await fetch("/api/requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, title, requirements }),
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Could not create request");
      return;
    }
    const data = await res.json();
    router.push(`/requests/${data.request.id}`);
  }

  return (
    <Box maxWidth={640} mx="auto">
      <Typography variant="h4" mb={1}>
        Make a request
      </Typography>
      <Typography color="text.secondary" mb={3}>
        Any role can publish. Pick a type and fill the type-specific requirements.
      </Typography>
      <Paper sx={{ p: 3 }}>
        <Stack component="form" spacing={2} onSubmit={onSubmit}>
          {error && <Alert severity="error">{error}</Alert>}
          <FormControl fullWidth>
            <InputLabel id="type-label">Type</InputLabel>
            <Select
              labelId="type-label"
              label="Type"
              value={type}
              onChange={(e) => setType(e.target.value as RequestType)}
            >
              {ALL_REQUEST_TYPES.map((t) => (
                <MenuItem key={t} value={t}>
                  {REQUEST_TYPE_LABELS[t]}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <TextField name="title" label="Title" required fullWidth />

          {fields === "MODEL" && (
            <>
              <FormControl fullWidth required>
                <InputLabel id="gender-label">Gender</InputLabel>
                <Select
                  labelId="gender-label"
                  label="Gender"
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  required
                >
                  {MODEL_GENDER_OPTIONS.map((g) => (
                    <MenuItem key={g} value={g}>
                      {g}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <TextField name="size" label="Size (A–D)" required fullWidth />
              <TextField name="height" label="Height" required fullWidth />
              <TextField name="features" label="Features / aesthetics" required fullWidth multiline />
              <TextField name="experience" label="Experience" required fullWidth />
            </>
          )}

          {fields === "PHOTOGRAPHER" && (
            <>
              <TextField name="experience" label="Experience" required fullWidth />
              <TextField name="cameraModel" label="Camera model" required fullWidth />
              <FormGroup>
                <Typography variant="subtitle2">Equipment checklist</Typography>
                {EQUIPMENT_CHECKS.map((item) => (
                  <FormControlLabel
                    key={item}
                    control={
                      <Checkbox
                        checked={equipment.includes(item)}
                        onChange={() => toggleEq(item)}
                      />
                    }
                    label={item}
                  />
                ))}
              </FormGroup>
              <TextField name="style" label="Style (editorial/street)" required fullWidth />
              <TextField name="portfolioNote" label="Portfolio note / link" fullWidth />
            </>
          )}

          {fields === "MAKEUP" && (
            <>
              <TextField name="experience" label="Experience" required fullWidth />
              <TextField name="brand" label="Brand" required fullWidth />
              <TextField name="strongPoints" label="Strong points" required fullWidth />
              <TextField name="style" label="Style" required fullWidth />
              <TextField name="productList" label="Product list" required fullWidth multiline />
            </>
          )}

          {fields === "EDITOR" && (
            <>
              <TextField name="media" label="Photo / video" required fullWidth />
              <TextField name="experience" label="Experience" required fullWidth />
              <TextField name="softwares" label="Softwares" required fullWidth />
              <TextField name="portfolioNote" label="Portfolio note / link" fullWidth />
            </>
          )}

          {fields === "EQUIPMENT" && (
            <>
              <TextField name="needed" label="What is needed" required fullWidth multiline />
              <TextField name="dates" label="Dates" required fullWidth />
              <TextField name="notes" label="Notes" fullWidth multiline />
            </>
          )}

          <Button type="submit" variant="contained" disabled={loading}>
            {loading ? "Publishing…" : "Publish request"}
          </Button>
        </Stack>
      </Paper>
    </Box>
  );
}
