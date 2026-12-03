import { useState } from "react";
import { Box, Button, TextField } from "@mui/material";
import { toast } from "react-toastify";
import type { ParentProfile, ParentProfileChanges } from "../../api/api";
import FormDialog from "../FormDialog";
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

  const start = () => {
    setForm(formFrom(profile));
    setFieldErrors({});
    setOpen(true);
  };

  const submit = async () => {
    onSaved(await save(form));
    setOpen(false);
    toast.success("Profile updated.");
  };

  const fieldProps = (field: keyof ParentProfileChanges) => ({
    fullWidth: true,
    value: form[field],
    onChange: (e: { target: { value: string } }) => {
      setForm((current) => ({ ...current, [field]: e.target.value }));
      setFieldErrors((current) => ({ ...current, [field]: undefined }));
    },
    error: !!fieldErrors[field],
    helperText: fieldErrors[field],
  });

  return (
    <>
      <Button variant="outlined" size="small" onClick={start}>
        Edit
      </Button>

      <FormDialog
        open={open}
        onClose={() => setOpen(false)}
        title="Edit Profile"
        description="Update your contact information and address."
        submitLabel="Save changes"
        onSubmit={submit}
        onFieldErrors={setFieldErrors}>
        <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5, pt: 1 }}>
          <TextField label="Email" type="email" autoComplete="email" autoFocus {...fieldProps("email")} />
          <TextField label="Phone number" type="tel" autoComplete="tel" {...fieldProps("phone")} />
          <TextField label="Address" autoComplete="street-address" {...fieldProps("address")} />
        </Box>
      </FormDialog>
    </>
  );
};

export default EditParentProfile;
