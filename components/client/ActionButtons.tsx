"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, Variants } from "framer-motion";
import { Calendar, ExternalLink, FileText, X } from "lucide-react";
import { useTheme } from "@/lib/context/ThemeContext";

const CAL_URL = "https://cal.com/bittosaha/quick-meet";

const buttonVariants: Variants = {
  hover: {
    scale: 1.02,
    y: -1,
    transition: {
      type: "spring" as const,
      stiffness: 260,
      damping: 20,
    },
  },
  tap: {
    scale: 0.98,
    y: 0,
  },
};

const iconVariants: Variants = {
  hover: {
    rotate: 5,
    scale: 1.1,
  },
};

export default function ActionButtons({ forceStatic = false }: { forceStatic?: boolean }) {
  const { isDarkMode, mounted } = useTheme();
  const [isScheduleOpen, setIsScheduleOpen] = useState(false);
  const [isIframeLoading, setIsIframeLoading] = useState(true);

  useEffect(() => {
    if (!isScheduleOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsScheduleOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isScheduleOpen]);

  const handleScheduleTalk = () => {
    setIsIframeLoading(true);
    setIsScheduleOpen(true);
  };

  const handleResumeDownload = () => {
    const link = document.createElement("a");
    link.href = "/cv.pdf";
    link.download = "Resume_Bitto_Saha.pdf";
    link.click();
  };

  const embedUrl = `${CAL_URL}?embed=true&theme=${isDarkMode ? "dark" : "light"}`;

  return (
    <>
      <motion.div
        className="flex gap-2 mt-8"
        initial={forceStatic ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={forceStatic ? { duration: 0 } : { delay: 0.5, duration: 0.4 }}
      >
        <motion.button
          type="button"
          onClick={handleScheduleTalk}
          variants={buttonVariants}
          whileHover="hover"
          whileTap="tap"
          className="flex-1 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-700 py-2.5 px-3 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 hover:bg-gray-50 dark:hover:bg-gray-700 transition-all shadow-sm"
        >
          <motion.div variants={iconVariants}>
            <Calendar className="w-4 h-4" />
          </motion.div>
          Schedule
        </motion.button>
        <motion.button
          type="button"
          onClick={handleResumeDownload}
          variants={buttonVariants}
          whileHover="hover"
          whileTap="tap"
          className="flex-1 bg-[#FFDB14] text-gray-900 py-2.5 px-4 rounded-lg text-sm font-bold flex items-center justify-center gap-2 hover:bg-[#e6c512] transition-colors shadow-md shadow-[#FFDB14]/20"
        >
          <motion.div variants={iconVariants}>
            <FileText className="w-4 h-4" />
          </motion.div>
          Resume
        </motion.button>
      </motion.div>

      {mounted &&
        createPortal(
          <AnimatePresence>
            {isScheduleOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                onClick={() => setIsScheduleOpen(false)}
                className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.96, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 12 }}
                  transition={{ duration: 0.22, ease: "easeOut" }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-4xl h-[85vh] max-h-[760px] bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col"
                  role="dialog"
                  aria-modal="true"
                  aria-label="Schedule a meeting"
                >
                  <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-gray-800 bg-gray-50/80 dark:bg-gray-900/90 shrink-0">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-amber-600 dark:text-[#FFDB14]" />
                      <span className="text-sm font-bold text-gray-900 dark:text-gray-100">
                        Schedule a Meeting
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <a
                        href={CAL_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-200/60 dark:hover:bg-gray-800 transition-colors"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Open externally</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => setIsScheduleOpen(false)}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-200/60 dark:hover:bg-gray-800 transition-colors"
                        aria-label="Close schedule modal"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="relative flex-1 bg-white dark:bg-gray-950">
                    {isIframeLoading && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-sm text-gray-500 dark:text-gray-400 pointer-events-none">
                        <div className="w-6 h-6 border-2 border-[#FFDB14] border-t-transparent rounded-full animate-spin" />
                        <span>Loading scheduler...</span>
                      </div>
                    )}
                    <iframe
                      src={embedUrl}
                      title="Schedule a meeting with Bitto Saha"
                      className="w-full h-full border-0"
                      onLoad={() => setIsIframeLoading(false)}
                      allow="payment"
                    />
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}
