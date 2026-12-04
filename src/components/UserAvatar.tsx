"use client";

import { Avatar } from "@mui/material";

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

  return (
    <Avatar
      src={avatarPath ? `/api/uploads/${avatarPath}` : undefined}
      alt={name}
      sx={{ width: size, height: size, fontSize: size * 0.38, bgcolor: "primary.main", ...sx }}
    >
      {initials || "?"}
    </Avatar>
  );
}
