import { useEffect, useState } from "react";
import {
  Box,
  Button,
  MenuItem,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import { Link as RouterLink } from "react-router";
import { toast } from "react-toastify";
import {
  ATTENDANCE_STATUSES,
  displayStudentId,
  getRoster,
  isLowAttendance,
  saveAttendance,
  PROGRAMS,
  SITES,
} from "../api/api";
import type { AttendanceStatus, ClassSelection, RosterEntry } from "../api/api";
import PageShell from "../components/PageShell";
import LoadState from "../components/LoadState";
import ProfileCard from "../components/profile/ProfileCard";
import AttendanceRateChip from "../components/student/AttendanceRateChip";

type Mark = { status: AttendanceStatus | null; note: string };

// The user's local date as "yyyy-mm-dd", which is what the date input and the server expect.
function today(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

const marksFrom = (roster: RosterEntry[]): Record<number, Mark> =>
  Object.fromEntries(roster.map((entry) => [entry.studentId, { status: entry.status, note: entry.note ?? "" }]));

// Use case 3.2.2: pick a date and class, mark each student, save.
const TakeAttendance = () => {
  const [selection, setSelection] = useState<ClassSelection>({ date: today(), program: PROGRAMS[0], site: SITES[0] });
  const [roster, setRoster] = useState<RosterEntry[] | null>(null);
  const [marks, setMarks] = useState<Record<number, Mark>>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let ignore = false; // a slow response for the previous class shouldn't overwrite this one
    const load = async () => {
      setRoster(null);
      setError(null);
      try {
        const result = await getRoster(selection);
        if (ignore) return;
        setRoster(result);
        setMarks(marksFrom(result));
      } catch (err) {
        if (!ignore) setError(err instanceof Error ? err.message : "Couldn't load this class.");
      }
    };
    load();
    return () => {
      ignore = true;
    };
  }, [selection]);

  const select = <K extends keyof ClassSelection>(key: K, value: ClassSelection[K]) =>
    setSelection((current) => ({ ...current, [key]: value }));

  const mark = (studentId: number, change: Partial<Mark>) =>
    setMarks((current) => ({ ...current, [studentId]: { ...current[studentId]!, ...change } }));

  const unmarked = roster?.filter((entry) => !marks[entry.studentId]?.status) ?? [];

  // Fills in only students nobody has marked yet, so an absence already entered isn't overwritten.
  const markAllPresent = () =>
    setMarks((current) => {
      const next = { ...current };
      for (const entry of unmarked) next[entry.studentId] = { ...next[entry.studentId]!, status: "PRESENT" };
      return next;
    });

  const handleSave = async () => {
    if (!roster) return;
    const entries = roster.flatMap((entry) => {
      const { status, note } = marks[entry.studentId] ?? { status: null, note: "" };
      return status ? [{ studentId: entry.studentId, status, note }] : [];
    });
    if (entries.length === 0) {
      toast.error("Mark at least one student before saving.");
      return;
    }
    setSaving(true);
    try {
      const refreshed = await saveAttendance(selection, entries);
      setRoster(refreshed);
      setMarks(marksFrom(refreshed));
      toast.success(entries.length === 1 ? "Attendance saved for 1 student." : `Attendance saved for ${entries.length} students.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't save attendance.");
    } finally {
      setSaving(false);
    }
  };

  const counts = ATTENDANCE_STATUSES.map(({ value, label }) => ({
    label,
    count: roster?.filter((entry) => marks[entry.studentId]?.status === value).length ?? 0,
  }));

  return (
    <PageShell>
      <ProfileCard title="Take Attendance">
        <Typography variant="body2" color="text.secondary" sx={{ mt: -2, mb: 3 }}>
          Pick a date and class, mark each student, then save. Statuses already saved for this date are shown.
        </Typography>

        <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1.5 }}>
          <TextField
            type="date"
            size="small"
            label="Date"
            value={selection.date}
            onChange={(e) => e.target.value && select("date", e.target.value)}
            slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: today() } }}
          />
          <TextField
            select
            size="small"
            label="Class"
            value={selection.program}
            onChange={(e) => select("program", e.target.value)}
            sx={{ minWidth: 160 }}>
            {PROGRAMS.map((program) => (
              <MenuItem key={program} value={program}>
                {program}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            size="small"
            label="Site"
            value={selection.site}
            onChange={(e) => select("site", e.target.value)}
            sx={{ minWidth: 130 }}>
            {SITES.map((site) => (
              <MenuItem key={site} value={site}>
                {site}
              </MenuItem>
            ))}
          </TextField>
          <Button
            variant="outlined"
            size="small"
            onClick={markAllPresent}
            disabled={!roster || unmarked.length === 0 || saving}
            sx={{ ml: "auto" }}>
            Mark All Present
          </Button>
        </Box>

        <Box sx={{ mt: 3 }}>
          {!roster ? (
            <LoadState error={error} />
          ) : roster.length === 0 ? (
            <Typography variant="body2" color="text.secondary" sx={{ py: 4, textAlign: "center" }}>
              No active students are enrolled in this class.
            </Typography>
          ) : (
            <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2 }}>
              <Table size="small" sx={{ "& td, & th": { py: 1 } }}>
                <TableHead sx={{ bgcolor: "action.hover" }}>
                  <TableRow>
                    <TableCell>Student</TableCell>
                    <TableCell>Student ID</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Note</TableCell>
                    <TableCell>Last 30 Days</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {roster.map((entry) => {
                    const current = marks[entry.studentId] ?? { status: null, note: "" };
                    const name = `${entry.firstName} ${entry.lastName}`;
                    return (
                      <TableRow
                        key={entry.studentId}
                        sx={isLowAttendance(entry.rate) ? { bgcolor: "rgba(211, 47, 47, 0.06)" } : undefined}>
                        <TableCell>
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            {name}
                          </Typography>
                        </TableCell>
                        <TableCell>{displayStudentId(entry.studentId)}</TableCell>
                        <TableCell>
                          <ToggleButtonGroup
                            exclusive
                            size="small"
                            value={current.status}
                            onChange={(_e, value: AttendanceStatus | null) => mark(entry.studentId, { status: value })}
                            disabled={saving}
                            aria-label={`Attendance for ${name}`}>
                            {ATTENDANCE_STATUSES.map(({ value, label }) => (
                              <ToggleButton
                                key={value}
                                value={value}
                                sx={{
                                  px: 1.25,
                                  py: 0.25,
                                  textTransform: "none",
                                  "&.Mui-selected, &.Mui-selected:hover": {
                                    bgcolor: "text.primary",
                                    color: "background.paper",
                                  },
                                }}>
                                {label}
                              </ToggleButton>
                            ))}
                          </ToggleButtonGroup>
                        </TableCell>
                        <TableCell sx={{ minWidth: 160 }}>
                          <TextField
                            size="small"
                            variant="standard"
                            placeholder="Add note…"
                            value={current.note}
                            onChange={(e) => mark(entry.studentId, { note: e.target.value })}
                            disabled={saving}
                            slotProps={{ htmlInput: { maxLength: 200, "aria-label": `Note for ${name}` } }}
                            fullWidth
                          />
                        </TableCell>
                        <TableCell>
                          <AttendanceRateChip rate={entry.rate} />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Box>

        {roster && roster.length > 0 && (
          <>
            <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 2, mt: 2.5 }}>
              <Box sx={{ flex: 1, minWidth: 220 }}>
                <Typography variant="body2" aria-live="polite">
                  {counts.map(({ label, count }) => `${label} ${count}`).join(" • ")}
                  {unmarked.length > 0 && ` • Not marked ${unmarked.length}`}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  One entry per student for this date. Attendance rates update when you save.
                </Typography>
              </Box>
              <Button component={RouterLink} to="/students" variant="outlined" color="inherit" disabled={saving}>
                Cancel
              </Button>
              <Button variant="contained" onClick={handleSave} disabled={saving}>
                {saving ? "Saving…" : "Save Attendance"}
              </Button>
            </Box>
          </>
        )}
      </ProfileCard>
    </PageShell>
  );
};

export default TakeAttendance;
