"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AppBar,
  Box,
  Button,
  Drawer,
  IconButton,
  Stack,
  Toolbar,
  Typography,
  BottomNavigation,
  BottomNavigationAction,
  Paper,
} from "@mui/material";
import MenuIcon from "@mui/icons-material/Menu";
import ForumOutlinedIcon from "@mui/icons-material/ForumOutlined";
import HomeOutlinedIcon from "@mui/icons-material/HomeOutlined";
import AssignmentOutlinedIcon from "@mui/icons-material/AssignmentOutlined";
import ChatBubbleOutlineIcon from "@mui/icons-material/ChatBubbleOutline";
import PersonOutlineIcon from "@mui/icons-material/PersonOutline";
import { signOut, useSession } from "next-auth/react";
import { LeftRail, type SidebarMe } from "@/components/layout/LeftRail";
import { RightRail } from "@/components/layout/RightRail";
import { UserAvatar } from "@/components/UserAvatar";

type SidebarPayload = {
  me: SidebarMe;
  threads: {
    id: string;
    requestTitle: string;
    peer: {
      id: string;
      firstName: string;
      lastName: string;
      avatarPath?: string | null;
    };
    lastMessage: { body: string; createdAt: string } | null;
    unread: number;
  }[];
  pendingMentor: {
    id: string;
    kind: "BUDDY" | "MENTOR";
    fromUser: {
      id: string;
      firstName: string;
      lastName: string;
      avatarPath?: string | null;
      department?: string;
    };
  }[];
  suggested: {
    id: string;
    firstName: string;
    lastName: string;
    department: string;
    avatarPath?: string | null;
    roles?: { role: string }[];
  }[];
};

