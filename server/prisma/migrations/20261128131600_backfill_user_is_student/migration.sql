UPDATE "users" SET "isStudent" = true WHERE "id" IN (SELECT "userId" FROM "students");
