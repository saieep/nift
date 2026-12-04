import { requireSessionUser } from "@/lib/session";
import { NetworkClient } from "@/components/NetworkClient";

export default async function NetworkPage() {
  const user = await requireSessionUser();
  return <NetworkClient currentUserId={user.id} />;
}
