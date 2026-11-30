"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { createSelfTask } from "@/app/actions/tasks";
import { useToast } from "@/components/Toast";
import { MemberPicker } from "@/components/MemberPicker";
import { IconPlus } from "@/components/icons";

type CompanyOption = { id: string; name: string };

export function CreateSelfTaskForm({
  companies,
  colleagues = [],
}: {
  companies?: CompanyOption[];
  colleagues?: { id: string; name: string }[];
}) {
  const [state, formAction, isPending] = useActionState(createSelfTask, undefined);
  const showToast = useToast();
  const formRef = useRef<HTMLFormElement>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  function checkFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    const total = files.reduce((sum, f) => sum + f.size, 0);
    setFileError(
      files.length > 5
        ? "Choose at most 5 files."
        : total > 4 * 1024 * 1024
          ? "These files are over 4MB in total. Choose smaller ones."
          : null,
    );
  }

  // Submitted this way (not with `action`) so a rejected form keeps what was typed
  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (fileError) return;
    const data = new FormData(e.currentTarget);
    startTransition(() => formAction(data));
  }

  useEffect(() => {
    if (state?.success) {
      showToast("success", "Task created and assigned to you.");
      formRef.current?.reset();
    } else if (state?.error) {
      showToast("error", state.error);
    }
  }, [state, showToast]);

  return (
    <form ref={formRef} onSubmit={onSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <label className="block text-sm font-semibold text-slate-700">Task name</label>
        <input
          name="title"
          required
          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2.5 text-base transition-colors focus:border-slate-500 focus:outline-none"
        />
      </div>
      <div className="sm:col-span-2">
        <label className="block text-sm font-semibold text-slate-700">Description</label>
        <textarea
          name="description"
          required
          rows={3}
          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2.5 text-base transition-colors focus:border-slate-500 focus:outline-none"
        />
      </div>
      <div>
        <label className="block text-sm font-semibold text-slate-700">Discussed / talked with</label>
        <input
          name="discussedWith"
          maxLength={200}
          placeholder="Name of the person"
          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2.5 text-base transition-colors focus:border-slate-500 focus:outline-none"
        />
      </div>
      <div>
        <label className="block text-sm font-semibold text-slate-700">Hours to complete</label>
        <input
          type="number"
          name="estimatedHours"
          min="0.25"
          max="1000"
          step="0.25"
          inputMode="decimal"
          placeholder="e.g. 3"
          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2.5 text-base transition-colors focus:border-slate-500 focus:outline-none"
        />
      </div>
      {companies && (
        <div>
          <label className="block text-sm font-semibold text-slate-700">Company</label>
          <select
            name="companyId"
            defaultValue=""
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2.5 text-base transition-colors focus:border-slate-500 focus:outline-none"
          >
            <option value="">No company</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      )}
      <div>
        <label className="block text-sm font-semibold text-slate-700">Priority</label>
        <select
          name="priority"
          defaultValue="MEDIUM"
          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2.5 text-base transition-colors focus:border-slate-500 focus:outline-none"
        >
          <option value="LOW">Low</option>
          <option value="MEDIUM">Medium</option>
          <option value="HIGH">High</option>
        </select>
      </div>
      <div>
        <label className="block text-sm font-semibold text-slate-700">Start date</label>
        <input
          type="date"
          name="startDate"
          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2.5 text-base transition-colors focus:border-slate-500 focus:outline-none"
        />
      </div>
      <div>
        <label className="block text-sm font-semibold text-slate-700">Due date</label>
        <input
          type="date"
          name="dueDate"
          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2.5 text-base transition-colors focus:border-slate-500 focus:outline-none"
        />
      </div>
      <div className="sm:col-span-2">
        <label className="block text-sm font-semibold text-slate-700">Add members (optional)</label>
        <MemberPicker colleagues={colleagues} />
      </div>
      <div className="sm:col-span-2">
        <label className="block text-sm font-semibold text-slate-700">Attach files</label>
        <input
          type="file"
          name="attachments"
          multiple
          onChange={checkFiles}
          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-slate-700"
        />
        <p className={`mt-1 text-xs ${fileError ? "text-red-600" : "text-slate-400"}`}>
          {fileError ?? "Up to 5 files, 4MB in total."}
        </p>
      </div>
      <div className="sm:col-span-2">
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-base font-semibold text-white transition-all hover:bg-slate-700 hover:shadow-md active:scale-[0.98] disabled:opacity-50"
        >
          <IconPlus className="h-5 w-5" />
          {isPending ? "Creating..." : "Create task for myself"}
        </button>
      </div>
    </form>
  );
}
