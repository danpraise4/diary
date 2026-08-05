"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type Props = {
  src: string;
  label?: string;
};

function formatClock(seconds: number) {
  if (!Number.isFinite(seconds)) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60)
    .toString()
    .padStart(2, "0");
  return `${m}:${s}`;
}

export function AudioPlayer({ src, label = "Voice note" }: Props) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [peaks, setPeaks] = useState<number[]>([]);

  const progress = useMemo(() => {
    if (!duration) return 0;
    return Math.min(1, current / duration);
  }, [current, duration]);

  useEffect(() => {
    let cancelled = false;
    async function loadWave() {
      try {
        const res = await fetch(src);
        const buffer = await res.arrayBuffer();
        const ctx = new AudioContext();
        const decoded = await ctx.decodeAudioData(buffer.slice(0));
        const channel = decoded.getChannelData(0);
        const bars = 48;
        const block = Math.floor(channel.length / bars);
        const next: number[] = [];
        for (let i = 0; i < bars; i += 1) {
          let sum = 0;
          const start = i * block;
          for (let j = 0; j < block; j += 1) {
            sum += Math.abs(channel[start + j] || 0);
          }
          next.push(sum / block);
        }
        const max = Math.max(...next, 0.001);
        if (!cancelled) {
          setPeaks(next.map((value) => value / max));
          setDuration(decoded.duration);
        }
        await ctx.close();
      } catch {
        if (!cancelled) setPeaks(Array.from({ length: 48 }, () => 0.2));
      }
    }
    loadWave();
    return () => {
      cancelled = true;
    };
  }, [src]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || peaks.length === 0) return;
    const dpr = window.devicePixelRatio || 1;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    const gap = 2;
    const barWidth = Math.max(2, (width - gap * (peaks.length - 1)) / peaks.length);
    peaks.forEach((peak, index) => {
      const barHeight = Math.max(4, peak * (height - 8));
      const x = index * (barWidth + gap);
      const y = (height - barHeight) / 2;
      const active = index / peaks.length <= progress;
      ctx.fillStyle = active ? "#f4f4f5" : "#3f3f46";
      ctx.beginPath();
      ctx.roundRect(x, y, barWidth, barHeight, 2);
      ctx.fill();
    });
  }, [peaks, progress]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onTime = () => setCurrent(audio.currentTime);
    const onMeta = () => setDuration(audio.duration || 0);
    const onEnded = () => setPlaying(false);
    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("loadedmetadata", onMeta);
    audio.addEventListener("ended", onEnded);
    return () => {
      audio.removeEventListener("timeupdate", onTime);
      audio.removeEventListener("loadedmetadata", onMeta);
      audio.removeEventListener("ended", onEnded);
    };
  }, []);

  async function toggle() {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
      setPlaying(false);
      return;
    }
    await audio.play();
    setPlaying(true);
  }

  function seek(event: React.MouseEvent<HTMLCanvasElement>) {
    const audio = audioRef.current;
    const canvas = canvasRef.current;
    if (!audio || !canvas || !duration) return;
    const rect = canvas.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    audio.currentTime = ratio * duration;
    setCurrent(audio.currentTime);
  }

  return (
    <div className="rounded-2xl border border-line bg-gradient-to-b from-[#161616] to-[#0d0d0d] p-4">
      <audio ref={audioRef} src={src} preload="metadata" className="hidden" />
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={toggle}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-ink text-black transition-transform hover:scale-[1.03]"
          aria-label={playing ? "Pause" : "Play"}
        >
          {playing ? (
            <span className="flex gap-1">
              <span className="h-4 w-1 rounded-sm bg-black" />
              <span className="h-4 w-1 rounded-sm bg-black" />
            </span>
          ) : (
            <span className="ml-0.5 border-y-[7px] border-l-[12px] border-y-transparent border-l-black" />
          )}
        </button>
        <div className="min-w-0 flex-1">
          <p className="text-sm text-ink">{label}</p>
          <canvas
            ref={canvasRef}
            className="mt-2 h-10 w-full cursor-pointer"
            onClick={seek}
          />
          <div className="mt-2 flex justify-between text-[11px] tabular-nums text-muted">
            <span>{formatClock(current)}</span>
            <span>{formatClock(duration)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
