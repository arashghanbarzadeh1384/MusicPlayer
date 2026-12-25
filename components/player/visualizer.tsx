"use client";

import { useEffect, useRef } from "react";
import { audioEngine } from "@/lib/audio/engine";
import { usePlayerStore } from "@/lib/player/player-store";
import { useSettingsStore } from "@/lib/settings/settings-store";

export function Visualizer({ className = "" }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const style = useSettingsStore((state) => state.visualizerStyle);
  const sensitivity = useSettingsStore((state) => state.visualizerSensitivity);
  const isPlaying = usePlayerStore((state) => state.isPlaying);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;

    let frame = 0;
    let width = 0;
    let height = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();

    const drawIdle = (timestamp: number) => {
      const accent =
        getComputedStyle(document.documentElement)
          .getPropertyValue("--accent")
          .trim() || "#d8b36a";
      context.clearRect(0, 0, width, height);
      context.globalAlpha = 0.22;
      context.fillStyle = accent;
      if (style === "wave") {
        context.beginPath();
        for (let index = 0; index <= 80; index += 1) {
          const x = (index / 80) * width;
          const y =
            height / 2 +
            Math.sin(index * 0.22 + timestamp / 900) *
              height *
              0.06 *
              sensitivity;
          if (index === 0) context.moveTo(x, y);
          else context.lineTo(x, y);
        }
        context.strokeStyle = accent;
        context.lineWidth = 1.5;
        context.stroke();
        return;
      }
      const bars = 64;
      const gap = 2;
      const barWidth = Math.max(1, (width - gap * (bars - 1)) / bars);
      for (let index = 0; index < bars; index += 1) {
        const wave =
          (Math.sin(index * 0.36 + timestamp / 700) + 1) / 2;
        const barHeight = Math.max(2, wave * height * 0.16 * sensitivity);
        const x = index * (barWidth + gap);
        const y =
          style === "mirror" ? (height - barHeight) / 2 : height - barHeight;
        context.fillRect(x, y, barWidth, barHeight);
      }
    };

    const draw = (timestamp: number) => {
      const analyser = audioEngine.getAnalyser();
      if (!analyser || !isPlaying) {
        drawIdle(timestamp);
        frame = requestAnimationFrame(draw);
        return;
      }

      const accent =
        getComputedStyle(document.documentElement)
          .getPropertyValue("--accent")
          .trim() || "#d8b36a";
      context.clearRect(0, 0, width, height);
      context.globalAlpha = 1;

      if (style === "wave") {
        const data = new Uint8Array(analyser.fftSize);
        analyser.getByteTimeDomainData(data);
        context.beginPath();
        const step = Math.max(1, Math.floor(data.length / 220));
        for (let index = 0; index < data.length; index += step) {
          const x = (index / (data.length - 1)) * width;
          const normalized = (data[index] - 128) / 128;
          const y =
            height / 2 + normalized * height * 0.42 * sensitivity;
          if (index === 0) context.moveTo(x, y);
          else context.lineTo(x, y);
        }
        context.strokeStyle = accent;
        context.lineWidth = 2;
        context.shadowColor = accent;
        context.shadowBlur = 12;
        context.stroke();
        context.shadowBlur = 0;
      } else {
        const data = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteFrequencyData(data);
        const bars = 64;
        const gap = 2;
        const barWidth = Math.max(1, (width - gap * (bars - 1)) / bars);
        const usable = Math.floor(data.length * 0.68);
        for (let index = 0; index < bars; index += 1) {
          const dataIndex = Math.floor((index / bars) * usable);
          const value = data[dataIndex] / 255;
          const barHeight = Math.max(
            2,
            Math.pow(value, 1.35) * height * 0.9 * sensitivity,
          );
          const x = index * (barWidth + gap);
          const y =
            style === "mirror"
              ? (height - barHeight) / 2
              : height - barHeight;
          context.globalAlpha = 0.32 + value * 0.68;
          context.fillStyle = accent;
          context.fillRect(x, y, barWidth, barHeight);
        }
        context.globalAlpha = 1;
      }
      frame = requestAnimationFrame(draw);
    };

    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [isPlaying, sensitivity, style]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`block h-full w-full ${className}`}
    />
  );
}
