"use client";

import { useRef, useState } from "react";
import { Box, Chip, Paper, Stack, Typography } from "@mui/material";
import { BrandLogo } from "@/components/BrandLogo";
import {
  ImageLightbox,
  lightboxTriggerProps,
  type LightboxImage,
} from "@/components/ImageLightbox";
import { UserAvatar } from "@/components/UserAvatar";
import { tokens } from "@/theme";

export type PublicPortfolioPayload = {
  displayName: string;
  department: string;
  semester: number;
  bio: string;
  roles: string[];
  avatarUrl: string | null;
  previewImageUrl: string | null;
  assets: {
    id: string;
    kind: "IMAGE" | "VIDEO";
    mimeType: string;
    url: string;
    mediaUrl: string;
  }[];
};

export function PublicPortfolioShare({
  portfolio,
}: {
  portfolio: PublicPortfolioPayload;
}) {
  const lightboxOpenerRef = useRef<HTMLElement | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const portfolioImages: LightboxImage[] = portfolio.assets
    .filter((a) => a.kind === "IMAGE")
    .map((a) => {
      const src = a.mediaUrl || a.url;
      return {
        id: a.id,
        src,
        thumbnailSrc: src,
        alt: `${portfolio.displayName} portfolio photo`,
      };
    });

  return (
    <Box
      sx={{
        minHeight: "100vh",
        bgcolor: "background.default",
        py: { xs: 2, md: 4 },
        px: 2,
      }}
    >
      <Box maxWidth={720} mx="auto">
        <Stack direction="row" alignItems="center" spacing={1.5} mb={2}>
          <BrandLogo href="/" size={36} />
          <Typography variant="body2" color="text.secondary">
            Shared portfolio · read-only
          </Typography>
        </Stack>

        <Paper sx={{ p: 2, mb: 2 }}>
          <Stack direction="row" spacing={1.5} alignItems="flex-start">
            <UserAvatar
              name={portfolio.displayName}
              avatarPath={portfolio.avatarUrl}
              size={64}
            />
            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Typography variant="h5">{portfolio.displayName}</Typography>
              <Typography color="text.secondary">
                {portfolio.department} · Sem {portfolio.semester}
              </Typography>
              <Stack direction="row" spacing={0.5} mt={1} flexWrap="wrap" useFlexGap>
                {portfolio.roles.map((role) => (
                  <Chip key={role} size="small" label={role} />
                ))}
              </Stack>
              {portfolio.bio && (
                <Typography variant="body2" mt={1.5} sx={{ whiteSpace: "pre-wrap" }}>
                  {portfolio.bio}
                </Typography>
              )}
            </Box>
          </Stack>
        </Paper>

        <Stack spacing={1.5}>
          {portfolio.assets.length === 0 && (
            <Paper sx={{ p: 2 }}>
              <Typography color="text.secondary">No portfolio media yet.</Typography>
            </Paper>
          )}
          {portfolio.assets.map((a) => {
            const src = a.mediaUrl || a.url;
            if (a.kind === "VIDEO") {
              return (
                <Paper key={a.id} sx={{ overflow: "hidden" }}>
                  <Box
                    sx={{
                      bgcolor: "background.default",
                      maxHeight: 520,
                    }}
                  >
                    <video
                      src={src}
                      controls
                      style={{ width: "100%", maxHeight: 520, display: "block" }}
                    />
                  </Box>
                </Paper>
              );
            }
            const imageIndex = portfolioImages.findIndex((img) => img.id === a.id);
            return (
              <Paper key={a.id} sx={{ overflow: "hidden" }}>
                <Box
                  {...lightboxTriggerProps({
                    label: `Open portfolio photo by ${portfolio.displayName}`,
                    onOpen: (el) => {
                      lightboxOpenerRef.current = el;
                      setLightboxIndex(imageIndex < 0 ? 0 : imageIndex);
                    },
                  })}
                  sx={{
                    bgcolor: "background.default",
                    maxHeight: 520,
                    cursor: "zoom-in",
                    "&:focus-visible": {
                      outline: `2px solid ${tokens.blue.soft}`,
                      outlineOffset: 2,
                    },
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={src}
                    alt={`${portfolio.displayName} portfolio photo`}
                    style={{
                      width: "100%",
                      maxHeight: 520,
                      objectFit: "cover",
                      display: "block",
                    }}
                  />
                </Box>
              </Paper>
            );
          })}
        </Stack>
      </Box>

      {lightboxIndex !== null && portfolioImages.length > 0 && (
        <ImageLightbox
          open
          images={portfolioImages}
          index={lightboxIndex}
          onIndexChange={setLightboxIndex}
          onClose={() => setLightboxIndex(null)}
          returnFocusRef={lightboxOpenerRef}
          author={{
            name: portfolio.displayName,
            avatarPath: portfolio.avatarUrl,
          }}
          caption={portfolio.bio || undefined}
        />
      )}
    </Box>
  );
}
