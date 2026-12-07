"use client";

import { useEffect, useRef, useState } from "react";
import { Box, Link as MuiLink, Stack, Typography } from "@mui/material";
import {
  ImageLightbox,
  lightboxTriggerProps,
} from "@/components/ImageLightbox";
import { extractPortfolioShareToken } from "@/lib/share-links";
import { brandColors, tokens } from "@/theme";

type Preview = {
  displayName: string;
  department: string;
  bio: string;
  previewImageUrl: string | null;
  path: string;
};

function splitBody(body: string): { before: string; url: string | null; after: string; token: string | null } {
  const token = extractPortfolioShareToken(body);
  if (!token) {
    return { before: body, url: null, after: "", token: null };
  }

  const absMatch = body.match(new RegExp(`https?:\\/\\/[^\\s]*\\/p\\/${token}`, "i"));
  const relMatch = body.match(new RegExp(`(?:^|\\s)(\\/p\\/${token})(?=\\s|$)`));
  const matched = absMatch?.[0] || relMatch?.[1] || `/p/${token}`;
  const idx = body.indexOf(matched);
  if (idx < 0) {
    return { before: body, url: matched, after: "", token };
  }
  return {
    before: body.slice(0, idx),
    url: matched.trim(),
    after: body.slice(idx + matched.length),
    token,
  };
}

export function ChatMessageBody({
  body,
  mine,
}: {
  body: string;
  mine: boolean;
}) {
  const parts = splitBody(body);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [failed, setFailed] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const lightboxOpenerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!parts.token) {
      setPreview(null);
      setFailed(false);
      return;
    }
    let cancelled = false;
    setFailed(false);
    void (async () => {
      try {
        const res = await fetch(`/api/portfolio/share/${parts.token}`);
        if (!res.ok) {
          if (!cancelled) setFailed(true);
          return;
        }
        const data = await res.json();
        if (cancelled) return;
        setPreview({
          displayName: data.portfolio.displayName,
          department: data.portfolio.department,
          bio: data.portfolio.bio || "",
          previewImageUrl: data.portfolio.previewImageUrl,
          path: `/p/${parts.token}`,
        });
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [parts.token]);

  return (
    <Stack spacing={0.75}>
      <Typography variant="body2" sx={{ whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
        {parts.before}
        {parts.url && (
          <MuiLink
            href={parts.token ? `/p/${parts.token}` : parts.url}
            target="_blank"
            rel="noopener noreferrer"
            underline="always"
            sx={{ color: mine ? "text.primary" : "secondary.main", fontWeight: 600 }}
          >
            {parts.url}
          </MuiLink>
        )}
        {parts.after}
      </Typography>

      {preview && (
        <Box
          sx={{
            display: "block",
            color: "inherit",
            borderRadius: 2,
            overflow: "hidden",
            border: "1px solid",
            borderColor: mine ? brandColors.border.strong : "divider",
            bgcolor: mine ? "action.hover" : "background.paper",
            maxWidth: 280,
          }}
        >
          {preview.previewImageUrl && (
            <Box
              {...lightboxTriggerProps({
                label: `Open portfolio preview for ${preview.displayName}`,
                onOpen: (el) => {
                  lightboxOpenerRef.current = el;
                  setLightboxOpen(true);
                },
              })}
              sx={{
                cursor: "zoom-in",
                "&:focus-visible": {
                  outline: `2px solid ${tokens.blue.soft}`,
                  outlineOffset: 2,
                },
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={preview.previewImageUrl}
                alt={`${preview.displayName} portfolio preview`}
                style={{ width: "100%", height: 120, objectFit: "cover", display: "block" }}
              />
            </Box>
          )}
          <Box
            component="a"
            href={preview.path}
            target="_blank"
            rel="noopener noreferrer"
            sx={{
              display: "block",
              textDecoration: "none",
              color: "inherit",
              px: 1.25,
              py: 1,
            }}
          >
            <Typography variant="caption" sx={{ opacity: 0.8, display: "block" }}>
              Portfolio
            </Typography>
            <Typography variant="subtitle2" fontWeight={700} noWrap>
              {preview.displayName}
            </Typography>
            <Typography variant="caption" sx={{ opacity: 0.85 }} noWrap>
              {preview.department}
            </Typography>
            {preview.bio && (
              <Typography
                variant="caption"
                sx={{
                  display: "-webkit-box",
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: "vertical",
                  overflow: "hidden",
                  mt: 0.5,
                  opacity: 0.9,
                }}
              >
                {preview.bio}
              </Typography>
            )}
          </Box>
          <Box
            sx={{
              height: 3,
              backgroundImage: brandColors.gradient,
            }}
          />
        </Box>
      )}

      {failed && parts.token && (
        <Typography variant="caption" sx={{ opacity: 0.75 }}>
          Portfolio link unavailable or revoked
        </Typography>
      )}

      <ImageLightbox
        open={Boolean(lightboxOpen && preview?.previewImageUrl)}
        images={
          preview?.previewImageUrl
            ? [
                {
                  id: "chat-preview",
                  src: preview.previewImageUrl,
                  thumbnailSrc: preview.previewImageUrl,
                  alt: `${preview.displayName} portfolio preview`,
                },
              ]
            : []
        }
        index={0}
        onClose={() => setLightboxOpen(false)}
        returnFocusRef={lightboxOpenerRef}
        author={preview ? { name: preview.displayName } : null}
        caption={preview?.bio || undefined}
      />
    </Stack>
  );
}
