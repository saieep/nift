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
import { randomBytes } from "crypto";
import fs from "fs";
import path from "path";

const prisma = new PrismaClient();

function seedPublic(rel: string) {
  const full = path.join(process.cwd(), "public", rel);
  if (!fs.existsSync(full)) {
    throw new Error(`Missing seed asset: public/${rel}`);
  }
  return `/${rel.replace(/\\/g, "/")}`;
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
  avatarFile: string;
  portfolioFiles: string[];
  gear?: { name: string; description: string }[];
}) {
  const passwordHash = await bcrypt.hash(opts.password, 10);
  const avatarPath = seedPublic(`seed/avatars/${opts.avatarFile}`);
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
            create: opts.portfolioFiles.map((file, i) => ({
              path: seedPublic(`seed/portfolio/${file}`),
              mimeType: "image/jpeg",
              kind: AssetKind.IMAGE,
              sortOrder: i,
            })),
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
  await prisma.message.deleteMany();
  await prisma.conversation.deleteMany();
  await prisma.review.deleteMany();
  await prisma.application.deleteMany();
  await prisma.request.deleteMany();
  await prisma.postLike.deleteMany();
  await prisma.postAsset.deleteMany();
  await prisma.post.deleteMany();
  await prisma.portfolioShareLink.deleteMany();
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
    avatarFile: "avatar-01-aria.jpg",
    portfolioFiles: ["portfolio-01-leather-editorial.jpg", "portfolio-06-golden-hour.jpg", "portfolio-12-minimal-studio.jpg"],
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
    avatarFile: "avatar-02-kabir.jpg",
    portfolioFiles: ["portfolio-02-campus-street.jpg", "portfolio-04-bts-studio.jpg", "portfolio-09-urban-street.jpg"],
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
    avatarFile: "avatar-03-meera.jpg",
    portfolioFiles: ["portfolio-03-makeup-closeup.jpg", "portfolio-08-bold-makeup.jpg", "portfolio-11-bts-makeup.jpg"],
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
    avatarFile: "avatar-04-dev.jpg",
    portfolioFiles: ["portfolio-13-editing-desk.jpg", "portfolio-07-suit-studio.jpg"],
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
    avatarFile: "avatar-05-ria.jpg",
    portfolioFiles: ["portfolio-05-gear-flatlay.jpg", "portfolio-15-lights-gear.jpg", "portfolio-10-accessories.jpg"],
    gear: [
      { name: "Godox SL60", description: "Continuous LED with softbox" },
      { name: "Manfrotto tripod", description: "Lightweight travel tripod" },
      { name: "5-in-1 reflector", description: "Gold/silver/white/black/translucent" },
    ],
  });

  const isha = await createUser({
    email: "isha.runway@nift.ac.in",
    password,
    firstName: "Isha",
    lastName: "Bansal",
    department: "Fashion Design",
    semester: 4,
    roles: [Role.MODEL],
    bio: "Runway and catalogue. Strong posture, quick fittings.",
    avatarFile: "avatar-06-isha.jpg",
    portfolioFiles: ["portfolio-14-rain-street.jpg", "portfolio-17-runway-backstage.jpg"],
  });

  const arjun = await createUser({
    email: "arjun.street@nift.ac.in",
    password,
    firstName: "Arjun",
    lastName: "Reddy",
    department: "Fashion Communication",
    semester: 5,
    roles: [Role.PHOTOGRAPHER],
    bio: "Street and dusk documentary. Natural light first.",
    avatarFile: "avatar-07-arjun.jpg",
    portfolioFiles: ["portfolio-09-urban-street.jpg", "portfolio-02-campus-street.jpg"],
  });

  const navya = await createUser({
    email: "navya.creative@nift.ac.in",
    password,
    firstName: "Navya",
    lastName: "Iyer",
    department: "Fashion Communication",
    semester: 6,
    roles: [Role.CREATIVE_HEAD, Role.EDITOR],
    bio: "Moodboards, art direction, and look sequencing.",
    avatarFile: "avatar-08-navya.jpg",
    portfolioFiles: ["portfolio-16-group-lookbook.jpg", "portfolio-01-leather-editorial.jpg"],
  });

  const veera = await createUser({
    email: "veera.model@nift.ac.in",
    password,
    firstName: "Veera",
    lastName: "Malhotra",
    department: "Knitwear Design",
    semester: 3,
    roles: [Role.MODEL],
    bio: "Menswear and neutrals. Comfortable with long studio days.",
    avatarFile: "avatar-09-veera.jpg",
    portfolioFiles: ["portfolio-07-suit-studio.jpg", "portfolio-16-group-lookbook.jpg"],
  });

  const diya = await createUser({
    email: "diya.beauty@nift.ac.in",
    password,
    firstName: "Diya",
    lastName: "Sharma",
    department: "Fashion Design",
    semester: 5,
    roles: [Role.MAKEUP, Role.EDITOR],
    bio: "Beauty editorials and skin-forward retouch notes.",
    avatarFile: "avatar-10-diya.jpg",
    portfolioFiles: ["portfolio-03-makeup-closeup.jpg", "portfolio-18-fabric-detail.jpg"],
  });

  const samir = await createUser({
    email: "samir.glam@nift.ac.in",
    password,
    firstName: "Samir",
    lastName: "Khan",
    department: "Fashion Communication",
    semester: 4,
    roles: [Role.MAKEUP],
    bio: "Editorial glam and hair. Loves color stories.",
    avatarFile: "avatar-11-samir.jpg",
    portfolioFiles: ["portfolio-08-bold-makeup.jpg", "portfolio-11-bts-makeup.jpg"],
  });

  const tara = await createUser({
    email: "tara.accessories@nift.ac.in",
    password,
    firstName: "Tara",
    lastName: "Joshi",
    department: "Accessory Design",
    semester: 2,
    roles: [Role.MODEL, Role.EQUIPMENT],
    bio: "Accessory model + small props kit for detail shots.",
    avatarFile: "avatar-12-tara.jpg",
    portfolioFiles: ["portfolio-10-accessories.jpg", "portfolio-18-fabric-detail.jpg", "portfolio-05-gear-flatlay.jpg"],
  });

  const openModel = await prisma.request.create({
    data: {
      ownerId: kabir.id,
      type: RequestType.MODEL,
      title: "Editorial model for campus courtyard lookbook",
      status: RequestStatus.OPEN,
      requirementsJson: JSON.stringify({
        gender: "Woman",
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
        gender: "Prefer not to say",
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

  const posts: { authorId: string; caption: string; files: string[] }[] = [
    {
      authorId: kabir.id,
      caption: "Courtyard lookbook test frames — soft afternoon light.",
      files: [
        "portfolio-02-campus-street.jpg",
        "portfolio-06-golden-hour.jpg",
        "portfolio-07-suit-studio.jpg",
      ],
    },
    {
      authorId: aria.id,
      caption: "Studio neutrals wrap. Thanks Kabir for the calm direction.",
      files: ["portfolio-12-minimal-studio.jpg"],
    },
    {
      authorId: meera.id,
      caption: "Soft glam close-ups from last night’s beauty desk.",
      files: ["portfolio-03-makeup-closeup.jpg"],
    },
    {
      authorId: arjun.id,
      caption: "Urban denim walk — dusk neon spill.",
      files: ["portfolio-09-urban-street.jpg"],
    },
    {
      authorId: navya.id,
      caption: "Neutrals group board for the accessory drop.",
      files: ["portfolio-16-group-lookbook.jpg"],
    },
    {
      authorId: ria.id,
      caption: "Kit check before weekend loans — softboxes + RGB ready.",
      files: ["portfolio-15-lights-gear.jpg"],
    },
    {
      authorId: isha.id,
      caption: "Rain trench frames. Umbrella save the day.",
      files: ["portfolio-14-rain-street.jpg"],
    },
    {
      authorId: samir.id,
      caption: "Magenta/orange graphic glam experiment.",
      files: ["portfolio-08-bold-makeup.jpg"],
    },
  ];

  const createdPosts = [];
  for (const post of posts) {
    const created = await prisma.post.create({
      data: {
        authorId: post.authorId,
        caption: post.caption,
        assets: {
          create: post.files.map((file, i) => ({
            path: seedPublic(`seed/portfolio/${file}`),
            mimeType: "image/jpeg",
            kind: AssetKind.IMAGE,
            sortOrder: i,
          })),
        },
      },
    });
    createdPosts.push(created);
  }

  // Sample likes (one per user per post via unique constraint)
  if (createdPosts[0]) {
    await prisma.postLike.create({
      data: { postId: createdPosts[0].id, userId: aria.id },
    });
    await prisma.postLike.create({
      data: { postId: createdPosts[0].id, userId: meera.id },
    });
  }
  if (createdPosts[1]) {
    await prisma.postLike.create({
      data: { postId: createdPosts[1].id, userId: kabir.id },
    });
  }

  const ariaShareToken = randomBytes(24).toString("base64url");
  await prisma.portfolioShareLink.create({
    data: {
      userId: aria.id,
      token: ariaShareToken,
    },
  });
  console.log("Demo portfolio share path: /p/" + ariaShareToken);

  // Tier-compliant sample graph (sem→tier: 1–2→1, 3–4→2, 5–6→3, 7–8→4)
  // MENTOR: tara (sem2/t1) → kabir (sem6/t3) — senior mentor
  await prisma.mentorRequest.create({
    data: {
      fromUserId: tara.id,
      toUserId: kabir.id,
      kind: MentorKind.MENTOR,
      status: MentorStatus.ACCEPTED,
    },
  });

  // BUDDY peer pending: meera (sem4/t2) → isha (sem4/t2)
  await prisma.mentorRequest.create({
    data: {
      fromUserId: meera.id,
      toUserId: isha.id,
      kind: MentorKind.BUDDY,
      status: MentorStatus.PENDING,
    },
  });

  // BUDDY junior: kabir (sem6/t3) → ria (sem3/t2)
  await prisma.mentorRequest.create({
    data: {
      fromUserId: kabir.id,
      toUserId: ria.id,
      kind: MentorKind.BUDDY,
      status: MentorStatus.ACCEPTED,
    },
  });

  // BUDDY peer: aria (sem5/t3) → diya (sem5/t3)
  await prisma.mentorRequest.create({
    data: {
      fromUserId: aria.id,
      toUserId: diya.id,
      kind: MentorKind.BUDDY,
      status: MentorStatus.ACCEPTED,
    },
  });

  // MENTOR: meera (sem4/t2) → dev (sem7/t4)
  await prisma.mentorRequest.create({
    data: {
      fromUserId: meera.id,
      toUserId: dev.id,
      kind: MentorKind.MENTOR,
      status: MentorStatus.ACCEPTED,
    },
  });

  const all = [aria, kabir, meera, dev, ria, isha, arjun, navya, veera, diya, samir, tara];
  console.log("Seed complete.");
  console.log("Demo password for all users:", password);
  console.log(all.map((u) => u.email).join("\n"));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
