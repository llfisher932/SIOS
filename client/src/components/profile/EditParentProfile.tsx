import { useState } from "react";
import type { SubmitEvent } from "react";
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  TextField,
} from "@mui/material";
import { toast } from "react-toastify";
import { ApiError } from "../../api/api";
import type { ParentProfile, ParentProfileChanges } from "../../api/api";
import { formatPhone } from "./PhoneNumber";

// The page supplies save, so the same form works wherever a parent profile can be edited.
type Props = {
  profile: ParentProfile;
  save: (changes: ParentProfileChanges) => Promise<ParentProfile>;
  onSaved: (profile: ParentProfile) => void;
};

type FieldErrors = Partial<Record<keyof ParentProfileChanges, string>>;

// Starts the form from what's on file.
const formFrom = (profile: ParentProfile): ParentProfileChanges => ({
  email: profile.email,
  phone: formatPhone(profile.phone ?? ""),
  address: profile.address ?? "",
});

// Header button plus its form. The server validates every field.
const EditParentProfile = ({ profile, save, onSaved }: Props) => {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(() => formFrom(profile));
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const start = () => {
    setForm(formFrom(profile));
    setFieldErrors({});
    setError(null);
    setOpen(true);
  };

  const close = () => {
    if (!submitting) setOpen(false);
  };

  const setField = (field: keyof ParentProfileChanges, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handleSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      onSaved(await save(form));
      setOpen(false);
      toast.success("Profile updated.");
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fieldErrors).length) {
        setFieldErrors(err.fieldErrors);
      } else {
        setError(err instanceof Error ? err.message : "Couldn't save your changes.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const fieldProps = (field: keyof ParentProfileChanges) => ({
    fullWidth: true,
    value: form[field],
    onChange: (e: { target: { value: string } }) => setField(field, e.target.value),
    error: !!fieldErrors[field],
    helperText: fieldErrors[field],
    disabled: submitting,
  });

  return (
    <>
      <Button variant="outlined" size="small" onClick={start}>
        Edit
      </Button>

      <Dialog open={open} onClose={close} aria-labelledby="edit-profile-title" maxWidth="sm" fullWidth>
        <Box component="form" onSubmit={handleSubmit} noValidate>
          <DialogTitle id="edit-profile-title" sx={{ fontWeight: 700, pb: 0.5 }}>
            Edit Profile
          </DialogTitle>
          <DialogContent>
            <DialogContentText sx={{ mb: 2.5 }}>Update your contact information and address.</DialogContentText>
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5, pt: 1 }}>
              <TextField label="Email" type="email" autoComplete="email" autoFocus {...fieldProps("email")} />
              <TextField label="Phone number" type="tel" autoComplete="tel" {...fieldProps("phone")} />
              <TextField label="Address" autoComplete="street-address" {...fieldProps("address")} />
            </Box>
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
            <Button type="submit" variant="contained" disabled={submitting}>
              {submitting ? "Saving…" : "Save changes"}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </>
  );
};

export default EditParentProfile;
