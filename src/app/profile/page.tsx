import { requireSessionUser } from "@/lib/session";
import { ProfileClient } from "@/components/ProfileClient";
import { getProfileBundle } from "@/lib/profile-data";

export default async function MyProfilePage() {
  const sessionUser = await requireSessionUser();
  const bundle = await getProfileBundle(sessionUser.id);
  if (!bundle) throw new Error("Profile missing");

  return (
    <ProfileClient
      editable
      currentUserId={sessionUser.id}
      viewerSemester={bundle.user.semester}
      viewerHasMentor={bundle.relations.some(
        (r) =>
          r.kind === "MENTOR" &&
          (r.status === "PENDING" || r.status === "ACCEPTED") &&
          r.fromUser.id === sessionUser.id
      )}
      user={bundle.user}
      averageStars={bundle.averageStars}
      relations={bundle.relations}
    />
  );
}
