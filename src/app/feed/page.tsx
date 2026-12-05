import { Suspense } from "react";
import { Paper, Typography } from "@mui/material";
import { HomeFeed } from "@/components/HomeFeed";
import { requireSessionUser } from "@/lib/session";

export default async function FeedPage() {
  const user = await requireSessionUser();
  return (
    <Suspense
      fallback={
        <Paper sx={{ p: 2 }}>
          <Typography color="text.secondary">Loading feed…</Typography>
        </Paper>
      }
    >
      <HomeFeed currentUserId={user.id} />
    </Suspense>
  );
}
