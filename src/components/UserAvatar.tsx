"use client";

import { Avatar } from "@mui/material";
import { mediaUrl } from "@/lib/media";

type Props = {
  name?: string;
  avatarPath?: string | null;
  size?: number;
  sx?: object;
};

export function UserAvatar({ name = "", avatarPath, size = 40, sx }: Props) {
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

  const src = mediaUrl(avatarPath);

  return (
    <Avatar
      src={src}
      alt={name}
      imgProps={{
        onError: (e) => {
          (e.currentTarget as HTMLImageElement).style.display = "none";
        },
      }}
      sx={{
        width: size,
        height: size,
        fontSize: size * 0.38,
        bgcolor: "primary.dark",
        color: "text.primary",
        border: "2px solid",
        borderColor: "secondary.main",
        boxShadow: "0 0 10px rgba(0,180,255,0.25)",
        ...sx,
      }}
    >
      {initials || "?"}
    </Avatar>
  );
}
