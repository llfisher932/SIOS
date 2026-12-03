import { createTheme } from "@mui/material/styles";

/*
 * SIOS theme: the one place colors, type and shapes are defined.
 *
 * To change a color, edit `brand` (the client's palette) or `roles` (what each color is used for).
 * Everything else reads from here:
 *   - MUI components and `sx` props:   color="primary", sx={{ bgcolor: "brand.black" }}
 *   - plain CSS (index.css):           var(--mui-palette-primary-main), var(--mui-palette-brand-red)
 * Don't hardcode hex values in components or CSS.
 *
 * Usage, from Team Nitro's brand guide:
 *   black     primary text and strong contrast
 *   red/dark  accents, highlights, important elements (header stripe, logo). Not buttons.
 *   gold      energy and attention ("needs a look", pending states)
 *   blue      links and calls to action (buttons)
 *   gray      backgrounds, dividers, secondary elements
 */

// Team Nitro brand palette. Exact values from the client's brand sheet.
export const brand = {
  black: "#000000",
  darkRed: "#8F0202",
  red: "#C60000",
  gold: "#ee9c0f",
  blue: "#057ed8",
  gray: "#acacac",
} as const;

// Soft shadow for cards. Outlined Papers get it automatically (see MuiPaper below).
export const cardShadow = "0 1px 3px rgba(0, 0, 0, 0.06)";

// Shades derived from the brand palette where the exact color is too light for text on white
// (WCAG AA needs 4.5:1). Brand blue is 4.2:1 and gold 2.2:1, so text and buttons use these.
const roles = {
  action: "#0570c0", // brand blue, slightly deeper: 5.1:1 on white
  actionHover: "#055a9a",
  attentionText: "#9a5a00", // brand gold, darkened: 5.5:1 on white
  success: "#2e7d32", // not in the brand sheet; green is needed for "approved"
  textSecondary: "#5f5f5f", // neutral gray, 6.4:1 on white
  divider: "#d6d6d6", // lighter tint of brand gray
  pageBackground: "#f5f5f5",
  surface: "#ffffff",
};

declare module "@mui/material/styles" {
  interface Palette {
    brand: typeof brand;
  }
  interface PaletteOptions {
    brand?: typeof brand;
  }
}

const theme = createTheme({
  // Exposes the palette as CSS variables (--mui-palette-*) so plain CSS uses the same colors.
  cssVariables: true,
  palette: {
    brand,
    primary: {
      main: roles.action,
      light: brand.blue,
      dark: roles.actionHover,
      contrastText: "#ffffff",
    },
    secondary: {
      main: brand.darkRed,
      light: brand.red,
      contrastText: "#ffffff",
    },
    error: {
      main: brand.red,
    },
    warning: {
      main: roles.attentionText,
      light: brand.gold,
    },
    info: {
      main: roles.action,
    },
    success: {
      main: roles.success,
    },
    background: {
      default: roles.pageBackground,
      paper: roles.surface,
    },
    text: {
      primary: brand.black,
      secondary: roles.textSecondary,
    },
    divider: roles.divider,
  },
  shape: {
    borderRadius: 4, // controls; cards/panels use 2 (8px)
  },
  typography: {
    fontFamily: '"Inter Variable", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    fontSize: 14,
    h4: {
      fontWeight: 700,
      letterSpacing: "-0.015em",
    },
    h5: {
      fontWeight: 650,
      letterSpacing: "-0.01em",
    },
    h6: {
      fontWeight: 650,
    },
    body2: {
      fontSize: "0.8125rem",
    },
    button: {
      textTransform: "none",
      fontWeight: 600,
    },
  },
  components: {
    MuiButton: {
      defaultProps: {
        disableElevation: true,
      },
    },
    MuiLink: {
      defaultProps: {
        color: "primary",
      },
    },
    MuiPaper: {
      variants: [
        {
          // The card style used across the app.
          props: { variant: "outlined" },
          style: { boxShadow: cardShadow },
        },
      ],
    },
  },
});

export default theme;
