export default function SettingsLoading() {
  return (
    <div className="animate-pulse">
      <div className="mb-6 h-8 w-32 rounded bg-muted" />
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="mb-6 rounded-xl border border-border bg-card overflow-hidden">
          <div className="border-b border-border bg-muted/30 px-5 py-3">
            <div className="h-5 w-28 rounded bg-muted" />
          </div>
          <div className="space-y-3 p-5">
            <div className="h-4 w-full rounded bg-muted" />
            <div className="h-4 w-3/4 rounded bg-muted" />
          </div>
        </div>
      ))}
    </div>
  );
}
