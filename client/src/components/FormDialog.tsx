import { useState } from "react";
import type { ReactNode, SubmitEvent } from "react";
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from "@mui/material";
import { ApiError } from "../api/api";

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  description: string;
  submitLabel: string;
  // e.g. until something is picked.
  submitDisabled?: boolean;
  // Throw to keep the dialog open. Field errors go to onFieldErrors; anything else shows above the buttons.
  onSubmit: () => Promise<void>;
  onFieldErrors?: (errors: Record<string, string>) => void;
  children: ReactNode;
};

// A modal form with Cancel and a submit button. The caller owns the fields.
const FormDialog = ({
  open,
  onClose,
  title,
  description,
  submitLabel,
  submitDisabled,
  onSubmit,
  onFieldErrors,
  children,
}: Props) => {
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const close = () => {
    if (submitting) return;
    setError(null);
    onClose();
  };

  const handleSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await onSubmit();
    } catch (err) {
      if (onFieldErrors && err instanceof ApiError && Object.keys(err.fieldErrors).length) {
        onFieldErrors(err.fieldErrors);
      } else {
        setError(err instanceof Error ? err.message : "Couldn't save your changes.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onClose={close} aria-labelledby="form-dialog-title" maxWidth="sm" fullWidth>
      <Box component="form" onSubmit={handleSubmit} noValidate>
        <DialogTitle id="form-dialog-title" sx={{ fontWeight: 700, pb: 0.5 }}>
          {title}
        </DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 2.5 }}>{description}</DialogContentText>
          {children}
          {error && (
            <Alert severity="error" sx={{ mt: 2.5 }}>
              {error}
            </Alert>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3, gap: 0.5 }}>
          <Button variant="outlined" color="inherit" onClick={close} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={submitting || submitDisabled}>
            {submitting ? "Saving…" : submitLabel}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
};

export default FormDialog;
