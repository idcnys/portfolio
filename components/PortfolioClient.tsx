"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { usePathname, useSearchParams } from "next/navigation";
import { motion, AnimatePresence, LazyMotion, domAnimation } from "framer-motion";
import { Certificate, ContentItem, TabType, PortfolioSettings, GrindCounterCard, GrindStatRow, ExperienceItem } from "../lib/types";
import { INITIAL_CERTIFICATES } from "../lib/constants";
import { incrementViews, getPortfolioSettings } from "../lib/firebase";
import { useContent } from "../lib/context/ContentContext";
import { Maximize2, Minimize2 } from "lucide-react";

import ProfileInfo from "./server/ProfileInfo";
import TabSwitcher from "./client/TabSwitcher";
import CustomContextMenu from "./client/CustomContextMenu";
import ThemeToggle from "./client/ThemeToggle";
import HomeTab from "./client/tabs/HomeTab";
import ExperienceTab from "./client/tabs/ExperienceTab";
import CertificatesTab from "./client/tabs/CertificatesTab";
import ProjectsTab from "./client/tabs/ProjectsTab";
import GrindTab from "./client/tabs/GrindTab";
import SkillsetTab from "./client/tabs/SkillsetTab";
import { SKILLSET_GROUPS, GRIND_COUNTER_CARDS, GRIND_RATING_STATS, GRIND_GITHUB_STATS } from "../lib/data/portfolio-data";
import { ProjectViewMode, stripHtmlTags, formatNumber } from "../lib/utils/portfolio-helpers";
import { pageVariants } from "../lib/animations/variants";

const CertificateDetailView = dynamic(() => import("./CertificateDetailView"), {
  ssr: false,
  loading: () => null,
});

const DetailView = dynamic(() => import("./DetailView"), {
  ssr: false,
  loading: () => null,
});

const VIEWED_ITEMS_STORAGE_KEY = "portfolio_unique_viewed_items_v1";

