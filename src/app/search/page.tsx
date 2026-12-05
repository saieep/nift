import { Suspense } from "react";
import { Paper, Typography } from "@mui/material";
import { requireSessionUser } from "@/lib/session";
import { SearchPageClient } from "@/components/SearchPageClient";

export default async function SearchPage() {
  await requireSessionUser();
  return (
    <Suspense
      fallback={
        <Paper sx={{ p: 2 }}>
          <Typography color="text.secondary">Loading search…</Typography>
        </Paper>
      }
    >
      <SearchPageClient />
    </Suspense>
  );
}
