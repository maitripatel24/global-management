import { requireUser } from "@/lib/session";
import { CalendarView } from "@/components/CalendarView";

export default async function AdminCalendarPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const user = await requireUser("ADMIN");
  const { month } = await searchParams;

  return <CalendarView month={month} basePath="/admin/calendar" userId={user.id} isAdmin />;
}
