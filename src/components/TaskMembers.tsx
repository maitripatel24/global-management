"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setTaskMembers } from "@/app/actions/tasks";
import { MemberPicker } from "@/components/MemberPicker";
import { useToast } from "@/components/Toast";
import { IconUsers } from "@/components/icons";

// Who is working on a task, with an editor for the people allowed to change it.
export function TaskMembers({
  taskId,
  ownerName,
  members,
  colleagues,
  canEdit,
}: {
  taskId: string;
  ownerName: string | null;
  members: { id: string; name: string }[];
  colleagues: { id: string; name: string }[];
  canEdit: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [isPending, startTransition] = useTransition();
  const showToast = useToast();
  const router = useRouter();

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const ids = new FormData(e.currentTarget).getAll("memberIds") as string[];
    startTransition(async () => {
      const result = await setTaskMembers(taskId, ids);
      if (result.error) {
        showToast("error", result.error);
        return;
      }
      showToast("success", "Members updated.");
      setEditing(false);
      router.refresh();
    });
  }

  const names = [...(ownerName ? [ownerName] : []), ...members.map((m) => m.name)];

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-700">
          <IconUsers className="h-4 w-4" />
          Working on this task
        </p>
        {canEdit && (
          <button onClick={() => setEditing((v) => !v)} className="text-sm font-medium text-slate-600 underline">
            {editing ? "Cancel" : "Add / remove members"}
          </button>
        )}
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        {names.length === 0 && <span className="text-sm text-slate-400">No one yet</span>}
        {names.map((name, i) => (
          <span key={`${name}-${i}`} className="rounded-full bg-slate-100 px-3 py-1 text-sm font-medium text-slate-700">
            {name}
          </span>
        ))}
      </div>
      {editing && (
        <form onSubmit={onSubmit} className="mt-3 space-y-3">
          <MemberPicker colleagues={colleagues} selected={members.map((m) => m.id)} />
          <button
            type="submit"
            disabled={isPending}
            className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
          >
            {isPending ? "Saving..." : "Save members"}
          </button>
        </form>
      )}
    </div>
  );
}
