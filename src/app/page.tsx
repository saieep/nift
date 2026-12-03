import { redirect } from "next/navigation";
import { Box, Button, Stack, Typography } from "@mui/material";
import Link from "next/link";
import { getSessionUser } from "@/lib/session";

export default async function HomePage() {
  const user = await getSessionUser();
  if (user) redirect("/board");

  return (
    <Box
      sx={{
        minHeight: "70vh",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        gap: 3,
      }}
    >
      <Typography variant="h2" component="h1" sx={{ letterSpacing: "-0.02em", maxWidth: 520 }}>
        NIFT
      </Typography>
      <Typography variant="h5" color="text.secondary" sx={{ maxWidth: 480, fontWeight: 400 }}>
        Coordinate campus shoots — find models, photographers, makeup, editors, and gear.
      </Typography>
      <Stack direction="row" spacing={2}>
        <Button component={Link} href="/register" variant="contained" size="large">
          Create account
        </Button>
        <Button component={Link} href="/login" variant="outlined" size="large">
          Log in
        </Button>
      </Stack>
      <Typography variant="body2" color="text.secondary">
        @nift.ac.in email required. Demo users are seeded for local testing.
      </Typography>
    </Box>
  );
}
