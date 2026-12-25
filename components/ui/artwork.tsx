/* eslint-disable @next/next/no-img-element */
"use client";

import { Disc3, ListMusic } from "lucide-react";
import { useArtworkUrl } from "@/hooks/use-artwork";
import { cn } from "@/lib/utils";

interface ArtworkProps {
  kind: "track" | "playlist";
  id?: string;
  hasArtwork: boolean;
  alt: string;
  className?: string;
  iconSize?: number;
}

export function Artwork({
  kind,
  id,
  hasArtwork,
  alt,
  className,
  iconSize = 22,
}: ArtworkProps) {
  const url = useArtworkUrl(kind, id, hasArtwork);
  return (
    <div className={cn("album-art shrink-0", className)}>
      {url ? (
        <img src={url} alt={alt} draggable={false} />
      ) : (
        <div className="album-art-placeholder">
          {kind === "track" ? (
            <Disc3 size={iconSize} strokeWidth={1.35} />
          ) : (
            <ListMusic size={iconSize} strokeWidth={1.35} />
          )}
        </div>
      )}
    </div>
  );
}
