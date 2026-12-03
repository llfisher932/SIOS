-- DropForeignKey
ALTER TABLE "form_template_answers" DROP CONSTRAINT "form_template_answers_questionID_fkey";

-- DropForeignKey
ALTER TABLE "form_template_questions" DROP CONSTRAINT "form_template_questions_formID_fkey";

-- AddForeignKey
ALTER TABLE "form_template_questions" ADD CONSTRAINT "form_template_questions_formID_fkey" FOREIGN KEY ("formID") REFERENCES "form_templates"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "form_template_answers" ADD CONSTRAINT "form_template_answers_questionID_fkey" FOREIGN KEY ("questionID") REFERENCES "form_template_questions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
