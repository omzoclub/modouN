import { Maximize, Pause, Play, Volume2, VolumeX } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";

const SPEEDS = [0.75, 1, 1.25, 1.5];

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds)) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function getEmbedUrl(raw: string): string | null {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^www\.|^m\./, "");
  if (host === "youtu.be") return `https://www.youtube.com/embed/${url.pathname.slice(1)}`;
  if (host === "youtube.com" || host === "youtube-nocookie.com") {
    const v = url.searchParams.get("v");
    if (v) return `https://www.youtube.com/embed/${v}`;
    const m = url.pathname.match(/^\/(embed|shorts|live)\/([^/?]+)/);
    if (m) return `https://www.youtube.com/embed/${m[2]}`;
  }
  if (host === "vimeo.com") {
    const id = url.pathname.split("/").filter(Boolean).find((p) => /^\d+$/.test(p));
    if (id) return `https://player.vimeo.com/video/${id}`;
  }
  if (host === "player.vimeo.com") return url.toString();
  if (host === "drive.google.com") {
    const m = url.pathname.match(/\/file\/d\/([^/]+)/);
    const id = m?.[1] ?? url.searchParams.get("id");
    if (id) return `https://drive.google.com/file/d/${id}/preview`;
  }
  if (host === "dailymotion.com" || host === "dai.ly") {
    const id = host === "dai.ly" ? url.pathname.slice(1) : url.pathname.match(/\/video\/([^/?_]+)/)?.[1];
    if (id) return `https://www.dailymotion.com/embed/video/${id}`;
  }
  return null;
}

export function NoticeVideoPlayer({ src, poster }: { src: string; poster?: string }) {
  const embed = getEmbedUrl(src);
  if (embed) {
    return (
      <div className="overflow-hidden rounded-2xl border border-border">
        <iframe
          src={embed}
          title="Vidéo explicative"
          className="aspect-video w-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
        />
      </div>
    );
  }
  return <NativeVideoPlayer src={src} poster={poster} />;
}

function NativeVideoPlayer({ src, poster }: { src: string; poster?: string | undefined }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speed, setSpeed] = useState(1);

  // Reset state when the selected language (and thus the source) changes.
  useEffect(() => {
    setPlaying(false);
    setProgress(0);
  }, [src]);

  function toggle() {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      void video.play();
      setPlaying(true);
    } else {
      video.pause();
      setPlaying(false);
    }
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-foreground/95">
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        preload="metadata"
        playsInline
        className="aspect-video w-full bg-black"
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onTimeUpdate={(e) => setProgress(e.currentTarget.currentTime)}
        onEnded={() => setPlaying(false)}
        onClick={toggle}
      />

      <div className="flex flex-wrap items-center gap-3 bg-card px-3 py-3">
        <Button size="icon" onClick={toggle} aria-label={playing ? "Pause" : "Lecture"}>
          {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
        </Button>

        <span className="text-xs font-medium tabular-nums text-muted-foreground">
          {formatTime(progress)} / {formatTime(duration)}
        </span>

        <Slider
          value={[duration ? (progress / duration) * 100 : 0]}
          max={100}
          step={0.1}
          aria-label="Progression"
          className="min-w-32 flex-1"
          onValueChange={([v]) => {
            const video = videoRef.current;
            if (!video || !duration || v === undefined) return;
            video.currentTime = (v / 100) * duration;
            setProgress(video.currentTime);
          }}
        />

        <Button
          size="icon"
          variant="ghost"
          aria-label={muted ? "Activer le son" : "Couper le son"}
          onClick={() => {
            const video = videoRef.current;
            if (!video) return;
            video.muted = !video.muted;
            setMuted(video.muted);
          }}
        >
          {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
        </Button>

        <Button
          size="sm"
          variant="ghost"
          className="tabular-nums"
          onClick={() => {
            const next = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length] ?? 1;
            setSpeed(next);
            if (videoRef.current) videoRef.current.playbackRate = next;
          }}
        >
          {speed}×
        </Button>

        <Button
          size="icon"
          variant="ghost"
          aria-label="Plein écran"
          onClick={() => void videoRef.current?.requestFullscreen?.()}
        >
          <Maximize className="size-4" />
        </Button>
      </div>
    </div>
  );
}
