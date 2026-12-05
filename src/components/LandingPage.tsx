"use client";

import Link from "next/link";
import {
  Avatar,
  AvatarGroup,
  Box,
  Button,
  Chip,
  Stack,
  Typography,
} from "@mui/material";
import { brandColors } from "@/theme";

const ROLE_CHIPS = [
  "Models",
  "Photographers",
  "Makeup Artists",
  "Editors",
  "Equipment",
] as const;

const PHOTO_STRIP = [
  "/seed/portfolio/portfolio-01-leather-editorial.jpg",
  "/seed/portfolio/portfolio-07-suit-studio.jpg",
  "/seed/portfolio/portfolio-09-urban-street.jpg",
] as const;

const CREW_AVATARS = [
  "/seed/avatars/avatar-01-aria.jpg",
  "/seed/avatars/avatar-02-kabir.jpg",
  "/seed/avatars/avatar-03-meera.jpg",
  "/seed/avatars/avatar-04-dev.jpg",
  "/seed/avatars/avatar-05-ria.jpg",
  "/seed/avatars/avatar-06-isha.jpg",
] as const;

function ApertureBlade({
  size,
  top,
  left,
  right,
  bottom,
  rotate,
  opacity = 0.1,
  hideOnXs = false,
}: {
  size: { xs?: number; sm?: number; md?: number } | number;
  top?: string | number | Record<string, string | number>;
  left?: string | number | Record<string, string | number>;
  right?: string | number | Record<string, string | number>;
  bottom?: string | number | Record<string, string | number>;
  rotate?: number;
  opacity?: number | Record<string, number>;
  hideOnXs?: boolean;
}) {
  const sizeSx =
    typeof size === "number"
      ? { width: size, height: size }
      : {
          width: { xs: size.xs, sm: size.sm, md: size.md },
          height: { xs: size.xs, sm: size.sm, md: size.md },
        };

  return (
    <Box
      aria-hidden
      sx={{
        position: "absolute",
        top,
        left,
        right,
        bottom,
        ...sizeSx,
        display: hideOnXs ? { xs: "none", md: "block" } : "block",
        borderRadius: "50%",
        opacity,
        transform: rotate ? `rotate(${rotate}deg)` : undefined,
        background: `conic-gradient(
          from 20deg,
          transparent 0deg 18deg,
          rgba(42,35,88,0.55) 18deg 42deg,
          transparent 42deg 60deg,
          rgba(224,36,123,0.45) 60deg 84deg,
          transparent 84deg 102deg,
          rgba(255,107,53,0.4) 102deg 126deg,
          transparent 126deg 144deg,
          rgba(42,35,88,0.45) 144deg 168deg,
          transparent 168deg 186deg,
          rgba(224,36,123,0.35) 186deg 210deg,
          transparent 210deg 228deg,
          rgba(255,107,53,0.35) 228deg 252deg,
          transparent 252deg 270deg,
          rgba(42,35,88,0.4) 270deg 294deg,
          transparent 294deg 312deg,
          rgba(224,36,123,0.3) 312deg 336deg,
          transparent 336deg 360deg
        )`,
        maskImage: "radial-gradient(circle, transparent 28%, black 30%, black 72%, transparent 74%)",
        WebkitMaskImage:
          "radial-gradient(circle, transparent 28%, black 30%, black 72%, transparent 74%)",
        pointerEvents: "none",
        zIndex: 0,
      }}
    />
  );
}

