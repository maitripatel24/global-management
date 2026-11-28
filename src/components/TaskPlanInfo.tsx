// Start date, hours and who it was discussed with. Renders nothing if none are set.
export function TaskPlanInfo({
  startDate,
  estimatedHours,
  discussedWith,
}: {
  startDate: Date | null;
  estimatedHours: number | null;
  discussedWith: string | null;
}) {
  const items: [string, string][] = [];
  if (startDate) items.push(["Start date", startDate.toLocaleDateString()]);
  if (estimatedHours != null) items.push(["Hours to complete", String(estimatedHours)]);
  if (discussedWith) items.push(["Discussed with", discussedWith]);

  if (items.length === 0) return null;

  return (
    <dl className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:grid-cols-3">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt className="text-xs font-medium text-slate-500">{label}</dt>
          <dd className="mt-0.5 text-sm font-semibold text-slate-800">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
