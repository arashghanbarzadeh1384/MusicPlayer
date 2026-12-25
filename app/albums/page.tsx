import { Suspense } from "react";
import { AlbumsView } from "@/components/pages/albums-view";
import { PageSkeleton } from "@/components/ui/skeleton";

export default function AlbumsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AlbumsView />
    </Suspense>
  );
}