export function LandingPage() {
  return (
    <Box
      sx={{
        position: "relative",
        overflow: "hidden",
        minHeight: "100vh",
        background: `radial-gradient(900px 520px at 50% 0%, rgba(224,36,123,0.05), transparent 55%),
          radial-gradient(700px 420px at 100% 100%, rgba(42,35,88,0.06), transparent 50%),
          linear-gradient(180deg, ${brandColors.lavenderBg} 0%, #EDE8F8 100%)`,
      }}
    >
      <ApertureBlade
        size={{ xs: 280, md: 420 }}
        top={{ xs: -100, md: -120 }}
        left={{ xs: -120, md: -140 }}
        rotate={-18}
        opacity={{ xs: 0.07, md: 0.11 }}
      />
      <ApertureBlade
        size={{ xs: 300, md: 460 }}
        bottom={{ xs: -130, md: -150 }}
        right={{ xs: -140, md: -160 }}
        rotate={28}
        opacity={{ xs: 0.06, md: 0.1 }}
      />
      <ApertureBlade
        size={200}
        top="40%"
        left="6%"
        rotate={12}
        opacity={0.06}
        hideOnXs
      />

      <Box
        sx={{
          position: "relative",
          zIndex: 1,
          maxWidth: 880,
          mx: "auto",
          px: { xs: 2.5, sm: 3 },
          py: { xs: 3.5, sm: 5, md: 6 },
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center",
          gap: { xs: 2, sm: 2.5 },
        }}
      >
        <Box
          component="img"
          src="/brand/nift-crew-logo.svg"
          alt="NIFT Crew"
          sx={{
            width: { xs: 88, sm: 108, md: 120 },
            height: { xs: 88, sm: 108, md: 120 },
            borderRadius: { xs: 3, sm: 3.5, md: 4 },
            boxShadow: "0 12px 40px rgba(26,22,53,0.16)",
            display: "block",
          }}
        />

        <Stack spacing={1.1} alignItems="center" sx={{ maxWidth: 560 }}>
          <Typography
            variant="h2"
            component="h1"
            sx={{
              fontWeight: 800,
              letterSpacing: "-0.035em",
              lineHeight: 1.1,
              fontSize: { xs: "1.85rem", sm: "2.35rem", md: "2.65rem" },
              color: "primary.main",
            }}
          >
            Plan the shoot. Find your crew.
          </Typography>
          <Typography
            variant="h6"
            component="p"
            sx={{
              fontWeight: 400,
              color: "text.secondary",
              fontSize: { xs: "1rem", sm: "1.1rem" },
              lineHeight: 1.5,
              maxWidth: 480,
            }}
          >
            Find models, photographers, makeup artists, editors and equipment within NIFT.
          </Typography>
        </Stack>

        <Stack
          direction="row"
          spacing={1.5}
          justifyContent="center"
          flexWrap="wrap"
          useFlexGap
          sx={{ width: "100%", maxWidth: 360 }}
        >
          <Button
            component={Link}
            href="/login"
            variant="outlined"
            size="large"
            sx={{
              minHeight: 48,
              minWidth: { xs: 140, sm: 148 },
              flex: { xs: "1 1 140px", sm: "0 0 auto" },
              borderColor: brandColors.indigo,
              color: brandColors.indigo,
              borderWidth: 1.5,
              "&:hover": { borderWidth: 1.5 },
            }}
          >
            Login
          </Button>
          <Button
            component={Link}
            href="/register"
            variant="contained"
            size="large"
            sx={{
              minHeight: 48,
              minWidth: { xs: 140, sm: 148 },
              flex: { xs: "1 1 140px", sm: "0 0 auto" },
            }}
          >
            Register
          </Button>
        </Stack>

        <Typography variant="body2" color="text.secondary">
          For NIFT students and faculty (@nift.ac.in)
        </Typography>

        <Stack
          direction="row"
          spacing={1}
          justifyContent="center"
          flexWrap="wrap"
          useFlexGap
          sx={{ maxWidth: 560 }}
        >
          {ROLE_CHIPS.map((label) => (
            <Chip
              key={label}
              label={label}
              variant="outlined"
              sx={{
                borderColor: "rgba(26,22,53,0.22)",
                color: "primary.main",
                bgcolor: "background.paper",
                fontWeight: 600,
                height: 36,
                px: 0.5,
              }}
            />
          ))}
        </Stack>

        <Box
          sx={{
            display: "flex",
            flexDirection: { xs: "column", sm: "row" },
            alignItems: "center",
            justifyContent: "center",
            gap: { xs: 2, sm: 2.5 },
            width: "100%",
            mt: { xs: 0.5, sm: 1 },
          }}
        >
          <Box
            sx={{
              display: "flex",
              justifyContent: "center",
              gap: 1.25,
              flexShrink: 0,
            }}
          >
            {PHOTO_STRIP.map((src) => (
              <Box
                key={src}
                sx={{
                  width: { xs: 100, sm: 118, md: 132 },
                  height: { xs: 132, sm: 156, md: 172 },
                  borderRadius: 2.5,
                  overflow: "hidden",
                  flexShrink: 0,
                  boxShadow: "0 8px 24px rgba(26,22,53,0.12)",
                  bgcolor: "transparent",
                }}
              >
                <Box
                  component="img"
                  src={src}
                  alt=""
                  sx={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    display: "block",
                  }}
                />
              </Box>
            ))}
          </Box>

          <Stack alignItems="center" spacing={0.75} sx={{ flexShrink: 0 }}>
            <AvatarGroup
              max={6}
              sx={{
                justifyContent: "center",
                "& .MuiAvatar-root": {
                  width: 40,
                  height: 40,
                  borderWidth: 2,
                  borderColor: brandColors.lavenderBg,
                },
              }}
            >
              {CREW_AVATARS.map((src, i) => (
                <Avatar key={src} src={src} alt={`Crew member ${i + 1}`} />
              ))}
            </AvatarGroup>
            <Typography
              variant="subtitle1"
              sx={{ fontWeight: 700, color: "primary.main", letterSpacing: "-0.01em" }}
            >
              Join the crew
            </Typography>
          </Stack>
        </Box>
      </Box>
    </Box>
  );
}
