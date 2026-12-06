"use client";

import { useId } from "react";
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
import { alpha } from "@mui/material/styles";
import { brandColors, tokens } from "@/theme";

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

/** Neon aperture blade outline — matches mockup line-art glow */
function ApertureBlade({
  size,
  top,
  left,
  right,
  bottom,
  rotate,
  opacity = 0.22,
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
  const uid = useId().replace(/:/g, "");
  const gradId = `apStroke-${uid}`;
  const sizeSx =
    typeof size === "number"
      ? { width: size, height: size }
      : {
          width: { xs: size.xs, sm: size.sm, md: size.md },
          height: { xs: size.xs, sm: size.sm, md: size.md },
        };

  // Blade wedges as stroke outlines (camera aperture)
  const blades = [0, 45, 90, 135, 180, 225, 270, 315];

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
        opacity,
        transform: rotate ? `rotate(${rotate}deg)` : undefined,
        pointerEvents: "none",
        zIndex: 0,
        filter: `drop-shadow(0 0 22px ${alpha(tokens.blue.soft, 0.65)}) drop-shadow(0 0 44px ${alpha(tokens.purple.main, 0.3)})`,
      }}
    >
      <Box
        component="svg"
        viewBox="0 0 200 200"
        sx={{ width: "100%", height: "100%", display: "block" }}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={tokens.blue.deep} />
            <stop offset="45%" stopColor={tokens.blue.soft} />
            <stop offset="100%" stopColor={tokens.purple.main} />
          </linearGradient>
        </defs>
        {blades.map((deg) => (
          <path
            key={deg}
            // Curved iris blade silhouette
            d="M100 100 L118 28 Q145 38 152 62 Z"
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth="2.25"
            strokeLinejoin="round"
            transform={`rotate(${deg} 100 100)`}
            opacity={0.95}
          />
        ))}
        <circle
          cx="100"
          cy="100"
          r="78"
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth="2"
          opacity={0.55}
        />
        <circle
          cx="100"
          cy="100"
          r="28"
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth="2"
          opacity={0.7}
        />
      </Box>
    </Box>
  );
}

export function LandingPage() {
  return (
    <Box
      sx={{
        position: "relative",
        overflow: "hidden",
        minHeight: "100vh",
        background: tokens.surface.base,
      }}
    >
      <ApertureBlade
        size={{ xs: 300, md: 460 }}
        top={{ xs: -110, md: -140 }}
        left={{ xs: -130, md: -160 }}
        rotate={-12}
        opacity={{ xs: 0.4, md: 0.55 }}
      />
      <ApertureBlade
        size={{ xs: 320, md: 500 }}
        bottom={{ xs: -140, md: -170 }}
        right={{ xs: -150, md: -180 }}
        rotate={22}
        opacity={{ xs: 0.35, md: 0.5 }}
      />

      <Box
        sx={{
          position: "relative",
          zIndex: 1,
          maxWidth: 920,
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
            borderRadius: "22%",
            boxShadow: brandColors.glowSoft,
            display: "block",
          }}
        />

        <Stack spacing={1.1} alignItems="center" sx={{ maxWidth: 640 }}>
          <Typography
            variant="h2"
            component="h1"
            sx={{
              fontWeight: 800,
              letterSpacing: "-0.035em",
              lineHeight: 1.12,
              fontSize: { xs: "1.85rem", sm: "2.45rem", md: "2.75rem" },
              color: "text.primary",
              whiteSpace: { sm: "nowrap" },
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
              maxWidth: 500,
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
              border: "1px solid transparent",
              background: `linear-gradient(${tokens.surface.base}, ${tokens.surface.base}) padding-box, ${brandColors.gradientBorder} border-box`,
              color: tokens.purple.soft,
              boxShadow: `0 0 14px ${alpha(tokens.blue.soft, 0.2)}`,
              "&:hover": {
                border: "1px solid transparent",
                background: `linear-gradient(${tokens.surface.raised}, ${tokens.surface.raised}) padding-box, ${brandColors.gradientBorder} border-box`,
                color: tokens.text.primary,
                boxShadow: brandColors.glowSoft,
              },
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
                borderColor: alpha(tokens.blue.mid, 0.65),
                color: tokens.text.primary,
                bgcolor: tokens.surface.base,
                fontWeight: 600,
                height: 36,
                px: 0.5,
                boxShadow: `0 0 12px ${alpha(tokens.blue.soft, 0.28)}`,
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
                  borderRadius: 2,
                  overflow: "hidden",
                  flexShrink: 0,
                  border: `1px solid ${alpha(tokens.blue.deep, 0.55)}`,
                  boxShadow: `0 0 14px ${alpha(tokens.blue.soft, 0.2)}`,
                  bgcolor: tokens.surface.elevated,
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
                  borderColor: alpha(tokens.purple.main, 0.75),
                  boxShadow: `0 0 10px ${alpha(tokens.blue.soft, 0.35)}`,
                },
              }}
            >
              {CREW_AVATARS.map((src, i) => (
                <Avatar key={src} src={src} alt={`Crew member ${i + 1}`} />
              ))}
            </AvatarGroup>
            <Typography
              variant="subtitle1"
              sx={{ fontWeight: 700, color: "text.primary", letterSpacing: "-0.01em" }}
            >
              Join the crew
            </Typography>
          </Stack>
        </Box>
      </Box>
    </Box>
  );
}
