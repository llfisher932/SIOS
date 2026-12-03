import { Box, ButtonGroup, FormControlLabel, InputAdornment, MenuItem, Paper, Radio, RadioGroup, Select, TextField, Typography } from "@mui/material";
import { useAuth } from "../auth/AuthContext";
import { FilterList, Search, AssistantPhoto } from "@mui/icons-material";
import { useEffect, useState } from "react";
import { searchFormResponses, type formResponseFilters, type FormResponsePreview, type STATUS } from "../api/api";
import ResponseSearchResult from "../components/formResponse/ResponseSearchResult";
import LoadState from "../components/LoadState";

const DEFAULT_FILTERS: formResponseFilters = {q: "", status: "", sort: "STATUS"};

const FormResponseBrowser = () => {
  const { account } = useAuth();
  if (!account) return null;

  const [responses, setResponses] = useState<FormResponsePreview[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState<formResponseFilters>(DEFAULT_FILTERS);

  const setSearchKnob = <K extends keyof formResponseFilters>(key: K, value: formResponseFilters[K]) =>
    setSearch((current) => ({ ...current, [key]: value }));

  useEffect(() => {
      let ignore = false;
      const timer = setTimeout(async () => {
        try {
          const result = await searchFormResponses(search);
          if (ignore) return;
          setResponses(result);
          setError(null);
        } catch (err) {
          if (!ignore) setError(err instanceof Error ? err.message : "Couldn't search form responses.");
        }
      }, 300);
      return () => {
        ignore = true;
        clearTimeout(timer);
      };
    }, [search]);
  
  if (!responses) return (
    <Box component="main" sx={{ bgcolor: "background.default", flex: 1, px: 2, py: { xs: 3, sm: 5 } }}>
      <Box sx={{ maxWidth: 960, mx: "auto" }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap", mb: 0.5 }}>
          <Typography variant="h5" component="h1">
            <LoadState error={error} />
          </Typography>
        </Box>
      </Box>
    </Box>
  ) 
  return (
    <Box component="main" sx={{ bgcolor: "background.default", flex: 1, px: 2, py: { xs: 3, sm: 5 } }}>
      <Box sx={{ maxWidth: 1280, mx: "auto" }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap", mb: 0.5 }}>
          <Paper
            variant="outlined"
            sx={{
                width: "100%",
                maxWidth: 1280,
                p: { xs: 3, sm: 4 },
                borderRadius: 2,
                boxShadow: "0 1px 3px rgba(31, 28, 26, 0.06)",
            }}>
            <Box sx={{display: 'flex', flexDirection: "row", alignItems: 'flex-end', justifyContent: "space-between"}}>
              <Typography variant="h5" component="h1" sx={{m:2}}>
                {"Form Responses"}
              </Typography>
              <ButtonGroup variant="outlined" aria-label="Form button group" sx={{m:2}}>
              </ButtonGroup>
            </Box>
            
            <Box sx={{ display: 'flex', flexDirection: "row", alignItems: 'flex-start', p: 1 }}>
              <Box sx={{p: 1}}>
               <TextField
                  fullWidth
                  placeholder="Title or name"
                  value={search.q}
                  onChange={(e) => setSearchKnob("q", e.target.value)}
                  slotProps={{
                    htmlInput: { "aria-label": "Search form responses" },
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <Search />
                        </InputAdornment>
                      ),
                    },
                  }}
                />
                <Box sx={{ display: 'flex', flexDirection: "row", m:1}}>
                  <AssistantPhoto sx={{ marginRight:3}}/>
                  <Typography variant="h6" component="h1">
                    {"Status:"}
                  </Typography>
                </Box>
                <Select
                  id="select"
                  value={search.status}
                  onChange={(e) => setSearchKnob("status", e.target.value as STATUS )}
                  defaultValue=""
                  size="small"
                  sx={{
                    width: "100%"
                  }}
                >
                  <MenuItem value={""}>All</MenuItem>
                  <MenuItem value={"URGENT"}>Urgent</MenuItem>
                  <MenuItem value={"UNREAD"}>Unread</MenuItem>
                  <MenuItem value={"REVISIT"}>Revisit</MenuItem>
                  <MenuItem value={"READ"}>Read</MenuItem>
                  <MenuItem value={"PENDING"}>Pending</MenuItem>
                  <MenuItem value={"CONFIRMED"}>Confirmed</MenuItem>
                  <MenuItem value={"DENIED"}>Denied</MenuItem>
                </Select>
                <Box sx={{ display: 'flex', flexDirection: "row", m:1}}>
                  <FilterList sx={{ marginRight:3}}/>
                  <Typography variant="h6" component="h1">
                    {"Filter:"}
                  </Typography>
                </Box>
                <RadioGroup
                  defaultValue="STATUS"
                  name="sort-group"
                  value={search.sort}
                  onChange={(e) => setSearchKnob("sort", e.target.value as "" | "STATUS" | "NAME" | "DATE" )}
                  sx={{ml:3}}
                >
                  <FormControlLabel value="STATUS" control={<Radio />} label="Status" />
                  <FormControlLabel value="NAME" control={<Radio />} label="Name" />
                  <FormControlLabel value="DATE" control={<Radio />} label="Date" />
                </RadioGroup>
                
              </Box>
              <Box sx={{ p: 1, flexGrow: 1, height: 600, alignSelf: 'stretch'}}>
                <Paper
                  variant="outlined"
                  sx={{
                      width: "100%",
                      height: "100%",
                      maxHeight: 720,
                      maxWidth: 1280,
                      p: { xs: 3, sm: 4 },
                      background: "#eeeeee"
                  }}>
                  {!responses || responses.length === 0 ? (
                    <Typography variant="body2" color="text.secondary" sx={{ py: 4, textAlign: "center" }}>
                      No responses match your search.
                    </Typography>
                  ) : (
                    <ResponseSearchResult responses={responses}/>
                  )}
                </Paper>
              </Box>
            </Box>
          </Paper>
        </Box>
      </Box>
    </Box>
  );
};

export default FormResponseBrowser;
