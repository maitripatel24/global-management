// Shown the moment a link is tapped, while the server prepares the page.
export function PageLoading() {
  return (
    <div role="status" className="flex flex-col items-center gap-3 py-20 text-slate-500">
      <span className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-slate-700" />
      <span className="text-base font-medium">Loading...</span>
    </div>
  );
}
