import { Suspense } from "react";
import { IntegrationsView } from "@/components/pages/integrations-view";
import { PageSkeleton } from "@/components/ui/skeleton";

export default function IntegrationsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <IntegrationsView />
    </Suspense>
  );
}
