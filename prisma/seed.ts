import {
  PrismaClient,
  Role,
  RequestType,
  RequestStatus,
  ApplicationStatus,
  AssetKind,
  MentorKind,
  MentorStatus,
} from "@prisma/client";
import bcrypt from "bcryptjs";
import fs from "fs";
import path from "path";

const prisma = new PrismaClient();

async function ensurePlaceholderAsset(relPath: string) {
  const full = path.join(process.cwd(), "uploads", relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  if (!fs.existsSync(full)) {
    const png = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
      "base64"
    );
    fs.writeFileSync(full, png);
  }
  return relPath;
}

async function createUser(opts: {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  department: string;
  semester: number;
  roles: Role[];
  bio: string;
  gear?: { name: string; description: string }[];
}) {
  const passwordHash = await bcrypt.hash(opts.password, 10);
  const slug = opts.email.split("@")[0];
  const assetPath = await ensurePlaceholderAsset(`seed/${slug}.png`);
  const avatarPath = await ensurePlaceholderAsset(`avatars/seed-${slug}.png`);
  return prisma.user.create({
    data: {
      email: opts.email,
      passwordHash,
      firstName: opts.firstName,
      lastName: opts.lastName,
      department: opts.department,
      semester: opts.semester,
      avatarPath,
      roles: { create: opts.roles.map((role) => ({ role })) },
      portfolio: {
        create: {
          bio: opts.bio,
          assets: {
            create: [
              {
                path: assetPath,
                mimeType: "image/png",
                kind: AssetKind.IMAGE,
                sortOrder: 0,
              },
            ],
          },
        },
      },
      ownedGear: opts.gear
        ? { create: opts.gear.map((g) => ({ ...g, available: true })) }
        : undefined,
    },
  });
}

