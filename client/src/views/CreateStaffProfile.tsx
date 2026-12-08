import { useState } from "react";
import { Box, Button, Typography } from "@mui/material";
import { toast } from "react-toastify";
import { Navigate, Link as RouterLink, useNavigate } from "react-router";
import { ApiError, canCreateStaffProfiles, createStaffProfile } from "../api/api";
import type { CreatedStaffProfile, StaffProfileInput } from "../api/api";
import { useAuth } from "../auth/AuthContext";
import PageShell from "../components/PageShell";
import ProfileCard from "../components/profile/ProfileCard";
import StaffFields from "../components/profile/StaffFields";
import StaffRoleField from "../components/profile/StaffRoleField";
import TemporaryPasswordDialog from "../components/profile/TemporaryPasswordDialog";

const EMPTY: StaffProfileInput = { role: "STAFF", firstName: "", lastName: "", email: "", site: "", team: "" };

const CreateStaffProfile = () => {
  const { account } = useAuth();
  const navigate = useNavigate();
  const [input, setInput] = useState(EMPTY);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState<CreatedStaffProfile | null>(null);

  if (!account || !canCreateStaffProfiles(account)) return <Navigate to="/home" replace />;

  const set = <K extends keyof StaffProfileInput>(key: K, value: StaffProfileInput[K]) =>
    setInput((current) => ({ ...current, [key]: value }));

  const submit = async () => {
    setSubmitting(true);
    try {
      setCreated(await createStaffProfile(input));
      setFieldErrors({});
    } catch (err) {
      if (err instanceof ApiError) setFieldErrors(err.fieldErrors);
      toast.error(err instanceof Error ? err.message : "Couldn't create this profile.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageShell>
      <ProfileCard title="Create Staff Profile">
        <StaffRoleField value={input.role} onChange={(role) => set("role", role)} disabled={submitting} />

        <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 700, mb: 2 }}>
          Staff information
        </Typography>
        <StaffFields values={input} errors={fieldErrors} onChange={set} disabled={submitting} />

        <Typography variant="body2" color="text.secondary" sx={{ mt: 3 }}>
          SIOS will generate a temporary password. They will set a new password the first time they sign in.
        </Typography>

        <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 1.25, mt: 3 }}>
          <Button component={RouterLink} to="/profiles" variant="outlined" color="inherit" disabled={submitting}>
            Cancel
          </Button>
          <Button variant="contained" onClick={submit} disabled={submitting}>
            {submitting ? "Creating…" : "Create Profile"}
          </Button>
        </Box>
      </ProfileCard>

      <TemporaryPasswordDialog
        created={created}
        onDone={() => created && navigate(`/profiles/${created.profile.accountId}`, { replace: true })}
      />
    </PageShell>
  );
};

export default CreateStaffProfile;
