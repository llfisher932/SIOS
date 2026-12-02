/*
  Warnings:

  - The values [COMPLETED] on the enum `FormResponseStatus` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "FormResponseStatus_new" AS ENUM ('URGENT', 'UNREAD', 'REVISIT', 'READ', 'PENDING', 'CONFIRMED', 'DENIED');
ALTER TABLE "public"."form_response" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "form_response" ALTER COLUMN "status" TYPE "FormResponseStatus_new" USING ("status"::text::"FormResponseStatus_new");
ALTER TYPE "FormResponseStatus" RENAME TO "FormResponseStatus_old";
ALTER TYPE "FormResponseStatus_new" RENAME TO "FormResponseStatus";
DROP TYPE "public"."FormResponseStatus_old";
ALTER TABLE "form_response" ALTER COLUMN "status" SET DEFAULT 'PENDING';
COMMIT;
