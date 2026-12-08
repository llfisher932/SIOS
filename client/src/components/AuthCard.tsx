import type { ReactNode } from "react";
import { Box, Paper } from "@mui/material";

// The centered card behind sign-in and the password pages.
const AuthCard = ({ children }: { children: ReactNode }) => (
  <Box sx={{ minHeight: "100vh", display: "flex", flexDirection: "column", bgcolor: "background.default" }}>
    <Box
      component="main"
      sx={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", px: 2, py: 4 }}>
      <Paper variant="outlined" sx={{ width: "100%", maxWidth: 400, p: { xs: 3, sm: 4 }, borderRadius: 2 }}>
        {children}
      </Paper>
    </Box>
    <Box
      component="footer"
      sx={{
        px: 2,
        py: 2.5,
        borderTop: 1,
        borderColor: "divider",
        textAlign: "center",
        color: "text.secondary",
        fontSize: "0.75rem",
      }}
    />
  </Box>
);

export default AuthCard;
