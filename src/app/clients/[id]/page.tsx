import { Suspense } from "react";
import ClientDetailPage from "./client-detail";
import ClientDetailLoading from "./loading";

export const instant = false;
export const ensureStatic = false;

export default function Page() {
  return (
    <Suspense fallback={<ClientDetailLoading />}>
      <ClientDetailPage />
    </Suspense>
  );
}
