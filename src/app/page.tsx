import { Suspense } from "react";
import AppointmentsPage from "@/components/appointments/appointments-page";

function AppointmentsLoading() {
  return (
    <div className="animate-pulse">
      <div className="mb-6 flex items-center justify-between">
        <div className="h-8 w-48 rounded bg-muted" />
        <div className="h-10 w-40 rounded bg-muted" />
      </div>
      <div className="mb-5 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="h-9 w-36 rounded bg-muted" />
          <div className="h-7 w-56 rounded bg-muted" />
        </div>
        <div className="h-9 w-56 rounded bg-muted" />
      </div>
      <div className="mb-6 grid grid-cols-5 gap-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-16 rounded-xl border border-border bg-card" />
        ))}
      </div>
      <div className="h-96 rounded-xl border border-border bg-card" />
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<AppointmentsLoading />}>
      <AppointmentsPage />
    </Suspense>
  );
}
