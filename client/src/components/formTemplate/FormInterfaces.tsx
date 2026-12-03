export interface FormTemplate {
    id: number;
    title: string;
    description: string;
    createdAt: string;
    editedAt: string;
    questions: QuestionTemplate[];
}

export interface QuestionTemplate {
    id?: number;
    questionText: string;
    questionType: number;
    answers: AnswerTemplate[];
}

export interface AnswerTemplate {
    id?: number;
    answerText: string;
}