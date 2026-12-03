import {TextField, Modal, IconButton, Button } from "@mui/material";
import { useState} from "react";
import FormAnswer from "./FormAnswer"
import type {QuestionTemplate} from "./FormInterfaces.tsx";
import DeleteIcon from '@mui/icons-material/Delete';
import ControlPointOutlinedIcon from '@mui/icons-material/ControlPointOutlined';

interface FormQuestionProps {
    question: QuestionTemplate;
    questionIndex: number;
    questionType: number;

    updateQuestion: (index: number, text: string) => void;
    deleteQuestion: (index: number) => void;

    addAnswer: (questionIndex: number) => void;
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

//property of index + question text
const FormQuestion = (
    {   question,
        questionIndex,
        updateQuestion,
        deleteQuestion,
        addAnswer,
        updateAnswer,
        deleteAnswer,
    }:FormQuestionProps) => {

    const [modalOpen, setModalOpen] = useState(false); //used for confirmation modal

    const openModal = () => {
        setModalOpen(true)
    }

    const closeModal = () => {
        setModalOpen(false)
    }
    
    return (
        <div className="templateQuestionMain">
            <div className="templateQuestionHeader">
                <h3>Question {questionIndex + 1}</h3>
                <IconButton aria-label="delete" onClick={openModal}>
                    <DeleteIcon />
                </IconButton>

            </div>
            <TextField className="templateQuestionTitle" placeholder="Your Question Here..." value={question.questionText} onChange={(event) => updateQuestion(questionIndex, event.target.value)} ></TextField>
            <h4>Answers:</h4>
            {question.answers.map((answer, answerIndex) => (
                <FormAnswer
                    key={answer.id ?? answerIndex}
                    answer={answer}
                    answerIndex={answerIndex}
                    questionIndex={questionIndex}
                    updateAnswer={updateAnswer}
                    deleteAnswer={deleteAnswer}
                >
                </FormAnswer>
            ))}

            <Button style={{marginTop:10}} variant="outlined" endIcon={<ControlPointOutlinedIcon />} onClick={() => addAnswer(questionIndex)}>Add an Answer</Button>
            
            <Modal
                open = {modalOpen}
                onClose={closeModal}
            >
                <div className="modalPopup">
                    <p>Are you sure you want to delete the question: "<strong>{question.questionText}</strong>"?</p>
                    <p className="dangerText">This cannot be undone!</p>
                    <div className="buttonRow">
                        <Button variant="contained" onClick={closeModal}>No</Button>
                        <Button variant="outlined" color="error" onClick={() => {closeModal(); deleteQuestion(questionIndex);}}>Yes</Button>
                    </div>
                </div>
            </Modal>
        </div>
    );
}

export default FormQuestion;