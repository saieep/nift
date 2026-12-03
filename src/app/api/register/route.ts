import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ALL_ROLES } from "@/lib/roles";
import { Role } from "@prisma/client";

const schema = z.object({
  email: z.string().email().refine((e) => e.toLowerCase().endsWith("@nift.ac.in"), {
    message: "Email must be @nift.ac.in",
  }),
  password: z.string().min(8),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  department: z.string().min(1),
  semester: z.coerce.number().int().min(1).max(10),
  roles: z.array(z.enum(ALL_ROLES as [Role, ...Role[]])).min(1),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const data = schema.parse(body);
    const email = data.email.trim().toLowerCase();

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: "Email already registered" }, { status: 409 });
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        firstName: data.firstName.trim(),
        lastName: data.lastName.trim(),
        department: data.department.trim(),
        semester: data.semester,
        roles: { create: data.roles.map((role) => ({ role })) },
        portfolio: { create: { bio: "" } },
      },
      select: { id: true, email: true },
    });

    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues[0]?.message || "Invalid input" }, { status: 400 });
    }
    console.error(err);
    return NextResponse.json({ error: "Registration failed" }, { status: 500 });
  }
}
