import Link from "next/link";

// Usually an old notification pointing at something that has since been deleted.
export default function NotFound() {
  return (
    <div className="flex flex-col items-center gap-3 py-20 text-center">
      <h1 className="text-xl font-semibold text-slate-900">This item is no longer available</h1>
      <p className="text-sm text-slate-500">The task or page may have been deleted.</p>
      <Link href="/employee" className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white">
        Go to Dashboard
      </Link>
    </div>
  );
}
