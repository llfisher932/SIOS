import { useState } from "react";
import type { SubmitEvent } from "react";
import { Box, Button, CircularProgress, IconButton, InputAdornment, TextField } from "@mui/material";
import { Visibility, VisibilityOff } from "@mui/icons-material";
import { toast } from "react-toastify";

// Keep in sync with MIN_PASSWORD_LENGTH on the server.
const MIN_PASSWORD_LENGTH = 8;

type FieldErrors = {
  pass1?: string;
  pass2?: string;
};

type Props = {
  // Throw to keep the form open; the message is shown as a toast.
  onSubmit: (password: string) => Promise<void>;
  submitLabel: string;
  workingLabel: string;
};

const NewPasswordForm = ({ onSubmit, submitLabel, workingLabel }: Props) => {
  const [password1, setPassword1] = useState("");
  const [password2, setPassword2] = useState("");
  const [showPassword1, setShowPassword1] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);

  const validate = (form: HTMLFormElement): FieldErrors => {
    const errors: FieldErrors = {};
    const pass1Input = form.elements.namedItem("password1") as HTMLInputElement;
    const pass2Input = form.elements.namedItem("password2") as HTMLInputElement;

    if (pass1Input.validity.valueMissing) {
      errors.pass1 = "Enter a new password.";
    } else if (pass1Input.value.length < MIN_PASSWORD_LENGTH) {
      errors.pass1 = `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
    } else if (pass2Input.value !== pass1Input.value) {
      errors.pass2 = "Passwords don't match.";
    }
    return errors;
  };

  const handleSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();

    const errors = validate(e.currentTarget);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      await onSubmit(password1);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Box component="form" onSubmit={handleSubmit} noValidate>
      <TextField
        id="new-password"
        name="password1"
        label="New password"
        type={showPassword1 ? "text" : "password"}
        autoComplete="new-password"
        required
        fullWidth
        margin="normal"
        value={password1}
        onChange={(e) => setPassword1(e.target.value)}
        error={!!fieldErrors.pass1}
        helperText={fieldErrors.pass1 ?? `At least ${MIN_PASSWORD_LENGTH} characters.`}
        disabled={submitting}
        slotProps={{
          input: {
            endAdornment: (
              <InputAdornment position="end">
                <IconButton
                  aria-label={showPassword1 ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword1((s) => !s)}
                  edge="end">
                  {showPassword1 ? <VisibilityOff /> : <Visibility />}
                </IconButton>
              </InputAdornment>
            ),
          },
        }}
      />

      <TextField
        id="new-password-confirm"
        name="password2"
        label="Confirm new password"
        type="password"
        autoComplete="new-password"
        required
        fullWidth
        margin="normal"
        value={password2}
        onChange={(e) => setPassword2(e.target.value)}
        error={!!fieldErrors.pass2}
        helperText={fieldErrors.pass2}
        disabled={submitting}
      />

      <Button
        type="submit"
        variant="contained"
        fullWidth
        size="large"
        disabled={submitting}
        startIcon={submitting ? <CircularProgress size={18} color="inherit" /> : undefined}
        sx={{ mt: 2.5, py: 1.25 }}>
        {submitting ? workingLabel : submitLabel}
      </Button>
    </Box>
  );
};

export default NewPasswordForm;
