import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { EVENT_CATEGORIES } from "@/lib/events";
import { EventForm } from "@/components/EventForm";
import { DeleteEventButton } from "@/components/DeleteEventButton";
import { IconPlus } from "@/components/icons";

// Event dates are stored as midnight UTC, so they are always read back in UTC.
const dayKey = (d: Date) => d.toISOString().slice(0, 10);

export async function CalendarView({
  month,
  basePath,
  userId,
  isAdmin,
}: {
  month?: string;
  basePath: string;
  userId: string;
  isAdmin: boolean;
}) {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
  const current = /^\d{4}-(0[1-9]|1[0-2])$/.test(month ?? "") ? month! : today.slice(0, 7);
  const [year, mon] = current.split("-").map(Number);
  const start = new Date(Date.UTC(year, mon - 1, 1));
  const end = new Date(Date.UTC(year, mon, 1));

  const [events, users] = await Promise.all([
    prisma.calendarEvent.findMany({
      where: { date: { gte: start, lt: end } },
      orderBy: [{ date: "asc" }, { startTime: "asc" }],
      include: {
        createdBy: { select: { name: true } },
        attendees: { include: { user: { select: { id: true, name: true } } } },
      },
    }),
    prisma.user.findMany({
      where: { active: true },
      orderBy: [{ role: "asc" }, { name: "asc" }],
      select: { id: true, name: true, role: true },
    }),
  ]);
  const people = users.map((u) => ({ id: u.id, name: u.role === "ADMIN" ? `${u.name} (Admin)` : u.name }));

  const byDay = new Map<string, typeof events>();
  for (const e of events) byDay.set(dayKey(e.date), [...(byDay.get(dayKey(e.date)) ?? []), e]);

  const daysInMonth = new Date(Date.UTC(year, mon, 0)).getUTCDate();
  const blanks = (start.getUTCDay() + 6) % 7; // weeks start on Monday
  const shift = (by: number) => dayKey(new Date(Date.UTC(year, mon - 1 + by, 1))).slice(0, 7);
  const title = start.toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });
  const arrow = "rounded-md border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900">Calendar</h1>
        <div className="flex items-center gap-2">
          <Link prefetch={false} href={`${basePath}?month=${shift(-1)}`} className={arrow} aria-label="Previous month">
            &larr;
          </Link>
          <span className="min-w-36 text-center text-base font-semibold text-slate-800">{title}</span>
          <Link prefetch={false} href={`${basePath}?month=${shift(1)}`} className={arrow} aria-label="Next month">
            &rarr;
          </Link>
        </div>
      </div>

      <details className="rounded-lg border border-slate-200 bg-white">
        <summary className="flex cursor-pointer items-center gap-2 px-4 py-3 text-base font-semibold text-slate-800">
          <IconPlus className="h-5 w-5" />
          Add an event
        </summary>
        <div className="border-t border-slate-100 p-4">
          <EventForm defaultDate={today.startsWith(current) ? today : `${current}-01`} people={people} />
        </div>
      </details>

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="grid grid-cols-7 border-b border-slate-100 bg-slate-50 text-center text-xs font-semibold text-slate-500">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
            <div key={d} className="py-2">
              {d}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {Array.from({ length: blanks }, (_, i) => (
            <div key={`blank-${i}`} className="min-h-16 border-b border-r border-slate-100 sm:min-h-24" />
          ))}
          {Array.from({ length: daysInMonth }, (_, i) => {
            const key = `${current}-${String(i + 1).padStart(2, "0")}`;
            const list = byDay.get(key) ?? [];
            return (
              <div key={key} className="min-h-16 border-b border-r border-slate-100 p-1 sm:min-h-24">
                <span
                  className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                    key === today ? "bg-slate-900 text-white" : "text-slate-600"
                  }`}
                >
                  {i + 1}
                </span>
                {/* Dots on phones, names on wider screens */}
                <div className="mt-1 flex flex-wrap gap-0.5 sm:hidden">
                  {list.map((e) => (
                    <span key={e.id} className={`h-1.5 w-1.5 rounded-full ${EVENT_CATEGORIES[e.category]?.dot}`} />
                  ))}
                </div>
                <div className="mt-1 hidden space-y-1 sm:block">
                  {list.map((e) => (
                    <p key={e.id} className={`truncate rounded px-1 text-xs ${EVENT_CATEGORIES[e.category]?.style}`}>
                      {e.title}
                    </p>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white">
        <h2 className="border-b border-slate-100 px-4 py-3 text-base font-semibold text-slate-800">
          Events in {title}
        </h2>
        <ul className="divide-y divide-slate-100">
          {events.length === 0 && <li className="px-4 py-8 text-center text-slate-400">No events this month.</li>}
          {events.map((e) => (
            <li key={e.id} className="flex items-start justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="font-semibold text-slate-900">{e.title}</p>
                <p className="mt-0.5 text-sm text-slate-500">
                  {e.date.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" })}
                  {e.startTime ? ` at ${e.startTime}` : ""} · added by {e.createdBy.name}
                </p>
                {e.notes && <p className="mt-1 text-sm text-slate-600">{e.notes}</p>}
                {e.attendees.length > 0 && (
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <span className="text-sm text-slate-500">Attending:</span>
                    {e.attendees.map((a) => (
                      <span
                        key={a.userId}
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          a.userId === userId ? "bg-violet-100 text-violet-700" : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {a.userId === userId ? "You" : a.user.name}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex shrink-0 flex-col items-end gap-2">
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${EVENT_CATEGORIES[e.category]?.style}`}>
                  {EVENT_CATEGORIES[e.category]?.label ?? e.category}
                </span>
                {(isAdmin || e.createdById === userId) && <DeleteEventButton eventId={e.id} title={e.title} />}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
