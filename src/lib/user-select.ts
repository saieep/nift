/** Shared Prisma select for compact user cards across the app */
export const userCardSelect = {
  id: true,
  firstName: true,
  lastName: true,
  department: true,
  semester: true,
  avatarPath: true,
  roles: { select: { role: true } },
} as const;
