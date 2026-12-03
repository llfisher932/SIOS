import { useState } from "react";
import { Box, Button, FormControl, FormControlLabel, FormLabel, Radio, RadioGroup, TextField } from "@mui/material";
import { Add } from "@mui/icons-material";
import { toast } from "react-toastify";
import type { Contact, ContactChanges, ParentProfile } from "../../api/api";
import FormDialog from "../FormDialog";
import { formatPhone } from "./PhoneNumber";

// Without a contact it adds one; with a contact it edits that one. The page supplies save.
type Props = {
  contact?: Contact;
  save: (changes: ContactChanges) => Promise<ParentProfile>;
  onSaved: (profile: ParentProfile) => void;
};

type TextKey = Exclude<keyof ContactChanges, "authorizedPickup">;
type FieldErrors = Partial<Record<keyof ContactChanges, string>>;

const EMPTY: ContactChanges = { firstName: "", lastName: "", relationship: "", phone: "", authorizedPickup: false };

const formFrom = (contact?: Contact): ContactChanges =>
  contact
    ? {
        firstName: contact.firstName,
        lastName: contact.lastName,
        relationship: contact.relationship,
        phone: formatPhone(contact.phone),
        authorizedPickup: contact.authorizedPickup,
      }
    : EMPTY;

// Button plus its form. The server validates every field.
const ContactFormDialog = ({ contact, save, onSaved }: Props) => {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(() => formFrom(contact));
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const editing = contact !== undefined;

  const start = () => {
    setForm(formFrom(contact));
    setFieldErrors({});
    setOpen(true);
  };

  const submit = async () => {
    onSaved(await save(form));
    setOpen(false);
    toast.success(editing ? "Contact updated." : "Contact added.");
  };

  const fieldProps = (field: TextKey) => ({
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
      {editing ? (
        <Button
          variant="outlined"
          size="small"
          onClick={start}
          aria-label={`Edit ${contact.firstName} ${contact.lastName}`}>
          Edit
        </Button>
      ) : (
        <Button variant="outlined" size="small" startIcon={<Add />} onClick={start} sx={{ alignSelf: "flex-start" }}>
          Add contact
        </Button>
      )}

      <FormDialog
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? "Edit Contact" : "Add Contact"}
        description={
          editing
            ? "Update the contact's details and pickup permission."
            : "Enter the contact's details and pickup permission."
        }
        submitLabel={editing ? "Save changes" : "Add contact"}
        onSubmit={submit}
        onFieldErrors={setFieldErrors}>
        <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5, pt: 1 }}>
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2 }}>
            <TextField label="First name" autoFocus {...fieldProps("firstName")} />
            <TextField label="Last name" {...fieldProps("lastName")} />
          </Box>
          <TextField
            label="Relationship to student"
            placeholder="e.g. Mom, Dad, Grandma"
            {...fieldProps("relationship")}
          />
          <TextField label="Phone number" type="tel" placeholder="(555) 123-4567" {...fieldProps("phone")} />
          <FormControl>
            <FormLabel id="pickup-label">Is this contact authorized to pick up the student?</FormLabel>
            <RadioGroup
              row
              aria-labelledby="pickup-label"
              value={form.authorizedPickup ? "yes" : "no"}
              onChange={(e) => setForm((current) => ({ ...current, authorizedPickup: e.target.value === "yes" }))}>
              <FormControlLabel value="yes" control={<Radio />} label="Yes" />
              <FormControlLabel value="no" control={<Radio />} label="No" />
            </RadioGroup>
          </FormControl>
        </Box>
      </FormDialog>
    </>
  );
};

export default ContactFormDialog;
