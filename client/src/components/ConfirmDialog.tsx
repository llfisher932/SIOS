import { useState } from "react";
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle } from "@mui/material";

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  message: string;
  confirmLabel: string;
  workingLabel: string;
  // Throw to keep the dialog open and show the error.
  onConfirm: () => Promise<void>;
};

// Are-you-sure prompt for a destructive action.
const ConfirmDialog = ({ open, onClose, title, message, confirmLabel, workingLabel, onConfirm }: Props) => {
  const [error, setError] = useState<string | null>(null);
  const [working, setWorking] = useState(false);

  const close = () => {
    if (working) return;
    setError(null);
    onClose();
  };

  const confirm = async () => {
    setWorking(true);
    setError(null);
    try {
      await onConfirm();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setWorking(false);
    }
  };

  return (
    <Dialog open={open} onClose={close} aria-labelledby="confirm-dialog-title" maxWidth="sm" fullWidth>
      <DialogTitle id="confirm-dialog-title" sx={{ fontWeight: 700, pb: 1 }}>
        {title}
      </DialogTitle>
      <DialogContent>
        <DialogContentText>{message}</DialogContentText>
        {error && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {error}
          </Alert>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 3, gap: 0.5 }}>
        <Button variant="outlined" color="inherit" onClick={close} disabled={working}>
          Cancel
        </Button>
        <Button variant="outlined" color="error" onClick={confirm} disabled={working}>
          {working ? workingLabel : confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ConfirmDialog;
