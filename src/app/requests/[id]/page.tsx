import { notFound } from "next/navigation";
import { ApplicationStatus, RequestStatus } from "@prisma/client";
import { requireSessionUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { RequestDetailClient } from "@/components/RequestDetailClient";

export default async function RequestDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireSessionUser();
  const { id } = await params;

  const request = await prisma.request.findUnique({
    where: { id },
    include: {
      owner: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          department: true,
          roles: true,
        },
      },
      applications: {
        include: {
          applicant: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              department: true,
            },
          },
        },
        orderBy: { createdAt: "asc" },
      },
      reviews: {
        include: {
          fromUser: { select: { id: true, firstName: true, lastName: true } },
          toUser: { select: { id: true, firstName: true, lastName: true } },
        },
      },
      conversations: {
        where: {
          OR: [{ ownerId: user.id }, { applicantId: user.id }],
        },
        select: { id: true },
      },
    },
  });

  if (!request) notFound();

  const accepted = request.applications.filter(
    (a) => a.status === ApplicationStatus.ACCEPTED
  );
  const participants = [
    request.owner,
    ...accepted.map((a) => a.applicant),
  ].filter((p) => p.id !== user.id);

  const isParticipant =
    request.ownerId === user.id ||
    accepted.some((a) => a.applicantId === user.id);

  const canReviewUsers =
    request.status === RequestStatus.COMPLETED && isParticipant
      ? participants.map((p) => ({
          id: p.id,
          firstName: p.firstName,
          lastName: p.lastName,
        }))
      : [];

  return (
    <RequestDetailClient
      currentUserId={user.id}
      conversationId={request.conversations[0]?.id}
      canReviewUsers={canReviewUsers}
      request={{
        id: request.id,
        title: request.title,
        type: request.type,
        status: request.status,
        requirements: JSON.parse(request.requirementsJson),
        owner: request.owner,
        applications: request.applications,
        reviews: request.reviews,
      }}
    />
  );
}
