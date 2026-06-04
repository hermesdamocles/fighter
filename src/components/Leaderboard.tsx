'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Trophy, Globe, Calendar, Clock } from 'lucide-react';

export interface CountryStat {
  country_code: string;
  country_name: string;
  clicks_all_time: number;
  clicks_daily: number;
  clicks_weekly: number;
}

interface LeaderboardProps {
  stats: CountryStat[];
  userCountryCode?: string;
}

type TabType = 'all_time' | 'weekly' | 'daily';

const getFlagEmoji = (countryCode: string) => {
  if (!countryCode || countryCode === 'UN') return '🏳️';
  const codePoints = countryCode
    .toUpperCase()
    .split('')
    .map((char) => 127397 + char.charCodeAt(0));
  try {
    return String.fromCodePoint(...codePoints);
  } catch (e) {
    return '🏳️';
  }
};

export default function Leaderboard({ stats, userCountryCode = '' }: LeaderboardProps) {
  const [activeTab, setActiveTab] = useState<TabType>('all_time');
  const [searchQuery, setSearchQuery] = useState('');

  const getScore = (item: CountryStat) => {
    if (activeTab === 'daily') return item.clicks_daily;
    if (activeTab === 'weekly') return item.clicks_weekly;
    return item.clicks_all_time;
  };

  const processedStats = stats
    .map((item) => ({
      ...item,
      activeScore: getScore(item),
    }))
    .sort((a, b) => {
      if (b.activeScore !== a.activeScore) {
        return b.activeScore - a.activeScore;
      }
      return a.country_name.localeCompare(b.country_name);
    });

  const filteredStats = processedStats.filter((item) =>
    item.country_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.country_code.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalGlobalClicks = stats.reduce((sum, item) => sum + getScore(item), 0);

  const getRankStyle = (index: number) => {
    switch (index) {
      case 0:
        return 'bg-[#E07A5F] text-[#F4EED8] dark:bg-[#00FF66] dark:text-[#070908] border-[#2D2219] dark:border-[#00FF66]';
      case 1:
        return 'bg-amber-100 text-[#2D2219] dark:bg-[#00D4FF]/20 dark:text-[#00D4FF] border-[#2D2219] dark:border-[#00D4FF]';
      case 2:
        return 'bg-amber-50 text-[#2D2219] dark:bg-yellow-950/20 dark:text-yellow-400 border-[#2D2219] dark:border-yellow-500/50';
      default:
        return 'bg-transparent text-slate-600 dark:text-slate-400 border-[#2D2219] dark:border-slate-800';
    }
  };

  const getPodiumEmoji = (index: number) => {
    switch (index) {
      case 0: return '🥇';
      case 1: return '🥈';
      case 2: return '🥉';
      default: return null;
    }
  };

  return (
    <div className="w-full bg-[#FAF7EE] dark:bg-[#070908] rounded-xl border-4 border-[#2D2219] dark:border-[#00FF66] retro-box-shadow overflow-hidden flex flex-col h-[450px] font-retro">
      {/* Header Info */}
      <div className="p-4 pb-2.5 flex items-center justify-between border-b-4 border-[#2D2219] dark:border-[#00FF66]">
        <div>
          <h2 className="text-xl font-bold text-[#2D2219] dark:text-[#00FF66] flex items-center gap-2 retro-glow">
            <Trophy className="w-5 h-5 text-[#E07A5F] dark:text-[#00FF66]" />
            LEADERBOARD
          </h2>
          <p className="text-xs text-[#2D2219]/60 dark:text-[#00FF66]/60 font-bold uppercase">
            Global contributions
          </p>
        </div>
        <div className="text-right">
          <span className="text-xs font-bold text-[#2D2219]/60 dark:text-[#00FF66]/60 block uppercase">
            TOTAL POPS
          </span>
          <span className="text-lg font-black text-[#E07A5F] dark:text-[#00FF66] retro-glow">
            {new Intl.NumberFormat().format(totalGlobalClicks)}
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="px-4 pt-2 grid grid-cols-3 gap-2 bg-[#FAF7EE] dark:bg-[#070908] py-2 border-b-2 border-[#2D2219] dark:border-[#00FF66]">
        <button
          onClick={() => setActiveTab('all_time')}
          className={`flex items-center justify-center gap-1 py-1.5 text-sm font-bold border-2 border-[#2D2219] dark:border-[#00FF66] rounded-md transition-all active:scale-95 ${
            activeTab === 'all_time'
              ? 'bg-[#2D2219] text-[#F4EED8] dark:bg-[#00FF66] dark:text-[#070908]'
              : 'text-[#2D2219] dark:text-[#00FF66] hover:bg-[#2D2219]/5 dark:hover:bg-[#00FF66]/10'
          }`}
        >
          <Globe className="w-3.5 h-3.5" />
          ALL-TIME
        </button>
        <button
          onClick={() => setActiveTab('weekly')}
          className={`flex items-center justify-center gap-1 py-1.5 text-sm font-bold border-2 border-[#2D2219] dark:border-[#00FF66] rounded-md transition-all active:scale-95 ${
            activeTab === 'weekly'
              ? 'bg-[#2D2219] text-[#F4EED8] dark:bg-[#00FF66] dark:text-[#070908]'
              : 'text-[#2D2219] dark:text-[#00FF66] hover:bg-[#2D2219]/5 dark:hover:bg-[#00FF66]/10'
          }`}
        >
          <Calendar className="w-3.5 h-3.5" />
          WEEKLY
        </button>
        <button
          onClick={() => setActiveTab('daily')}
          className={`flex items-center justify-center gap-1 py-1.5 text-sm font-bold border-2 border-[#2D2219] dark:border-[#00FF66] rounded-md transition-all active:scale-95 ${
            activeTab === 'daily'
              ? 'bg-[#2D2219] text-[#F4EED8] dark:bg-[#00FF66] dark:text-[#070908]'
              : 'text-[#2D2219] dark:text-[#00FF66] hover:bg-[#2D2219]/5 dark:hover:bg-[#00FF66]/10'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          DAILY
        </button>
      </div>

      {/* Search Input */}
      <div className="p-2.5 px-4 border-b-2 border-[#2D2219] dark:border-[#00FF66] flex items-center relative">
        <Search className="w-4 h-4 text-[#2D2219]/70 dark:text-[#00FF66]/70 absolute left-7 pointer-events-none" />
        <input
          type="text"
          placeholder="SEARCH REGION..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full bg-[#FAF7EE] dark:bg-[#070908] text-[#2D2219] dark:text-[#00FF66] pl-9 pr-3 py-1.5 text-sm rounded-lg border-2 border-[#2D2219] dark:border-[#00FF66] outline-none focus:bg-white dark:focus:bg-black/30 placeholder:text-[#2D2219]/40 dark:placeholder:text-[#00FF66]/30 uppercase"
        />
      </div>

      {/* Leaderboard Scroll List */}
      <div className="flex-1 overflow-y-auto divide-y-2 divide-[#2D2219]/10 dark:divide-[#00FF66]/10 px-4">
        <AnimatePresence mode="popLayout">
          {filteredStats.length > 0 ? (
            filteredStats.map((item, index) => {
              const isUserCountry = userCountryCode && item.country_code.toUpperCase() === userCountryCode.toUpperCase();
              const rank = processedStats.findIndex(p => p.country_code === item.country_code);

              return (
                <motion.div
                  key={item.country_code}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.15 }}
                  className={`flex items-center justify-between py-2 transition-colors ${
                    isUserCountry
                      ? 'border-2 border-dashed border-[#E07A5F] dark:border-[#00FF66] px-2 -mx-2 rounded-lg my-1 bg-[#E07A5F]/5 dark:bg-[#00FF66]/5'
                      : ''
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {/* Rank Badge */}
                    <span
                      className={`w-6 h-6 text-xs font-black flex items-center justify-center rounded border-2 ${getRankStyle(
                        rank
                      )}`}
                    >
                      {rank + 1}
                    </span>

                    {/* Flag & Name */}
                    <span className="text-xl leading-none select-none">
                      {getFlagEmoji(item.country_code)}
                    </span>
                    <span
                      className={`text-base tracking-wider uppercase ${
                        isUserCountry
                          ? 'font-bold text-[#E07A5F] dark:text-[#00FF66]'
                          : 'font-medium text-[#2D2219] dark:text-[#00FF66]'
                      }`}
                    >
                      {item.country_name}
                      {isUserCountry && (
                        <span className="text-[10px] ml-1.5 font-bold uppercase bg-[#E07A5F] text-[#FAF7EE] dark:bg-[#00FF66] dark:text-[#070908] px-1 py-0.5 rounded">
                          YOU
                        </span>
                      )}
                    </span>
                  </div>

                  {/* Clicks */}
                  <span className="text-base font-black text-[#2D2219] dark:text-[#00FF66] retro-glow">
                    {new Intl.NumberFormat().format(item.activeScore)}
                  </span>
                </motion.div>
              );
            })
          ) : (
            <div className="flex flex-col items-center justify-center py-16 text-[#2D2219]/60 dark:text-[#00FF66]/60">
              <Globe className="w-10 h-10 mb-2 stroke-[1.5]" />
              <p className="text-sm font-bold">NO REGION FOUND</p>
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
