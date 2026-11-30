"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { EVENT_CATEGORIES } from "@/lib/events";
import { notifyUser } from "@/lib/notify";

export type EventFormState = { error?: string; success?: boolean } | undefined;

function refresh() {
  revalidatePath("/admin/calendar");
  revalidatePath("/employee/calendar");
}

export async function createEvent(_prevState: EventFormState, formData: FormData): Promise<EventFormState> {
  const user = await requireUser();

  const title = (formData.get("title") as string)?.trim();
  const date = formData.get("date") as string;
  const startTime = (formData.get("startTime") as string) || null;
  const category = formData.get("category") as string;
  const notes = (formData.get("notes") as string)?.trim() || null;

  if (!title || !date) return { error: "Event name and date are required." };
  if (title.length > 150 || (notes && notes.length > 1000)) return { error: "That text is too long." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: "Choose a valid date." };
  if (startTime && !/^\d{2}:\d{2}$/.test(startTime)) return { error: "Choose a valid time." };
  if (!(category in EVENT_CATEGORIES)) return { error: "Choose a category." };

  // Only real, active accounts (never trust ids sent by the browser)
  const attendees = await prisma.user.findMany({
    where: { id: { in: formData.getAll("attendeeIds") as string[] }, active: true },
    select: { id: true, role: true },
  });

  await prisma.calendarEvent.create({
    data: {
      title,
      date: new Date(date),
      startTime,
      category,
      notes,
      createdById: user.id,
      attendees: { create: attendees.map((a) => ({ userId: a.id })) },
    },
  });

  const when = new Date(date).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
  await Promise.all(
    attendees
      .filter((a) => a.id !== user.id)
      .map((a) =>
        notifyUser(
          a.id,
          `${user.name} invited you: "${title}" on ${when}${startTime ? ` at ${startTime}` : ""}`,
          `/${a.role === "ADMIN" ? "admin" : "employee"}/calendar?month=${date.slice(0, 7)}`,
        ),
      ),
  );

  refresh();
  return { success: true };
}

export async function deleteEvent(eventId: string) {
  const user = await requireUser();

  // Admins can remove any event; everyone else only their own.
  await prisma.calendarEvent.deleteMany({
    where: { id: eventId, ...(user.role === "ADMIN" ? {} : { createdById: user.id }) },
  });

  refresh();
}
