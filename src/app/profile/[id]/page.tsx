import { notFound } from "next/navigation";
import { requireSessionUser } from "@/lib/session";
import { ProfileClient } from "@/components/ProfileClient";
import { getProfileBundle } from "@/lib/profile-data";

export default async function PublicProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const me = await requireSessionUser();
  const { id } = await params;
  const bundle = await getProfileBundle(id);
  if (!bundle) notFound();

  return (
    <ProfileClient
      editable={bundle.user.id === me.id}
      currentUserId={me.id}
      user={bundle.user}
      averageStars={bundle.averageStars}
      relations={bundle.relations}
    />
  );
}
