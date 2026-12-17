"use client";

import React from "react";
import { motion } from "framer-motion";
import { Activity, ExternalLink, FolderGit2, GitBranch, Users } from "lucide-react";
import { GrindCounterCard, GrindStatRow } from "../../../lib/types";
import { COUNTER_TONE_CLASSES } from "../../../lib/data/portfolio-data";
import { containerVariants, cardVariants } from "../../../lib/animations/variants";
import DynamicIcon from "../DynamicIcon";
import { GithubIcon } from "../icons/SocialIcons";

interface GithubProfileMeta {
  handle: string;
  name?: string;
  avatarUrl?: string;
  profileUrl?: string;
}

interface GrindTabProps {
  grindCards: GrindCounterCard[];
  grindRatings: GrindStatRow[];
  grindGithubStats: GrindStatRow[];
  githubProfile?: GithubProfileMeta;
}

const getGithubStatMeta = (item: GrindStatRow) => {
  const key = `${item.id} ${item.label}`.toLowerCase();
  if (key.includes("contrib") || key.includes("follower")) {
    return {
      Icon: Users,
      badgeClass: "bg-blue-500/10 text-blue-600 dark:bg-blue-400/10 dark:text-blue-400",
    };
  }
  if (key.includes("current") || key.includes("activity") || key.includes("event")) {
    return {
      Icon: Activity,
      badgeClass: "bg-emerald-500/10 text-emerald-600 dark:bg-emerald-400/10 dark:text-emerald-400",
    };
  }
  if (key.includes("repo")) {
    return {
      Icon: FolderGit2,
      badgeClass: "bg-amber-500/10 text-amber-600 dark:bg-amber-400/10 dark:text-[#FFDB14]",
    };
  }
  return {
    Icon: GitBranch,
    badgeClass: "bg-gray-500/10 text-gray-600 dark:bg-gray-400/10 dark:text-gray-300",
  };
};

