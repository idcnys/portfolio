export interface ParsedYouTubeEmbed {
  videoId: string;
  embedUrl: string;
  isShort: boolean;
}

const YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;

/**
 * Extracts `src` if the user pasted a full `<iframe ...>` HTML snippet.
 */
export function extractIframeSrc(rawInput: string): string {
  const trimmed = rawInput.trim();
  if (!trimmed) return "";

  if (/^<iframe\b/i.test(trimmed)) {
    const srcMatch = trimmed.match(/\bsrc\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/i);
    const extracted = srcMatch?.[1] || srcMatch?.[2] || srcMatch?.[3] || "";
    return extracted.trim();
  }

  return trimmed;
}

/**
 * Converts YouTube timestamp query values (`90`, `90s`, `1m30s`, `1h2m3s`) to seconds.
 */
function parseYouTubeStartSeconds(rawTime: string | null): number | null {
  if (!rawTime) return null;
  if (/^\d+$/.test(rawTime)) {
    const secs = Number(rawTime);
    return secs > 0 ? secs : null;
  }
  const match = rawTime.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/i);
  if (!match) return null;
  const hours = Number(match[1] || 0);
  const minutes = Number(match[2] || 0);
  const seconds = Number(match[3] || 0);
  const total = hours * 3600 + minutes * 60 + seconds;
  return total > 0 ? total : null;
}

/**
 * Parses any YouTube URL (watch, youtu.be, shorts, live, embed) or YouTube `<iframe>`
 * snippet into a normalized `https://www.youtube.com/embed/<id>` URL.
 */
export function parseYouTubeEmbedUrl(rawInput: string): ParsedYouTubeEmbed | null {
  const candidate = extractIframeSrc(rawInput);
  if (!candidate) return null;

  let url: URL;
  try {
    url = new URL(candidate.startsWith("//") ? `https:${candidate}` : candidate);
  } catch {
    return null;
  }

  const host = url.hostname.toLowerCase().replace(/^www\./, "").replace(/^m\./, "");
  let videoId = "";
  let isShort = false;

  if (host === "youtu.be") {
    videoId = url.pathname.split("/").filter(Boolean)[0] || "";
  } else if (
    host === "youtube.com" ||
    host === "music.youtube.com" ||
    host === "youtube-nocookie.com"
  ) {
    const parts = url.pathname.split("/").filter(Boolean);
    if (url.pathname === "/watch") {
      videoId = url.searchParams.get("v") || "";
    } else if (parts[0] === "embed" || parts[0] === "live" || parts[0] === "v") {
      videoId = parts[1] || "";
    } else if (parts[0] === "shorts") {
      videoId = parts[1] || "";
      isShort = true;
    }
  } else {
    return null;
  }

  if (!YOUTUBE_ID_REGEX.test(videoId)) return null;

  const startSeconds =
    parseYouTubeStartSeconds(url.searchParams.get("start")) ??
    parseYouTubeStartSeconds(url.searchParams.get("t"));

  const embedUrl = startSeconds
    ? `https://www.youtube.com/embed/${videoId}?start=${startSeconds}`
    : `https://www.youtube.com/embed/${videoId}`;

  return { videoId, embedUrl, isShort };
}

export type EmbedAspect = "16:9" | "9:16" | "4:3" | "1:1";

export function buildResponsiveIframeHtml(
  rawInput: string,
  options?: {
    aspect?: EmbedAspect;
    title?: string;
    caption?: string;
  },
): string | null {
  const extracted = extractIframeSrc(rawInput);
  if (!extracted) return null;

  const yt = parseYouTubeEmbedUrl(extracted);
  const src = yt ? yt.embedUrl : extracted;
  const aspect: EmbedAspect = options?.aspect ?? (yt?.isShort ? "9:16" : "16:9");

  const aspectClassMap: Record<EmbedAspect, string> = {
    "16:9": "w-full aspect-video",
    "9:16": "w-full max-w-[360px] mx-auto aspect-[9/16]",
    "4:3": "w-full aspect-[4/3]",
    "1:1": "w-full max-w-[520px] mx-auto aspect-square",
  };

  const title = (options?.title || (yt ? "YouTube video player" : "Embedded content"))
    .replace(/"/g, "&quot;");

  const iframeHtml = `<iframe src="${src}" title="${title}" class="${aspectClassMap[aspect]} rounded-2xl border-0 block" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" loading="lazy" allowfullscreen></iframe>`;

  const caption = options?.caption?.trim();
  if (!caption) return iframeHtml;

  return `<figure class="my-6">\n  ${iframeHtml}\n  <figcaption class="mt-2 text-center text-xs text-gray-500 dark:text-gray-400">${caption}</figcaption>\n</figure>`;
}
