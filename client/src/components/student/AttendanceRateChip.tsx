import { Chip } from "@mui/material";
import { isLowAttendance } from "../../api/api";

// Red under the attendance threshold; a dash before the student's first counted class.
const AttendanceRateChip = ({ rate }: { rate: number | null }) => (
  <Chip
    label={rate === null ? "—" : `${Math.round(rate * 100)}%`}
    color={isLowAttendance(rate) ? "error" : "default"}
    size="small"
    variant="outlined"
  />
);

export default AttendanceRateChip;
