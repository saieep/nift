import { Box, Button, Stack, Typography } from "@mui/material";
import Link from "next/link";
import { getSessionUser } from "@/lib/session";
import { HomeFeed } from "@/components/HomeFeed";

export default async function HomePage() {
  const user = await getSessionUser();

  if (user) {
    return <HomeFeed currentUserId={user.id} />;
  }

  return (
    <Box
      sx={{
        minHeight: "70vh",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        gap: 2.5,
        py: 4,
      }}
    >
      <Stack direction="row" spacing={1.5} alignItems="center">
        <Box
          component="img"
          src="/brand/nift-crew-logo.svg"
          alt=""
          sx={{ width: 64, height: 64, borderRadius: 2.5 }}
        />
        <Typography variant="h2" component="h1" sx={{ letterSpacing: "-0.03em", maxWidth: 520 }}>
          NIFT Crew
        </Typography>
      </Stack>
      <Typography variant="h5" color="text.secondary" sx={{ maxWidth: 480, fontWeight: 400 }}>
        Coordinate campus shoots — find models, photographers, makeup, editors, and gear.
      </Typography>
      <Stack direction="row" spacing={2}>
        <Button component={Link} href="/register" variant="contained" size="large" sx={{ minHeight: 48 }}>
          Create account
        </Button>
        <Button component={Link} href="/login" variant="outlined" size="large" sx={{ minHeight: 48 }}>
          Log in
        </Button>
      </Stack>
      <Typography variant="body2" color="text.secondary">
        @nift.ac.in email required. Demo users are seeded for local testing.
      </Typography>
    </Box>
  );
}
