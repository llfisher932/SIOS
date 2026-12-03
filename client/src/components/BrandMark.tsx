import { Box } from "@mui/material";
import logo from "../assets/logo.webp";

// Team Nitro logo. Decorative: the "SIOS" text next to it carries the name.
// `onDark` adds a thin white ring so the logo's black edge doesn't vanish into a dark background.
const BrandMark = ({ size = 36, onDark = false }: { size?: number; onDark?: boolean }) => {
  return (
    <Box
      component="img"
      src={logo}
      alt=""
      aria-hidden="true"
      sx={{
        width: size,
        height: size,
        flexShrink: 0,
        objectFit: "contain",
        display: "block",
        borderRadius: "50%",
        boxShadow: onDark ? (theme) => `0 0 0 2px ${theme.palette.common.white}` : undefined,
      }}
    />
  );
};

export default BrandMark;