const authPages = ["/login", "/register"];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data, status } = useSession();
  const authed = Boolean(data?.user);
  const isAuthPage = authPages.some((p) => pathname.startsWith(p));

  const [sidebar, setSidebar] = useState<SidebarPayload | null>(null);
  const [leftOpen, setLeftOpen] = useState(false);
  const [rightOpen, setRightOpen] = useState(false);

  const loadSidebar = useCallback(async () => {
    if (!authed) {
      setSidebar(null);
      return;
    }
    const res = await fetch("/api/sidebar");
    if (!res.ok) return;
    const json = await res.json();
    setSidebar(json);
  }, [authed]);

  useEffect(() => {
    void loadSidebar();
  }, [loadSidebar, pathname]);

  async function respondMentor(id: string, action: "accept" | "decline") {
    await fetch(`/api/mentor-requests/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    await loadSidebar();
    router.refresh();
  }

  const bottomValue =
    pathname === "/"
      ? "/"
      : pathname.startsWith("/board") || pathname.startsWith("/requests")
        ? "/board"
        : pathname.startsWith("/chat")
          ? "/chat"
          : pathname.startsWith("/profile")
            ? "/profile"
            : false;

  const unreadTotal = sidebar?.threads.reduce((s, t) => s + (t.unread || 0), 0) || 0;

  if (!authed || isAuthPage || status === "loading") {
    return (
      <Box
        sx={{
          minHeight: "100vh",
          background:
            "radial-gradient(1200px 500px at 10% -10%, rgba(196,92,38,0.12), transparent), radial-gradient(900px 400px at 100% 0%, rgba(26,58,74,0.12), transparent), linear-gradient(180deg, #f7f3ec 0%, #ebe4d7 100%)",
        }}
      >
        <AppBar
          position="sticky"
          color="transparent"
          elevation={0}
          sx={{
            backdropFilter: "blur(10px)",
            borderBottom: "1px solid rgba(26,58,74,0.08)",
            backgroundColor: "rgba(247,243,236,0.9)",
          }}
        >
          <Toolbar sx={{ gap: 1.5, minHeight: 56 }}>
            <Typography
              component={Link}
              href="/"
              variant="h6"
              sx={{ color: "primary.main", textDecoration: "none" }}
            >
              NIFT
            </Typography>
            <Box sx={{ flexGrow: 1 }} />
            {!authed && (
              <Stack direction="row" spacing={1}>
                <Button component={Link} href="/login" size="small" sx={{ minHeight: 40 }}>
                  Log in
                </Button>
                <Button
                  component={Link}
                  href="/register"
                  variant="contained"
                  size="small"
                  sx={{ minHeight: 40 }}
                >
                  Register
                </Button>
              </Stack>
            )}
          </Toolbar>
        </AppBar>
        <Box sx={{ maxWidth: 560, mx: "auto", px: 2, py: 3 }}>{children}</Box>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        minHeight: "100vh",
        pb: { xs: 9, md: 2 },
        background:
          "radial-gradient(1000px 420px at 8% -8%, rgba(196,92,38,0.1), transparent), radial-gradient(800px 360px at 100% 0%, rgba(26,58,74,0.1), transparent), linear-gradient(180deg, #f4f0e8 0%, #ebe4d7 100%)",
      }}
    >
      <AppBar
        position="sticky"
        color="transparent"
        elevation={0}
        sx={{
          backdropFilter: "blur(10px)",
          borderBottom: "1px solid rgba(26,58,74,0.08)",
          backgroundColor: "rgba(247,243,236,0.92)",
        }}
      >
        <Toolbar sx={{ gap: 1, minHeight: 56, px: { xs: 1, md: 2 } }}>
          <IconButton
            edge="start"
            onClick={() => setLeftOpen(true)}
            sx={{ display: { md: "none" }, minWidth: 44, minHeight: 44 }}
            aria-label="Open menu"
          >
            <MenuIcon />
          </IconButton>
          <Typography
            component={Link}
            href="/"
            variant="h6"
            sx={{ color: "primary.main", textDecoration: "none", mr: 1 }}
          >
            NIFT
          </Typography>
          <Box sx={{ flexGrow: 1 }} />
          <IconButton
            onClick={() => setRightOpen(true)}
            sx={{ display: { md: "none" }, minWidth: 44, minHeight: 44 }}
            aria-label="Open messages"
          >
            <ForumOutlinedIcon />
          </IconButton>
          {sidebar?.me && (
            <UserAvatar
              name={`${sidebar.me.firstName} ${sidebar.me.lastName}`}
              avatarPath={sidebar.me.avatarPath}
              size={36}
            />
          )}
          <Button size="small" onClick={() => signOut({ callbackUrl: "/login" })} sx={{ minHeight: 40 }}>
            Sign out
          </Button>
        </Toolbar>
      </AppBar>

      <Box
        sx={{
          maxWidth: 1280,
          mx: "auto",
          px: { xs: 1.25, sm: 2 },
          pt: { xs: 1.5, md: 2 },
          display: "grid",
          gap: 2,
          gridTemplateColumns: {
            xs: "1fr",
            md: "240px minmax(0, 1fr) 300px",
            lg: "260px minmax(0, 640px) 320px",
          },
          justifyContent: "center",
          alignItems: "start",
        }}
      >
        <Box sx={{ display: { xs: "none", md: "block" }, position: "sticky", top: 72 }}>
          <LeftRail me={sidebar?.me || null} />
        </Box>

        <Box component="main" sx={{ minWidth: 0 }}>
          {children}
        </Box>

        <Box sx={{ display: { xs: "none", md: "block" }, position: "sticky", top: 72 }}>
          <RightRail
            threads={sidebar?.threads || []}
            pendingMentor={sidebar?.pendingMentor || []}
            suggested={sidebar?.suggested || []}
            onRespond={respondMentor}
          />
        </Box>
      </Box>

      <Drawer open={leftOpen} onClose={() => setLeftOpen(false)} PaperProps={{ sx: { width: 300, p: 1.5 } }}>
        <LeftRail me={sidebar?.me || null} />
      </Drawer>
      <Drawer
        anchor="right"
        open={rightOpen}
        onClose={() => setRightOpen(false)}
        PaperProps={{ sx: { width: 320, p: 1.5 } }}
      >
        <RightRail
          threads={sidebar?.threads || []}
          pendingMentor={sidebar?.pendingMentor || []}
          suggested={sidebar?.suggested || []}
          onRespond={async (id, action) => {
            await respondMentor(id, action);
            setRightOpen(false);
          }}
        />
      </Drawer>

      <Paper
        sx={{
          display: { xs: "block", md: "none" },
          position: "fixed",
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 1200,
          borderTop: "1px solid rgba(26,58,74,0.1)",
        }}
        elevation={8}
      >
        <BottomNavigation
          showLabels
          value={bottomValue}
          onChange={(_, value) => {
            if (typeof value === "string") router.push(value);
          }}
          sx={{ height: 64, "& .MuiBottomNavigationAction-root": { minWidth: 64, py: 1 } }}
        >
          <BottomNavigationAction label="Home" value="/" icon={<HomeOutlinedIcon />} />
          <BottomNavigationAction label="Requests" value="/board" icon={<AssignmentOutlinedIcon />} />
          <BottomNavigationAction
            label="Messages"
            value="/chat"
            icon={
              <Box sx={{ position: "relative" }}>
                <ChatBubbleOutlineIcon />
                {unreadTotal > 0 && (
                  <Box
                    sx={{
                      position: "absolute",
                      top: -4,
                      right: -8,
                      bgcolor: "secondary.main",
                      color: "white",
                      borderRadius: 999,
                      fontSize: 10,
                      px: 0.5,
                      minWidth: 16,
                      textAlign: "center",
                      lineHeight: "16px",
                    }}
                  >
                    {unreadTotal}
                  </Box>
                )}
              </Box>
            }
          />
          <BottomNavigationAction label="Profile" value="/profile" icon={<PersonOutlineIcon />} />
        </BottomNavigation>
      </Paper>
    </Box>
  );
}
