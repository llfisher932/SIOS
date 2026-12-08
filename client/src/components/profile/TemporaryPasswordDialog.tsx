import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  IconButton,
} from "@mui/material";
import { ContentCopy } from "@mui/icons-material";
import { toast } from "react-toastify";
import type { CreatedStaffProfile } from "../../api/api";

// The only time the temporary password is shown, so the super admin can pass it on.
const TemporaryPasswordDialog = ({ created, onDone }: { created: CreatedStaffProfile | null; onDone: () => void }) => {
  if (!created) return null;
  const { profile, temporaryPassword, emailSent } = created;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(temporaryPassword);
      toast.success("Temporary password copied.");
    } catch {
      toast.error("Couldn't copy. Select the password and copy it instead.");
    }
  };

  return (
    <Dialog open onClose={onDone} maxWidth="xs" fullWidth>
      <DialogTitle sx={{ fontWeight: 700, pb: 1 }}>Staff profile created</DialogTitle>
      <DialogContent>
        <DialogContentText>
          {emailSent
            ? `We emailed ${profile.firstName} their temporary password at ${profile.email}.`
            : `The welcome email to ${profile.email} didn't go out, so give ${profile.firstName} this temporary password yourself.`}
        </DialogContentText>
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 1,
            mt: 2,
            px: 2,
            py: 1,
            border: 1,
            borderColor: "divider",
            borderRadius: 1,
            fontFamily: "monospace",
            fontSize: "1.125rem",
          }}>
          <span aria-label="Temporary password">{temporaryPassword}</span>
          <IconButton aria-label="Copy temporary password" onClick={copy}>
            <ContentCopy fontSize="small" />
          </IconButton>
        </Box>
        <DialogContentText variant="body2" sx={{ mt: 2 }}>
          It won't be shown again. {profile.firstName} will choose their own password the first time they sign in.
        </DialogContentText>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 3 }}>
        <Button variant="contained" onClick={onDone}>
          View Profile
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default TemporaryPasswordDialog;
