export function MemberPicker({
  colleagues,
  selected = [],
  name = "memberIds",
}: {
  colleagues: { id: string; name: string }[];
  selected?: string[];
  name?: string;
}) {
  if (colleagues.length === 0) {
    return <p className="mt-1 text-sm text-slate-400">No other employees to add yet.</p>;
  }

  return (
    <div className="mt-1 grid max-h-44 grid-cols-1 gap-1 overflow-y-auto rounded-md border border-slate-300 p-2 sm:grid-cols-2">
      {colleagues.map((c) => (
        <label key={c.id} className="flex items-center gap-2 rounded px-2 py-1.5 text-base text-slate-700 hover:bg-slate-50">
          <input type="checkbox" name={name} value={c.id} defaultChecked={selected.includes(c.id)} className="h-4 w-4" />
          {c.name}
        </label>
      ))}
    </div>
  );
}
