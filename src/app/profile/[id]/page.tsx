import { notFound } from "next/navigation";
import { MentorKind, MentorStatus } from "@prisma/client";
import { requireSessionUser } from "@/lib/session";
import { ProfileClient } from "@/components/ProfileClient";
import { getProfileBundle } from "@/lib/profile-data";
import { prisma } from "@/lib/prisma";

export default async function PublicProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const me = await requireSessionUser();
  const { id } = await params;
  const bundle = await getProfileBundle(id);
  if (!bundle) notFound();

  const [viewer, activeMentor, linkToProfile] = await Promise.all([
    prisma.user.findUnique({
      where: { id: me.id },
      select: { semester: true },
    }),
    prisma.mentorRequest.findFirst({
      where: {
        fromUserId: me.id,
        kind: MentorKind.MENTOR,
        status: { in: [MentorStatus.PENDING, MentorStatus.ACCEPTED] },
      },
      select: { id: true },
    }),
    prisma.mentorRequest.findMany({
      where: {
        fromUserId: me.id,
        toUserId: id,
        status: { in: [MentorStatus.PENDING, MentorStatus.ACCEPTED] },
      },
      select: { kind: true, status: true },
    }),
  ]);

  const pendingOrAcceptedToProfile = new Set(linkToProfile.map((l) => l.kind));

  return (
    <ProfileClient
      editable={bundle.user.id === me.id}
      currentUserId={me.id}
      viewerSemester={viewer?.semester}
      viewerHasMentor={Boolean(activeMentor)}
      viewerLinkedKinds={[...pendingOrAcceptedToProfile]}
      user={bundle.user}
      averageStars={bundle.averageStars}
      relations={bundle.relations}
    />
  );
}
