"use client";

import { createTheme } from "@mui/material/styles";

export const theme = createTheme({
  palette: {
    mode: "light",
    primary: { main: "#1a3a4a", contrastText: "#f7f3ec" },
    secondary: { main: "#c45c26" },
    background: { default: "#f3efe6", paper: "#fffdf8" },
    text: { primary: "#1c2428", secondary: "#5a6670" },
  },
  typography: {
    fontFamily: "var(--font-source-sans), \"Helvetica Neue\", Arial, sans-serif",
    h1: { fontFamily: "var(--font-fraunces), Georgia, serif", fontWeight: 600 },
    h2: { fontFamily: "var(--font-fraunces), Georgia, serif", fontWeight: 600 },
    h3: { fontFamily: "var(--font-fraunces), Georgia, serif", fontWeight: 600 },
    h4: { fontFamily: "var(--font-fraunces), Georgia, serif", fontWeight: 600 },
    h5: { fontFamily: "var(--font-fraunces), Georgia, serif", fontWeight: 600 },
    h6: { fontFamily: "var(--font-fraunces), Georgia, serif", fontWeight: 600 },
    button: { textTransform: "none", fontWeight: 600 },
  },
  shape: { borderRadius: 12 },
  components: {
    MuiButton: {
      styleOverrides: {
        root: { borderRadius: 999 },
      },
    },
    MuiPaper: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: {
          border: "1px solid rgba(26,58,74,0.08)",
          backgroundImage: "none",
        },
      },
    },
    MuiContainer: {
      defaultProps: { maxWidth: false },
    },
  },
});
