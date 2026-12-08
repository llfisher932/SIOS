import { FormControl, FormControlLabel, FormLabel, Radio, RadioGroup } from "@mui/material";
import { ROLE_LABELS } from "../../api/api";
import type { StaffRole } from "../../api/api";

type Props = {
  value: StaffRole;
  onChange: (role: StaffRole) => void;
  disabled?: boolean;
};

const StaffRoleField = ({ value, onChange, disabled }: Props) => (
  <FormControl disabled={disabled} sx={{ display: "flex", mb: 3 }}>
    <FormLabel id="staff-role-label">Role</FormLabel>
    <RadioGroup
      row
      aria-labelledby="staff-role-label"
      value={value}
      onChange={(_e, role) => onChange(role as StaffRole)}
      sx={{ columnGap: 3 }}>
      {(Object.keys(ROLE_LABELS) as StaffRole[]).map((role) => (
        <FormControlLabel key={role} value={role} control={<Radio />} label={ROLE_LABELS[role]} />
      ))}
    </RadioGroup>
  </FormControl>
);

export default StaffRoleField;
