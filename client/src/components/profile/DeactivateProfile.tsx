import { useState } from "react";
import { Button } from "@mui/material";
import { deactivateProfile } from "../../api/api";
import type { ParentProfile, StaffProfile } from "../../api/api";
import ConfirmDialog from "../ConfirmDialog";

type Props = {
  profile: ParentProfile | StaffProfile;
  onDeactivated: (profile: ParentProfile | StaffProfile) => void;
};

// Header button plus its confirmation. Super admins only, never on their own profile; the server enforces both.
const DeactivateProfile = ({ profile, onDeactivated }: Props) => {
  const [open, setOpen] = useState(false);

  const confirm = async () => {
    onDeactivated(await deactivateProfile(profile.accountId));
    setOpen(false);
  };

  return (
    <>
      <Button variant="outlined" color="error" size="small" onClick={() => setOpen(true)}>
        Deactivate
      </Button>

      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        title="Deactivate Profile"
        message={`Are you sure you want to deactivate ${profile.firstName} ${profile.lastName}'s profile? They will no longer be able to sign in to SIOS. This can't be undone.`}
        confirmLabel="Deactivate"
        workingLabel="Deactivating…"
        onConfirm={confirm}
      />
    </>
  );
};

export default DeactivateProfile;
