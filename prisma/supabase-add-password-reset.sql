-- Run once in Supabase Dashboard -> SQL Editor on the existing database.
-- Table for "forgot password" email codes. RLS on with no policies, like the others.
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
