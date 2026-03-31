-- AlterTable
ALTER TABLE "hazard_classifications" ADD COLUMN     "rationale" TEXT,
ADD COLUMN     "source" TEXT NOT NULL DEFAULT 'manual';
