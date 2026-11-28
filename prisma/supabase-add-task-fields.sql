-- Run once in Supabase Dashboard -> SQL Editor. Only adds columns.
ALTER TABLE "Task"
  ADD COLUMN IF NOT EXISTS "startDate" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "discussedWith" TEXT,
  ADD COLUMN IF NOT EXISTS "estimatedHours" DOUBLE PRECISION;
