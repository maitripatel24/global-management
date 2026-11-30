-- Run ONCE in Supabase Dashboard -> SQL Editor. Only ADDS things; deletes nothing.
-- Safe to run again if you are not sure it ran.
ALTER TABLE "Task"
  ADD COLUMN IF NOT EXISTS "startDate" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "discussedWith" TEXT,
  ADD COLUMN IF NOT EXISTS "estimatedHours" DOUBLE PRECISION;

CREATE TABLE IF NOT EXISTS "TaskMember" (
  "taskId"  TEXT NOT NULL,
  "userId"  TEXT NOT NULL,
  "addedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "TaskMember_pkey" PRIMARY KEY ("taskId", "userId"),
  CONSTRAINT "TaskMember_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "Task"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "TaskMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
ALTER TABLE "TaskMember" ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS "CalendarEvent" (
  "id"          TEXT NOT NULL,
  "title"       TEXT NOT NULL,
  "notes"       TEXT,
  "category"    TEXT NOT NULL DEFAULT 'MEETING',
  "date"        TIMESTAMP(3) NOT NULL,
  "startTime"   TEXT,
  "createdById" TEXT NOT NULL,
  "createdAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CalendarEvent_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "CalendarEvent_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
ALTER TABLE "CalendarEvent" ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS "EventAttendee" (
  "eventId" TEXT NOT NULL,
  "userId"  TEXT NOT NULL,
  CONSTRAINT "EventAttendee_pkey" PRIMARY KEY ("eventId", "userId"),
  CONSTRAINT "EventAttendee_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "CalendarEvent"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "EventAttendee_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
ALTER TABLE "EventAttendee" ENABLE ROW LEVEL SECURITY;
