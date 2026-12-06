import { NextResponse } from "next/server";
import { z } from "zod";
import { RequestType } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ALL_REQUEST_TYPES } from "@/lib/roles";
import { isModelGender } from "@/lib/gender";

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type");
  const status = searchParams.get("status");

  const requests = await prisma.request.findMany({
    where: {
      ...(type ? { type: type as RequestType } : {}),
      ...(status ? { status: status as never } : { status: { not: "CANCELLED" } }),
    },
    include: {
      owner: {
        select: { id: true, firstName: true, lastName: true, department: true },
      },
      _count: { select: { applications: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({
    requests: requests.map((r) => ({
      ...r,
      requirements: JSON.parse(r.requirementsJson),
    })),
  });
}

const createSchema = z.object({
  type: z.enum(ALL_REQUEST_TYPES as [RequestType, ...RequestType[]]),
  title: z.string().min(3),
  requirements: z.record(z.string(), z.unknown()),
});

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const data = createSchema.parse(await req.json());

    if (data.type === "MODEL") {
      if (!isModelGender(data.requirements.gender)) {
        return NextResponse.json(
          {
            error:
              "Gender is required for model requests (Woman, Man, Non-binary, or Prefer not to say)",
          },
          { status: 400 }
        );
      }
    }

    const request = await prisma.request.create({
      data: {
        ownerId: session.user.id,
        type: data.type,
        title: data.title,
        requirementsJson: JSON.stringify(data.requirements),
      },
    });
    return NextResponse.json({ request }, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues[0]?.message || "Invalid" }, { status: 400 });
    }
    return NextResponse.json({ error: "Create failed" }, { status: 500 });
  }
}
