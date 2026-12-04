import Link from "next/link";
import { Chip, Paper, Stack, Typography } from "@mui/material";
import { requireSessionUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { REQUEST_TYPE_LABELS } from "@/lib/roles";
import { StatusChip } from "@/components/StatusChip";

export default async function MyRequestsPage() {
  const user = await requireSessionUser();
  const [owned, applied] = await Promise.all([
    prisma.request.findMany({
      where: { ownerId: user.id },
      include: { _count: { select: { applications: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.application.findMany({
      where: { applicantId: user.id },
      include: {
        request: {
          include: {
            owner: { select: { firstName: true, lastName: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return (
    <Stack spacing={1.5}>
      <Typography variant="h5">My requests</Typography>

      <Paper sx={{ p: 1.5 }}>
        <Typography fontWeight={700} mb={1}>
          Created by me
        </Typography>
        <Stack spacing={1}>
          {owned.length === 0 && (
            <Typography variant="body2" color="text.secondary">
              No requests yet.{" "}
              <Link href="/requests/new">Create one</Link>
            </Typography>
          )}
          {owned.map((r) => (
            <Paper
              key={r.id}
              component={Link}
              href={`/requests/${r.id}`}
              variant="outlined"
              sx={{ p: 1.25, textDecoration: "none", color: "inherit" }}
            >
              <Stack direction="row" spacing={1} alignItems="center" mb={0.5}>
                <Chip size="small" label={REQUEST_TYPE_LABELS[r.type]} />
                <StatusChip status={r.status} />
              </Stack>
              <Typography fontWeight={600}>{r.title}</Typography>
              <Typography variant="caption" color="text.secondary">
                {r._count.applications} applications
              </Typography>
            </Paper>
          ))}
        </Stack>
      </Paper>

      <Paper sx={{ p: 1.5 }}>
        <Typography fontWeight={700} mb={1}>
          Applications I sent
        </Typography>
        <Stack spacing={1}>
          {applied.length === 0 && (
            <Typography variant="body2" color="text.secondary">
              You have not applied to any requests yet.
            </Typography>
          )}
          {applied.map((a) => (
            <Paper
              key={a.id}
              component={Link}
              href={`/requests/${a.request.id}`}
              variant="outlined"
              sx={{ p: 1.25, textDecoration: "none", color: "inherit" }}
            >
              <Typography fontWeight={600}>{a.request.title}</Typography>
              <Typography variant="body2" color="text.secondary">
                {a.status.toLowerCase()} · owner {a.request.owner.firstName}{" "}
                {a.request.owner.lastName}
              </Typography>
            </Paper>
          ))}
        </Stack>
      </Paper>
    </Stack>
  );
}
