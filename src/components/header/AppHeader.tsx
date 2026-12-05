"use client";

import { useEffect, useRef, useState } from "react";
import { AppBar, Box, IconButton, Stack, Toolbar } from "@mui/material";
import MenuIcon from "@mui/icons-material/Menu";
import SearchIcon from "@mui/icons-material/Search";
import CloseIcon from "@mui/icons-material/Close";
import { BrandLogo } from "@/components/BrandLogo";
import { brandColors } from "@/theme";
import { GlobalSearch } from "@/components/header/GlobalSearch";
import { CreateMenu } from "@/components/header/CreateMenu";
import { NotificationBell } from "@/components/header/NotificationBell";
import { HelpMenu } from "@/components/header/HelpMenu";
import { UserMenu } from "@/components/header/UserMenu";

type Props = {
  me: {
    firstName: string;
    lastName: string;
    avatarPath?: string | null;
  } | null;
  onOpenLeft: () => void;
};

export function AppHeader({ me, onOpenLeft }: Props) {
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const name = me ? `${me.firstName} ${me.lastName}` : "Account";

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      const typing =
        tag === "input" ||
        tag === "textarea" ||
        tag === "select" ||
        target?.isContentEditable;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setMobileSearchOpen(true);
        requestAnimationFrame(() => {
          searchInputRef.current?.focus();
          searchInputRef.current?.select();
        });
        return;
      }

      if (!typing && e.key === "/" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        setMobileSearchOpen(true);
        requestAnimationFrame(() => {
          searchInputRef.current?.focus();
          searchInputRef.current?.select();
        });
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <>
      <AppBar
        position="sticky"
        elevation={0}
        sx={{
          backgroundColor: brandColors.indigo,
          borderBottom: "none",
        }}
      >
        <Toolbar
          sx={{
            gap: { xs: 0.5, md: 1.5 },
            minHeight: 56,
            px: { xs: 1, md: 2 },
            maxWidth: 1400,
            width: "100%",
            mx: "auto",
          }}
        >
          {mobileSearchOpen ? (
            <Stack
              direction="row"
              spacing={1}
              alignItems="center"
              sx={{ width: "100%", minWidth: 0 }}
            >
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <GlobalSearch
                  compact
                  autoFocus
                  inputRef={searchInputRef}
                  onClose={() => setMobileSearchOpen(false)}
                />
              </Box>
              <IconButton
                aria-label="Close search"
                onClick={() => setMobileSearchOpen(false)}
                sx={{ color: "#fff", minWidth: 44, minHeight: 44 }}
              >
                <CloseIcon />
              </IconButton>
            </Stack>
          ) : (
            <>
              <IconButton
                edge="start"
                onClick={onOpenLeft}
                sx={{
                  display: { md: "none" },
                  minWidth: 44,
                  minHeight: 44,
                  color: "#fff",
                }}
                aria-label="Open menu"
              >
                <MenuIcon />
              </IconButton>

              <Box sx={{ display: "flex", alignItems: "center", minWidth: 0, flexShrink: 0 }}>
                <BrandLogo href="/feed" invert size={34} compactWordmark />
              </Box>

              <Box
                sx={{
                  display: { xs: "none", md: "block" },
                  flex: 1,
                  maxWidth: 560,
                  mx: "auto",
                  minWidth: 0,
                  px: 1,
                }}
              >
                <GlobalSearch inputRef={searchInputRef} />
              </Box>

              <Box sx={{ flexGrow: { xs: 1, md: 0 } }} />

              <Stack
                direction="row"
                spacing={{ xs: 0, sm: 0.5 }}
                alignItems="center"
                sx={{ flexShrink: 0 }}
              >
                <IconButton
                  onClick={() => {
                    setMobileSearchOpen(true);
                    requestAnimationFrame(() => searchInputRef.current?.focus());
                  }}
                  aria-label="Search"
                  sx={{
                    display: { md: "none" },
                    color: "#fff",
                    minWidth: 44,
                    minHeight: 44,
                  }}
                >
                  <SearchIcon />
                </IconButton>

                <CreateMenu />
                <NotificationBell />
                <HelpMenu />
                {me && (
                  <UserMenu name={name} avatarPath={me.avatarPath} compact />
                )}
              </Stack>
            </>
          )}
        </Toolbar>
      </AppBar>

      <CreateMenu variant="fab" />
    </>
  );
}
