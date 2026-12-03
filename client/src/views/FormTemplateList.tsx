import { Paper, Modal, Button } from "@mui/material";
import FormResult from "../components/formTemplate/FormResult"
import { getAllForms, createFormTemplate, deleteFormTemplate} from "../api/api";
import type { FormTemplate } from "../components/formTemplate/FormInterfaces.tsx";
import { useState, useEffect } from "react";
import ControlPointOutlinedIcon from '@mui/icons-material/ControlPointOutlined';
import DeleteIcon from '@mui/icons-material/Delete';


const FormTemplateList = () => {
    const [templates, setTemplates] = useState<FormTemplate[]>([]);
    const [loading, setLoading] = useState(true);
    const [modalOpen, setModalOpen] = useState(false); //used for confirmation modal
    const [templateToDelete, setTemplateToDelete] = useState<number>(-1); 

     useEffect(() => {

        const getForms = async () => {
            try {
                const data = await getAllForms();
                console.log("Full API response:", data);
                console.log("First template:", data[0]);
                console.log("First template ID:", data[0]?.id);
                setTemplates(data);

            } catch (error) {
                console.error("Error retrieving forms:", error);

            } finally {
                setLoading(false);
            }
        };

        getForms();

    }, []);
    
    const createForm = async () =>{
        try {
            const newForm = await createFormTemplate({title:"New Form", description:"New Description"});
                
            setTemplates(prevTemplates => [...prevTemplates, newForm]);
        } catch (error) {
            console.error("Error creating form:", error);        
        }
    }

    const deleteForm = async () => {
        try {
                            
            await deleteFormTemplate(templateToDelete);

            setTemplates(prevTemplates => (prevTemplates.filter((template) => (template.id != templateToDelete))));
            
        } catch (error) {
            console.error("ERROR! Cannot delete form:", error);
            
        };

        if(loading){
            return <p>Loading...</p>
        }

        closeModal()

    }

    const openModal = (templateID: number) => {
        setModalOpen(true)
        setTemplateToDelete(templateID)
    }

    const closeModal = () => {
        setModalOpen(false)
    }
    
    let content; //content for the form results

    return(
        
            <div className = "pageDiv-column">
                <h1>All Form Templates</h1>
                <Button variant="contained" endIcon={<ControlPointOutlinedIcon />} onClick={createForm}>Create a Form</Button>
                    <Paper
                    variant="outlined"
                    sx={{
                        width: "100%",
                        maxWidth: 800,
                        p: { xs: 3, sm: 4 },
                        borderRadius: 2,
                        flexShrink: 0,
                        boxShadow: "0 1px 3px rgba(31, 28, 26, 0.06)",}}>

                        <div className = "pageDiv">
                            {content = templates.length > 0 ? templates.map((template =>(
                                <div key={template.id}>
                                <FormResult 
                                    
                                    id={template.id} 
                                    title={template.title} 
                                    description={template.description}
                                    created={template.createdAt}
                                    edited={template.editedAt}
                                ></FormResult>
                                <Button  variant="contained" endIcon={<DeleteIcon />} style={{width:"100%"}} onClick={() => openModal(template.id)}>Delete</Button>
                                </div>
                            ))) : <h3>There are no forms here...</h3>}

                        </div>
                    </Paper>
                    <Modal
                        open = {modalOpen}
                        onClose={closeModal}
                    >
                        <div className="modalPopup">
                        <p>Are you <strong>sure</strong> you want to delete this form?</p>
                        <p style={{color:'red'}}>This cannot be undone!</p>
                            <div className="buttonRow">
                                <Button variant="contained" onClick={closeModal}>No</Button>
                                <Button variant="outlined" onClick={deleteForm}>Yes</Button>
                            </div>
                        </div>
                    </Modal>
            </div>
            
        
    )
}
  


export default FormTemplateList;