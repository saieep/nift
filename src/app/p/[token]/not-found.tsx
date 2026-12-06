import Link from "next/link";
import { Box, Button, Paper, Typography } from "@mui/material";
import { BrandLogo } from "@/components/BrandLogo";

export default function ShareLinkNotFound() {
  return (
    <Box
      sx={{
        minHeight: "100vh",
        bgcolor: "background.default",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        px: 2,
      }}
    >
      <Paper sx={{ p: 3, maxWidth: 420, width: "100%" }}>
        <BrandLogo href="/" size={36} />
        <Typography variant="h5" mt={2} mb={1}>
          Share link unavailable
        </Typography>
        <Typography color="text.secondary" mb={2}>
          This portfolio link was revoked or does not exist.
        </Typography>
        <Button component={Link} href="/login" variant="contained" sx={{ minHeight: 44 }}>
          Log in to NIFT Crew
        </Button>
      </Paper>
    </Box>
  );
}
