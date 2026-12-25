"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  Copy,
  FileAudio,
  FolderOpen,
  Loader2,
  Plus,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Modal } from "@/components/ui/modal";
import { isSupportedAudioFile } from "@/lib/library/metadata";
import { useLibraryStore } from "@/lib/library/library-store";
import type { ImportProgress } from "@/lib/types";
import { useUIStore } from "@/lib/ui/ui-store";
import { cn, formatBytes } from "@/lib/utils";

type Phase = "select" | "importing" | "complete";

function fileKey(file: File): string {
  return `${file.name}:${file.size}:${file.lastModified}`;
}

function filterAudioFiles(files: File[]): File[] {
  return files.filter((file) => isSupportedAudioFile(file));
}

interface FsFileHandle {
  kind: "file";
  name: string;
  getFile: () => Promise<File>;
}

interface FsDirectoryHandle {
  kind: "directory";
  name: string;
  values: () => AsyncIterableIterator<FsFileHandle | FsDirectoryHandle>;
}

type DirectoryPickerWindow = Window & {
  showDirectoryPicker?: (options?: {
    mode?: "read";
  }) => Promise<FsDirectoryHandle>;
};

async function collectFilesFromDirectory(
  handle: FsDirectoryHandle,
): Promise<File[]> {
  const files: File[] = [];
  for await (const entry of handle.values()) {
    if (entry.kind === "file") {
      files.push(await entry.getFile());
    } else {
      files.push(...(await collectFilesFromDirectory(entry)));
    }
  }
  return files;
}

