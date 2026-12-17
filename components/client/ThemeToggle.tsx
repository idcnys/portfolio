"use client";

import React from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { useTheme } from "@/lib/context/ThemeContext";

interface ThemeToggleProps {
  className?: string;
}

export default function ThemeToggle({ className }: ThemeToggleProps) {
  const { isDarkMode, toggleTheme, isTransitioning } = useTheme();

  const handleToggle = (event: React.MouseEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    toggleTheme({
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    });
  };

  return (
    <motion.button
      onClick={handleToggle}
      disabled={isTransitioning}
      whileHover={{
        scale: 1.03,
        rotate: 4,
        transition: { duration: 0.2 },
      }}
      whileTap={{ scale: 0.9 }}
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{
        opacity: 1,
        scale: 1,
        transition: { delay: 0.5, duration: 0.4, ease: "backOut" },
      }}
      className={`${
        className ??
        "absolute top-4 right-4 w-9 h-9 rounded-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700"
      } flex items-center justify-center text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors z-10 shadow-sm`}
      aria-label="Toggle theme"
    >
      <Image
        src={
          isDarkMode
            ? "/icons/icons8-sun-50.svg"
            : "/icons/icons8-moon-symbol-50.svg"
        }
        alt="Toggle theme"
        width={20}
        height={20}
        className="w-5 h-5"
      />
    </motion.button>
  );
}
