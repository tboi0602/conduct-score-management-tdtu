-- CreateTable
CREATE TABLE "kpi_target_defaults" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "maxPoorPercent" INTEGER NOT NULL,
    "minFairOrAbovePercent" INTEGER NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "kpi_target_defaults_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "kpi_target_defaults_single_row" CHECK ("id" = 1),
    CONSTRAINT "kpi_target_defaults_percent_range" CHECK (
        "maxPoorPercent" BETWEEN 0 AND 100 AND "minFairOrAbovePercent" BETWEEN 0 AND 100
    )
);

-- CreateTable
CREATE TABLE "faculty_kpi_targets" (
    "id" UUID NOT NULL,
    "facultyId" UUID NOT NULL,
    "maxPoorPercent" INTEGER NOT NULL,
    "minFairOrAbovePercent" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "faculty_kpi_targets_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "faculty_kpi_targets_percent_range" CHECK (
        "maxPoorPercent" BETWEEN 0 AND 100 AND "minFairOrAbovePercent" BETWEEN 0 AND 100
    )
);

-- CreateIndex
CREATE UNIQUE INDEX "faculty_kpi_targets_facultyId_key" ON "faculty_kpi_targets"("facultyId");

-- AddForeignKey
ALTER TABLE "faculty_kpi_targets" ADD CONSTRAINT "faculty_kpi_targets_facultyId_fkey" FOREIGN KEY ("facultyId") REFERENCES "faculties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Initial school-wide targets: poor share at most 5%, fair or above at least 80%.
INSERT INTO "kpi_target_defaults" ("id", "maxPoorPercent", "minFairOrAbovePercent", "updatedAt")
VALUES (1, 5, 80, CURRENT_TIMESTAMP);
