"use client";

import type { CSSProperties, InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

interface RangeProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  progress?: number;
  className?: string;
}

export function Range({ progress = 0, className, style, ...props }: RangeProps) {
  const safeProgress = Math.max(0, Math.min(100, progress));
  return (
    <input
      type="range"
      className={cn("range", className)}
      style={
        {
          "--range-progress": `${safeProgress}%`,
          ...style,
        } as CSSProperties
      }
      {...props}
    />
  );
}
