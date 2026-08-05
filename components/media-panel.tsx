"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AudioPlayer } from "@/components/audio-player";
import { EntryMeta } from "@/components/entry-meta";
import { createClient } from "@/lib/supabase/client";
import type { MediaLog, MediaType } from "@/lib/types";

type Props = {
  date: string;
  userId: string;
  initial: MediaLog[];
  onChange?: (items: MediaLog[]) => void;
};

type CaptureMode = "idle" | "photo" | "video" | "voice";

function extFor(type: MediaType, file?: File | Blob) {
  if (file instanceof File && file.name.includes(".")) {
    return file.name.split(".").pop()!.toLowerCase();
  }
  if (type === "image") return "jpg";
  if (type === "video") return "webm";
  return "webm";
}

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60)
    .toString()
    .padStart(2, "0");
  const s = Math.floor(seconds % 60)
    .toString()
    .padStart(2, "0");
  return `${m}:${s}`;
}

export function MediaPanel({ date, userId, initial, onChange }: Props) {
  const router = useRouter();
  const [items, setItems] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<CaptureMode>("idle");
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [levels, setLevels] = useState<number[]>([0.15, 0.2, 0.18, 0.22, 0.16]);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    onChange?.(items);
  }, [items, onChange]);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const videoFileRef = useRef<HTMLInputElement>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      cleanupCapture();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!recording) {
      if (timerRef.current) window.clearInterval(timerRef.current);
      timerRef.current = null;
      return;
    }
    setElapsed(0);
    timerRef.current = window.setInterval(() => {
      setElapsed((value) => value + 1);
    }, 1000);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [recording]);

  function stopMeter() {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close();
      audioCtxRef.current = null;
    }
    analyserRef.current = null;
    setLevels([0.15, 0.2, 0.18, 0.22, 0.16]);
  }

  function startMeter(stream: MediaStream) {
    stopMeter();
    const audioCtx = new AudioContext();
    const source = audioCtx.createMediaStreamSource(stream);
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    source.connect(analyser);
    audioCtxRef.current = audioCtx;
    analyserRef.current = analyser;
    const data = new Uint8Array(analyser.frequencyBinCount);

    const tick = () => {
      const node = analyserRef.current;
      if (!node) return;
      node.getByteFrequencyData(data);
      const bands = 5;
      const size = Math.floor(data.length / bands);
      const next: number[] = [];
      for (let i = 0; i < bands; i += 1) {
        let sum = 0;
        for (let j = 0; j < size; j += 1) sum += data[i * size + j];
        next.push(Math.max(0.12, Math.min(1, sum / size / 180)));
      }
      setLevels(next);
      rafRef.current = requestAnimationFrame(tick);
    };
    tick();
  }

  function cleanupCapture() {
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      try {
        recorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    stopMeter();
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setRecording(false);
    setMode("idle");
    setElapsed(0);
  }

  function stopPreview() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setMode("idle");
  }

  async function openCamera(kind: "photo" | "video") {
    cleanupCapture();
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: kind === "video",
      });
      streamRef.current = stream;
      setMode(kind);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      });
    } catch {
      setError(
        kind === "video"
          ? "Could not open camera/microphone for video."
          : "Could not open the camera.",
      );
    }
  }

  async function uploadBlob(blob: Blob, type: MediaType, fileName?: string) {
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const ext = extFor(type, blob instanceof File ? blob : undefined);
    const path = `${userId}/${date}/${crypto.randomUUID()}.${fileName?.split(".").pop() || ext}`;

    const { error: uploadError } = await supabase.storage
      .from("media")
      .upload(path, blob, {
        contentType: blob.type || (type === "video" ? "video/webm" : undefined),
        upsert: false,
      });

    if (uploadError) {
      setBusy(false);
      setError(uploadError.message);
      return;
    }

    const { data, error: insertError } = await supabase
      .from("media_logs")
      .insert({
        user_id: userId,
        entry_date: date,
        type,
        storage_path: path,
      })
      .select()
      .single();

    if (insertError) {
      setBusy(false);
      setError(insertError.message);
      return;
    }

    const { data: signed } = await supabase.storage
      .from("media")
      .createSignedUrl(path, 60 * 60);

    setItems((prev) => [
      { ...(data as MediaLog), signed_url: signed?.signedUrl ?? null },
      ...prev,
    ]);
    setBusy(false);
    router.refresh();
  }

  async function onFileChange(
    files: FileList | null,
    forcedType?: MediaType,
  ) {
    const file = files?.[0];
    if (!file) return;
    let type: MediaType = forcedType ?? "image";
    if (!forcedType) {
      if (file.type.startsWith("video/")) type = "video";
      else if (file.type.startsWith("audio/")) type = "audio";
      else if (!file.type.startsWith("image/")) {
        setError("Please choose a photo, video, or audio file.");
        return;
      }
    }
    await uploadBlob(file, type, file.name);
    if (fileRef.current) fileRef.current.value = "";
    if (videoFileRef.current) videoFileRef.current.value = "";
  }

  async function snapPhoto() {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.92),
    );
    if (!blob) {
      setError("Could not take the photo.");
      return;
    }
    stopPreview();
    await uploadBlob(blob, "image");
  }

  function pickRecorderMime(kinds: string[]) {
    for (const type of kinds) {
      if (
        typeof MediaRecorder !== "undefined" &&
        MediaRecorder.isTypeSupported(type)
      ) {
        return type;
      }
    }
    return undefined;
  }

  async function startVideoRecording() {
    if (!streamRef.current) return;
    setError(null);
    try {
      const mimeType = pickRecorderMime([
        "video/webm;codecs=vp9,opus",
        "video/webm;codecs=vp8,opus",
        "video/webm",
        "video/mp4",
      ]);
      const recorder = new MediaRecorder(
        streamRef.current,
        mimeType ? { mimeType } : undefined,
      );
      chunksRef.current = [];
      recorderRef.current = recorder;
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, {
          type: mimeType || "video/webm",
        });
        streamRef.current?.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        setMode("idle");
        setRecording(false);
        await uploadBlob(blob, "video");
      };
      recorder.start(250);
      setRecording(true);
    } catch {
      setError("Could not start video recording.");
    }
  }

  function stopVideoRecording() {
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
  }

  function discardCapture() {
    // Drop in-progress recording without uploading
    if (recorderRef.current) {
      recorderRef.current.onstop = null;
      if (recorderRef.current.state !== "inactive") {
        try {
          recorderRef.current.stop();
        } catch {
          // ignore
        }
      }
      recorderRef.current = null;
    }
    cleanupCapture();
  }

  async function startVoice() {
    if (recording) return;
    setError(null);
    try {
      // Stop leftover tracks without leaving the voice panel
      if (recorderRef.current && recorderRef.current.state !== "inactive") {
        try {
          recorderRef.current.stop();
        } catch {
          // ignore
        }
      }
      stopMeter();
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      startMeter(stream);
      const mimeType = pickRecorderMime([
        "audio/webm;codecs=opus",
        "audio/webm",
        "audio/mp4",
      ]);
      const recorder = new MediaRecorder(
        stream,
        mimeType ? { mimeType } : undefined,
      );
      chunksRef.current = [];
      recorderRef.current = recorder;
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = async () => {
        stopMeter();
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        const blob = new Blob(chunksRef.current, {
          type: mimeType || "audio/webm",
        });
        setRecording(false);
        setMode("idle");
        await uploadBlob(blob, "audio");
      };
      recorder.start();
      setMode("voice");
      setRecording(true);
    } catch {
      setError("Could not use the microphone.");
      setRecording(false);
      setMode("idle");
    }
  }

  function stopVoice() {
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
  }

  async function remove(item: MediaLog) {
    if (!confirm("Delete this item?")) return;
    setBusy(true);
    setError(null);
    const supabase = createClient();
    await supabase.storage.from("media").remove([item.storage_path]);
    const { error: deleteError } = await supabase
      .from("media_logs")
      .delete()
      .eq("id", item.id);
    setBusy(false);
    if (deleteError) {
      setError(deleteError.message);
      return;
    }
    setItems((prev) => prev.filter((row) => row.id !== item.id));
  }

  const capturing = mode !== "idle";

  async function beginVoice() {
    setError(null);
    setMode("voice");
    setRecording(false);
    setElapsed(0);
  }

  return (
    <div>
      {!capturing && (
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            className="btn-chip"
            disabled={busy}
            onClick={() => fileRef.current?.click()}
          >
            Upload photo
          </button>
          <button
            type="button"
            className="btn-chip"
            disabled={busy}
            onClick={() => videoFileRef.current?.click()}
          >
            Upload video
          </button>
          <button
            type="button"
            className="btn-chip"
            disabled={busy}
            onClick={() => openCamera("photo")}
          >
            Camera
          </button>
          <button
            type="button"
            className="btn-chip"
            disabled={busy}
            onClick={() => openCamera("video")}
          >
            Record video
          </button>
          <button
            type="button"
            className="btn-chip"
            disabled={busy}
            onClick={beginVoice}
          >
            Voice
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => onFileChange(e.target.files, "image")}
          />
          <input
            ref={videoFileRef}
            type="file"
            accept="video/*"
            className="hidden"
            onChange={(e) => onFileChange(e.target.files, "video")}
          />
        </div>
      )}

      {mode === "voice" && (
        <div className="rounded-md border border-line bg-surface p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[0.8125rem] font-medium text-ink">
                {recording ? "Recording voice…" : "Voice note"}
              </p>
              <p className="mt-0.5 text-[0.75rem] text-muted">
                {recording
                  ? formatTime(elapsed)
                  : "Press start, then stop when done."}
              </p>
            </div>
            {recording && (
              <div className="voice-wave" aria-hidden>
                {levels.map((level, index) => (
                  <span
                    key={index}
                    style={{ height: `${Math.round(level * 22)}px` }}
                  />
                ))}
              </div>
            )}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {recording ? (
              <button
                type="button"
                className="btn-primary !bg-red-500 !text-white"
                onClick={stopVoice}
                disabled={busy}
              >
                Stop recording
              </button>
            ) : (
              <button
                type="button"
                className="btn-primary"
                onClick={startVoice}
                disabled={busy}
              >
                Start recording
              </button>
            )}
            <button
              type="button"
              className="btn-ghost"
              onClick={discardCapture}
              disabled={busy}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {(mode === "photo" || mode === "video") && (
        <div className="overflow-hidden rounded-md border border-line bg-black">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="aspect-video w-full object-cover"
          />
          <div className="border-t border-line bg-surface p-3">
            <p className="mb-3 text-[0.8125rem] text-ink">
              {mode === "photo"
                ? "Camera ready — capture when you like."
                : recording
                  ? `Recording video… ${formatTime(elapsed)}`
                  : "Camera ready — start when you like."}
            </p>
            <div className="flex flex-wrap gap-2">
              {mode === "photo" ? (
                <button
                  type="button"
                  className="btn-primary"
                  disabled={busy}
                  onClick={snapPhoto}
                >
                  Take photo
                </button>
              ) : recording ? (
                <button
                  type="button"
                  className="btn-primary !bg-red-500 !text-white"
                  onClick={stopVideoRecording}
                  disabled={busy}
                >
                  Stop recording
                </button>
              ) : (
                <button
                  type="button"
                  className="btn-primary"
                  disabled={busy}
                  onClick={startVideoRecording}
                >
                  Start recording
                </button>
              )}
              <button
                type="button"
                className="btn-ghost"
                onClick={discardCapture}
                disabled={busy}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {error && <p className="mt-2 text-[0.8125rem] text-red-400">{error}</p>}
      {busy && <p className="mt-2 text-[0.8125rem] text-muted">Saving…</p>}

      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {items.map((item) => (
          <li
            key={item.id}
            className="overflow-hidden rounded-md border border-line"
          >
            <div className="bg-black">
              {item.type === "image" && item.signed_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.signed_url}
                  alt="Saved media"
                  className="aspect-video w-full object-cover"
                />
              )}
              {item.type === "video" && item.signed_url && (
                <video
                  src={item.signed_url}
                  controls
                  className="aspect-video w-full"
                />
              )}
              {item.type === "audio" && (
                <div className="p-2">
                  {item.signed_url ? (
                    <AudioPlayer src={item.signed_url} label="Voice note" />
                  ) : (
                    <p className="p-3 text-[0.8125rem] text-muted">
                      Preview unavailable
                    </p>
                  )}
                </div>
              )}
              {!item.signed_url && item.type !== "audio" && (
                <div className="flex aspect-video items-center justify-center text-[0.8125rem] text-muted">
                  Preview unavailable
                </div>
              )}
            </div>
            <div className="flex items-center justify-between px-2.5 py-1.5">
              <span className="text-[0.7rem] capitalize text-muted">
                {item.type}
              </span>
              <button
                type="button"
                onClick={() => remove(item)}
                className="text-[0.75rem] text-muted hover:text-ink"
              >
                Delete
              </button>
            </div>
            <div className="px-2.5 pb-2">
              <EntryMeta createdAt={item.created_at} />
            </div>
          </li>
        ))}
      </ul>
      {items.length === 0 && (
        <p className="mt-6 text-center text-[0.8125rem] text-muted">
          No media for this day.
        </p>
      )}
    </div>
  );
}
