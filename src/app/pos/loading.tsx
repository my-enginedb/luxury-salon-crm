export default function POSLoading() {
  return (
    <div className="animate-pulse">
      <div className="mb-6 flex items-center justify-between">
        <div className="h-8 w-36 rounded bg-muted" />
        <div className="h-9 w-40 rounded bg-muted" />
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 h-96 rounded-xl border border-border bg-card" />
        <div className="h-96 rounded-xl border border-border bg-card" />
      </div>
    </div>
  );
}
