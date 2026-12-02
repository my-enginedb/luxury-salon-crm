import { Suspense } from "react";
import StaffDetailPage from "./staff-detail";
import StaffDetailLoading from "./loading";

export const instant = false;
export const ensureStatic = false;

export default function Page() {
  return (
    <Suspense fallback={<StaffDetailLoading />}>
      <StaffDetailPage />
    </Suspense>
  );
}
