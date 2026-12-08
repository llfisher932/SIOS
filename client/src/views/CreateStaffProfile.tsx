import { useState } from "react";
import {
  Box,
  Button,
  FormControlLabel,
  FormLabel,
  MenuItem,
  Radio,
  RadioGroup,
  TextField,
  Typography,
} from "@mui/material";
import { toast } from "react-toastify";
import { Navigate, Link as RouterLink, useNavigate } from "react-router";
import { ApiError, ROLE_LABELS, SITES, canCreateStaffProfiles, createStaffProfile } from "../api/api";
import type { CreatedStaffProfile, NewStaffProfile, StaffRole } from "../api/api";
import { useAuth } from "../auth/AuthContext";
import PageShell from "../components/PageShell";
import ProfileCard from "../components/profile/ProfileCard";
import TemporaryPasswordDialog from "../components/profile/TemporaryPasswordDialog";

const EMPTY: NewStaffProfile = { role: "STAFF", firstName: "", lastName: "", email: "", site: "", team: "" };

const CreateStaffProfile = () => {
  const { account } = useAuth();
  const navigate = useNavigate();
  const [input, setInput] = useState(EMPTY);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState<CreatedStaffProfile | null>(null);

  if (!account || !canCreateStaffProfiles(account)) return <Navigate to="/home" replace />;

  const set = <K extends keyof NewStaffProfile>(key: K, value: NewStaffProfile[K]) =>
    setInput((current) => ({ ...current, [key]: value }));

  const field = (key: Exclude<keyof NewStaffProfile, "role">) => ({
    value: input[key],
    onChange: (e: { target: { value: string } }) => set(key, e.target.value),
    error: !!fieldErrors[key],
    helperText: fieldErrors[key],
    disabled: submitting,
    fullWidth: true,
  });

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
        <FormLabel id="staff-role-label">Role</FormLabel>
        <RadioGroup
          row
          aria-labelledby="staff-role-label"
          value={input.role}
          onChange={(_e, value) => set("role", value as StaffRole)}
          sx={{ gap: 3, mb: 3 }}>
          {(Object.keys(ROLE_LABELS) as StaffRole[]).map((role) => (
            <FormControlLabel
              key={role}
              value={role}
              control={<Radio />}
              label={ROLE_LABELS[role]}
              disabled={submitting}
            />
          ))}
        </RadioGroup>

        <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 700, mb: 2 }}>
          Staff information
        </Typography>
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2 }}>
          <TextField label="First name" required {...field("firstName")} />
          <TextField label="Last name" required {...field("lastName")} />
          <Box sx={{ gridColumn: { sm: "1 / -1" } }}>
            <TextField label="Email" type="email" required placeholder="name@example.com" {...field("email")} />
          </Box>
          <TextField label="Site" select {...field("site")}>
            <MenuItem value="">None</MenuItem>
            {SITES.map((site) => (
              <MenuItem key={site} value={site}>
                {site}
              </MenuItem>
            ))}
          </TextField>
          <TextField label="Team" {...field("team")} />
        </Box>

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
