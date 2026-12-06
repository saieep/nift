import Link from "next/link";
import {
  Box,
  Button,
  Chip,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import { requireSessionUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { REQUEST_TYPE_LABELS } from "@/lib/roles";
import { StatusChip } from "@/components/StatusChip";
import { UserAvatar } from "@/components/UserAvatar";

export default async function BoardPage() {
  await requireSessionUser();

  const requests = await prisma.request.findMany({
    where: { status: { not: "CANCELLED" } },
    include: {
      owner: {
        select: { id: true, firstName: true, lastName: true, avatarPath: true },
      },
      _count: { select: { applications: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <Stack spacing={1.5}>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ sm: "center" }}
        gap={1.25}
      >
        <Box>
          <Typography variant="h5">Request board</Typography>
          <Typography variant="body2" color="text.secondary">
            All campus requests are visible to signed-in members.
          </Typography>
        </Box>
        <Button component={Link} href="/requests/new" variant="contained" sx={{ minHeight: 44 }}>
          Make a request
        </Button>
      </Stack>

      <Stack spacing={1.25}>
        {requests.length === 0 && (
          <Paper sx={{ p: 1.5 }}>
            <Typography>No open requests yet. Create the first one.</Typography>
          </Paper>
        )}
        {requests.map((r) => (
          <Paper
            key={r.id}
            component={Link}
            href={`/requests/${r.id}`}
            sx={{
              p: 1.5,
              textDecoration: "none",
              color: "inherit",
              "&:hover": {
                bgcolor: "action.hover",
                borderColor: "primary.main",
                boxShadow: "0 0 16px rgba(0,180,255,0.2)",
              },
            }}
          >
            <Stack direction="row" spacing={1} alignItems="center" mb={0.75} flexWrap="wrap" useFlexGap>
              <Chip size="small" label={REQUEST_TYPE_LABELS[r.type]} />
              <StatusChip status={r.status} />
              <Typography variant="caption" color="text.secondary">
                {r._count.applications} applications
              </Typography>
            </Stack>
            <Typography fontWeight={700}>{r.title}</Typography>
            <Stack direction="row" spacing={1} alignItems="center" mt={0.75}>
              <UserAvatar
                name={`${r.owner.firstName} ${r.owner.lastName}`}
                avatarPath={r.owner.avatarPath}
                size={28}
              />
              <Typography variant="body2" color="text.secondary">
                {r.owner.firstName} {r.owner.lastName} ·{" "}
                {new Date(r.createdAt).toLocaleDateString()}
              </Typography>
            </Stack>
          </Paper>
        ))}
      </Stack>
    </Stack>
  );
}
