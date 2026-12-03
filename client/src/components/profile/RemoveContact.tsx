import { useState } from "react";
import { Button } from "@mui/material";
import { toast } from "react-toastify";
import type { Contact, ParentProfile } from "../../api/api";
import ConfirmDialog from "../ConfirmDialog";

// The page supplies remove, so this works wherever contacts can be edited.
type Props = {
  contact: Contact;
  remove: () => Promise<ParentProfile>;
  onRemoved: (profile: ParentProfile) => void;
};

// Row button plus its confirmation.
const RemoveContact = ({ contact, remove, onRemoved }: Props) => {
  const [open, setOpen] = useState(false);
  const name = `${contact.firstName} ${contact.lastName}`;

  const confirm = async () => {
    onRemoved(await remove());
    setOpen(false);
    toast.success("Contact removed.");
  };

  return (
    <>
      <Button variant="outlined" color="error" size="small" onClick={() => setOpen(true)} aria-label={`Remove ${name}`}>
        Remove
      </Button>

      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        title="Remove Contact"
        message={`Are you sure you want to remove ${name} (${contact.relationship}) from this profile's contacts?`}
        confirmLabel="Remove"
        workingLabel="Removing…"
        onConfirm={confirm}
      />
    </>
  );
};

export default RemoveContact;
