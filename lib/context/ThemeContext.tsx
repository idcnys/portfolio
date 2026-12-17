"use client";

import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

interface ThemeToggleOrigin {
  x: number;
  y: number;
}

interface ThemeContextType {
  isDarkMode: boolean;
  toggleTheme: (origin?: ThemeToggleOrigin) => void;
  mounted: boolean;
  isTransitioning: boolean;
}

type ViewTransitionLike = {
  ready: Promise<void>;
  finished: Promise<void>;
};

type ViewTransitionDocument = Document & {
  startViewTransition?: (updateCallback: () => void | Promise<void>) => ViewTransitionLike;
};

const REVEAL_DURATION_MS = 750;
// Matches Flutter's Curves.easeInOutCubic used in Ropto's CircularThemeReveal.
const REVEAL_EASING = "cubic-bezier(0.645, 0.045, 0.355, 1)";

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const applyThemeToDom = (isDark: boolean) => {
  if (isDark) {
    document.documentElement.classList.add("dark");
    localStorage.setItem("theme", "dark");
  } else {
    document.documentElement.classList.remove("dark");
    localStorage.setItem("theme", "light");
  }
};

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const isTransitioningRef = useRef(false);

  useEffect(() => {
    const savedTheme = localStorage.getItem("theme");
    const isDark = savedTheme ? savedTheme === "dark" : true;
    applyThemeToDom(isDark);
    queueMicrotask(() => {
      setIsDarkMode(isDark);
      setMounted(true);
    });
  }, []);

  useEffect(() => {
    if (!mounted) return;
    applyThemeToDom(isDarkMode);
  }, [isDarkMode, mounted]);

  const toggleTheme = (origin?: ThemeToggleOrigin) => {
    if (!mounted || isTransitioningRef.current) return;

    const nextDark = !isDarkMode;
    const doc = document as ViewTransitionDocument;

    if (typeof doc.startViewTransition !== "function") {
      applyThemeToDom(nextDark);
      setIsDarkMode(nextDark);
      return;
    }

    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const centerX = origin?.x ?? 0;
    const centerY = origin?.y ?? viewportHeight;
    const maxRadius = Math.hypot(
      Math.max(centerX, viewportWidth - centerX),
      Math.max(centerY, viewportHeight - centerY),
    );

    isTransitioningRef.current = true;
    setIsTransitioning(true);

    let transition: ViewTransitionLike;
    try {
      transition = doc.startViewTransition(() => {
        document.documentElement.classList.add("theme-transitioning");
        applyThemeToDom(nextDark);
        flushSync(() => {
          setIsDarkMode(nextDark);
        });
      });
    } catch {
      document.documentElement.classList.remove("theme-transitioning");
      applyThemeToDom(nextDark);
      setIsDarkMode(nextDark);
      isTransitioningRef.current = false;
      setIsTransitioning(false);
      return;
    }

    transition.ready
      .then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${centerX}px ${centerY}px)`,
              `circle(${maxRadius}px at ${centerX}px ${centerY}px)`,
            ],
          },
          {
            duration: REVEAL_DURATION_MS,
            easing: REVEAL_EASING,
            pseudoElement: "::view-transition-new(root)",
            fill: "both",
          },
        );
      })
      .catch(() => {
        // Ignore aborted view transitions; cleanup still runs in finished.
      });

    transition.finished
      .catch(() => {
        // Ignore rejected transition completion.
      })
      .finally(() => {
        document.documentElement.classList.remove("theme-transitioning");
        isTransitioningRef.current = false;
        setIsTransitioning(false);
      });
  };

  return (
    <ThemeContext.Provider
      value={{ isDarkMode, toggleTheme, mounted, isTransitioning }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
};

export default ThemeProvider;
