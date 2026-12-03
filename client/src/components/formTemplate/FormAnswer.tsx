import {TextField, IconButton } from "@mui/material";
import DeleteIcon from '@mui/icons-material/Delete';
import type {AnswerTemplate} from "./FormInterfaces.tsx";

interface FormAnswerProps {
    answer: AnswerTemplate;
    answerIndex: number;
    questionIndex: number;

    updateAnswer: (
        questionIndex: number,
        answerIndex: number,
        text: string
    ) => void;

    deleteAnswer: (
        questionIndex: number,
        answerIndex: number
    ) => void;
}

const FormAnswer = (
    {   answer,
        answerIndex,
        questionIndex,
        updateAnswer,
        deleteAnswer
    }: FormAnswerProps) => {

    return (
        <div className="templateAnswerMain">
            <div style={{display:"flex", alignItems:"center"}}>
                <input style={{margin:20, scale:1.5}} type="radio" name={questionIndex.toString()}></input>
                <TextField style={{width:450}} placeholder="Your Answer Here..." value={answer.answerText} onChange={(event) => updateAnswer(questionIndex, answerIndex, event.target.value)} ></TextField>
            </div>
            <IconButton aria-label="delete" onClick={() => deleteAnswer(questionIndex, answerIndex)}>
                <DeleteIcon />
            </IconButton>
        </div>
    );
}

export default FormAnswer;