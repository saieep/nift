import type { NotificationType, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

type NotifyInput = {
  userId: string;
  type: NotificationType;
  title: string;
  body?: string;
  href?: string;
};

export async function createNotification(
  input: NotifyInput,
  db: Prisma.TransactionClient | typeof prisma = prisma
) {
  if (!input.userId) return null;
  return db.notification.create({
    data: {
      userId: input.userId,
      type: input.type,
      title: input.title,
      body: input.body || "",
      href: input.href,
    },
  });
}
