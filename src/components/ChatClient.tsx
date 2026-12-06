"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { io, Socket } from "socket.io-client";
import {
  Alert,
  Box,
  Button,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { ChatMessageBody } from "@/components/ChatMessageBody";
import { brandColors } from "@/theme";

type Message = {
  id: string;
  body: string;
  createdAt: string;
  senderId: string;
  sender: { id: string; firstName: string; lastName: string };
};

type Props = {
  conversationId: string;
  currentUserId: string;
  title: string;
  peerName: string;
  initialMessages: Message[];
};

export function ChatClient({
  conversationId,
  currentUserId,
  title,
  peerName,
  initialMessages,
}: Props) {
  const [messages, setMessages] = useState(initialMessages);
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [connected, setConnected] = useState(false);
  const listRef = useRef<HTMLDivElement | null>(null);

  const socket: Socket | null = useMemo(() => {
    if (typeof window === "undefined") return null;
    return io({ path: "/api/socketio", autoConnect: true });
  }, []);

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const scrollToEnd = () => {
      el.scrollTop = el.scrollHeight;
    };
    scrollToEnd();
    // Preview cards load async and grow the thread — keep the latest message in view.
    const ro = new ResizeObserver(scrollToEnd);
    ro.observe(el);
    return () => ro.disconnect();
  }, [messages]);

  useEffect(() => {
    if (!socket) return;
    const onConnect = () => {
      setConnected(true);
      socket.emit("join", { conversationId });
    };
    const onDisconnect = () => setConnected(false);
    const onMessage = (message: Message) => {
      setMessages((prev) =>
        prev.some((m) => m.id === message.id) ? prev : [...prev, message]
      );
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("message", onMessage);
    if (socket.connected) onConnect();

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("message", onMessage);
      socket.emit("leave", { conversationId });
    };
  }, [socket, conversationId]);

  async function send(e: FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    setError("");
    const text = body.trim();
    setBody("");

    // Prefer socket; fall back to REST
    if (socket?.connected) {
      socket.emit("send_message", { conversationId, body: text, userId: currentUserId });
      return;
    }

    const res = await fetch(`/api/conversations/${conversationId}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body: text }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Send failed");
      return;
    }
    const data = await res.json();
    setMessages((prev) => [...prev, data.message]);
  }

  return (
    <Stack spacing={2} sx={{ height: "70vh" }}>
      <Box>
        <Typography variant="h5">{title}</Typography>
        <Typography color="text.secondary">
          Chat with {peerName} {connected ? "· live" : "· reconnecting…"}
        </Typography>
      </Box>
      {error && <Alert severity="error">{error}</Alert>}
      <Paper
        ref={listRef}
        sx={{
          flex: 1,
          p: 2,
          overflowY: "auto",
          display: "flex",
          flexDirection: "column",
          gap: 1.5,
          bgcolor: "background.default",
        }}
      >
        {messages.map((m) => {
          const mine = m.senderId === currentUserId;
          return (
            <Box
              key={m.id}
              sx={{
                alignSelf: mine ? "flex-end" : "flex-start",
                maxWidth: "80%",
                px: 1.5,
                py: 1,
                borderRadius: 2,
                bgcolor: mine ? "primary.dark" : "background.paper",
                color: "text.primary",
                border: mine ? "none" : "1px solid",
                borderColor: "divider",
                boxShadow: mine ? brandColors.glowSoft : "none",
              }}
            >
              <Typography variant="caption" sx={{ opacity: 0.8 }}>
                {m.sender.firstName}
              </Typography>
              <ChatMessageBody body={m.body} mine={mine} />
            </Box>
          );
        })}
      </Paper>
      <Stack component="form" direction="row" spacing={1} onSubmit={send}>
        <TextField
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Write a message — paste a portfolio share link for a preview"
          fullWidth
          size="small"
        />
        <Button type="submit" variant="contained">
          Send
        </Button>
      </Stack>
    </Stack>
  );
}
