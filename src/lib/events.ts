export const EVENT_CATEGORIES: Record<string, { label: string; style: string; dot: string }> = {
  MEETING: { label: "Meeting", style: "bg-blue-100 text-blue-700", dot: "bg-blue-500" },
  VISIT: { label: "Visit", style: "bg-amber-100 text-amber-700", dot: "bg-amber-500" },
  DEADLINE: { label: "Deadline", style: "bg-red-100 text-red-700", dot: "bg-red-500" },
  HOLIDAY: { label: "Holiday", style: "bg-green-100 text-green-700", dot: "bg-green-500" },
  OTHER: { label: "Other", style: "bg-slate-100 text-slate-700", dot: "bg-slate-500" },
};
