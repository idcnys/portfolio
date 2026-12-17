"use client";

import React, { useMemo, useRef, useState } from "react";
import CodeMirror, { ReactCodeMirrorRef } from "@uiw/react-codemirror";
import { html } from "@codemirror/lang-html";
import { oneDark } from "@codemirror/theme-one-dark";
import { sanitizeRichHtml } from "../../lib/sanitize";
import { useTheme } from "../../lib/context/ThemeContext";
import {
  EditorViewLike,
  insertSnippetIntoEditor,
  insertTagIntoEditor,
} from "../../lib/utils/richtag-helpers";
import {
  buildResponsiveIframeHtml,
  EmbedAspect,
  parseYouTubeEmbedUrl,
} from "../../lib/utils/embed-helpers";
import {
  GithubIcon,
  TwitterIcon,
  YoutubeIcon,
  LinkedinIcon,
} from "../client/icons/SocialIcons";
import RichTextToolbar from "./RichTextToolbar";
import {
  Check,
  Columns,
  Eye,
  Globe,
  Maximize2,
  Minimize2,
  PenLine,
  Send,
  X,
} from "lucide-react";

interface FormData {
  title: string;
  slug: string;
  date: string;
  description: string;
  imageUrl: string;
  type: "project" | "activity";
  tags: string[];
  links: {
    github: string;
    website: string;
    twitter: string;
    youtube: string;
    linkedin: string;
  };
}

interface PublishContentTabProps {
  formData: FormData;
  tagsInput: string;
  editingId: string | null;
  isLoading: boolean;
  onUpdateFormData: (updates: Partial<FormData>) => void;
  onUpdateLinks: (key: string, value: string) => void;
  onTagsInputChange: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onResetForm: () => void;
}

type EditorViewMode = "split" | "write" | "preview";
type InsertDialogKind =
  | "youtube"
  | "iframe"
  | "img"
  | "link"
  | "code-block"
  | "table"
  | "alert";

interface SavedSelection {
  from: number;
  to: number;
  text: string;
}

const MODAL_TAGS = new Set<InsertDialogKind>([
  "youtube",
  "iframe",
  "img",
  "link",
  "code-block",
  "table",
  "alert",
]);

const CODE_LANGUAGES = [
  "typescript",
  "javascript",
  "tsx",
  "python",
  "cpp",
  "bash",
  "html",
  "css",
  "json",
  "sql",
];

