"use client";

import { createTheme, alpha } from "@mui/material/styles";

/** Illuminating blue / black / purple — single source of truth */
export const tokens = {
  surface: {
    base: "#050508",
    raised: "#0C0C12",
    elevated: "#101018",
  },
  text: {
    primary: "#F5F7FF",
    secondary: "#9AA8C7",
  },
  blue: {
    soft: "#00B4FF",
    mid: "#3D8BFF",
    cyan: "#00E5FF",
    deep: "#0066FF",
    accent: "#00D4FF",
  },
  purple: {
    main: "#7B5CFF",
    deep: "#5B4BFF",
    soft: "#8B6CFF",
  },
  border: {
    subtle: "rgba(154, 168, 199, 0.12)",
    strong: "rgba(0, 180, 255, 0.35)",
    violet: "rgba(123, 92, 255, 0.4)",
  },
} as const;

export const brandColors = {
  ...tokens,
  surface: tokens.surface.base,
  surfaceRaised: tokens.surface.raised,
  surfaceElevated: tokens.surface.elevated,
  textPrimary: tokens.text.primary,
  textSecondary: tokens.text.secondary,
  blue: tokens.blue.soft,
  blueMid: tokens.blue.mid,
  cyan: tokens.blue.cyan,
  blueDeep: tokens.blue.deep,
  purple: tokens.purple.main,
  purpleDeep: tokens.purple.deep,
  purpleSoft: tokens.purple.soft,
  /** CTA / Create / primary contained: blue → cyan → purple */
  gradient: `linear-gradient(135deg, ${tokens.blue.deep} 0%, ${tokens.blue.accent} 52%, ${tokens.purple.main} 100%)`,
  gradientHover: `linear-gradient(135deg, #0052CC 0%, #00B8E0 52%, #6B4CE6 100%)`,
  gradientBorder: `linear-gradient(135deg, ${tokens.blue.deep} 0%, ${tokens.blue.accent} 50%, ${tokens.purple.main} 100%)`,
  glowSoft: `0 0 18px ${alpha(tokens.blue.soft, 0.35)}, 0 0 36px ${alpha(tokens.purple.main, 0.18)}`,
  glowStrong: `0 0 22px ${alpha(tokens.blue.soft, 0.45)}, 0 4px 28px ${alpha(tokens.blue.deep, 0.35)}`,
  focusRing: `0 0 0 2px ${tokens.surface.base}, 0 0 0 4px ${alpha(tokens.blue.soft, 0.85)}`,
};

const { surface, text, blue, purple, border } = tokens;

