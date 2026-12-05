"use client";

import { Box, Stack, Typography } from "@mui/material";
import Link from "next/link";

type Props = {
  href?: string;
  size?: number;
  showWordmark?: boolean;
  invert?: boolean;
};

export function BrandLogo({
  href = "/feed",
  size = 36,
  showWordmark = true,
  invert = false,
}: Props) {
  const wordColor = invert ? "#FFFFFF" : "primary.main";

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
          borderRadius: size * 0.22,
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
            fontSize: { xs: "1.05rem", sm: "1.15rem" },
            lineHeight: 1.1,
          }}
        >
          NIFT Crew
        </Typography>
      )}
    </Stack>
  );
}
