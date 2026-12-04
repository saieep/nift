"use client";

import { createTheme, alpha } from "@mui/material/styles";

const indigo = "#1A1635";
const indigoSoft = "#2A2358";
const lavenderBg = "#F4F1FB";
const magenta = "#E0247B";
const orange = "#FF6B35";
const gradient = `linear-gradient(135deg, ${magenta} 0%, ${orange} 100%)`;

export const theme = createTheme({
  palette: {
    mode: "light",
    primary: { main: indigo, light: indigoSoft, contrastText: "#FFFFFF" },
    secondary: { main: magenta, contrastText: "#FFFFFF" },
    background: { default: lavenderBg, paper: "#FFFFFF" },
    text: { primary: indigo, secondary: "#5B5678" },
    divider: "rgba(26,22,53,0.08)",
  },
  typography: {
    fontFamily: 'var(--font-plus-jakarta), "Helvetica Neue", Arial, sans-serif',
    h1: { fontFamily: "var(--font-plus-jakarta), sans-serif", fontWeight: 700 },
    h2: { fontFamily: "var(--font-plus-jakarta), sans-serif", fontWeight: 700 },
    h3: { fontFamily: "var(--font-plus-jakarta), sans-serif", fontWeight: 700 },
    h4: { fontFamily: "var(--font-plus-jakarta), sans-serif", fontWeight: 700 },
    h5: { fontFamily: "var(--font-plus-jakarta), sans-serif", fontWeight: 700 },
    h6: { fontFamily: "var(--font-plus-jakarta), sans-serif", fontWeight: 700 },
    button: { textTransform: "none", fontWeight: 600 },
  },
  shape: { borderRadius: 16 },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          backgroundColor: lavenderBg,
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 999,
          boxShadow: "none",
        },
        containedPrimary: {
          backgroundImage: gradient,
          backgroundColor: magenta,
          color: "#fff",
          "&:hover": {
            backgroundImage: `linear-gradient(135deg, #C71E6B 0%, #E85A28 100%)`,
            boxShadow: "0 6px 18px rgba(224,36,123,0.28)",
          },
        },
        outlinedPrimary: {
          borderColor: alpha(indigo, 0.22),
          "&:hover": {
            borderColor: indigo,
            backgroundColor: alpha(indigo, 0.04),
          },
        },
      },
    },
    MuiPaper: {
      defaultProps: { elevation: 1 },
      styleOverrides: {
        root: {
          border: "1px solid rgba(26,22,53,0.05)",
          backgroundImage: "none",
          borderRadius: 16,
          boxShadow: "0 1px 2px rgba(26,22,53,0.04), 0 4px 16px rgba(26,22,53,0.05)",
        },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundImage: "none",
        },
      },
    },
    MuiListItemButton: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          "&.Mui-selected": {
            backgroundImage: gradient,
            color: "#fff",
            "& .MuiListItemIcon-root": { color: "#fff" },
            "&:hover": {
              backgroundImage: `linear-gradient(135deg, #C71E6B 0%, #E85A28 100%)`,
            },
          },
        },
      },
    },
    MuiBottomNavigationAction: {
      styleOverrides: {
        root: {
          "&.Mui-selected": {
            color: magenta,
          },
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: { fontWeight: 600 },
        colorSecondary: {
          backgroundImage: gradient,
          color: "#fff",
        },
      },
    },
    MuiContainer: {
      defaultProps: { maxWidth: false },
    },
  },
});

export const brandColors = {
  indigo,
  indigoSoft,
  lavenderBg,
  magenta,
  orange,
  gradient,
};