async function main() {
  await prisma.notification.deleteMany();
  await prisma.message.deleteMany();
  await prisma.conversation.deleteMany();
  await prisma.review.deleteMany();
  await prisma.application.deleteMany();
  await prisma.request.deleteMany();
  await prisma.postAsset.deleteMany();
  await prisma.post.deleteMany();
  await prisma.mentorRequest.deleteMany();
  await prisma.portfolioAsset.deleteMany();
  await prisma.portfolio.deleteMany();
  await prisma.ownedGear.deleteMany();
  await prisma.userRole.deleteMany();
  await prisma.user.deleteMany();

  const password = "password123";

  const aria = await createUser({
    email: "aria.model@nift.ac.in",
    password,
    firstName: "Aria",
    lastName: "Mehta",
    department: "Fashion Design",
    semester: 5,
    roles: [Role.MODEL],
    bio: "Editorial and runway model. Comfortable with studio and outdoor shoots.",
  });

  const kabir = await createUser({
    email: "kabir.photo@nift.ac.in",
    password,
    firstName: "Kabir",
    lastName: "Singh",
    department: "Fashion Communication",
    semester: 6,
    roles: [Role.PHOTOGRAPHER, Role.CREATIVE_HEAD],
    bio: "Street and editorial photographer. Canon R6 II + primes.",
  });

  const meera = await createUser({
    email: "meera.makeup@nift.ac.in",
    password,
    firstName: "Meera",
    lastName: "Kapoor",
    department: "Fashion Design",
    semester: 4,
    roles: [Role.MAKEUP],
    bio: "Soft glam and high-fashion looks. Brand kit available.",
  });

  const dev = await createUser({
    email: "dev.editor@nift.ac.in",
    password,
    firstName: "Dev",
    lastName: "Nair",
    department: "Fashion Communication",
    semester: 7,
    roles: [Role.EDITOR],
    bio: "Photo retouch + short-form video edit. Premiere + Lightroom.",
  });

  const ria = await createUser({
    email: "ria.gear@nift.ac.in",
    password,
    firstName: "Ria",
    lastName: "Das",
    department: "Accessory Design",
    semester: 3,
    roles: [Role.EQUIPMENT],
    bio: "Campus gear buddy — happy to lend kit for shoots.",
    gear: [
      { name: "Godox SL60", description: "Continuous LED with softbox" },
      { name: "Manfrotto tripod", description: "Lightweight travel tripod" },
      { name: "5-in-1 reflector", description: "Gold/silver/white/black/translucent" },
    ],
  });

  const openModel = await prisma.request.create({
    data: {
      ownerId: kabir.id,
      type: RequestType.MODEL,
      title: "Editorial model for campus courtyard lookbook",
      status: RequestStatus.OPEN,
      requirementsJson: JSON.stringify({
        size: "B",
        height: "5'7\"+",
        features: "Strong jawline, natural look",
        experience: "Any — open to first-timers with presence",
      }),
    },
  });

  await prisma.request.create({
    data: {
      ownerId: aria.id,
      type: RequestType.PHOTOGRAPHER,
      title: "Photographer needed for portfolio refresh",
      status: RequestStatus.OPEN,
      requirementsJson: JSON.stringify({
        experience: "1+ year campus shoots",
        cameraModel: "Mirrorless preferred",
        equipment: ["tripod", "reflector"],
        style: "editorial",
        portfolioNote: "Share 3 recent looks",
      }),
    },
  });

  await prisma.request.create({
    data: {
      ownerId: kabir.id,
      type: RequestType.MAKEUP,
      title: "Makeup artist for dusk golden-hour shoot",
      status: RequestStatus.OPEN,
      requirementsJson: JSON.stringify({
        experience: "Soft glam",
        brand: "Any",
        strongPoints: "Skin finish, brows",
        style: "Natural editorial",
        productList: "Foundation, blush, gloss",
      }),
    },
  });

  await prisma.request.create({
    data: {
      ownerId: kabir.id,
      type: RequestType.EQUIPMENT,
      title: "Borrow RGB lights + gimbal this weekend",
      status: RequestStatus.OPEN,
      requirementsJson: JSON.stringify({
        needed: "2x RGB panels + smartphone gimbal",
        dates: "Sat–Sun this week",
        notes: "Will pick up Friday evening",
      }),
    },
  });

  const completed = await prisma.request.create({
    data: {
      ownerId: kabir.id,
      type: RequestType.MODEL,
      title: "Completed: studio neutrals series",
      status: RequestStatus.COMPLETED,
      completedAt: new Date(),
      requirementsJson: JSON.stringify({
        size: "A–C",
        height: "Any",
        features: "Neutral palette",
        experience: "Studio experience preferred",
      }),
    },
  });

  await prisma.application.create({
    data: {
      requestId: completed.id,
      applicantId: aria.id,
      note: "Loved the brief — available all week.",
      status: ApplicationStatus.ACCEPTED,
    },
  });

  await prisma.application.create({
    data: {
      requestId: openModel.id,
      applicantId: aria.id,
      note: "Courtyard looks are my thing.",
      status: ApplicationStatus.PENDING,
    },
  });

  await prisma.conversation.create({
    data: {
      requestId: openModel.id,
      ownerId: kabir.id,
      applicantId: aria.id,
      messages: {
        create: [
          {
            senderId: aria.id,
            body: "Hi! Applied for the courtyard lookbook — free Saturday afternoon.",
          },
          {
            senderId: kabir.id,
            body: "Thanks Aria! Sending moodboard shortly.",
          },
        ],
      },
    },
  });

  await prisma.review.create({
    data: {
      requestId: completed.id,
      fromUserId: kabir.id,
      toUserId: aria.id,
      stars: 5,
      text: "Punctual, expressive, easy collaboration.",
    },
  });

  await prisma.review.create({
    data: {
      requestId: completed.id,
      fromUserId: aria.id,
      toUserId: kabir.id,
      stars: 5,
      text: "Clear direction and great light. Would shoot again.",
    },
  });

  const shoot1 = await ensurePlaceholderAsset("seed/shoot-courtyard.png");
  const shoot2 = await ensurePlaceholderAsset("seed/shoot-studio.png");

  await prisma.post.create({
    data: {
      authorId: kabir.id,
      caption: "Courtyard lookbook test frames — soft afternoon light.",
      assets: {
        create: [
          { path: shoot1, mimeType: "image/png", kind: AssetKind.IMAGE, sortOrder: 0 },
        ],
      },
    },
  });

  await prisma.post.create({
    data: {
      authorId: aria.id,
      caption: "Studio neutrals wrap. Thanks Kabir for the calm direction.",
      assets: {
        create: [
          { path: shoot2, mimeType: "image/png", kind: AssetKind.IMAGE, sortOrder: 0 },
        ],
      },
    },
  });

  await prisma.mentorRequest.create({
    data: {
      fromUserId: aria.id,
      toUserId: kabir.id,
      kind: MentorKind.MENTOR,
      status: MentorStatus.ACCEPTED,
    },
  });

  await prisma.mentorRequest.create({
    data: {
      fromUserId: meera.id,
      toUserId: aria.id,
      kind: MentorKind.BUDDY,
      status: MentorStatus.PENDING,
    },
  });

  await prisma.mentorRequest.create({
    data: {
      fromUserId: ria.id,
      toUserId: kabir.id,
      kind: MentorKind.BUDDY,
      status: MentorStatus.ACCEPTED,
    },
  });

  await prisma.notification.createMany({
    data: [
      {
        userId: kabir.id,
        type: "APPLICATION_RECEIVED",
        title: "New application",
        body: "Aria Mehta applied to “Editorial model for campus courtyard lookbook”",
        href: `/requests/${openModel.id}`,
      },
      {
        userId: aria.id,
        type: "MENTOR_REQUEST",
        title: "New buddy request",
        body: "Meera Kapoor wants to be your buddy",
        href: "/network",
      },
      {
        userId: kabir.id,
        type: "MESSAGE",
        title: "New chat message",
        body: "Aria: Hi! Applied for the courtyard lookbook — free Saturday afternoon.",
        href: "/chat",
      },
    ],
  });

  console.log("Seed complete.");
  console.log("Demo password for all users:", password);
  console.log([aria, kabir, meera, dev, ria].map((u) => u.email).join("\n"));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
