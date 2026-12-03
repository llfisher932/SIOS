import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  FormControlLabel,
  IconButton,
  InputAdornment,
  Radio,
  RadioGroup,
  TextField,
  Typography,
} from "@mui/material";
import { Add, Close, Search } from "@mui/icons-material";
import { toast } from "react-toastify";
import { displayStudentId, searchStudents } from "../../api/api";
import type { ParentProfile, StudentListItem } from "../../api/api";
import FormDialog from "../FormDialog";

// The page supplies link, so this works wherever students can be linked.
type Props = {
  profile: ParentProfile;
  link: (studentId: number) => Promise<ParentProfile>;
  onLinked: (profile: ParentProfile) => void;
};

// Button plus its search-and-pick modal.
const LinkStudentDialog = ({ profile, link, onLinked }: Props) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<StudentListItem[] | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const name = `${profile.firstName} ${profile.lastName}`;

  const start = () => {
    setQuery("");
    setResults(null);
    setSearchError(null);
    setSelected(null);
    setOpen(true);
  };

  const search = (value: string) => {
    setQuery(value);
    setSelected(null);
    if (!value.trim()) setResults(null);
  };

  useEffect(() => {
    const q = query.trim();
    if (!open || !q) return;
    let ignore = false;
    // Wait for typing to pause before searching.
    const timer = setTimeout(async () => {
      try {
        const found = await searchStudents({ q, program: "", site: "", status: "", attendance: "" });
        if (ignore) return;
        setResults(found);
        setSearchError(null);
      } catch (err) {
        if (!ignore) setSearchError(err instanceof Error ? err.message : "Couldn't search students.");
      }
    }, 300);
    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, [open, query]);

  const submit = async () => {
    if (selected === null) throw new Error("Pick a student to link.");
    onLinked(await link(selected));
    setOpen(false);
    toast.success("Student linked.");
  };

  const alreadyLinked = (student: StudentListItem) =>
    student.parents.some((parent) => parent.accountId === profile.accountId);
  const linkedTo = (student: StudentListItem) => {
    if (alreadyLinked(student)) return "Already linked to this profile";
    if (student.parents.length === 0) return "Not linked to a parent";
    return `Linked to ${student.parents.map((parent) => `${parent.firstName} ${parent.lastName}`).join(", ")}`;
  };

  return (
    <>
      <Button variant="outlined" size="small" startIcon={<Add />} onClick={start}>
        Link Student
      </Button>

      <FormDialog
        open={open}
        onClose={() => setOpen(false)}
        title="Link Student"
        description={`Search for an existing student to link to ${name}'s profile.`}
        submitLabel="Link Student"
        submitDisabled={selected === null}
        onSubmit={submit}>
        <TextField
          fullWidth
          autoFocus
          placeholder="Search by student name or Student ID"
          value={query}
          onChange={(e) => search(e.target.value)}
          slotProps={{
            htmlInput: { "aria-label": "Search students" },
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <Search />
                </InputAdornment>
              ),
              endAdornment: query && (
                <InputAdornment position="end">
                  <IconButton aria-label="Clear search" edge="end" onClick={() => search("")}>
                    <Close />
                  </IconButton>
                </InputAdornment>
              ),
            },
          }}
        />

        {searchError && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {searchError}
          </Alert>
        )}

        {results && (
          <>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5, mb: 1 }} aria-live="polite">
              {results.length === 1 ? "1 student found" : `${results.length} students found`}
            </Typography>
            {results.length > 0 && (
              <Box
                sx={{
                  border: 1,
                  borderColor: "divider",
                  borderRadius: 1,
                  maxHeight: 280,
                  overflowY: "auto",
                  px: 2,
                  py: 1,
                }}>
                <RadioGroup
                  aria-label="Students"
                  value={selected === null ? "" : String(selected)}
                  onChange={(_e, value) => setSelected(Number(value))}>
                  {results.map((student) => (
                    <FormControlLabel
                      key={student.id}
                      value={String(student.id)}
                      disabled={alreadyLinked(student)}
                      control={<Radio />}
                      sx={{ alignItems: "flex-start", py: 0.5 }}
                      label={
                        <Box sx={{ pt: 1 }}>
                          <Typography variant="body1">
                            {student.firstName} {student.lastName}
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            {displayStudentId(student.id)} · {student.site} · {student.program} · {linkedTo(student)}
                          </Typography>
                        </Box>
                      }
                    />
                  ))}
                </RadioGroup>
              </Box>
            )}
          </>
        )}
      </FormDialog>
    </>
  );
};

export default LinkStudentDialog;
