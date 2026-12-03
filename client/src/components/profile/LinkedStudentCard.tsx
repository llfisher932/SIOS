import type { ReactNode } from "react";
import { Box, Paper, Typography } from "@mui/material";
import { displayStudentId } from "../../api/api";
import type { LinkedStudent } from "../../api/api";
import ProfileField from "./ProfileField";
import StudentStatusChip from "../student/StudentStatusChip";

// One student linked to a parent profile. actions sit beside the name, e.g. More Info.
const LinkedStudentCard = ({ student, actions }: { student: LinkedStudent; actions?: ReactNode }) => (
  <Paper variant="outlined" sx={{ p: { xs: 3, sm: 4 }, borderRadius: 2 }}>
    <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1.5, mb: 3 }}>
      <Typography variant="h6" component="h2" sx={{ flex: 1, fontWeight: 650 }}>
        {student.firstName} {student.lastName}
      </Typography>
      {actions && <Box sx={{ display: "flex", gap: 1.25 }}>{actions}</Box>}
    </Box>
    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr 1fr" }, gap: 3 }}>
      <ProfileField label="Student ID">{displayStudentId(student.id)}</ProfileField>
      <ProfileField label="Program">{student.program}</ProfileField>
      <ProfileField label="Site">{student.site}</ProfileField>
      <ProfileField label="Grade">{student.grade}</ProfileField>
      <ProfileField label="Status">
        <StudentStatusChip status={student.status} />
      </ProfileField>
    </Box>
  </Paper>
);

export default LinkedStudentCard;
