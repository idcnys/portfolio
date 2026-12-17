import sanitizeHtml from "sanitize-html";
import { parseYouTubeEmbedUrl } from "./utils/embed-helpers";

const allowedTags = [
  "a",
  "b",
  "blockquote",
  "br",
  "code",
  "del",
  "details",
  "div",
  "em",
  "figcaption",
  "figure",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "hr",
  "i",
  "iframe",
  "img",
  "li",
  "mark",
  "ol",
  "p",
  "pre",
  "s",
  "span",
  "strong",
  "summary",
  "table",
  "tbody",
  "td",
  "th",
  "thead",
  "tr",
  "u",
  "ul",
];

const allowedAttributes: sanitizeHtml.IOptions["allowedAttributes"] = {
  a: ["href", "target", "rel", "class"],
  img: ["src", "alt", "class", "loading"],
  iframe: [
    "src",
    "title",
    "loading",
    "referrerpolicy",
    "frameborder",
    "allow",
    "allowfullscreen",
    "class",
    "style",
  ],
  details: ["open", "class"],
  "*": ["class"],
  code: ["class"],
  pre: ["class"],
};

export const sanitizeRichHtml = (html: string): string => {
  return sanitizeHtml(html, {
    allowedTags,
    allowedAttributes,
    allowedSchemes: ["http", "https", "mailto", "tel", "data"],
    transformTags: {
      a: sanitizeHtml.simpleTransform("a", {
        rel: "noopener noreferrer",
      }),
      iframe: (tagName, attribs) => {
        const rawSrc = attribs.src || "";
        const yt = parseYouTubeEmbedUrl(rawSrc);
        const normalizedSrc = yt ? yt.embedUrl : rawSrc;

        const nextAttribs: Record<string, string> = {
          ...attribs,
          src: normalizedSrc,
          loading: attribs.loading || "lazy",
          referrerpolicy: attribs.referrerpolicy || "strict-origin-when-cross-origin",
        };
        // Strip rigid pixel width/height attributes so embeds always size responsively.
        delete nextAttribs.width;
        delete nextAttribs.height;

        const existingClass = nextAttribs.class || "";
        const responsiveClass = yt?.isShort
          ? "w-full max-w-[360px] mx-auto aspect-[9/16] rounded-2xl border-0 block"
          : "w-full aspect-video rounded-2xl border-0 block";

        if (!existingClass.includes("aspect-")) {
          nextAttribs.class = existingClass
            ? `${existingClass} ${responsiveClass}`.trim()
            : responsiveClass;
        }

        return { tagName, attribs: nextAttribs };
      },
    },
  });
};

export const sanitizePlainText = (value: string): string => {
  return sanitizeHtml(value, {
    allowedTags: [],
    allowedAttributes: {},
  }).trim();
};

export const sanitizeExternalUrl = (value: string): string => {
  const cleaned = sanitizePlainText(value);
  if (!cleaned) {
    return "";
  }
  return /^https?:\/\//i.test(cleaned) ? cleaned : "";
};
