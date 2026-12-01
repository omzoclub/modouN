import { Pause, Play } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import type { NoticeStrings } from "@/lib/notice-i18n";

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

function spokenTime(seconds: number) {
  if (!Number.isFinite(seconds)) return "0 s";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return m > 0 ? `${m} min ${s} s` : `${s} s`;
}

const BAR_COUNT = 44;

/**
 * Audio notice on the dark hero. The waveform is decoration only; the real
 * controls are a labelled play button and a keyboard-operable range input.
 */
export function NoticeAudioPlayer({
  src,
  languageLabel,
  lang,
  t,
}: {
  src: string;
  languageLabel: string;
  lang: string;
  t: NoticeStrings;
}) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setPlaying(false);
    setTime(0);
    setFailed(false);
  }, [src]);

  const bars = useMemo(
    () =>
      Array.from({ length: BAR_COUNT }, (_, i) =>
        Math.round(6 + Math.abs(Math.sin(i * 1.7) * 14 + Math.sin(i * 0.43) * 10)),
      ),
    [],
  );
  const progress = duration > 0 ? time / duration : 0;

  function toggle() {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      void audio.play().catch(() => setFailed(true));
    } else {
      audio.pause();
    }
  }

  return (
    <div className="on-night rounded-[1.4rem] border border-white/15 bg-white/[0.07] p-4 shadow-deep">
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        lang={lang}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onError={() => setFailed(true)}
      />
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? t.pause : t.play}
          className={`flex size-14 shrink-0 items-center justify-center rounded-full bg-mint text-night transition-transform active:scale-95 ${
            playing ? "" : "animate-pulse-ring"
          }`}
        >
          {playing ? (
            <Pause className="size-6" aria-hidden="true" />
          ) : (
            <Play className="size-6 translate-x-0.5" aria-hidden="true" />
          )}
        </button>
        <div className="min-w-0 flex-1">
          <p className="text-[1.02em] font-semibold text-on-night" lang={t.uiLang}>
            {t.listen}
          </p>
          <p className="text-[0.86em] text-on-night-muted">
            {languageLabel} ·{" "}
            <span aria-hidden="true">
              {formatTime(time)} / {formatTime(duration)}
            </span>
            <span className="sr-only">
              {spokenTime(time)} / {spokenTime(duration)}
            </span>
          </p>
        </div>
      </div>

      <div className="relative mt-4 h-9" aria-hidden="true">
        <div className="flex h-full items-center gap-[2px]">
          {bars.map((h, i) => (
            <span
              key={i}
              className="flex-1 rounded-[2px]"
              style={{
                height: h,
                background: i / BAR_COUNT < progress ? "var(--mint)" : "rgb(255 255 255 / 0.22)",
              }}
            />
          ))}
        </div>
      </div>
      <label className="sr-only" htmlFor={`audio-seek-${lang}`}>
        {t.seek}
      </label>
      <input
        id={`audio-seek-${lang}`}
        type="range"
        min={0}
        max={Math.max(1, Math.floor(duration))}
        step={1}
        value={Math.floor(time)}
        aria-valuetext={`${spokenTime(time)} / ${spokenTime(duration)}`}
        onChange={(e) => {
          const audio = audioRef.current;
          if (audio) audio.currentTime = Number(e.target.value);
        }}
        className="mt-1 h-6 w-full cursor-pointer accent-[var(--mint)]"
      />
      {failed ? (
        <p className="mt-2 text-[0.85em] text-on-night-muted" role="status">
          {t.audioError}{" "}
          <a href={src} className="font-semibold text-mint underline">
            {t.openFile}
          </a>
        </p>
      ) : null}
    </div>
  );
}
