"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AppBar,
  Box,
  Button,
  Drawer,
  Stack,
  Toolbar,
  BottomNavigation,
  BottomNavigationAction,
  Paper,
} from "@mui/material";
import HomeOutlinedIcon from "@mui/icons-material/HomeOutlined";
import AssignmentOutlinedIcon from "@mui/icons-material/AssignmentOutlined";
import ChatBubbleOutlineIcon from "@mui/icons-material/ChatBubbleOutline";
import PersonOutlineIcon from "@mui/icons-material/PersonOutline";
import { useSession } from "next-auth/react";
import { LeftRail, type SidebarMe } from "@/components/layout/LeftRail";
import { RightRail } from "@/components/layout/RightRail";
import { BrandLogo } from "@/components/BrandLogo";
import { AppHeader } from "@/components/header/AppHeader";
import { brandColors } from "@/theme";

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
  const isLanding = pathname === "/";
  const isPublicShare = pathname.startsWith("/p/");

  const [sidebar, setSidebar] = useState<SidebarPayload | null>(null);
  const [leftOpen, setLeftOpen] = useState(false);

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
    pathname === "/feed" || pathname === "/"
      ? "/feed"
      : pathname.startsWith("/board") || pathname.startsWith("/requests")
        ? "/board"
        : pathname.startsWith("/chat")
          ? "/chat"
          : pathname.startsWith("/profile")
            ? "/profile"
            : false;

  const unreadTotal = sidebar?.threads.reduce((s, t) => s + (t.unread || 0), 0) || 0;

  if ((isLanding || isPublicShare) && !authed) {
    return <>{children}</>;
  }

  if (!authed || isAuthPage || status === "loading") {
    return (
      <Box
        sx={{
          minHeight: "100vh",
          background: `radial-gradient(1100px 480px at 12% -12%, rgba(0,180,255,0.08), transparent), radial-gradient(900px 420px at 100% 0%, rgba(123,92,255,0.1), transparent), ${brandColors.surface}`,
        }}
      >
        <AppBar position="sticky" elevation={0}>
          <Toolbar sx={{ gap: 1.5, minHeight: 56 }}>
            <BrandLogo href="/" invert size={34} />
            <Box sx={{ flexGrow: 1 }} />
            {!authed && (
              <Stack direction="row" spacing={1}>
                <Button
                  component={Link}
                  href="/login"
                  size="small"
                  sx={{
                    minHeight: 40,
                    color: "text.primary",
                    borderColor: "rgba(0,180,255,0.35)",
                  }}
                  variant="outlined"
                >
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
        background: `radial-gradient(1000px 420px at 8% -8%, rgba(0,180,255,0.07), transparent), radial-gradient(800px 360px at 100% 0%, rgba(123,92,255,0.08), transparent), ${brandColors.surface}`,
      }}
    >
      <AppHeader me={sidebar?.me || null} onOpenLeft={() => setLeftOpen(true)} />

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

      <Paper
        sx={{
          display: { xs: "block", md: "none" },
          position: "fixed",
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 1200,
          borderTop: "1px solid",
          borderColor: "divider",
          borderRadius: 0,
          backgroundColor: "background.paper",
        }}
        elevation={0}
      >
        <BottomNavigation
          showLabels
          value={bottomValue}
          onChange={(_, value) => {
            if (typeof value === "string") router.push(value);
          }}
          sx={{ height: 64, "& .MuiBottomNavigationAction-root": { minWidth: 64, py: 1 } }}
        >
          <BottomNavigationAction label="Home" value="/feed" icon={<HomeOutlinedIcon />} />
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
                      bgcolor: "primary.main",
                      color: "background.default",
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
