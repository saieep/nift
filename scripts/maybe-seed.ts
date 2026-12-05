/**
 * Boot-time seed helper (docker-entrypoint.sh).
 *
 * Triggers:
 *   SEED_ON_EMPTY=true|1  — seed when User table has 0 rows
 *   SEED_FORCE=true|1     — same empty-DB seed, OR wipe+reseed only when every
 *                           existing user is a known demo account (never touches
 *                           real registrations)
 *
 * Always logs why it seeded or skipped. Failures exit non-zero so the container
 * does not start with a silently empty/broken demo DB.
 */
import { PrismaClient } from "@prisma/client";
import { spawnSync } from "child_process";

const DEMO_EMAILS = new Set([
  "aria.model@nift.ac.in",
  "kabir.photo@nift.ac.in",
  "meera.makeup@nift.ac.in",
  "dev.editor@nift.ac.in",
  "ria.gear@nift.ac.in",
  "isha.runway@nift.ac.in",
  "arjun.street@nift.ac.in",
  "navya.creative@nift.ac.in",
  "veera.model@nift.ac.in",
  "diya.beauty@nift.ac.in",
  "samir.glam@nift.ac.in",
  "tara.accessories@nift.ac.in",
]);

function envFlag(name: string): boolean {
  const v = (process.env[name] || "").trim().toLowerCase();
  return v === "true" || v === "1" || v === "yes";
}

function runSeed(): void {
  console.log("[maybe-seed] Running prisma/seed.ts...");
  const result = spawnSync("npx", ["tsx", "prisma/seed.ts"], {
    stdio: "inherit",
    env: process.env,
    shell: true,
  });
  if (result.error) {
    console.error("[maybe-seed] Failed to spawn seed:", result.error);
    process.exit(1);
  }
  if (result.status !== 0) {
    console.error(
      `[maybe-seed] Seed exited with status ${result.status ?? "unknown"} — refusing to start.`
    );
    process.exit(result.status ?? 1);
  }
  console.log("[maybe-seed] Seed finished successfully.");
}

async function main() {
  const seedOnEmpty = envFlag("SEED_ON_EMPTY");
  const seedForce = envFlag("SEED_FORCE");

  if (!seedOnEmpty && !seedForce) {
    console.log(
      "[maybe-seed] Skipping — neither SEED_ON_EMPTY nor SEED_FORCE is true/1."
    );
    return;
  }

  const prisma = new PrismaClient();
  try {
    const count = await prisma.user.count();
    console.log(`[maybe-seed] User count: ${count}`);

    if (count === 0) {
      console.log(
        `[maybe-seed] Empty User table — seeding (SEED_ON_EMPTY=${seedOnEmpty}, SEED_FORCE=${seedForce}).`
      );
      runSeed();
      return;
    }

    if (!seedForce) {
      console.log(
        `[maybe-seed] DB already has ${count} user(s) — skipping seed. ` +
          `Set SEED_FORCE=true only to reseed when every user is a known demo account.`
      );
      return;
    }

    const users = await prisma.user.findMany({ select: { email: true } });
    const nonDemo = users.filter((u) => !DEMO_EMAILS.has(u.email.toLowerCase()));
    if (nonDemo.length > 0) {
      console.error(
        `[maybe-seed] SEED_FORCE refused — ${nonDemo.length} non-demo user(s) present ` +
          `(e.g. ${nonDemo[0].email}). Will not wipe real accounts.`
      );
      process.exit(1);
    }

    console.log(
      `[maybe-seed] SEED_FORCE: all ${count} user(s) are known demo accounts — wiping and reseeding.`
    );
    runSeed();
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error("[maybe-seed] failed", err);
  process.exit(1);
});
