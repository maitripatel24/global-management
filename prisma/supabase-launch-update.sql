-- Run ONCE in Supabase Dashboard -> SQL Editor, before deploying the new version.
-- Only ADDS things. It does not delete any data.
BEGIN;

ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "pendingApproval" BOOLEAN NOT NULL DEFAULT false;

-- Sign-ups made since 2 Nov 2026 that are still switched off show as "Pending approval"
UPDATE "User" SET "pendingApproval" = true
WHERE "role" = 'EMPLOYEE' AND "active" = false AND "createdAt" >= TIMESTAMP '2026-11-02 00:00:00';

-- Table for "forgot password" email codes
CREATE TABLE IF NOT EXISTS "PasswordReset" (
  "userId"      TEXT NOT NULL,
  "codeHash"    TEXT NOT NULL,
  "expiresAt"   TIMESTAMP(3) NOT NULL,
  "attempts"    INTEGER NOT NULL DEFAULT 0,
  "sentAt"      TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "windowStart" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "sendCount"   INTEGER NOT NULL DEFAULT 1,
  CONSTRAINT "PasswordReset_pkey" PRIMARY KEY ("userId"),
  CONSTRAINT "PasswordReset_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
ALTER TABLE "PasswordReset" ENABLE ROW LEVEL SECURITY;

COMMIT;
