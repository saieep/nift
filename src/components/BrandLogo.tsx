"use client";

import { Box, Stack, Typography } from "@mui/material";
import Link from "next/link";

type Props = {
  href?: string;
  size?: number;
  showWordmark?: boolean;
  /** Hide the wordmark below the `sm` breakpoint to free header space. */
  compactWordmark?: boolean;
  invert?: boolean;
};

export function BrandLogo({
  href = "/feed",
  size = 36,
  showWordmark = true,
  compactWordmark = false,
  invert = false,
}: Props) {
  // Dark theme: wordmark is always primary text; `invert` kept for call-site compatibility.
  const wordColor = "text.primary";
  void invert;

  return (
    <Stack
      component={Link}
      href={href}
      direction="row"
      alignItems="center"
      spacing={1}
      sx={{ textDecoration: "none", color: "inherit", minWidth: 0 }}
    >
      <Box
        component="img"
        src="/brand/nift-crew-logo.svg"
        alt=""
        width={size}
        height={size}
        sx={{
          width: size,
          height: size,
          borderRadius: "22%",
          flexShrink: 0,
          display: "block",
        }}
      />
      {showWordmark && (
        <Typography
          variant="h6"
          noWrap
          sx={{
            color: wordColor,
            fontWeight: 700,
            letterSpacing: "-0.02em",
            fontSize: { xs: "1rem", sm: "1.15rem" },
            lineHeight: 1.1,
            ...(compactWordmark ? { display: { xs: "none", sm: "block" } } : {}),
          }}
        >
          NIFT Crew
        </Typography>
      )}
    </Stack>
  );
}
