import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  name: z.string().min(1),
  description: z.string().optional().default(""),
  available: z.boolean().optional().default(true),
});

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const data = schema.parse(await req.json());
    const gear = await prisma.ownedGear.create({
      data: {
        userId: session.user.id,
        name: data.name,
        description: data.description,
        available: data.available,
      },
    });
    return NextResponse.json({ gear }, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues[0]?.message || "Invalid" }, { status: 400 });
    }
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const id = String(body.id || "");
  const gear = await prisma.ownedGear.findUnique({ where: { id } });
  if (!gear || gear.userId !== session.user.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const updated = await prisma.ownedGear.update({
    where: { id },
    data: {
      name: body.name ?? gear.name,
      description: body.description ?? gear.description,
      available: typeof body.available === "boolean" ? body.available : gear.available,
    },
  });
  return NextResponse.json({ gear: updated });
}

export async function DELETE(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });

  const gear = await prisma.ownedGear.findUnique({ where: { id } });
  if (!gear || gear.userId !== session.user.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  await prisma.ownedGear.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
