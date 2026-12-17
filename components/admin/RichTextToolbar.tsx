"use client";

import React from "react";
import {
  AlertTriangle,
  ChevronDownSquare,
  Code2,
  Columns2,
  Highlighter,
  Image as ImageIcon,
  Link as LinkIcon,
  List,
  ListOrdered,
  Maximize2,
  Minus,
  Quote,
  Table,
} from "lucide-react";
import { YoutubeIcon } from "../client/icons/SocialIcons";

interface RichTextToolbarProps {
  onInsert: (tag: string) => void;
  variant?: "publish" | "note";
}

const RichTextToolbar: React.FC<RichTextToolbarProps> = ({
  onInsert,
  variant = "publish",
}) => {
  const btnClass =
    "w-7 h-7 sm:w-8 sm:h-8 hover:bg-white rounded-md text-[11px] font-black shadow-sm text-gray-700 dark:text-gray-200 dark:hover:bg-gray-800 flex items-center justify-center transition-colors";

  return (
    <div className="flex flex-wrap items-center gap-1 p-1.5 bg-gray-50 rounded-xl border border-gray-100 dark:bg-gray-900/60 dark:border-gray-700">
      {/* Text Formatting */}
      <button
        type="button"
        onClick={() => onInsert("h1")}
        className={btnClass}
        title="Heading 1"
      >
        H1
      </button>
      <button
        type="button"
        onClick={() => onInsert("h2")}
        className={btnClass}
        title="Heading 2"
      >
        H2
      </button>
      <button
        type="button"
        onClick={() => onInsert("h3")}
        className={btnClass}
        title="Heading 3"
      >
        H3
      </button>
      <button
        type="button"
        onClick={() => onInsert("b")}
        className={btnClass}
        title="Bold (Ctrl/Cmd+B)"
      >
        B
      </button>
      <button
        type="button"
        onClick={() => onInsert("i")}
        className={`${btnClass} italic font-serif`}
        title="Italic (Ctrl/Cmd+I)"
      >
        I
      </button>
      <button
        type="button"
        onClick={() => onInsert("u")}
        className={`${btnClass} underline`}
        title="Underline"
      >
        U
      </button>
      <button
        type="button"
        onClick={() => onInsert("s")}
        className={`${btnClass} line-through`}
        title="Strikethrough"
      >
        S
      </button>
      <button
        type="button"
        onClick={() => onInsert("mark")}
        className={btnClass}
        title="Highlight"
      >
        <Highlighter className="w-3.5 h-3.5" />
      </button>

      {/* Divider */}
      <div className="w-px h-5 bg-gray-300 self-center mx-1 dark:bg-gray-700" />

      {/* Code and Math */}
      <button
        type="button"
        onClick={() => onInsert("code-inline")}
        className={`${btnClass} font-mono`}
        title="Inline Code"
      >
        &lt;/&gt;
      </button>
      <button
        type="button"
        onClick={() => onInsert("code-block")}
        className={btnClass}
        title="Code Block"
      >
        <Code2 className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={() => onInsert("latex-inline")}
        className={`${btnClass} text-[10px]`}
        title="Inline LaTeX"
      >
        fx
      </button>
      <button
        type="button"
        onClick={() => onInsert("latex-block")}
        className={`${btnClass} text-[10px]`}
        title="Block LaTeX"
      >
        Σ
      </button>

      {/* Divider */}
      <div className="w-px h-5 bg-gray-300 self-center mx-1 dark:bg-gray-700" />

      {/* Media and Links */}
      <button
        type="button"
        onClick={() => onInsert("youtube")}
        className={btnClass}
        title="Insert Responsive YouTube Video"
      >
        <YoutubeIcon className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={() => onInsert("iframe")}
        className={btnClass}
        title="Responsive Embed (iframe)"
      >
        <Maximize2 className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={() => onInsert("link")}
        className={btnClass}
        title="Link (Ctrl/Cmd+K)"
      >
        <LinkIcon className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={() => onInsert("img")}
        className={btnClass}
        title="Image"
      >
        <ImageIcon className="w-4 h-4" />
      </button>

      {variant === "publish" && (
        <>
          {/* Divider */}
          <div className="w-px h-5 bg-gray-300 self-center mx-1 dark:bg-gray-700" />

          {/* Layout Elements (publish only) */}
          <button
            type="button"
            onClick={() => onInsert("quote")}
            className={btnClass}
            title="Quote"
          >
            <Quote className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onInsert("list")}
            className={btnClass}
            title="Bullet List"
          >
            <List className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onInsert("ol")}
            className={btnClass}
            title="Numbered List"
          >
            <ListOrdered className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onInsert("table")}
            className={btnClass}
            title="Table"
          >
            <Table className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onInsert("alert")}
            className={btnClass}
            title="Callout / Alert Box"
          >
            <AlertTriangle className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onInsert("details")}
            className={btnClass}
            title="Collapsible Details"
          >
            <ChevronDownSquare className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onInsert("columns")}
            className={btnClass}
            title="Two-Column Grid"
          >
            <Columns2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onInsert("divider")}
            className={btnClass}
            title="Divider"
          >
            <Minus className="w-4 h-4" />
          </button>
        </>
      )}

      {variant === "note" && (
        <>
          <button
            type="button"
            onClick={() => onInsert("list")}
            className={btnClass}
            title="Bullet List"
          >
            <List className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onInsert("ol")}
            className={btnClass}
            title="Numbered List"
          >
            <ListOrdered className="w-4 h-4" />
          </button>
        </>
      )}
    </div>
  );
};

export default RichTextToolbar;
