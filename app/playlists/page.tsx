import { Suspense } from "react";
import { PlaylistsView } from "@/components/pages/playlists-view";
import { PageSkeleton } from "@/components/ui/skeleton";

export default function PlaylistsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <PlaylistsView />
    </Suspense>
  );
}
