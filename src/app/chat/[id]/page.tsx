import { notFound } from "next/navigation";
import { requireSessionUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { ChatClient } from "@/components/ChatClient";

export default async function ChatThreadPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireSessionUser();
  const { id } = await params;

  const conversation = await prisma.conversation.findUnique({
    where: { id },
    include: {
      request: { select: { title: true } },
      owner: { select: { id: true, firstName: true, lastName: true } },
      applicant: { select: { id: true, firstName: true, lastName: true } },
      messages: {
        include: {
          sender: { select: { id: true, firstName: true, lastName: true } },
        },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!conversation) notFound();
  if (conversation.ownerId !== user.id && conversation.applicantId !== user.id) {
    notFound();
  }

  const peer =
    conversation.ownerId === user.id ? conversation.applicant : conversation.owner;

  return (
    <ChatClient
      conversationId={conversation.id}
      currentUserId={user.id}
      title={conversation.request.title}
      peerName={`${peer.firstName} ${peer.lastName}`}
      initialMessages={conversation.messages.map((m) => ({
        ...m,
        createdAt: m.createdAt.toISOString(),
      }))}
    />
  );
}
