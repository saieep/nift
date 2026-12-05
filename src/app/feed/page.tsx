import { HomeFeed } from "@/components/HomeFeed";
import { requireSessionUser } from "@/lib/session";

export default async function FeedPage() {
  const user = await requireSessionUser();
  return <HomeFeed currentUserId={user.id} />;
}
