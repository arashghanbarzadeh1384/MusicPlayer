import type { ReactNode } from "react";
import { Sidebar } from "@/components/layout/sidebar";
import { MobileNav } from "@/components/layout/mobile-nav";
import { PlayerBar } from "@/components/layout/player-bar";
import { ImportDialog } from "@/components/library/import-dialog";
import { EditTrackDialog } from "@/components/library/edit-track-dialog";
import { ToastHost } from "@/components/layout/toast-host";
import { GlobalDropzone } from "@/components/layout/global-dropzone";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="app-shell">
      <Sidebar />
      <div className="main-area">
        <main className="page-content">{children}</main>
      </div>
      <PlayerBar />
      <MobileNav />
      <ImportDialog />
      <EditTrackDialog />
      <ToastHost />
      <GlobalDropzone />
    </div>
  );
}
