import { requireUser } from "@/lib/session";
import { CalendarView } from "@/components/CalendarView";

export default async function EmployeeCalendarPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const user = await requireUser("EMPLOYEE");
  const { month } = await searchParams;

  return <CalendarView month={month} basePath="/employee/calendar" userId={user.id} isAdmin={false} />;
}
