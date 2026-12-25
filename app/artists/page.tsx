import { Suspense } from "react";
import { ArtistsView } from "@/components/pages/artists-view";
import { PageSkeleton } from "@/components/ui/skeleton";

export default function ArtistsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ArtistsView />
    </Suspense>
  );
}
