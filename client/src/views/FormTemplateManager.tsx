import { Paper, TextField, Modal, Button } from "@mui/material";
import { getFormTemplate, updateFormTemplate} from "../api/api";
import { useState, useEffect } from "react";
import { useParams } from "react-router";
import FormQuestion from "../components/formTemplate/FormQuestion";
import type {FormTemplate} from "../components/formTemplate/FormInterfaces.tsx";
import { toast } from "react-toastify";
import ControlPointOutlinedIcon from '@mui/icons-material/ControlPointOutlined';


const FormTemplateManager = () =>{
    const {id} = useParams();

    const formID = Number(id);

    const [loading, setLoading] = useState(true);
    const [modalOpen, setModalOpen] = useState(false); //used for the "Add a Question" Modal
    const [confirmationModalOpen, setConfirmationModalOpen] = useState(false); //used for the "Save without quitting" Modal
    const [form, setForm] = useState<FormTemplate>({
        id: formID,
        title: "",
        description: "",
        createdAt: "",
        editedAt: "",
        questions: []
        });
    
        useEffect(() => {
    
            const getForm = async () => {
                try {
                    const data = await getFormTemplate(formID);

                    setForm(data);
    
                } catch (error) {
                    console.error("Error retrieving forms:", error);
    
                } finally {
                    setLoading(false);
                }
            };
    
            getForm();
    
        }, [formID]);

        const updateForm = async () => { //saves form to backend
                try {
                    
                    await updateFormTemplate(formID, form);
                    toast.success("Template saved!");
                    
    
                } catch (error) {
                    console.error("Error retrieving forms:", error);
                    toast.error("System encountered a problem when trying to save the template...");
                    console.log(error);

                } finally {
                    setLoading(false);
                }
        };

    //"Saves" form template data on the frontend
    const addQuestion = () => {
        setForm(prevForm => ({
            ...prevForm,
            questions: [
                ...prevForm.questions,
                {
                    questionText: "",
                    questionType: 1,
                    answers: []
                }
            ]
        }));
        closeModal();
    };

    const updateQuestion = (
        questionIndex: number,
        newText: string
        //TODO: add type here when multiple types are eventually implemented
    ) => {
        setForm(prevForm => ({
            ...prevForm,
            questions: prevForm.questions.map((question, index) =>
                index === questionIndex
                    ? { ...question, questionText: newText }
                    : question
            )
        }));
    };

    const deleteQuestion = (questionIndex: number) => {
        setForm(prevForm => ({
            ...prevForm,
            questions: prevForm.questions.filter(
                (_, index) => index !== questionIndex
            )
        }));
    };

    const addAnswer = (questionIndex: number) => {
        setForm(prevForm => ({
            ...prevForm,
            questions: prevForm.questions.map((question, index) =>
                index === questionIndex
                    ? {
                        ...question,
                        answers: [
                            ...question.answers,
                            { answerText: "" }
                        ]
                    }
                    : question
            )
        }));
    };

    const updateAnswer = (
        questionIndex: number,
        answerIndex: number,
        newText: string
    ) => {
        setForm(prevForm => ({
            ...prevForm,
            questions: prevForm.questions.map((question, qIndex) =>
                qIndex === questionIndex
                    ? {
                        ...question,
                        answers: question.answers.map((answer, aIndex) =>
                            aIndex === answerIndex
                                ? { ...answer, answerText: newText }
                                : answer
                        )
                    }
                    : question
            )
        }));
    };

    const deleteAnswer = (
        questionIndex: number,
        answerIndex: number
    ) => {
        setForm(prevForm => ({
            ...prevForm,
            questions: prevForm.questions.map((question, qIndex) =>
                qIndex === questionIndex
                    ? {
                        ...question,
                        answers: question.answers.filter(
                            (_, aIndex) => aIndex !== answerIndex
                        )
                    }
                    : question
            )
        }));
    };

    const openModal = () => {
        setModalOpen(true)
    }

    const closeModal = () => {
        setModalOpen(false)
    }

    const openConfirmationModal = () => {
        setConfirmationModalOpen(true)
    }

    const closeConfimrationModal = () => {
        setConfirmationModalOpen(false)
    }

    if(loading){
        return (<p>Loading...</p>)
    }

    return(
        <div className = "pageDiv-column" >
            <h1>Manage Form Template</h1>
            <Paper
            variant="outlined"
            sx={{
                width: "100%",
                maxWidth: 800,
                p: { xs: 3, sm: 4 },
                borderRadius: 2,
                flexShrink: 0,
                boxShadow: "0 1px 3px rgba(31, 28, 26, 0.06)",}}>

                <div className="pageDiv" style={{justifyContent:"left", paddingBottom:10}}>
                    <h3 style={{margin:0}}>Title:</h3>
                    <TextField className="templateQuestionTitle"  value={form.title} onChange={(event) => setForm(prevForm => ({
                ...prevForm, title: event.target.value}))} ></TextField>
                    
                </div>
                <div className="pageDiv" style={{justifyContent:"left"}}>
                    <h3 style={{margin:0}}>Description:</h3>
                    <TextField className="templateQuestionTitle"  value={form.description} id="" onChange={(event) => setForm(prevForm => ({
                ...prevForm, description: event.target.value}))}></TextField>
                </div>

            </Paper>
                
                    <Paper
                    variant="outlined"
                    sx={{
                        width: "100%",
                        maxWidth: 800,
                        marginBottom: 10,
                        p: { xs: 3, sm: 4 },
                        borderRadius: 2,
                        flexShrink: 0,
                        boxShadow: "0 1px 3px rgba(31, 28, 26, 0.06)",}}>

                        <div >
                            
                            {form.questions.map((question, questionIndex) => (
                                <FormQuestion
                                    key={question.id ?? questionIndex}
                                    question={question}
                                    questionIndex={questionIndex}
                                    questionType={question.questionType}
                                    updateQuestion={updateQuestion}
                                    deleteQuestion={deleteQuestion}
                                    addAnswer={addAnswer}
                                    updateAnswer={updateAnswer}
                                    deleteAnswer={deleteAnswer}
                                >
                                </FormQuestion>
                            ))}

                        </div>
                        <div className="pageDiv-column">
                            <Button variant="contained" endIcon={<ControlPointOutlinedIcon />} onClick={openModal}>Add a Question</Button>

                            <div className="buttonRow" style={{width:"50%", paddingTop:20, borderTopStyle:"solid", borderTopWidth:1, borderTopColor:"#99a2a5"}}>
                                <Button variant="contained" onClick={updateForm}>Save</Button>
                                <Button variant="outlined" onClick={openConfirmationModal}>Exit</Button>
                            </div>
                        </div>
                    </Paper>

                        <Modal 
                        open={modalOpen}
                        onClose={closeModal}
                        >
                            <div className="modalPopup">
                                <label>Question Type</label>
                                <select style={{scale:1.25, margin:20}}>
                                    <option>Multiple Choice</option>
                                    <option>Checkbox</option>
                                    <option>Text Entry</option>
                                    <option>Large Text Entry</option>
                                </select>
                                <div className="buttonRow">
                                    <Button variant="contained" onClick={addQuestion}>Add Question</Button>
                                    <Button variant="outlined" onClick={closeModal}>Cancel</Button>
                                </div>
                            </div>
                        </Modal>
                        <Modal 
                        open={confirmationModalOpen}
                        onClose={closeConfimrationModal}
                        >
                            <div className="modalPopup">
                                <p>Are you sure you want to exit?</p>
                                <p style={{color:'red'}}>All unsaved progress will be lost!</p>
                                <div className="buttonRow">
                                    <Button variant="contained" onClick={closeConfimrationModal}>No</Button>
                                    <Button variant="outlined" href="/formTemplates">Yes</Button>
                                </div>
                            </div>
                        </Modal>
            </div>
    );
}

export default FormTemplateManager;