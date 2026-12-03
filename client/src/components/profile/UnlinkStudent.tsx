import { useState } from "react";
import { Button } from "@mui/material";
import { toast } from "react-toastify";
import type { LinkedStudent, ParentProfile } from "../../api/api";
import ConfirmDialog from "../ConfirmDialog";

type Props = {
  student: LinkedStudent;
  parent: ParentProfile;
  unlink: () => Promise<ParentProfile>;
  onUnlinked: (profile: ParentProfile) => void;
};

const UnlinkStudent = ({ student, parent, unlink, onUnlinked }: Props) => {
  const [open, setOpen] = useState(false);
  const studentName = `${student.firstName} ${student.lastName}`;

  const confirm = async () => {
    onUnlinked(await unlink());
    setOpen(false);
    toast.success("Student unlinked.");
  };

  return (
    <>
      <Button
        variant="outlined"
        color="error"
        size="small"
        onClick={() => setOpen(true)}
        aria-label={`Unlink ${studentName}`}>
        Unlink
      </Button>

      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        title="Unlink Student"
        message={`Are you sure you want to unlink ${studentName} from ${parent.firstName} ${parent.lastName}'s profile?`}
        confirmLabel="Unlink"
        workingLabel="Unlinking…"
        onConfirm={confirm}
      />
    </>
  );
};

export default UnlinkStudent;