export function ImportDialog() {
  const open = useUIStore((state) => state.importOpen);
  const pendingFiles = useUIStore((state) => state.pendingFiles);
  const progress = useUIStore((state) => state.importProgress);
  const summary = useUIStore((state) => state.importSummary);
  const closeImport = useUIStore((state) => state.closeImport);
  const setProgress = useUIStore((state) => state.setImportProgress);
  const setSummary = useUIStore((state) => state.setImportSummary);
  const toast = useUIStore((state) => state.toast);
  const importFiles = useLibraryStore((state) => state.importFiles);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [phase, setPhase] = useState<Phase>("select");
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const autoStartedRef = useRef<string | null>(null);

  useEffect(() => {
    folderInputRef.current?.setAttribute("webkitdirectory", "");
    folderInputRef.current?.setAttribute("directory", "");
  }, []);

  const runImport = useCallback(
    async (files: File[]) => {
      if (files.length === 0) return;
      setPhase("importing");
      setSummary(null);
      setProgress(
        files.map((file) => ({
          id: fileKey(file),
          fileName: file.name,
          status: "queued",
          message: "Waiting…",
        })),
      );
      const result = await importFiles(files, (update) => {
        setProgress((current) => {
          const existing = current.findIndex((item) => item.id === update.id);
          if (existing >= 0) {
            const next = [...current];
            next[existing] = update;
            return next;
          }
          return [...current, update];
        });
      });
      setSummary(result);
      setPhase("complete");
      if (result.imported > 0) {
        toast(
          `Imported ${result.imported} ${result.imported === 1 ? "track" : "tracks"}`,
          "success",
        );
      } else if (result.duplicates > 0 && result.failed === 0) {
        toast("All selected tracks are already in your library");
      } else if (result.failed > 0) {
        toast("Some files could not be imported", "error");
      }
    },
    [importFiles, setProgress, setSummary, toast],
  );

  useEffect(() => {
    if (!open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSelectedFiles([]);
      setPhase("select");
      autoStartedRef.current = null;
      return;
    }
    if (pendingFiles.length === 0) return;
    setSelectedFiles(pendingFiles);
    const signature = pendingFiles.map(fileKey).join("|");
    if (autoStartedRef.current !== signature) {
      autoStartedRef.current = signature;
      void runImport(pendingFiles);
    }
  }, [open, pendingFiles, runImport]);

  const addFiles = (incoming: File[]) => {
    if (incoming.length === 0) return;
    setSelectedFiles((current) => {
      const map = new Map(current.map((file) => [fileKey(file), file]));
      for (const file of incoming) map.set(fileKey(file), file);
      return Array.from(map.values());
    });
    if (phase === "complete") {
      setPhase("select");
      setSummary(null);
    }
  };

  const handleChooseFolder = async () => {
    const picker = (window as DirectoryPickerWindow).showDirectoryPicker;
    if (typeof picker !== "function") {
      folderInputRef.current?.click();
      return;
    }
    try {
      const handle = await picker({ mode: "read" });
      const files = await collectFilesFromDirectory(handle);
      addFiles(filterAudioFiles(files));
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      toast("Could not open that folder", "error");
    }
  };

  const handleClose = () => {
    if (phase === "importing") return;
    closeImport();
  };

  const totalSize = selectedFiles.reduce((sum, file) => sum + file.size, 0);
  const isImporting = phase === "importing";

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Import music"
      description="Add audio files from your computer. Everything is stored locally in this browser."
      size="lg"
      footer={
        phase === "complete" ? (
          <>
            <Button
              variant="secondary"
              onClick={() => {
                setSelectedFiles([]);
                setPhase("select");
                setSummary(null);
                setProgress([]);
              }}
            >
              <Plus size={15} />
              Import more
            </Button>
            <Button onClick={handleClose}>Done</Button>
          </>
        ) : (
          <>
            <Button variant="ghost" onClick={handleClose} disabled={isImporting}>
              Cancel
            </Button>
            <Button
              onClick={() => void runImport(selectedFiles)}
              disabled={selectedFiles.length === 0 || isImporting}
            >
              {isImporting ? (
                <Loader2 size={15} className="spin" />
              ) : (
                <UploadCloud size={15} />
              )}
              {isImporting
                ? "Importing…"
                : `Import ${selectedFiles.length || ""} ${
                    selectedFiles.length === 1 ? "track" : "tracks"
                  }`.trim()}
            </Button>
          </>
        )
      }
    >
      {phase === "complete" && summary ? (
        <ImportSummaryView summary={summary} progress={progress} />
      ) : (
        <div className="space-y-5">
          {!isImporting ? (
            <>
              <div
                onDragEnter={(event) => {
                  event.preventDefault();
                  setDragActive(true);
                }}
                onDragOver={(event) => {
                  event.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={(event) => {
                  event.preventDefault();
                  setDragActive(false);
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  setDragActive(false);
                  addFiles(filterAudioFiles(Array.from(event.dataTransfer.files)));
                }}
                className={cn(
                  "flex flex-col items-center justify-center rounded-2xl border border-dashed px-6 py-9 text-center transition-colors",
                  dragActive
                    ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                    : "border-[var(--border-strong)] bg-[var(--surface-2)]/45",
                )}
              >
                <div className="grid h-12 w-12 place-items-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--accent)]">
                  <UploadCloud size={22} strokeWidth={1.6} />
                </div>
                <p className="mt-4 text-sm font-semibold text-[var(--text)]">
                  Drag and drop your music here
                </p>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  MP3, WAV, FLAC, M4A, AAC, OGG, and OPUS
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <FileAudio size={14} />
                    Choose files
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => void handleChooseFolder()}
                  >
                    <FolderOpen size={14} />
                    Choose folder
                  </Button>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".mp3,.wav,.flac,.m4a,.aac,.ogg,.opus,audio/*"
                  className="hidden"
                  onChange={(event) => {
                    addFiles(Array.from(event.target.files ?? []));
                    event.target.value = "";
                  }}
                />
                <input
                  ref={folderInputRef}
                  type="file"
                  multiple
                  className="hidden"
                  onChange={(event) => {
                    addFiles(
                      filterAudioFiles(Array.from(event.target.files ?? [])),
                    );
                    event.target.value = "";
                  }}
                />
              </div>

              {selectedFiles.length > 0 ? (
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-xs font-semibold text-[var(--text)]">
                      {selectedFiles.length}{" "}
                      {selectedFiles.length === 1 ? "file" : "files"} selected
                    </p>
                    <p className="text-[11px] text-[var(--text-faint)]">
                      {formatBytes(totalSize)}
                    </p>
                  </div>
                  <div className="max-h-52 space-y-1 overflow-y-auto rounded-xl border border-[var(--border)] p-1.5">
                    {selectedFiles.map((file) => (
                      <div
                        key={fileKey(file)}
                        className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-[var(--surface-2)]"
                      >
                        <FileAudio
                          size={16}
                          className="shrink-0 text-[var(--text-faint)]"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="line-clamp-1 text-xs font-medium text-[var(--text)]">
                            {file.name}
                          </p>
                          <p className="text-[10px] text-[var(--text-faint)]">
                            {formatBytes(file.size)}
                          </p>
                        </div>
                        <IconButton
                          label={`Remove ${file.name}`}
                          size="sm"
                          onClick={() =>
                            setSelectedFiles((current) =>
                              current.filter((item) => fileKey(item) !== fileKey(file)),
                            )
                          }
                        >
                          <Trash2 size={14} />
                        </IconButton>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </>
          ) : null}

          {isImporting ? (
            <div>
              <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-[var(--text)]">
                <Loader2 size={16} className="spin text-[var(--accent)]" />
                Importing your music
              </div>
              <ProgressList progress={progress} />
            </div>
          ) : null}
        </div>
      )}
    </Modal>
  );
}

function ProgressList({ progress }: { progress: ImportProgress[] }) {
  if (progress.length === 0) {
    return (
      <p className="text-xs text-[var(--text-muted)]">
        Preparing your files…
      </p>
    );
  }
  return (
    <div className="max-h-64 space-y-1 overflow-y-auto rounded-xl border border-[var(--border)] p-1.5">
      {progress.map((item) => (
        <div
          key={item.id}
          className="flex items-center gap-3 rounded-lg px-2 py-2"
        >
          <StatusIcon status={item.status} />
          <div className="min-w-0 flex-1">
            <p className="line-clamp-1 text-xs font-medium text-[var(--text)]">
              {item.fileName}
            </p>
            {item.message ? (
              <p className="mt-0.5 line-clamp-1 text-[10px] text-[var(--text-faint)]">
                {item.message}
              </p>
            ) : null}
          </div>
        </div>
      ))}
    </div>
  );
}

function ImportSummaryView({
  summary,
  progress,
}: {
  summary: { imported: number; duplicates: number; failed: number; errors: Array<{ fileName: string; message: string }> };
  progress: ImportProgress[];
}) {
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-2">
        <SummaryCard label="Imported" value={summary.imported} tone="success" />
        <SummaryCard label="Duplicates" value={summary.duplicates} tone="default" />
        <SummaryCard label="Failed" value={summary.failed} tone={summary.failed ? "danger" : "default"} />
      </div>
      {summary.errors.length > 0 ? (
        <div className="rounded-xl border border-[rgba(227,107,107,0.2)] bg-[rgba(227,107,107,0.06)] p-3">
          <p className="mb-2 text-xs font-semibold text-[var(--danger)]">
            Files that need attention
          </p>
          <div className="space-y-2">
            {summary.errors.map((error) => (
              <div key={error.fileName} className="text-[11px] leading-5">
                <span className="font-semibold text-[var(--text)]">
                  {error.fileName}
                </span>
                <span className="text-[var(--text-muted)]"> — {error.message}</span>
              </div>
            ))}
          </div>
        </div>
      ) : null}
      <ProgressList progress={progress} />
    </div>
  );
}

function SummaryCard({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: "success" | "danger" | "default";
}) {
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/50 px-4 py-3">
      <p
        className={cn(
          "font-display text-3xl",
          tone === "success"
            ? "text-[var(--success)]"
            : tone === "danger"
              ? "text-[var(--danger)]"
              : "text-[var(--text)]",
        )}
      >
        {value}
      </p>
      <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--text-faint)]">
        {label}
      </p>
    </div>
  );
}

function StatusIcon({ status }: { status: ImportProgress["status"] }) {
  if (status === "done") {
    return <CheckCircle2 size={15} className="shrink-0 text-[var(--success)]" />;
  }
  if (status === "duplicate") {
    return <Copy size={15} className="shrink-0 text-[var(--text-faint)]" />;
  }
  if (status === "error") {
    return <AlertCircle size={15} className="shrink-0 text-[var(--danger)]" />;
  }
  if (status === "queued") {
    return <Clock3 size={15} className="shrink-0 text-[var(--text-faint)]" />;
  }
  return <Loader2 size={15} className="spin shrink-0 text-[var(--accent)]" />;
}
