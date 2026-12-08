import { useState } from "react";
import { Button } from "@mui/material";
import { toast } from "react-toastify";
import type { StaffProfile, StaffProfileInput } from "../../api/api";
import FormDialog from "../FormDialog";
import StaffFields from "./StaffFields";
import StaffRoleField from "./StaffRoleField";

type Props = {
  profile: StaffProfile;
  save: (input: StaffProfileInput) => Promise<StaffProfile>;
  onSaved: (profile: StaffProfile) => void;
};

type FieldErrors = Partial<Record<keyof StaffProfileInput, string>>;

const formFrom = (profile: StaffProfile): StaffProfileInput => ({
  role: profile.role,
  firstName: profile.firstName,
  lastName: profile.lastName,
  email: profile.email,
  site: profile.site ?? "",
  team: profile.team ?? "",
});

const EditStaffProfile = ({ profile, save, onSaved }: Props) => {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(() => formFrom(profile));
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const start = () => {
    setForm(formFrom(profile));
    setFieldErrors({});
    setOpen(true);
  };

  const change = <K extends keyof StaffProfileInput>(field: K, value: StaffProfileInput[K]) => {
    setForm((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
  };

  const submit = async () => {
    onSaved(await save(form));
    setOpen(false);
    toast.success("Profile updated.");
  };

  return (
    <>
      <Button variant="outlined" size="small" onClick={start}>
        Edit
      </Button>

      <FormDialog
        open={open}
        onClose={() => setOpen(false)}
        title="Edit Profile"
        description="Update this staff member's role, name, email, site, and team."
        submitLabel="Save changes"
        onSubmit={submit}
        onFieldErrors={setFieldErrors}>
        <StaffRoleField value={form.role} onChange={(role) => change("role", role)} />
        <StaffFields values={form} errors={fieldErrors} onChange={change} />
      </FormDialog>
    </>
  );
};

export default EditStaffProfile;