const ALERT_CLASS_MAP: Record<string, string> = {
  info: "bg-blue-50 border-blue-200 text-blue-800 dark:bg-blue-900/20 dark:border-blue-700 dark:text-blue-300",
  success:
    "bg-green-50 border-green-200 text-green-800 dark:bg-green-900/20 dark:border-green-700 dark:text-green-300",
  warning:
    "bg-yellow-50 border-yellow-200 text-yellow-800 dark:bg-yellow-900/20 dark:border-yellow-700 dark:text-yellow-300",
  error:
    "bg-red-50 border-red-200 text-red-800 dark:bg-red-900/20 dark:border-red-700 dark:text-red-300",
};

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const PublishContentTab: React.FC<PublishContentTabProps> = ({
  formData,
  tagsInput,
  editingId,
  isLoading,
  onUpdateFormData,
  onUpdateLinks,
  onTagsInputChange,
  onSubmit,
  onResetForm,
}) => {
  const editorRef = useRef<ReactCodeMirrorRef>(null);
  const { isDarkMode } = useTheme();

  const [viewMode, setViewMode] = useState<EditorViewMode>("split");
  const [isExpanded, setIsExpanded] = useState(false);

  // Modal state for versatile rich inserts
  const [dialogKind, setDialogKind] = useState<InsertDialogKind | null>(null);
  const [savedSelection, setSavedSelection] = useState<SavedSelection | null>(null);

  // Shared modal field states
  const [urlInput, setUrlInput] = useState("");
  const [textInput, setTextInput] = useState("");
  const [captionInput, setCaptionInput] = useState("");
  const [embedAspect, setEmbedAspect] = useState<EmbedAspect>("16:9");
  const [aspectTouched, setAspectTouched] = useState(false);
  const [imgWidthMode, setImgWidthMode] = useState<"full" | "compact">("full");
  const [codeLanguage, setCodeLanguage] = useState("typescript");
  const [tableRows, setTableRows] = useState(3);
  const [tableCols, setTableCols] = useState(3);
  const [alertType, setAlertType] = useState<"info" | "success" | "warning" | "error">("info");
  const [alertTitle, setAlertTitle] = useState("");

  const editorStats = useMemo(() => {
    const plain = (formData.description || "").replace(/<[^>]*>/g, " ").trim();
    const words = plain ? plain.split(/\s+/).length : 0;
    const chars = (formData.description || "").length;
    const readMins = Math.max(1, Math.ceil(words / 200));
    return { words, chars, readMins };
  }, [formData.description]);

  const parsedYouTube = useMemo(
    () => (dialogKind === "youtube" || dialogKind === "iframe" ? parseYouTubeEmbedUrl(urlInput) : null),
    [dialogKind, urlInput],
  );

  const sanitizedPreviewHtml = useMemo(
    () =>
      sanitizeRichHtml(
        formData.description || `Sample ${formData.type} description...`,
      ),
    [formData.description, formData.type],
  );

  const getEditorView = (): EditorViewLike | undefined =>
    editorRef.current?.view as unknown as EditorViewLike | undefined;

  const openInsertDialog = (kind: InsertDialogKind) => {
    const view = getEditorView();
    const selection = view?.state.selection.main;
    const from = selection?.from ?? formData.description.length;
    const to = selection?.to ?? formData.description.length;
    const selected = view ? view.state.sliceDoc(from, to) : "";

    setSavedSelection({ from, to, text: selected });
    setUrlInput("");
    setTextInput(selected);
    setCaptionInput("");
    setEmbedAspect("16:9");
    setAspectTouched(false);
    setImgWidthMode("full");
    setCodeLanguage("typescript");
    setTableRows(3);
    setTableCols(3);
    setAlertType("info");
    setAlertTitle("");
    setDialogKind(kind);
  };

  const insertTag = (tag: string) => {
    if (MODAL_TAGS.has(tag as InsertDialogKind)) {
      openInsertDialog(tag as InsertDialogKind);
      return;
    }
    insertTagIntoEditor(getEditorView(), tag, "publish");
  };

  const handleConfirmDialog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dialogKind) return;

    let snippet: string | null = null;
    const selectedText = savedSelection?.text || "";

    switch (dialogKind) {
      case "youtube":
      case "iframe": {
        const effectiveAspect: EmbedAspect =
          !aspectTouched && parsedYouTube?.isShort ? "9:16" : embedAspect;
        snippet = buildResponsiveIframeHtml(urlInput, {
          aspect: effectiveAspect,
          caption: captionInput,
        });
        break;
      }
      case "img": {
        const cleanUrl = urlInput.trim();
        if (!cleanUrl) break;
        const alt = escapeHtml(textInput.trim() || "Image");
        const sizeClass =
          imgWidthMode === "compact" ? "w-full max-w-xl mx-auto" : "w-full";
        const imgTag = `<img src="${cleanUrl}" alt="${alt}" loading="lazy" class="${sizeClass} rounded-2xl shadow-md border border-gray-100 dark:border-gray-800 block" />`;
        const caption = captionInput.trim();
        snippet = caption
          ? `<figure class="my-6">\n  ${imgTag}\n  <figcaption class="mt-2 text-center text-xs text-gray-500 dark:text-gray-400">${escapeHtml(caption)}</figcaption>\n</figure>`
          : `<div class="my-6">${imgTag}</div>`;
        break;
      }
      case "link": {
        const cleanUrl = urlInput.trim();
        if (!cleanUrl) break;
        const label = escapeHtml(textInput.trim() || cleanUrl);
        snippet = `<a href="${cleanUrl}" class="text-blue-500 font-bold underline" target="_blank" rel="noopener noreferrer">${label}</a>`;
        break;
      }
      case "code-block": {
        const lang = codeLanguage.trim() || "text";
        const codeBody = selectedText || "// Your code here\nconsole.log('Hello World!');";
        snippet = `<pre class="bg-gray-900 text-gray-100 rounded-xl overflow-x-auto shadow-md"><code class="language-${lang}">${codeBody}</code></pre>`;
        break;
      }
      case "table": {
        const cols = Math.min(8, Math.max(1, tableCols));
        const rows = Math.min(10, Math.max(1, tableRows));
        const headers = Array.from({ length: cols }, (_, c) =>
          `        <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Header ${c + 1}</th>`,
        ).join("\n");
        const bodyRows = Array.from({ length: rows }, (_, r) => {
          const cells = Array.from({ length: cols }, (_, c) =>
            `        <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">Row ${r + 1} Col ${c + 1}</td>`,
          ).join("\n");
          return `      <tr>\n${cells}\n      </tr>`;
        }).join("\n");

        snippet = `<div class="overflow-x-auto my-5 rounded-xl border border-gray-200 dark:border-gray-700">\n  <table class="min-w-full bg-white dark:bg-gray-800">\n    <thead class="bg-gray-50 dark:bg-gray-700/70">\n      <tr>\n${headers}\n      </tr>\n    </thead>\n    <tbody class="divide-y divide-gray-200 dark:divide-gray-700">\n${bodyRows}\n    </tbody>\n  </table>\n</div>`;
        break;
      }
      case "alert": {
        const heading = alertTitle.trim();
        const body = textInput.trim() || selectedText || "Alert message here";
        const headingHtml = heading
          ? `<p class="font-bold mb-1">${escapeHtml(heading)}</p>`
          : "";
        snippet = `<div class="p-4 my-4 border rounded-xl ${ALERT_CLASS_MAP[alertType]}">${headingHtml}<p>${escapeHtml(body)}</p></div>`;
        break;
      }
    }

    if (!snippet) return;

    const view = getEditorView();
    if (view && savedSelection) {
      insertSnippetIntoEditor(view, snippet, {
        from: savedSelection.from,
        to: savedSelection.to,
      });
    } else {
      const next = `${formData.description}${formData.description ? "\n" : ""}${snippet}`;
      onUpdateFormData({ description: next });
    }

    setDialogKind(null);
  };

  const handleEditorKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!(event.metaKey || event.ctrlKey)) return;
    const key = event.key.toLowerCase();
    if (key === "b") {
      event.preventDefault();
      insertTag("b");
    } else if (key === "i") {
      event.preventDefault();
      insertTag("i");
    } else if (key === "k") {
      event.preventDefault();
      insertTag("link");
    }
  };

  return (
    <div className={isExpanded ? "fixed inset-0 z-50 bg-gray-100 dark:bg-gray-950 overflow-y-auto p-3 md:p-6" : "flex-1 p-0"}>
      <div className="w-full mx-auto">
        <div
          className={`grid grid-cols-1 ${
            viewMode === "split" ? "xl:grid-cols-3" : "xl:grid-cols-1"
          } gap-0`}
        >
          {/* Content Form */}
          <div
            className={`${
              viewMode === "preview" ? "hidden" : ""
            } ${viewMode === "split" ? "xl:col-span-2" : ""} bg-white shadow-lg border border-gray-100 overflow-hidden dark:bg-gray-900 dark:border-gray-800`}
          >
            <div className="p-6 md:p-10 border-b border-gray-50 flex flex-col md:flex-row md:items-center justify-between gap-4 dark:border-gray-800">
              <div>
                <h1 className="text-3xl md:text-4xl font-black text-gray-900 tracking-tighter capitalize dark:text-gray-100">
                  {editingId
                    ? `Updating ${formData.type}`
                    : `New ${formData.type}`}
                </h1>
                <p className="text-gray-400 font-bold tracking-[0.3em] text-[10px] mt-2 dark:text-gray-500">
                  Create and manage your {formData.type} posts
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-xl bg-gray-100 dark:bg-gray-800 p-1 border border-gray-200 dark:border-gray-700">
                  {(
                    [
                      { id: "split", label: "Split", Icon: Columns },
                      { id: "write", label: "Write", Icon: PenLine },
                      { id: "preview", label: "Preview", Icon: Eye },
                    ] as const
                  ).map(({ id, label, Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setViewMode(id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors ${
                        viewMode === id
                          ? "bg-[#FFDB14] text-gray-900 shadow-sm"
                          : "text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white"
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setIsExpanded((prev) => !prev)}
                  className="px-3 py-2 rounded-xl bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-xs font-bold text-gray-700 dark:text-gray-200 hover:bg-gray-200/70 dark:hover:bg-gray-700 transition-colors flex items-center gap-1.5"
                  title={isExpanded ? "Exit Fullscreen" : "Fullscreen Editor"}
                >
                  {isExpanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                  <span className="hidden sm:inline">{isExpanded ? "Exit" : "Expand"}</span>
                </button>
              </div>
            </div>

            <form
              onSubmit={onSubmit}
              className="p-6 md:p-10 space-y-8"
            >
              <div className="space-y-6">
                <input
                  type="text"
                  placeholder={`Enter a compelling ${formData.type} title...`}
                  className="w-full text-3xl md:text-5xl font-black border-none outline-none focus:ring-0 bg-transparent text-gray-900 placeholder:text-gray-200 tracking-tight dark:text-gray-100 dark:placeholder:text-gray-700"
                  value={formData.title}
                  onChange={(e) => {
                    const title = e.target.value;
                    onUpdateFormData({
                      title,
                      slug: editingId
                        ? formData.slug
                        : title
                            .toLowerCase()
                            .replace(/[^a-z0-9]+/g, "-")
                            .replace(/(^-|-$)/g, ""),
                    });
                  }}
                  required
                />

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  <div>
                    <label className="block text-[10px] font-black text-gray-400 tracking-[0.3em] mb-2 dark:text-gray-500">
                      URL Slug
                    </label>
                    <input
                      type="text"
                      placeholder="my-awesome-project"
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl outline-none focus:bg-white focus:border-[#FFDB14] transition-all font-bold text-sm text-gray-900 dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100 dark:focus:bg-gray-900"
                      value={formData.slug}
                      onChange={(e) =>
                        onUpdateFormData({
                          slug: e.target.value
                            .toLowerCase()
                            .replace(/[^a-z0-9-]+/g, ""),
                        })
                      }
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-gray-400 tracking-[0.3em] mb-2 dark:text-gray-500">
                      Published Date
                    </label>
                    <input
                      type="text"
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl outline-none focus:bg-white focus:border-[#FFDB14] transition-all font-bold text-sm text-gray-900 dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100 dark:focus:bg-gray-900"
                      value={formData.date}
                      onChange={(e) =>
                        onUpdateFormData({ date: e.target.value })
                      }
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-gray-400 tracking-[0.3em] mb-2 dark:text-gray-500">
                      Cover Image URL
                    </label>
                    <input
                      type="text"
                      placeholder="https://images.unsplash.com/..."
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl outline-none focus:bg-white focus:border-[#FFDB14] transition-all font-bold text-sm text-gray-900 dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100 dark:focus:bg-gray-900"
                      value={formData.imageUrl}
                      onChange={(e) =>
                        onUpdateFormData({ imageUrl: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-black text-gray-400 tracking-[0.3em] mb-2 dark:text-gray-500">
                    Technology Tags (comma-separated)
                  </label>
                  <input
                    type="text"
                    placeholder="React, TypeScript, Node.js, Firebase..."
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl outline-none focus:bg-white focus:border-[#FFDB14] transition-all font-bold text-sm text-gray-900 dark:bg-gray-900 dark:border-gray-800 dark:text-gray-100 dark:focus:bg-gray-900"
                    value={tagsInput}
                    onChange={(e) => onTagsInputChange(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-black text-gray-400 tracking-[0.3em] mb-2 dark:text-gray-500">
                    Project Links
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    <div className="flex items-center gap-3 bg-gray-50 border border-gray-100 rounded-xl px-4 py-2.5 focus-within:border-[#FFDB14] dark:bg-gray-900 dark:border-gray-800">
                      <GithubIcon className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                      <input
                        type="text"
                        placeholder="GitHub URL"
                        className="flex-1 bg-transparent outline-none text-sm text-gray-900 dark:text-gray-100"
                        value={formData.links.github}
                        onChange={(e) => onUpdateLinks("github", e.target.value)}
                      />
                    </div>
                    <div className="flex items-center gap-3 bg-gray-50 border border-gray-100 rounded-xl px-4 py-2.5 focus-within:border-[#FFDB14] dark:bg-gray-900 dark:border-gray-800">
                      <Globe className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                      <input
                        type="text"
                        placeholder="Website URL"
                        className="flex-1 bg-transparent outline-none text-sm text-gray-900 dark:text-gray-100"
                        value={formData.links.website}
                        onChange={(e) => onUpdateLinks("website", e.target.value)}
                      />
                    </div>
                    <div className="flex items-center gap-3 bg-gray-50 border border-gray-100 rounded-xl px-4 py-2.5 focus-within:border-[#FFDB14] dark:bg-gray-900 dark:border-gray-800">
                      <TwitterIcon className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                      <input
                        type="text"
                        placeholder="Twitter URL"
                        className="flex-1 bg-transparent outline-none text-sm text-gray-900 dark:text-gray-100"
                        value={formData.links.twitter}
                        onChange={(e) => onUpdateLinks("twitter", e.target.value)}
                      />
                    </div>
                    <div className="flex items-center gap-3 bg-gray-50 border border-gray-100 rounded-xl px-4 py-2.5 focus-within:border-[#FFDB14] dark:bg-gray-900 dark:border-gray-800">
                      <YoutubeIcon className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                      <input
                        type="text"
                        placeholder="YouTube URL"
                        className="flex-1 bg-transparent outline-none text-sm text-gray-900 dark:text-gray-100"
                        value={formData.links.youtube}
                        onChange={(e) => onUpdateLinks("youtube", e.target.value)}
                      />
                    </div>
                    <div className="flex items-center gap-3 bg-gray-50 border border-gray-100 rounded-xl px-4 py-2.5 focus-within:border-[#FFDB14] dark:bg-gray-900 dark:border-gray-800">
                      <LinkedinIcon className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                      <input
                        type="text"
                        placeholder="LinkedIn URL"
                        className="flex-1 bg-transparent outline-none text-sm text-gray-900 dark:text-gray-100"
                        value={formData.links.linkedin}
                        onChange={(e) => onUpdateLinks("linkedin", e.target.value)}
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex flex-col gap-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                      <label className="block text-[10px] font-black text-gray-400 tracking-[0.3em] dark:text-gray-500">
                        Description / Content (HTML + Responsive Embeds)
                      </label>
                      <span className="text-[11px] font-semibold text-gray-400 dark:text-gray-500">
                        {editorStats.words} words · {editorStats.chars} chars · {editorStats.readMins} min read
                      </span>
                    </div>
                    <RichTextToolbar onInsert={insertTag} variant="publish" />
                  </div>

                  <div onKeyDownCapture={handleEditorKeyDown}>
                    <CodeMirror
                      ref={editorRef}
                      value={formData.description}
                      height={isExpanded || viewMode === "write" ? "560px" : "420px"}
                      theme={isDarkMode ? oneDark : "light"}
                      extensions={[html()]}
                      onChange={(value) =>
                        onUpdateFormData({ description: value })
                      }
                      className="border border-gray-200 rounded-xl overflow-hidden focus-within:border-[#FFDB14] transition-all dark:bg-gray-900 dark:border-gray-800"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-6 border-t border-gray-50 flex flex-wrap gap-4 dark:border-gray-800">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="bg-gray-900 text-white px-8 py-3.5 rounded-xl font-black text-xs tracking-widest hover:bg-black hover:scale-[1.01] active:scale-[0.99] transition-all flex items-center gap-3 disabled:opacity-50 shadow-sm dark:bg-gray-100 dark:text-gray-900 dark:hover:bg-white"
                >
                  {isLoading
                    ? "WORKING..."
                    : editingId
                      ? `UPDATE ${formData.type.toUpperCase()}`
                      : `PUBLISH ${formData.type.toUpperCase()}`}
                  {!isLoading &&
                    (editingId ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Send className="w-3.5 h-3.5" />
                    ))}
                </button>
                {editingId && (
                  <button
                    type="button"
                    onClick={onResetForm}
                    className="px-6 py-3.5 rounded-xl border border-gray-200 font-black text-xs tracking-widest text-gray-600 hover:text-gray-900 hover:bg-gray-50 transition-all dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                  >
                    Discard Changes
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* Preview Panel */}
          {viewMode !== "write" && (
            <div className="bg-white shadow-lg border border-gray-100 overflow-hidden dark:bg-gray-900 dark:border-gray-800">
              <div className="p-6 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-xl font-black text-gray-900 dark:text-gray-100">
                    Live Preview
                  </h2>
                  <p className="text-xs text-gray-500 mt-1 dark:text-gray-400">
                    How your {formData.type} will look (embeds auto-fit responsively)
                  </p>
                </div>
                {viewMode === "preview" && (
                  <button
                    type="button"
                    onClick={() => setViewMode("split")}
                    className="px-3 py-1.5 rounded-lg bg-[#FFDB14] text-gray-900 text-xs font-bold"
                  >
                    Back to Editor
                  </button>
                )}
              </div>
              <div
                className={`p-6 ${
                  viewMode === "preview" ? "max-w-4xl mx-auto" : "max-h-[780px]"
                } overflow-y-auto`}
              >
                {formData.imageUrl && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={formData.imageUrl}
                    alt="Preview"
                    className="w-full h-48 object-cover rounded-2xl mb-4"
                  />
                )}
                <h3 className="text-2xl font-black text-gray-900 mb-2 dark:text-gray-100">
                  {formData.title || `Sample ${formData.type} title`}
                </h3>
                <p className="text-sm text-gray-500 mb-3 dark:text-gray-400">
                  {formData.date}
                </p>
                {formData.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-4">
                    {formData.tags.map((tag, index) => (
                      <span
                        key={index}
                        className="px-3 py-1 bg-gray-100 text-gray-700 text-xs rounded-full font-bold dark:bg-gray-800 dark:text-gray-200"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
                <div
                  className="prose prose-sm max-w-none text-gray-700 rich-content dark:text-gray-300"
                  dangerouslySetInnerHTML={{
                    __html: sanitizedPreviewHtml,
                  }}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Versatile Insert Modal */}
      {dialogKind && (
        <div
          className="fixed inset-0 z-[70] bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setDialogKind(null)}
        >
          <form
            onSubmit={handleConfirmDialog}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-gray-800">
              <h3 className="text-sm font-black text-gray-900 dark:text-gray-100 uppercase tracking-wider">
                {dialogKind === "youtube" && "Insert Responsive YouTube Video"}
                {dialogKind === "iframe" && "Insert Responsive Embed"}
                {dialogKind === "img" && "Insert Image"}
                {dialogKind === "link" && "Insert Link"}
                {dialogKind === "code-block" && "Insert Code Block"}
                {dialogKind === "table" && "Insert Table"}
                {dialogKind === "alert" && "Insert Callout Box"}
              </h3>
              <button
                type="button"
                onClick={() => setDialogKind(null)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-sm">
              {(dialogKind === "youtube" || dialogKind === "iframe") && (
                <>
                  <div>
                    <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 mb-1.5">
                      {dialogKind === "youtube"
                        ? "YouTube URL or <iframe> embed code"
                        : "Embed URL or <iframe> snippet"}
                    </label>
                    <input
                      type="text"
                      autoFocus
                      required
                      value={urlInput}
                      onChange={(e) => setUrlInput(e.target.value)}
                      placeholder={
                        dialogKind === "youtube"
                          ? "https://www.youtube.com/watch?v=... or https://youtu.be/..."
                          : "https://codepen.io/... or <iframe src='...'>"
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 outline-none focus:border-[#FFDB14]"
                    />
                    {parsedYouTube && (
                      <p className="mt-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                        Detected YouTube ID: {parsedYouTube.videoId} ·{" "}
                        {parsedYouTube.isShort ? "Shorts (9:16)" : "Widescreen (16:9)"}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 mb-1.5">
                      Aspect Ratio
                    </label>
                    <div className="grid grid-cols-4 gap-2">
                      {(["16:9", "9:16", "4:3", "1:1"] as EmbedAspect[]).map((ratio) => {
                        const activeRatio =
                          !aspectTouched && parsedYouTube?.isShort ? "9:16" : embedAspect;
                        return (
                          <button
                            key={ratio}
                            type="button"
                            onClick={() => {
                              setEmbedAspect(ratio);
                              setAspectTouched(true);
                            }}
                            className={`py-2 rounded-lg text-xs font-bold border transition-colors ${
                              activeRatio === ratio
                                ? "bg-[#FFDB14] border-[#FFDB14] text-gray-900"
                                : "bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300"
                            }`}
                          >
                            {ratio}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 mb-1.5">
                      Optional Caption
                    </label>
                    <input
                      type="text"
                      value={captionInput}
                      onChange={(e) => setCaptionInput(e.target.value)}
                      placeholder="Demo walkthrough..."
                      className="w-full px-3.5 py-2 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 outline-none focus:border-[#FFDB14]"
                    />
                  </div>
                </>
              )}

              {dialogKind === "img" && (
                <>
                  <div>
                    <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 mb-1.5">
                      Image URL
                    </label>
                    <input
                      type="text"
                      autoFocus
                      required
                      value={urlInput}
                      onChange={(e) => setUrlInput(e.target.value)}
                      placeholder="https://res.cloudinary.com/..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 outline-none focus:border-[#FFDB14]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 mb-1.5">
                        Alt Text
                      </label>
                      <input
                        type="text"
                        value={textInput}
                        onChange={(e) => setTextInput(e.target.value)}
                        placeholder="Screenshot description"
                        className="w-full px-3.5 py-2 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 outline-none focus:border-[#FFDB14]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 mb-1.5">
                        Width
                      </label>
                      <select
                        value={imgWidthMode}
                        onChange={(e) => setImgWidthMode(e.target.value as "full" | "compact")}
                        className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 outline-none focus:border-[#FFDB14]"
                      >
                        <option value="full">Full Width</option>
                        <option value="compact">Centered Compact</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 mb-1.5">
                      Optional Caption
                    </label>
                    <input
                      type="text"
                      value={captionInput}
                      onChange={(e) => setCaptionInput(e.target.value)}
                      placeholder="Figure 1: System architecture"
                      className="w-full px-3.5 py-2 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 outline-none focus:border-[#FFDB14]"
                    />
                  </div>
                </>
              )}

              {dialogKind === "link" && (
                <>
                  <div>
                    <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 mb-1.5">
                      URL
                    </label>
                    <input
                      type="text"
                      autoFocus
                      required
                      value={urlInput}
                      onChange={(e) => setUrlInput(e.target.value)}
                      placeholder="https://..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 outline-none focus:border-[#FFDB14]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 mb-1.5">
                      Link Text
                    </label>
                    <input
                      type="text"
                      value={textInput}
                      onChange={(e) => setTextInput(e.target.value)}
                      placeholder="Click here"
                      className="w-full px-3.5 py-2 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 outline-none focus:border-[#FFDB14]"
                    />
                  </div>
                </>
              )}

              {dialogKind === "code-block" && (
                <div>
                  <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 mb-2">
                    Programming Language
                  </label>
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {CODE_LANGUAGES.map((lang) => (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => setCodeLanguage(lang)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors ${
                          codeLanguage === lang
                            ? "bg-[#FFDB14] border-[#FFDB14] text-gray-900"
                            : "bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300"
                        }`}
                      >
                        {lang}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    value={codeLanguage}
                    onChange={(e) => setCodeLanguage(e.target.value)}
                    placeholder="Or type custom language..."
                    className="w-full px-3.5 py-2 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 outline-none focus:border-[#FFDB14]"
                  />
                </div>
              )}

              {dialogKind === "table" && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 mb-1.5">
                      Body Rows
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={tableRows}
                      onChange={(e) => setTableRows(Number(e.target.value) || 1)}
                      className="w-full px-3.5 py-2 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 outline-none focus:border-[#FFDB14]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 mb-1.5">
                      Columns
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={8}
                      value={tableCols}
                      onChange={(e) => setTableCols(Number(e.target.value) || 1)}
                      className="w-full px-3.5 py-2 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 outline-none focus:border-[#FFDB14]"
                    />
                  </div>
                </div>
              )}

              {dialogKind === "alert" && (
                <>
                  <div>
                    <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 mb-1.5">
                      Callout Type
                    </label>
                    <div className="grid grid-cols-4 gap-2">
                      {(["info", "success", "warning", "error"] as const).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setAlertType(t)}
                          className={`py-2 rounded-lg text-xs font-bold capitalize border transition-colors ${
                            alertType === t
                              ? "bg-[#FFDB14] border-[#FFDB14] text-gray-900"
                              : "bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300"
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 mb-1.5">
                      Optional Title
                    </label>
                    <input
                      type="text"
                      value={alertTitle}
                      onChange={(e) => setAlertTitle(e.target.value)}
                      placeholder="Note / Tip / Warning"
                      className="w-full px-3.5 py-2 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 outline-none focus:border-[#FFDB14]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 mb-1.5">
                      Message
                    </label>
                    <textarea
                      rows={3}
                      value={textInput}
                      onChange={(e) => setTextInput(e.target.value)}
                      placeholder="Alert message here..."
                      className="w-full px-3.5 py-2 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 outline-none focus:border-[#FFDB14]"
                    />
                  </div>
                </>
              )}
            </div>

            <div className="flex justify-end gap-2 px-5 py-3.5 border-t border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900/60">
              <button
                type="button"
                onClick={() => setDialogKind(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-gray-600 dark:text-gray-300 hover:bg-gray-200/70 dark:hover:bg-gray-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#FFDB14] text-gray-900 text-xs font-black hover:bg-[#e6c512]"
              >
                Insert
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default PublishContentTab;
