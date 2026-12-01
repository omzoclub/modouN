import { getEmbedUrl } from "@/lib/video";

/**
 * Embedded players (YouTube, Vimeo…) run sandboxed; direct files use the
 * browser's native controls, which are keyboard and screen-reader friendly.
 */
export function NoticeVideoPlayer({
  src,
  title,
  lang,
}: {
  src: string;
  title: string;
  lang?: string | undefined;
}) {
  const embed = getEmbedUrl(src);
  if (embed) {
    return (
      <div className="overflow-hidden rounded-3xl bg-night shadow-soft">
        <iframe
          src={embed}
          title={title}
          lang={lang}
          className="aspect-video w-full"
          loading="lazy"
          sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
          referrerPolicy="strict-origin-when-cross-origin"
          allow="encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
        />
      </div>
    );
  }
  return (
    <div className="overflow-hidden rounded-3xl bg-night shadow-soft">
      <video
        src={src}
        title={title}
        lang={lang}
        controls
        preload="metadata"
        playsInline
        className="aspect-video w-full bg-black"
      >
        Votre navigateur ne lit pas cette vidéo.{" "}
        <a href={src} className="underline">
          Ouvrir la vidéo
        </a>
      </video>
    </div>
  );
}
