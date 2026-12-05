import { createServer } from "http";
import { parse } from "url";
import { loadEnvConfig } from "@next/env";
import next from "next";
import { Server as SocketServer } from "socket.io";
import { PrismaClient } from "@prisma/client";
import { assertAuthSecretForRuntime } from "./src/lib/auth-secret";
import { sanitizeAuthUrlEnvForRuntime } from "./src/lib/public-origin";

// Load .env / .env.local before Auth.js or Prisma read process.env
// (important for the custom server path, including Windows setups).
loadEnvConfig(process.cwd());

const dev = process.env.NODE_ENV !== "production";
// Bind all interfaces for Docker/Fly. Do not use OS HOSTNAME (Fly sets that
// to the machine name). Override with LISTEN_HOST if needed.
const listenHost = process.env.LISTEN_HOST || "0.0.0.0";
const port = Number(process.env.PORT || 3000);

// Fail fast at boot when AUTH_SECRET is missing in production (Fly secrets
// are runtime-only; do not wait for the first auth request).
assertAuthSecretForRuntime();

// Ignore AUTH_URL / NEXTAUTH_URL when they point at localhost in production —
// Auth.js would otherwise override Host / X-Forwarded-* and redirect there.
sanitizeAuthUrlEnvForRuntime();

// Do NOT pass listenHost (0.0.0.0) as Next's `hostname` — Auth.js would mint
// callback URLs like https://0.0.0.0:3000. Listen on 0.0.0.0 below; let Auth.js
// trust Host / X-Forwarded-* (trustHost + AUTH_TRUST_HOST) for the public URL.
const app = next({ dev, port });
const handle = app.getRequestHandler();
const prisma = new PrismaClient();

app.prepare().then(() => {
  const httpServer = createServer((req, res) => {
    const parsedUrl = parse(req.url!, true);
    handle(req, res, parsedUrl);
  });

  const io = new SocketServer(httpServer, {
    path: "/api/socketio",
    addTrailingSlash: false,
  });

  io.on("connection", (socket) => {
    socket.on("join", ({ conversationId }: { conversationId: string }) => {
      if (conversationId) socket.join(`conversation:${conversationId}`);
    });

    socket.on("leave", ({ conversationId }: { conversationId: string }) => {
      if (conversationId) socket.leave(`conversation:${conversationId}`);
    });

    socket.on(
      "send_message",
      async (payload: { conversationId: string; body: string; userId: string }) => {
        try {
          const { conversationId, body, userId } = payload;
          if (!conversationId || !body?.trim() || !userId) return;

          const conversation = await prisma.conversation.findUnique({
            where: { id: conversationId },
          });
          if (!conversation) return;
          if (conversation.ownerId !== userId && conversation.applicantId !== userId) {
            return;
          }

          const message = await prisma.message.create({
            data: {
              conversationId,
              senderId: userId,
              body: body.trim(),
            },
            include: {
              sender: { select: { id: true, firstName: true, lastName: true } },
            },
          });

          io.to(`conversation:${conversationId}`).emit("message", {
            ...message,
            createdAt: message.createdAt.toISOString(),
          });
        } catch (err) {
          console.error("socket send_message error", err);
        }
      }
    );
  });

  httpServer.listen(port, listenHost, () => {
    console.log(`> NIFT Crew ready on http://${listenHost}:${port}`);
  });
});
