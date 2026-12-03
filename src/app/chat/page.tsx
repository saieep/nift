import Link from "next/link";
import { Paper, Stack, Typography } from "@mui/material";
import { requireSessionUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";

export default async function ChatListPage() {
  const user = await requireSessionUser();
  const conversations = await prisma.conversation.findMany({
    where: {
      OR: [{ ownerId: user.id }, { applicantId: user.id }],
    },
    include: {
      request: { select: { title: true, type: true, status: true } },
      owner: { select: { id: true, firstName: true, lastName: true } },
      applicant: { select: { id: true, firstName: true, lastName: true } },
      messages: { orderBy: { createdAt: "desc" }, take: 1 },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <Stack spacing={2}>
      <Typography variant="h4">Chats</Typography>
      <Typography color="text.secondary">
        Private threads open when someone applies to a request.
      </Typography>
      {conversations.length === 0 && (
        <Paper sx={{ p: 3 }}>
          <Typography>No conversations yet.</Typography>
        </Paper>
      )}
      {conversations.map((c) => {
        const peer = c.ownerId === user.id ? c.applicant : c.owner;
        const last = c.messages[0];
        return (
          <Paper
            key={c.id}
            component={Link}
            href={`/chat/${c.id}`}
            sx={{
              p: 2.5,
              textDecoration: "none",
              color: "inherit",
              transition: "transform 160ms ease",
              "&:hover": { transform: "translateY(-2px)" },
            }}
          >
            <Typography fontWeight={700}>
              {peer.firstName} {peer.lastName}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {c.request.title}
            </Typography>
            {last && (
              <Typography variant="body2" mt={1}>
                {last.body}
              </Typography>
            )}
          </Paper>
        );
      })}
    </Stack>
  );
}
