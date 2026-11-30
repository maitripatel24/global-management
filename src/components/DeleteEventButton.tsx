"use client";

import { useState, useTransition } from "react";
import { deleteEvent } from "@/app/actions/events";
import { ConfirmDialog } from "@/components/ConfirmDialog";

export function DeleteEventButton({ eventId, title }: { eventId: string; title: string }) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  return (
    <>
      <button
        disabled={isPending}
        onClick={() => setOpen(true)}
        className="text-sm font-medium text-red-600 hover:underline disabled:opacity-50"
      >
        {isPending ? "Deleting..." : "Delete"}
      </button>
      <ConfirmDialog
        open={open}
        title={`Delete "${title}"?`}
        message="This removes the event from everyone's calendar."
        confirmLabel="Yes, delete"
        onConfirm={() => {
          setOpen(false);
          startTransition(() => deleteEvent(eventId));
        }}
        onCancel={() => setOpen(false)}
      />
    </>
  );
}
