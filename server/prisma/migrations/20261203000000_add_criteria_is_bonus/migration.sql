ALTER TABLE "criteria" ADD COLUMN "isBonus" BOOLEAN NOT NULL DEFAULT false;

UPDATE "criteria" SET "isBonus" = true WHERE "title" = 'Điểm thưởng';
