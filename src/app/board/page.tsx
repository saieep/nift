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

export default async function BoardPage() {
  await requireSessionUser();

  const requests = await prisma.request.findMany({
    where: { status: { not: "CANCELLED" } },
    include: {
      owner: { select: { id: true, firstName: true, lastName: true } },
      _count: { select: { applications: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <Box>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ sm: "center" }}
        gap={2}
        mb={3}
      >
        <Box>
          <Typography variant="h4">Request board</Typography>
          <Typography color="text.secondary">
            All campus requests are visible to signed-in members.
          </Typography>
        </Box>
        <Button component={Link} href="/requests/new" variant="contained">
          Make a request
        </Button>
      </Stack>

      <Stack spacing={2}>
        {requests.length === 0 && (
          <Paper sx={{ p: 3 }}>
            <Typography>No open requests yet. Create the first one.</Typography>
          </Paper>
        )}
        {requests.map((r) => (
          <Paper
            key={r.id}
            component={Link}
            href={`/requests/${r.id}`}
            sx={{
              p: 2.5,
              textDecoration: "none",
              color: "inherit",
              transition: "transform 160ms ease, box-shadow 160ms ease",
              "&:hover": {
                transform: "translateY(-2px)",
                boxShadow: "0 8px 24px rgba(26,58,74,0.08)",
              },
            }}
          >
            <Stack direction="row" spacing={1} alignItems="center" mb={1} flexWrap="wrap">
              <Chip size="small" label={REQUEST_TYPE_LABELS[r.type]} />
              <StatusChip status={r.status} />
              <Typography variant="caption" color="text.secondary">
                {r._count.applications} applications
              </Typography>
            </Stack>
            <Typography variant="h6">{r.title}</Typography>
            <Typography variant="body2" color="text.secondary">
              by {r.owner.firstName} {r.owner.lastName} ·{" "}
              {new Date(r.createdAt).toLocaleDateString()}
            </Typography>
          </Paper>
        ))}
      </Stack>
    </Box>
  );
}
