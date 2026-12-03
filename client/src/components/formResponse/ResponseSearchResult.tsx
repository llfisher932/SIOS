import { Button, Paper, Stack } from "@mui/material";
import { Link } from "react-router";
import type { FormResponsePreview } from "../../api/api";
import { cardShadow } from "../../theme";

const ResponseSearchResult = ({responses} : {responses: FormResponsePreview[]}) => {
    return (
        <Stack spacing={1}>
            {responses.map((item) => (
                <Paper
                    variant="elevation"
                    sx={{
                        width: "100%",
                        p: { xs: 1, sm: 1 },
                        borderRadius: 1,
                        boxShadow: cardShadow,
                    }}>
                    
                    <Stack spacing={0} direction="row" sx={{
                            justifyContent: "space-between",
                            alignItems: "center",
                        }}>
                        <div className = "pageDiv-column" style={{rowGap:0, justifyContent:"left", alignItems:"normal"}}>
                            <h5 style={{margin:0}}>{item.title} - <Link to={"/profiles/"+item.userID}>{item.assignedName}</Link></h5>
                            {item.completedAt ? (
                                <p style={{margin:0, fontSize:10}}><i>Completed: {new Date(item.completedAt).toLocaleDateString()}</i></p>
                            ) : (
                                <p style={{margin:0, fontSize:10}}><i>Created: {new Date(item.assignedAt).toLocaleDateString()}</i></p>
                            )}
                        </div>
                        <Stack spacing={1} direction="row" sx={{
                            alignItems: "center",
                        }}>
                            <p style={{margin:0, fontSize:10}}>
                                {item.status}
                            </p>
                            <Button variant="outlined" size="small" href={"/formdata/"+item.id}>
                                View
                            </Button>
                        </Stack>
                    </Stack>
                </Paper>
            ))}
        </Stack>
    );
}

export default ResponseSearchResult;