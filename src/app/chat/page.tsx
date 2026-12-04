import Link from "next/link";
import { Badge, Box, Paper, Stack, Typography } from "@mui/material";
import { requireSessionUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { UserAvatar } from "@/components/UserAvatar";

export default async function ChatListPage() {
  const user = await requireSessionUser();
  const conversations = await prisma.conversation.findMany({
    where: {
      OR: [{ ownerId: user.id }, { applicantId: user.id }],
    },
    include: {
      request: { select: { title: true, type: true, status: true } },
      owner: { select: { id: true, firstName: true, lastName: true, avatarPath: true } },
      applicant: { select: { id: true, firstName: true, lastName: true, avatarPath: true } },
      messages: { orderBy: { createdAt: "desc" }, take: 1 },
    },
    orderBy: { createdAt: "desc" },
  });

  const withUnread = await Promise.all(
    conversations.map(async (c) => {
      const lastRead = c.ownerId === user.id ? c.ownerLastReadAt : c.applicantLastReadAt;
      const unread = await prisma.message.count({
        where: {
          conversationId: c.id,
          senderId: { not: user.id },
          ...(lastRead ? { createdAt: { gt: lastRead } } : {}),
        },
      });
      return { ...c, unread };
    })
  );

  return (
    <Stack spacing={1.5}>
      <Typography variant="h5">Messages</Typography>
      <Typography variant="body2" color="text.secondary">
        Private threads open when someone applies to a request.
      </Typography>
      {withUnread.length === 0 && (
        <Paper sx={{ p: 1.5 }}>
          <Typography>No conversations yet.</Typography>
        </Paper>
      )}
      {withUnread.map((c) => {
        const peer = c.ownerId === user.id ? c.applicant : c.owner;
        const last = c.messages[0];
        const name = `${peer.firstName} ${peer.lastName}`;
        return (
          <Paper
            key={c.id}
            component={Link}
            href={`/chat/${c.id}`}
            sx={{
              p: 1.5,
              textDecoration: "none",
              color: "inherit",
              display: "flex",
              gap: 1.25,
              alignItems: "center",
              minHeight: 72,
            }}
          >
            <Badge color="secondary" badgeContent={c.unread} invisible={!c.unread}>
              <UserAvatar name={name} avatarPath={peer.avatarPath} />
            </Badge>
            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Typography fontWeight={c.unread ? 700 : 600}>{name}</Typography>
              <Typography variant="body2" color="text.secondary" noWrap>
                {c.request.title}
              </Typography>
              {last && (
                <Typography variant="body2" noWrap>
                  {last.body}
                </Typography>
              )}
            </Box>
          </Paper>
        );
      })}
    </Stack>
  );
}
