-- CreateTable
CREATE TABLE "form_template_questions" (
    "id" SERIAL NOT NULL,
    "formID" INTEGER NOT NULL,
    "questionText" TEXT NOT NULL,
    "questionType" INTEGER NOT NULL,

    CONSTRAINT "form_template_questions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "form_template_answers" (
    "id" SERIAL NOT NULL,
    "questionID" INTEGER NOT NULL,
    "answerText" TEXT NOT NULL,

    CONSTRAINT "form_template_answers_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "form_template_questions" ADD CONSTRAINT "form_template_questions_formID_fkey" FOREIGN KEY ("formID") REFERENCES "form_templates"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "form_template_answers" ADD CONSTRAINT "form_template_answers_questionID_fkey" FOREIGN KEY ("questionID") REFERENCES "form_template_questions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "form_template_questions" ENABLE ROW LEVEL SECURITY;

ALTER TABLE "form_template_answers" ENABLE ROW LEVEL SECURITY;