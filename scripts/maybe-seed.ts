/**
 * Opt-in boot seed: only runs prisma/seed.ts when the User table is empty.
 * Invoked from docker-entrypoint.sh when SEED_ON_EMPTY=true|1.
 */
import { PrismaClient } from "@prisma/client";
import { spawnSync } from "child_process";

async function main() {
  const prisma = new PrismaClient();
  try {
    const count = await prisma.user.count();
    if (count > 0) {
      console.log(`[maybe-seed] DB already has ${count} user(s) — skipping seed.`);
      return;
    }
    console.log("[maybe-seed] Empty DB — running prisma/seed.ts...");
    const result = spawnSync("npx", ["tsx", "prisma/seed.ts"], {
      stdio: "inherit",
      env: process.env,
      shell: true,
    });
    if (result.status !== 0) {
      process.exit(result.status ?? 1);
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error("[maybe-seed] failed", err);
  process.exit(1);
});
