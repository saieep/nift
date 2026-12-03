"use client";

import { Chip } from "@mui/material";
import type { RequestStatus } from "@prisma/client";

const colors: Record<RequestStatus, "default" | "success" | "warning" | "error" | "info"> = {
  OPEN: "info",
  IN_PROGRESS: "warning",
  COMPLETED: "success",
  CANCELLED: "default",
};

export function StatusChip({ status }: { status: RequestStatus }) {
  return (
    <Chip
      size="small"
      label={status.replace("_", " ").toLowerCase()}
      color={colors[status]}
      sx={{ textTransform: "capitalize" }}
    />
  );
}