const GrindTab: React.FC<GrindTabProps> = ({
  grindCards,
  grindRatings,
  grindGithubStats,
  githubProfile,
}) => {
  const handle = githubProfile?.handle?.trim() || "idcnys";
  const avatarUrl =
    githubProfile?.avatarUrl || `https://github.com/${encodeURIComponent(handle)}.png`;
  const profileUrl =
    githubProfile?.profileUrl || `https://github.com/${encodeURIComponent(handle)}`;
  return (
    <motion.div variants={containerVariants} initial="hidden" animate="show" className="space-y-5">
      <motion.div variants={cardVariants} className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100">
          Grind Dashboard
        </h2>
        <span className="text-xs font-bold text-gray-500 dark:text-gray-300 tracking-wider">
          Competitive Snapshot
        </span>
      </motion.div>

      <motion.div variants={containerVariants} className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {grindCards.map((card) => (
          <motion.div key={card.id} variants={cardVariants}>
            <div
              className={`relative overflow-hidden rounded-xl p-4 min-h-[116px] text-white shadow-md bg-gradient-to-br ${COUNTER_TONE_CLASSES[card.tone]}`}
            >
              <div className="absolute left-3 top-3 opacity-25">
                <DynamicIcon name={card.icon} className="w-10 h-10" />
              </div>
              <div className="relative z-10 pl-12">
                <p className="text-xs tracking-wide font-semibold text-white/80">
                  {card.title}
                </p>
                <p className="text-3xl font-black leading-tight mt-1">{card.value}</p>
                <p className="text-xs text-white/80 mt-1">{card.subtitle}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </motion.div>

      <motion.div variants={containerVariants} className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <motion.div
          variants={cardVariants}
          className="rounded-xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-[0_6px_20px_rgba(15,23,42,0.05)]"
        >
          <h3 className="text-sm font-bold tracking-wide text-gray-500 dark:text-gray-400 mb-4">
            Max Ratings
          </h3>
          <div className="space-y-3">
            {grindRatings.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-lg bg-gray-50 dark:bg-gray-800/70 border border-gray-100 dark:border-gray-700 px-3 py-2"
              >
                <span className="text-sm text-gray-600 dark:text-gray-300">{item.label}</span>
                <span className="text-sm font-bold text-gray-900 dark:text-gray-100">{item.value}</span>
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div
          variants={cardVariants}
          className="rounded-xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-[0_6px_20px_rgba(15,23,42,0.05)] flex flex-col justify-between gap-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-gray-100 dark:bg-gray-800 flex items-center justify-center text-gray-700 dark:text-gray-200">
                <GithubIcon className="w-4 h-4" />
              </span>
              <h3 className="text-sm font-bold tracking-wider text-gray-600 dark:text-gray-300">
                GitHub Contributions
              </h3>
            </div>

            <a
              href={profileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-2 rounded-full border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/80 pl-1 pr-2.5 py-1 hover:border-gray-300 dark:hover:border-gray-600 transition-colors"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={avatarUrl}
                alt={`${handle} GitHub avatar`}
                className="w-6 h-6 rounded-full object-cover ring-1 ring-gray-200 dark:ring-gray-700"
              />
              <span className="text-xs font-semibold text-gray-700 dark:text-gray-200">
                @{handle}
              </span>
              <ExternalLink className="w-3 h-3 text-gray-400 group-hover:text-gray-600 dark:group-hover:text-gray-200 transition-colors" />
            </a>
          </div>

          <div
            className={`grid grid-cols-1 ${
              grindGithubStats.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"
            } gap-3`}
          >
            {grindGithubStats.map((item) => {
              const { Icon, badgeClass } = getGithubStatMeta(item);
              return (
                <div
                  key={item.id}
                  className="rounded-lg border border-gray-100 dark:border-gray-700/80 bg-gray-50/80 dark:bg-gray-800/60 px-3.5 py-3 flex flex-col justify-between gap-2"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 ${badgeClass}`}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <p className="text-xs font-medium text-gray-500 dark:text-gray-400 leading-tight">
                      {item.label}
                    </p>
                  </div>
                  <p className="text-lg font-black text-gray-900 dark:text-gray-100">
                    {item.value}
                  </p>
                </div>
              );
            })}
          </div>
        </motion.div>
      </motion.div>

      <motion.div
        variants={cardVariants}
        className="rounded-xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-[0_6px_20px_rgba(15,23,42,0.05)] space-y-5"
      >
        <div className="flex items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="https://github.com/user-attachments/assets/c324daea-67f5-471b-8715-b671ca452b51"
            alt="Fire icon"
            className="w-5 h-5 object-contain"
            loading="lazy"
          />
          <h3 className="text-sm font-bold tracking-wide text-gray-700 dark:text-gray-200">
            Here&apos;s What I have done so far on GitHub
          </h3>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
          <a
            href="https://git.io/streak-stats"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center rounded-lg border border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-950/60 p-3 overflow-hidden"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="https://streak-stats.demolab.com?user=idcnys&hide_border=true&date_format=M%20j%5B%2C%20Y%5D"
              alt="GitHub Streak"
              className="max-w-full max-h-[180px] h-auto object-contain"
              loading="lazy"
            />
          </a>
          <div className="flex items-center justify-center rounded-lg border border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-950/60 p-3 overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="https://github-readme-stats-eight-theta.vercel.app/api?username=idcnys&cache_seconds=7200&layout=compact&theme=github_dark&border_radius=10"
              alt="idcnys's GitHub Stats"
              className="max-w-full max-h-[180px] h-auto object-contain"
              loading="lazy"
            />
          </div>
          <div className="flex items-center justify-center rounded-lg border border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-950/60 p-3 overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="https://github-readme-stats.shion.dev/api/top-langs/?username=idcnys&theme=default&hide_border=false&include_all_commits=false&count_private=false&layout=compact"
              alt="idcnys's Top Languages"
              className="max-w-full max-h-[180px] h-auto object-contain"
              loading="lazy"
            />
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default GrindTab;