const fetchJson = async (url: string) => {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Failed request: ${response.status}`);
  return response.json();
};

const incrementViewsIfUnique = async (itemId: string): Promise<void> => {
  if (typeof window === "undefined") {
    await incrementViews(itemId);
    return;
  }
  try {
    const rawViewed = window.localStorage.getItem(VIEWED_ITEMS_STORAGE_KEY);
    const viewedItems = rawViewed ? (JSON.parse(rawViewed) as Record<string, true>) : {};
    if (viewedItems[itemId]) return;
    viewedItems[itemId] = true;
    window.localStorage.setItem(VIEWED_ITEMS_STORAGE_KEY, JSON.stringify(viewedItems));
    await incrementViews(itemId);
  } catch {
    await incrementViews(itemId);
  }
};

const PortfolioClient: React.FC = () => {
  const { projects, activities, isLoading } = useContent();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // ── State ──────────────────────────────────────────────────────────────
  const [activeTab, setActiveTab] = useState<TabType>("home");
  const [viewingDetail, setViewingDetail] = useState<ContentItem | null>(null);
  const [selectedCertificate, setSelectedCertificate] = useState<Certificate | null>(null);
  const [hasAnimatedProjectsTab, setHasAnimatedProjectsTab] = useState(false);
  const [hasAnimatedActivityTab, setHasAnimatedActivityTab] = useState(false);
  const [projectSearchQuery, setProjectSearchQuery] = useState("");
  const [projectsPage, setProjectsPage] = useState(1);
  const [activitiesPage, setActivitiesPage] = useState(1);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const ITEMS_PER_PAGE = 5;
  const [projectViewMode, setProjectViewMode] = useState<ProjectViewMode>("card");
  const [portfolioSettings, setPortfolioSettings] = useState<PortfolioSettings | null>(null);
  const [isTabConfigLoading, setIsTabConfigLoading] = useState(true);

  const [hasEntranceAnimated, setHasEntranceAnimated] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [isEdgeToEdge, setIsEdgeToEdge] = useState(true);
  const [showEdgeHighlight, setShowEdgeHighlight] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);
  const [grindCards, setGrindCards] = useState<GrindCounterCard[]>(GRIND_COUNTER_CARDS);
  const [grindRatings, setGrindRatings] = useState<GrindStatRow[]>(GRIND_RATING_STATS);
  const [grindGithubStats, setGrindGithubStats] = useState<GrindStatRow[]>(GRIND_GITHUB_STATS);
  const [githubProfile, setGithubProfile] = useState<{
    handle: string;
    name?: string;
    avatarUrl?: string;
    profileUrl?: string;
  } | null>(null);

  const showResizeToggle = false;
  const isDetailView = !!viewingDetail || !!selectedCertificate;
  const effectivelyAnimated = isHydrated && hasEntranceAnimated;

  // ── Memos ──────────────────────────────────────────────────────────────

  const visibleTabs = useMemo<TabType[]>(() => {
    const order: TabType[] = ["home", "certificates", "experience", "projects", "activity", "grind", "skillset"];
    const visibility = portfolioSettings?.tabVisibility;
    if (!visibility) return order;
    const filtered = order.filter((tab) => tab === "home" || ((visibility as any)[tab] ?? true));
    return filtered.length > 0 ? filtered : ["home"];
  }, [portfolioSettings]);

  const experienceItems = useMemo<ExperienceItem[]>(() => {
    const source = portfolioSettings?.experiences || [];
    return [...source].sort((a, b) => Number(!!b.latest) - Number(!!a.latest));
  }, [portfolioSettings?.experiences]);

  const filteredProjects = useMemo(() => {
    const query = projectSearchQuery.trim().toLowerCase();
    if (!query) return projects;
    return projects.filter((item) => {
      const haystack = [item.title, stripHtmlTags(item.description), item.tags?.join(" ") || ""].join(" ").toLowerCase();
      return haystack.includes(query);
    });
  }, [projects, projectSearchQuery]);

  const paginatedProjects = useMemo(() => filteredProjects.slice(0, projectsPage * ITEMS_PER_PAGE), [filteredProjects, projectsPage]);
  const paginatedActivities = useMemo(() => activities.slice(0, activitiesPage * ITEMS_PER_PAGE), [activities, activitiesPage]);



  const currentCertificateIndex = selectedCertificate
    ? INITIAL_CERTIFICATES.findIndex((cert) => cert.id === selectedCertificate.id)
    : -1;
  const hasPrevCertificate = currentCertificateIndex > 0;
  const hasNextCertificate = currentCertificateIndex !== -1 && currentCertificateIndex < INITIAL_CERTIFICATES.length - 1;

  // ── Effects ────────────────────────────────────────────────────────────

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted || isTabConfigLoading || isLoading) return;
    try {
      const placeholder = document.getElementById("portfolio-ssr");
      if (placeholder?.parentNode) placeholder.parentNode.removeChild(placeholder);
    } catch { /* ignore */ }
  }, [mounted, isTabConfigLoading, isLoading]);

  useEffect(() => {
    setIsEdgeToEdge(true);
  }, []);

  useEffect(() => {
    if (!isEdgeToEdge) {
      setShowEdgeHighlight(false);
      return;
    }
    setShowEdgeHighlight(true);
    const timer = window.setTimeout(() => setShowEdgeHighlight(false), 1000);
    return () => window.clearTimeout(timer);
  }, [isEdgeToEdge]);

  useEffect(() => {
    setIsHydrated(true);
    const animatedStatus = sessionStorage.getItem("portfolio_entrance_animated");
    if (animatedStatus === "true") {
      setHasEntranceAnimated(true);
    } else {
      const timer = setTimeout(() => {
        sessionStorage.setItem("portfolio_entrance_animated", "true");
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const settings = await getPortfolioSettings();
        if (!alive) return;
        setPortfolioSettings(settings);
        setGrindCards(settings.grindCards);
        setGrindRatings(settings.grindRatings);
        setGrindGithubStats(settings.grindGithubStats);
      } catch { /* fallback handled in getPortfolioSettings */ }
      finally { if (alive) setIsTabConfigLoading(false); }
    })();
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!visibleTabs.includes(activeTab)) {
      setActiveTab(visibleTabs[0]);
      setViewingDetail(null);
      setSelectedCertificate(null);
    }
  }, [activeTab, visibleTabs]);

  useEffect(() => {
    const usernames = portfolioSettings?.grindUsernames;
    if (!usernames) return;

    const updateCard = (id: string, value: string, subtitle?: string) => {
      setGrindCards((prev) => prev.map((c) => c.id === id ? { ...c, value, subtitle: subtitle || c.subtitle } : c));
    };
    const updateRating = (id: string, value: string) => {
      setGrindRatings((prev) => prev.map((r) => r.id === id ? { ...r, value } : r));
    };
    const updateGithub = (id: string, value: string) => {
      setGrindGithubStats((prev) => prev.map((g) => g.id === id ? { ...g, value } : g));
    };

    const tasks: Promise<unknown>[] = [];

    if (usernames.codeforces.trim()) {
      const handle = usernames.codeforces.trim();
      tasks.push((async () => {
        try {
          const [info, status] = await Promise.all([
            fetchJson(`https://codeforces.com/api/user.info?handles=${encodeURIComponent(handle)}`),
            fetchJson(`https://codeforces.com/api/user.status?handle=${encodeURIComponent(handle)}&from=1&count=1000`),
          ]);
          const profile = info?.result?.[0] || {};
          const submissions = Array.isArray(status?.result) ? status.result : [];
          const solved = new Set(
            submissions.filter((s: { verdict?: string }) => s.verdict === "OK")
              .map((s: { problem?: { contestId?: number; index?: string } }) => `${s.problem?.contestId || "x"}-${s.problem?.index || "x"}`)
          ).size;
          updateCard("cf-solved", formatNumber(solved), "All-time solved");
          if (profile.maxRating) updateRating("cf-max", String(profile.maxRating));
        } catch { /* ignore */ }
      })());
    }

    if (usernames.github.trim()) {
      const handle = usernames.github.trim();
      tasks.push((async () => {
        try {
          const user = await fetchJson(`https://api.github.com/users/${encodeURIComponent(handle)}`);
          setGithubProfile({
            handle: user?.login || handle,
            name: user?.name || undefined,
            avatarUrl: user?.avatar_url || undefined,
            profileUrl: user?.html_url || `https://github.com/${encodeURIComponent(handle)}`,
          });
          updateGithub("gh-repos", formatNumber(user?.public_repos));
          const events = await fetchJson(`https://api.github.com/users/${encodeURIComponent(handle)}/events/public?per_page=100`);
          if (Array.isArray(events)) {
            updateGithub("gh-current", `${events.length} recent ${events.length === 1 ? "event" : "events"}`);
          }
          if (typeof user?.followers === "number") updateGithub("gh-contrib", formatNumber(user.followers));
        } catch { /* ignore */ }
      })());
    }

    Promise.allSettled(tasks).then(() => {
      setGrindCards((prev) => {
        const cfStr = prev.find((c) => c.id === "cf-solved")?.value || "";
        const cf = cfStr === "N/A" ? 0 : Number(cfStr.replace(/,/g, ""));
        const totalValue = cf > 0 ? formatNumber(cf) : "N/A";
        return prev.map((c) => c.id === "total-solved" ? { ...c, value: totalValue, subtitle: "Problems solved" } : c);
      });
    });
  }, [portfolioSettings?.grindUsernames]);

  // Deep linking
  useEffect(() => {
    const projectPrefix = "/projects/";
    const activityPrefix = "/activity/";
    let deepLinkSlug: string | null = null;
    let autoTab: TabType | null = null;

    if (pathname.startsWith(projectPrefix)) {
      autoTab = "projects";
      const rest = pathname.slice(projectPrefix.length);
      deepLinkSlug = rest.startsWith("share=") ? decodeURIComponent(rest.slice(6)) : (rest.split("/")[0] ? decodeURIComponent(rest.split("/")[0]) : null);
    } else if (pathname.startsWith(activityPrefix)) {
      autoTab = "activity";
      const rest = pathname.slice(activityPrefix.length);
      deepLinkSlug = rest.startsWith("share=") ? decodeURIComponent(rest.slice(6)) : (rest.split("/")[0] ? decodeURIComponent(rest.split("/")[0]) : null);
    }

    const deepLinkItemId = searchParams.get("share") || deepLinkSlug;
    const deepLinkView = searchParams.get("view")?.toLowerCase();

    if (!deepLinkItemId && !deepLinkView) {
      if (viewingDetail) setViewingDetail(null);
      return;
    }

    const allowedTabs: TabType[] = ["home", "certificates", "experience", "projects", "activity", "grind", "skillset"];
    const requestedTab: TabType = deepLinkView && allowedTabs.includes(deepLinkView as TabType) ? (deepLinkView as TabType) : (autoTab || "projects");

    if (!visibleTabs.includes(requestedTab)) return;

    queueMicrotask(() => setActiveTab((prev) => prev === requestedTab ? prev : requestedTab));

    if (!deepLinkItemId) return;

    const source = [...projects, ...activities];
    const matchedItem = source.find((item) => item.slug === deepLinkItemId || item.id === deepLinkItemId);
    if (!matchedItem) return;

    queueMicrotask(() => {
      setViewingDetail((prev) => prev?.id === matchedItem.id ? prev : matchedItem);
      incrementViewsIfUnique(matchedItem.id);
    });
  }, [projects, activities, pathname, searchParams, visibleTabs]);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;

    const updateSlideHeight = () => {
      if (el.clientHeight > 0) {
        el.style.setProperty("--home-slide-h", `${el.clientHeight}px`);
      }
    };

    updateSlideHeight();

    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", updateSlideHeight);
      return () => window.removeEventListener("resize", updateSlideHeight);
    }

    const observer = new ResizeObserver(updateSlideHeight);
    observer.observe(el);
    window.addEventListener("resize", updateSlideHeight);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateSlideHeight);
    };
  }, [activeTab, isEdgeToEdge, mounted]);

  // Tab animation tracking
  useEffect(() => {
    if (activeTab === "projects" && !hasAnimatedProjectsTab) setHasAnimatedProjectsTab(true);
    if (activeTab === "activity" && !hasAnimatedActivityTab) setHasAnimatedActivityTab(true);
  }, [activeTab, hasAnimatedProjectsTab, hasAnimatedActivityTab]);

  // ── Handlers ───────────────────────────────────────────────────────────

  const handleBack = () => {
    if (viewingDetail) {
      setViewingDetail(null);
      const isProjectSlug = pathname.startsWith("/projects/") && pathname !== "/projects";
      const isActivitySlug = pathname.startsWith("/activity/") && pathname !== "/activity";
      const hasShareInQuery = searchParams.has("share");
      if (isProjectSlug || isActivitySlug || hasShareInQuery) {
        const viewValue = searchParams.get("view") || activeTab;
        const baseUrl = activeTab === "activity" ? "/activity" : "/projects";
        window.history.replaceState(null, "", `${baseUrl}?view=${encodeURIComponent(viewValue)}`);
      }
      return;
    }
    if (selectedCertificate) setSelectedCertificate(null);
  };

  const handleTabChange = (tab: TabType) => {
    setActiveTab(tab);
    setViewingDetail(null);
    if (tab === "projects") setProjectsPage(1);
    if (tab === "activity") setActivitiesPage(1);
    const baseUrl = tab === "activity" ? "/activity" : (tab === "projects" ? "/projects" : "/");
    const query = tab !== "home" ? `?view=${tab}` : "";
    window.history.pushState(null, "", `${baseUrl}${query}`);
  };

  const handleOpenDetail = (item: ContentItem) => {
    const slug = item.slug || item.id;
    setViewingDetail(item);
    const baseUrl = activeTab === "activity" ? "/activity" : "/projects";
    window.history.pushState(null, "", `${baseUrl}/${slug}`);
    incrementViewsIfUnique(item.id);
    const mainContentArea = document.querySelector(".md\:overflow-y-auto");
    if (mainContentArea) mainContentArea.scrollTo({ top: 0, behavior: "instant" });
    else window.scrollTo({ top: 0, behavior: "instant" });
  };

  const handlePrevCertificate = () => {
    if (!hasPrevCertificate) return;
    setSelectedCertificate(INITIAL_CERTIFICATES[currentCertificateIndex - 1]);
    const el = document.querySelector(".md\:overflow-y-auto");
    if (el) (el as HTMLElement).scrollTo({ top: 0, behavior: "instant" });
    else window.scrollTo({ top: 0, behavior: "instant" });
  };

  const handleNextCertificate = () => {
    if (!hasNextCertificate) return;
    setSelectedCertificate(INITIAL_CERTIFICATES[currentCertificateIndex + 1]);
    const el = document.querySelector(".md\:overflow-y-auto");
    if (el) (el as HTMLElement).scrollTo({ top: 0, behavior: "instant" });
    else window.scrollTo({ top: 0, behavior: "instant" });
  };

  // ── Render ─────────────────────────────────────────────────────────────

  return (
    <LazyMotion features={domAnimation}>
      <motion.main
        layout
        variants={pageVariants}
        initial="initial"
        animate="animate"
        transition={{ layout: { duration: 0.22, ease: "linear" } }}
        className={`${activeTab === "home" ? "h-dvh overflow-hidden" : "min-h-screen"} md:h-screen bg-gray-100 dark:bg-gray-950 flex flex-col md:flex-row ${isEdgeToEdge ? "p-0" : "p-2 md:p-3 lg:p-4"} max-w-screen ${mounted ? 'transition-all duration-500 ease-[0.22,1,0.36,1]' : ''} md:overflow-hidden relative`}
        aria-label="Portfolio content"
      >
        {/* Background gradients */}
        <div className="fixed inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-[#FFDB14]/10 blur-[120px]" />
          <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-blue-500/10 blur-[120px] dark:bg-blue-600/5" />
        </div>

        <CustomContextMenu />

        {/* Edge highlight */}
        <AnimatePresence>
          {showEdgeHighlight && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.75, ease: "linear" }}
              className="pointer-events-none fixed inset-0 z-[120]"
              style={{
                backgroundImage: [
                  "linear-gradient(90deg, rgba(255,219,20,1), rgba(96,165,250,0.95), rgba(255,219,20,1))",
                  "linear-gradient(90deg, rgba(255,219,20,0.95), rgba(255,255,255,0.35), rgba(255,219,20,0.95))",
                  "linear-gradient(180deg, rgba(255,219,20,1), rgba(96,165,250,0.95), rgba(255,219,20,1))",
                  "linear-gradient(180deg, rgba(255,219,20,0.95), rgba(255,255,255,0.35), rgba(255,219,20,0.95))",
                ].join(", "),
                backgroundSize: "100% 2px, 100% 2px, 2px 100%, 2px 100%",
                backgroundPosition: "top left, bottom left, top left, top right",
                backgroundRepeat: "no-repeat",
                filter: "blur(0px) saturate(1.45)",
              }}
            />
          )}
        </AnimatePresence>

        {/* Profile sidebar */}
        <motion.div
          layout
          initial={!effectivelyAnimated && activeTab !== "home" ? { opacity: 0, x: -50 } : false}
          animate={{
            opacity: activeTab === "home" ? 0 : 1,
            x: activeTab === "home" ? -40 : 0,
            pointerEvents: activeTab === "home" ? "none" : "auto",
            height: activeTab === "home" ? "0px" : "auto",
            transitionEnd: { height: activeTab === "home" ? "0px" : "auto" },
          }}
          transition={{ duration: 0.22, ease: "linear", layout: { duration: 0.22, ease: "linear" } }}
          className={`w-full md:w-[380px] md:h-full flex flex-col md:overflow-y-hidden custom-scrollbar pr-0 md:pr-0 ${isDetailView || activeTab === "home" ? "hidden md:flex" : "flex"} flex-shrink-0 z-10`}
        >
          <ProfileInfo forceStatic={effectivelyAnimated || activeTab === "home"} isEdgeToEdge={isEdgeToEdge} />
        </motion.div>

        {/* Main content area */}
        <motion.div
          layout
          initial={!effectivelyAnimated && activeTab !== "home" ? { opacity: 0, x: 50 } : false}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.22, ease: "linear", layout: { duration: 0.22, ease: "linear" } }}
          className={`relative flex-1 ${activeTab === "home" ? "h-full min-h-0" : "h-auto"} md:h-full flex flex-col min-w-0 bg-white/70 dark:bg-gray-900/70 backdrop-blur-md ${isEdgeToEdge ? "rounded-none" : "rounded-xl md:rounded-l-none"} shadow-[0_12px_34px_rgba(15,23,42,0.07)] border border-gray-100 dark:border-gray-800 overflow-hidden ${mounted ? 'transition-all duration-500 ease-[0.23,1,0.32,1]' : ''} ${activeTab === "home" ? "md:-ml-[380px]" : "ml-0"}`}
        >
          <TabSwitcher
            activeTab={activeTab}
            onTabChange={handleTabChange}
            showBackButton={isDetailView}
            onBack={handleBack}
            visibleTabs={visibleTabs}
            isLoading={isTabConfigLoading}
            floating={activeTab === "home"}
            detailActions={
              selectedCertificate && activeTab === "certificates" ? (
                <>
                  <button type="button" onClick={handlePrevCertificate} disabled={!hasPrevCertificate}
                    className="h-9 px-3 rounded-md bg-white dark:bg-gray-800 shadow-[0_4px_14px_rgba(15,23,42,0.08)] text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors disabled:cursor-not-allowed disabled:text-gray-400 dark:disabled:text-gray-500 disabled:hover:bg-transparent">
                    {"<- Previous"}
                  </button>
                  <button type="button" onClick={handleNextCertificate} disabled={!hasNextCertificate}
                    className="h-9 px-3 rounded-md bg-white dark:bg-gray-800 shadow-[0_4px_14px_rgba(15,23,42,0.08)] text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors disabled:cursor-not-allowed disabled:text-gray-400 dark:disabled:text-gray-500 disabled:hover:bg-transparent">
                    {"Next ->"}
                  </button>
                </>
              ) : undefined
            }
            homeActions={
              activeTab === "home" ? (
                <>
                  <AnimatePresence mode="wait">
                    {showResizeToggle && (
                      <motion.button
                        key="resize-toggle"
                        whileHover={{ scale: 1.04, rotate: 0, transition: { duration: 0.08, ease: "linear" } }}
                        whileTap={{ scale: 0.95 }}
                        initial={{ opacity: 0, scale: 0.96, y: 0, filter: "blur(0px)" }}
                        animate={{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)", transition: { delay: 0.12, duration: 0.12, ease: "linear" } }}
                        exit={{ opacity: 0, scale: 0.2, y: -12, x: 16, filter: "blur(12px)", transition: { duration: 0.28, ease: "easeIn" } }}
                        onClick={() => setIsEdgeToEdge(!isEdgeToEdge)}
                        className="w-9 h-9 rounded-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-sm flex items-center justify-center text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                        title={isEdgeToEdge ? "Collapse Layout" : "Expand Layout"}
                      >
                        <AnimatePresence mode="wait">
                          <motion.div
                            key={isEdgeToEdge ? "minimize" : "maximize"}
                            initial={{ opacity: 0, scale: 0.9, rotate: 0 }}
                            animate={{ opacity: 1, scale: 1, rotate: 0 }}
                            exit={{ opacity: 0, scale: 0.9, rotate: 0 }}
                            transition={{ duration: 0.08, ease: "linear" }}
                          >
                            {isEdgeToEdge ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                          </motion.div>
                        </AnimatePresence>
                      </motion.button>
                    )}
                  </AnimatePresence>
                  <ThemeToggle className="w-9 h-9 rounded-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-sm flex items-center justify-center" />
                </>
              ) : undefined
            }
          />
          <div
            ref={scrollContainerRef}
            className={`flex-1 ${activeTab === "home" ? "min-h-0 overflow-y-auto" : "h-auto"} md:min-h-0 md:overflow-y-auto custom-scrollbar relative overscroll-none`}
          >

            {/* Detail / Tab content */}
            <AnimatePresence mode="wait" initial={false}>
              {viewingDetail ? (
                <motion.div key="detail" variants={pageVariants} initial="initial" animate="animate" exit="exit" className="w-full">
                  <DetailView item={viewingDetail} activeTab={activeTab} />
                </motion.div>
              ) : selectedCertificate ? (
                <motion.div key="certificate-detail" variants={pageVariants} initial="initial" animate="animate" exit="exit" className="w-full">
                  <CertificateDetailView
                    imageUrl={selectedCertificate.imageUrl}
                    duration={selectedCertificate.duration}
                    topics={selectedCertificate.topics}
                    issuer={selectedCertificate.issuer}
                    onlineUrl={selectedCertificate.onlineUrl}
                  />
                </motion.div>
              ) : (
                <motion.div
                  key={activeTab}
                  variants={pageVariants}
                  initial={activeTab === "home" ? "animate" : (effectivelyAnimated ? "animate" : "initial")}
                  animate="animate"
                  exit="exit"
                  className={`${isEdgeToEdge && activeTab === "home" ? "p-0" : "p-4 md:p-6"} w-full`}
                >
                  {activeTab === "home" && <HomeTab effectivelyAnimated={effectivelyAnimated} mounted={mounted} />}
                  {activeTab === "experience" && <ExperienceTab experiences={experienceItems} />}
                  {activeTab === "certificates" && <CertificatesTab onSelectCertificate={setSelectedCertificate} />}
                  {(activeTab === "projects" || activeTab === "activity") && (
                    <ProjectsTab
                      activeTab={activeTab as "projects" | "activity"}
                      isLoading={isLoading}
                      isHydrated={isHydrated}
                      filteredProjects={filteredProjects}
                      activities={activities}
                      paginatedProjects={paginatedProjects}
                      paginatedActivities={paginatedActivities}
                      projectSearchQuery={projectSearchQuery}
                      setProjectSearchQuery={setProjectSearchQuery}
                      projectViewMode={projectViewMode}
                      setProjectViewMode={setProjectViewMode}
                      hasAnimatedProjectsTab={hasAnimatedProjectsTab}
                      hasAnimatedActivityTab={hasAnimatedActivityTab}
                      onOpenDetail={handleOpenDetail}
                      onLoadMoreProjects={() => setProjectsPage((p) => p + 1)}
                      onLoadMoreActivities={() => setActivitiesPage((p) => p + 1)}
                      hasMoreProjects={paginatedProjects.length < filteredProjects.length}
                      hasMoreActivities={paginatedActivities.length < activities.length}
                    />
                  )}
                  {activeTab === "grind" && (
                    <GrindTab
                      grindCards={grindCards}
                      grindRatings={grindRatings}
                      grindGithubStats={grindGithubStats}
                      githubProfile={
                        githubProfile ?? {
                          handle: portfolioSettings?.grindUsernames?.github?.trim() || "idcnys",
                        }
                      }
                    />
                  )}
                  {activeTab === "skillset" && <SkillsetTab skillsetGroups={portfolioSettings?.skillsetGroups || SKILLSET_GROUPS} />}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>

        {/* Styles */}
        <style jsx>{`
          .custom-scrollbar::-webkit-scrollbar { width: 4px; }
          .custom-scrollbar::-webkit-scrollbar-thumb { background: #e2e8f0; border-radius: 10px; }
          .dark .custom-scrollbar::-webkit-scrollbar-thumb { background: #1e293b; }
          .shimmer {
            background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
            background-size: 200% 100%;
            animation: shimmer 1.5s infinite;
          }
          @keyframes shimmer { 0% { background-position: -200% 0; } 100% { background-position: 200% 0; } }
          .dark .shimmer {
            background: linear-gradient(90deg, #374151 25%, #4b5563 50%, #374151 75%);
            background-size: 200% 100%;
          }
        `}</style>

        {/* Desktop footer spacer */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 0.6, y: 0 }}
          transition={{ delay: 1, duration: 0.5 }}
          className="fixed bottom-1 left-4 hidden md:block z-30"
        />

        {/* Mobile footer */}
        {activeTab !== "home" && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1, duration: 0.5 }}
            className="block md:hidden w-full bg-white dark:bg-gray-900 border-t border-gray-100 dark:border-gray-800 py-3"
          >
            <p className="text-center text-xs text-gray-600 dark:text-gray-400 font-medium">
              <span className="text-red-500 mr-1">©</span>
              Bitto Saha
            </p>
          </motion.div>
        )}
      </motion.main>
    </LazyMotion>
  );
};

export default PortfolioClient;
