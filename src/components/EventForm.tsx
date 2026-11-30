"use client";

import { startTransition, useActionState, useEffect, useRef } from "react";
import { createEvent } from "@/app/actions/events";
import { EVENT_CATEGORIES } from "@/lib/events";
import { useToast } from "@/components/Toast";
import { MemberPicker } from "@/components/MemberPicker";

const fieldClass =
  "mt-1 w-full rounded-md border border-slate-300 px-3 py-2.5 text-base focus:border-slate-500 focus:outline-none";
const labelClass = "block text-sm font-semibold text-slate-700";

export function EventForm({
  defaultDate,
  people,
}: {
  defaultDate: string;
  people: { id: string; name: string }[];
}) {
  const [state, formAction, isPending] = useActionState(createEvent, undefined);
  const showToast = useToast();
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.success) {
      showToast("success", "Event added.");
      formRef.current?.reset();
    } else if (state?.error) {
      showToast("error", state.error);
    }
  }, [state, showToast]);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => formAction(data));
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <label className={labelClass}>Event name</label>
        <input name="title" required maxLength={150} className={fieldClass} />
      </div>
      <div>
        <label className={labelClass}>Date</label>
        <input type="date" name="date" required defaultValue={defaultDate} className={fieldClass} />
      </div>
      <div>
        <label className={labelClass}>Time (optional)</label>
        <input type="time" name="startTime" className={fieldClass} />
      </div>
      <div>
        <label className={labelClass}>Category</label>
        <select name="category" defaultValue="MEETING" className={fieldClass}>
          {Object.entries(EVENT_CATEGORIES).map(([key, c]) => (
            <option key={key} value={key}>
              {c.label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className={labelClass}>Notes (optional)</label>
        <input name="notes" maxLength={1000} className={fieldClass} />
      </div>
      <div className="sm:col-span-2">
        <label className={labelClass}>Who will attend (choose one or more)</label>
        <MemberPicker colleagues={people} name="attendeeIds" />
      </div>
      <div className="sm:col-span-2">
        <button
          type="submit"
          disabled={isPending}
          className="rounded-xl bg-slate-900 px-5 py-3 text-base font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
        >
          {isPending ? "Saving..." : "Add event"}
        </button>
      </div>
    </form>
  );
}
