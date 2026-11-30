import { CreateSelfTaskForm } from "@/components/CreateSelfTaskForm";
import { IconPlus } from "@/components/icons";

// Closed until tapped, so the form doesn't push the task list off the screen.
export function AddTaskPanel({
  companies,
  colleagues,
}: {
  companies: { id: string; name: string }[];
  colleagues: { id: string; name: string }[];
}) {
  return (
    <details className="rounded-lg border border-slate-200 bg-white">
      <summary className="flex cursor-pointer items-center gap-2 px-4 py-3 text-base font-semibold text-slate-800">
        <IconPlus className="h-5 w-5" />
        Create a new task
      </summary>
      <div className="border-t border-slate-100 p-4">
        <CreateSelfTaskForm companies={companies} colleagues={colleagues} />
      </div>
    </details>
  );
}
