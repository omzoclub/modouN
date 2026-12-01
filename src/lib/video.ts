/**
 * Turns a YouTube, Vimeo, Google Drive or Dailymotion link into its embed URL.
 * Returns null for anything else (played with the native <video> element).
 */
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
    const id = url.pathname
      .split("/")
      .filter(Boolean)
      .find((p) => /^\d+$/.test(p));
    if (id) return `https://player.vimeo.com/video/${id}`;
  }
  if (host === "player.vimeo.com") return url.toString();
  if (host === "drive.google.com") {
    const m = url.pathname.match(/\/file\/d\/([^/]+)/);
    const id = m?.[1] ?? url.searchParams.get("id");
    if (id) return `https://drive.google.com/file/d/${id}/preview`;
  }
  if (host === "dailymotion.com" || host === "dai.ly") {
    const id =
      host === "dai.ly" ? url.pathname.slice(1) : url.pathname.match(/\/video\/([^/?_]+)/)?.[1];
    if (id) return `https://www.dailymotion.com/embed/video/${id}`;
  }
  return null;
}