export const theme = createTheme({
  palette: {
    mode: "dark",
    primary: {
      main: blue.soft,
      light: blue.cyan,
      dark: blue.deep,
      contrastText: text.primary,
    },
    secondary: {
      main: purple.main,
      light: purple.soft,
      dark: purple.deep,
      contrastText: text.primary,
    },
    background: {
      default: surface.base,
      paper: surface.raised,
    },
    text: {
      primary: text.primary,
      secondary: text.secondary,
    },
    divider: border.subtle,
    action: {
      hover: alpha(blue.soft, 0.08),
      selected: alpha(blue.soft, 0.14),
      focus: alpha(blue.soft, 0.2),
      disabled: alpha(text.secondary, 0.35),
      disabledBackground: alpha(text.secondary, 0.12),
    },
    info: { main: blue.mid },
    success: { main: "#3DDC97" },
    warning: { main: "#FFB020" },
    error: { main: "#FF5C7A" },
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
        ":root": {
          "--nc-surface": surface.base,
          "--nc-surface-raised": surface.raised,
          "--nc-surface-elevated": surface.elevated,
          "--nc-text": text.primary,
          "--nc-text-secondary": text.secondary,
          "--nc-blue": blue.soft,
          "--nc-blue-mid": blue.mid,
          "--nc-cyan": blue.cyan,
          "--nc-blue-deep": blue.deep,
          "--nc-purple": purple.main,
          "--nc-purple-deep": purple.deep,
          "--nc-purple-soft": purple.soft,
          "--nc-border": border.subtle,
          "--nc-border-strong": border.strong,
          "--nc-gradient": brandColors.gradient,
          "--nc-glow": brandColors.glowSoft,
          colorScheme: "dark",
        },
        body: {
          backgroundColor: surface.base,
          color: text.primary,
        },
        "*:focus-visible": {
          outline: `2px solid ${alpha(blue.soft, 0.9)}`,
          outlineOffset: 2,
        },
        "img, video": {
          // Photos stay vivid on dark surfaces
          backgroundColor: surface.elevated,
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 999,
          boxShadow: "none",
          "&:focus-visible": {
            boxShadow: brandColors.focusRing,
          },
        },
        containedPrimary: {
          backgroundImage: brandColors.gradient,
          backgroundColor: blue.deep,
          color: text.primary,
          boxShadow: brandColors.glowSoft,
          "&:hover": {
            backgroundImage: brandColors.gradientHover,
            boxShadow: brandColors.glowStrong,
          },
        },
        outlinedPrimary: {
          borderColor: alpha(blue.soft, 0.45),
          color: text.primary,
          "&:hover": {
            borderColor: blue.soft,
            backgroundColor: alpha(blue.soft, 0.08),
            boxShadow: `0 0 16px ${alpha(blue.soft, 0.22)}`,
          },
        },
        textPrimary: {
          color: blue.soft,
          "&:hover": {
            backgroundColor: alpha(blue.soft, 0.08),
          },
        },
      },
    },
    MuiPaper: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: {
          border: `1px solid ${border.subtle}`,
          backgroundImage: "none",
          backgroundColor: surface.raised,
          borderRadius: 16,
          boxShadow: "none",
        },
        outlined: {
          border: `1px solid ${border.subtle}`,
          backgroundColor: surface.elevated,
        },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundImage: "none",
          backgroundColor: surface.base,
          borderBottom: `1px solid ${border.subtle}`,
          color: text.primary,
        },
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: {
          backgroundColor: surface.raised,
          backgroundImage: "none",
          borderRight: `1px solid ${border.subtle}`,
        },
      },
    },
    MuiListItemButton: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          color: text.secondary,
          "& .MuiListItemIcon-root": { color: text.secondary },
          "&:hover": {
            backgroundColor: alpha(blue.soft, 0.08),
            color: text.primary,
            "& .MuiListItemIcon-root": { color: text.primary },
          },
          "&.Mui-selected": {
            backgroundImage: brandColors.gradient,
            color: text.primary,
            boxShadow: brandColors.glowSoft,
            "& .MuiListItemIcon-root": { color: text.primary },
            "&:hover": {
              backgroundImage: brandColors.gradientHover,
            },
          },
        },
      },
    },
    MuiBottomNavigation: {
      styleOverrides: {
        root: {
          backgroundColor: surface.raised,
          borderTop: `1px solid ${border.subtle}`,
        },
      },
    },
    MuiBottomNavigationAction: {
      styleOverrides: {
        root: {
          color: text.secondary,
          "&.Mui-selected": {
            color: blue.soft,
          },
        },
      },
    },
    MuiChip: {
      defaultProps: { variant: "outlined" },
      styleOverrides: {
        root: {
          fontWeight: 600,
          borderColor: alpha(blue.soft, 0.45),
        },
        outlined: {
          backgroundColor: alpha(surface.elevated, 0.8),
          borderColor: alpha(blue.soft, 0.45),
          color: blue.soft,
          boxShadow: `0 0 10px ${alpha(blue.soft, 0.12)}`,
        },
        filled: {
          backgroundColor: alpha(blue.soft, 0.12),
          color: blue.soft,
        },
        colorSecondary: {
          backgroundImage: brandColors.gradient,
          color: text.primary,
          borderColor: "transparent",
        },
        colorInfo: {
          borderColor: alpha(blue.mid, 0.55),
          color: blue.cyan,
        },
        colorSuccess: {
          borderColor: alpha("#3DDC97", 0.55),
          color: "#3DDC97",
        },
        colorWarning: {
          borderColor: alpha("#FFB020", 0.55),
          color: "#FFB020",
        },
        colorError: {
          borderColor: alpha("#FF5C7A", 0.55),
          color: "#FF5C7A",
        },
      },
    },
    MuiTextField: {
      defaultProps: {
        variant: "outlined",
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          backgroundColor: surface.elevated,
          borderRadius: 12,
          "& .MuiOutlinedInput-notchedOutline": {
            borderColor: border.subtle,
          },
          "&:hover .MuiOutlinedInput-notchedOutline": {
            borderColor: alpha(blue.soft, 0.4),
          },
          "&.Mui-focused": {
            boxShadow: `0 0 0 1px ${alpha(blue.soft, 0.5)}, 0 0 16px ${alpha(blue.soft, 0.25)}`,
            "& .MuiOutlinedInput-notchedOutline": {
              borderColor: blue.soft,
            },
          },
        },
        input: {
          color: text.primary,
          "&::placeholder": {
            color: text.secondary,
            opacity: 1,
          },
        },
      },
    },
    MuiInputLabel: {
      styleOverrides: {
        root: {
          color: text.secondary,
          "&.Mui-focused": { color: blue.soft },
        },
      },
    },
    MuiSelect: {
      styleOverrides: {
        icon: { color: text.secondary },
      },
    },
    MuiMenu: {
      styleOverrides: {
        paper: {
          backgroundColor: surface.elevated,
          border: `1px solid ${border.subtle}`,
          boxShadow: `0 12px 40px ${alpha("#000", 0.45)}, 0 0 0 1px ${alpha(purple.main, 0.12)}`,
        },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          backgroundColor: surface.raised,
          backgroundImage: "none",
          border: `1px solid ${border.subtle}`,
          boxShadow: brandColors.glowSoft,
        },
      },
    },
    MuiDialogTitle: {
      styleOverrides: {
        root: { color: text.primary },
      },
    },
    MuiDivider: {
      styleOverrides: {
        root: { borderColor: border.subtle },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          color: text.primary,
          "&:hover": {
            backgroundColor: alpha(blue.soft, 0.1),
          },
          "&:focus-visible": {
            boxShadow: brandColors.focusRing,
          },
        },
      },
    },
    MuiBadge: {
      styleOverrides: {
        badge: {
          boxShadow: `0 0 8px ${alpha(blue.soft, 0.55)}`,
        },
        colorSecondary: {
          backgroundColor: blue.soft,
          color: surface.base,
        },
      },
    },
    MuiAvatar: {
      styleOverrides: {
        root: {
          border: `2px solid ${alpha(purple.main, 0.55)}`,
          boxShadow: `0 0 10px ${alpha(blue.soft, 0.25)}`,
        },
      },
    },
    MuiLink: {
      styleOverrides: {
        root: {
          color: blue.soft,
        },
      },
    },
    MuiAlert: {
      styleOverrides: {
        root: {
          borderRadius: 12,
        },
        standardError: {
          backgroundColor: alpha("#FF5C7A", 0.12),
          color: text.primary,
        },
        standardInfo: {
          backgroundColor: alpha(blue.soft, 0.12),
          color: text.primary,
        },
      },
    },
    MuiContainer: {
      defaultProps: { maxWidth: false },
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: {
          backgroundColor: surface.elevated,
          border: `1px solid ${border.subtle}`,
          color: text.primary,
        },
      },
    },
  },
});
