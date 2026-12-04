-- AlterTable
ALTER TABLE "roles" ADD COLUMN "isStudentDefault" BOOLEAN NOT NULL DEFAULT false;

-- Backfill: the seeded student role is the default role for student accounts.
UPDATE "roles" SET "isStudentDefault" = true WHERE "code" = 'STUDENT';

-- Backfill: student accounts created without any role receive the default student role.
INSERT INTO "user_roles" ("userId", "roleId")
SELECT u."id", r."id"
FROM "users" u
CROSS JOIN "roles" r
WHERE u."isStudent" = true
  AND r."isStudentDefault" = true
  AND NOT EXISTS (SELECT 1 FROM "user_roles" ur WHERE ur."userId" = u."id");
