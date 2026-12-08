import { Box, MenuItem, TextField } from "@mui/material";
import { SITES } from "../../api/api";
import type { StaffProfileInput } from "../../api/api";

type TextKey = Exclude<keyof StaffProfileInput, "role">;

type Props = {
  values: Pick<StaffProfileInput, TextKey>;
  errors: Partial<Record<TextKey, string>>;
  onChange: (field: TextKey, value: string) => void;
  disabled?: boolean;
};

const StaffFields = ({ values, errors, onChange, disabled }: Props) => {
  const field = (key: TextKey) => ({
    value: values[key],
    onChange: (e: { target: { value: string } }) => onChange(key, e.target.value),
    error: !!errors[key],
    helperText: errors[key],
    disabled,
    fullWidth: true,
  });

  return (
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
  );
};

export default StaffFields;
