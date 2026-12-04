import { createServer } from "http";
import { parse } from "url";
import { loadEnvConfig } from "@next/env";
import next from "next";
import { Server as SocketServer } from "socket.io";
import { PrismaClient } from "@prisma/client";

// Load .env / .env.local before Auth.js or Prisma read process.env
// (important for the custom server path, including Windows setups).
loadEnvConfig(process.cwd());

const dev = process.env.NODE_ENV !== "production";
const hostname = process.env.HOSTNAME || "localhost";
const port = Number(process.env.PORT || 3000);

const app = next({ dev, hostname, port });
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

          const recipientId =
            conversation.ownerId === userId
              ? conversation.applicantId
              : conversation.ownerId;
          await prisma.notification.create({
            data: {
              userId: recipientId,
              type: "MESSAGE",
              title: "New chat message",
              body: `${message.sender.firstName}: ${body.trim().slice(0, 120)}`,
              href: `/chat/${conversationId}`,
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

  httpServer.listen(port, () => {
    console.log(`> NIFT ready on http://${hostname}:${port}`);
  });
});
