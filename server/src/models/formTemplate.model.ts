import prisma from "../db.js";

export type FormTemplateView = {
    formID: number;
    title: string;
    description: string;
    questions:{
        questionID?: number;
        questionText: string;
        questionType: number;
        answers:{
            answerID?: number;
            answerText: string;
        }[]
    }[]
}

export async function getFormTemplateData(id: number)
{
    const formTemplate = await prisma.formTemplate.findUnique(
        {
            where: { id },
            select: {
                title: true,
                description: true,
                createdAt: true,
                editedAt: true,
                formTemplateQuestions: {
                    include: {
                        formTemplateAnswers: true
                    }
                }
            }
        }
    );
    if(!formTemplate)
    {
        return null;
    }
    return{
        formID: id,
        title: formTemplate.title,
        description: formTemplate.description,
        createdAt: formTemplate.createdAt,
        editedAt: formTemplate.editedAt,
        questions: formTemplate.formTemplateQuestions.map(question => ({
            questionID: question.id,
            questionText: question.questionText,
            questionType: question.questionType,
            answers: question.formTemplateAnswers.map(answer => ({
                answerID: answer.id,
                answerText: answer.answerText
            }))
        }))
    };
}

export async function getAllFormTemplates()
{
    const formTemplates = await prisma.formTemplate.findMany(
        {
            select:{
                id:true,
                title:true,
                description:true,
                createdAt:true,
                editedAt:true
            }
        }
    );
    
    return formTemplates;
}

export async function setFormTemplateData(id: number, formData: FormTemplateView)
{
    return await prisma.$transaction(async (tx) => {

        const updatedFormTemplate = await tx.formTemplate.update(
            {
                where: {id},
                data:{
                    title: formData.title,
                    description: formData.description
                }
            }
        );

        const submittedQuestionIds = formData.questions
                .map(question => question.questionID)
                .filter((id): id is number => id !== undefined);

         await tx.formTemplateQuestion.deleteMany({
            where: {
                formID: id,
                id: {
                    notIn: submittedQuestionIds
                }
            }
        });

        for (const question of formData.questions) {

            if (question.questionID != null) {

                await tx.formTemplateQuestion.update({
                    where: {
                        id: question.questionID,
                        formID: id
                    },
                    data: {
                        questionText: question.questionText
                    }
                });

                const submittedAnswerIds = question.answers
                .map(answer => answer.answerID)
                .filter((id): id is number => id !== undefined);

                await tx.formTemplateAnswer.deleteMany({
                    where: {
                        questionID: question.questionID,
                        id: {
                            notIn: submittedAnswerIds
                        }
                    }
                });

                for (const answer of question.answers) {

                    if (answer.answerID != null) {
                        await tx.formTemplateAnswer.update({
                            where: {
                                id: answer.answerID,
                                questionID: question.questionID
                            },
                            data: {
                                answerText: answer.answerText
                            }
                        });
                    }
                    else {
                        await tx.formTemplateAnswer.create({
                            data: {
                                answerText: answer.answerText,
                                questionID: question.questionID
                            }
                        });
                    }
                }
            }
            else {
                
                await tx.formTemplateQuestion.create({
                    data: {
                        questionText: question.questionText,
                        questionType: question.questionType,
                        formID: id,

                        formTemplateAnswers: {
                            create: question.answers.map(answer => ({
                                answerText: answer.answerText
                            }))
                        }
                    }
                });
            }
        }
        

        return await tx.formTemplate.findUnique({
            where: { id },
            include: {
                
                formTemplateQuestions: {
                    include: {
                        formTemplateAnswers: true
                    }
                }
            }
        });
    });
}



export async function createFormTemplate()
{
    const newFormTemplate = await prisma.formTemplate.create(
        {
            data:{
                title: "New Form",
                description: "New Description"
            }
        }
    );
    return newFormTemplate;
}



export async function deleteFormTemplate(id: number)
{
    try{
        const deletedFormTemplate = await prisma.formTemplate.delete(
            {
                where: {id}
            }
        );
        return deletedFormTemplate;
    }
    catch(error)
    {
        return error;
    }
}

