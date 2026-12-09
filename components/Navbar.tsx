'use client';

import React, { useEffect, useRef } from 'react';
import { Sparkles, Flame, Bookmark, Search, Zap, BookOpen, CheckCircle2, X } from 'lucide-react';
import { UserStats } from '@/lib/types';
import { DAILY_GOAL_TARGET } from '@/lib/storage';

interface NavbarProps {
  stats: UserStats;
  stashedCount: number;
  onOpenStash: () => void;
  onOpenStats: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  activeView: 'feed' | 'quick-flip' | 'archive';
  onViewChange: (view: 'feed' | 'quick-flip' | 'archive') => void;
}

export function Navbar({
  stats,
  stashedCount,
  onOpenStash,
  onOpenStats,
  searchQuery,
  onSearchChange,
  activeView,
  onViewChange,
}: NavbarProps) {
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Keyboard shortcut '/' to focus search when not already typing in an input
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      if (e.key === '/' && !isTyping) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const goalProgress = Math.min(100, Math.round((stats.ideasReadToday / DAILY_GOAL_TARGET) * 100));
  const goalComplete = stats.ideasReadToday >= DAILY_GOAL_TARGET;
  const remainingForGoal = Math.max(0, DAILY_GOAL_TARGET - stats.ideasReadToday);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-white/10 bg-[#090910]/85 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-3">
          {/* Logo & Brand */}
          <button
            onClick={() => onViewChange('feed')}
            className="flex items-center gap-2.5 group text-left focus:outline-none shrink-0"
          >
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-violet-500/25 group-hover:scale-105 group-hover:shadow-violet-500/40 transition-all">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="font-black text-xl tracking-tight bg-gradient-to-r from-white via-violet-100 to-cyan-200 bg-clip-text text-transparent block leading-none">
                WikiStash
              </span>
              <p className="text-[11px] text-slate-400 hidden sm:block mt-1">
                Bite-sized daily brain fuel
              </p>
            </div>
          </button>

          {/* Desktop Search Bar */}
          <div className="flex-1 max-w-md mx-2 hidden md:block">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Search weird facts, history, science... (/)"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                className="w-full bg-[#131424] text-sm text-slate-100 placeholder-slate-500 rounded-full pl-10 pr-9 py-2 border border-white/10 focus:outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-500/25 transition-all"
              />
              {searchQuery && (
                <button
                  onClick={() => onSearchChange('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-0.5"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Habit Stats & Stash */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* Daily Streak */}
            <button
              onClick={onOpenStats}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-bold border active:scale-95 transition-all ${
                stats.streak > 0
                  ? 'bg-amber-500/15 text-amber-300 border-amber-400/35 hover:bg-amber-500/25'
                  : 'bg-[#131424] text-slate-400 border-white/10 hover:text-white'
              }`}
              title={`Daily Streak: ${stats.streak} day(s) — click for stats & badges`}
            >
              <Flame
                className={`w-3.5 h-3.5 ${
                  stats.streak > 0 ? 'text-amber-400 fill-amber-400' : 'text-slate-500'
                }`}
              />
              <span>{stats.streak}d</span>
            </button>

            {/* Daily Goal Pill */}
            <button
              onClick={onOpenStats}
              className={`hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full text-xs border active:scale-95 transition-all ${
                goalComplete
                  ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300 hover:bg-emerald-500/25'
                  : 'bg-[#131424] border-white/10 text-slate-300 hover:border-white/20'
              }`}
              title={`Daily Goal: ${stats.ideasReadToday}/${DAILY_GOAL_TARGET} ideas today — click for stats & badges`}
            >
              <div className="w-12 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    goalComplete
                      ? 'bg-gradient-to-r from-emerald-400 to-lime-400'
                      : 'bg-gradient-to-r from-violet-400 to-cyan-400'
                  }`}
                  style={{ width: `${goalProgress}%` }}
                />
              </div>
              <span className="font-mono text-[11px] font-semibold">
                {stats.ideasReadToday}/{DAILY_GOAL_TARGET}
              </span>
            </button>

            {/* Stash Drawer Button */}
            <button
              onClick={onOpenStash}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-[#17182c] hover:bg-[#1f213b] text-slate-100 border border-white/15 hover:border-violet-400/40 active:scale-95 transition-all"
            >
              <Bookmark className="w-3.5 h-3.5 text-cyan-300 fill-cyan-300/25" />
              <span className="hidden sm:inline">Stash</span>
              <span className="px-1.5 py-0.5 rounded-full bg-violet-500/25 text-violet-200 font-mono text-[11px] border border-violet-400/30 leading-none">
                {stashedCount}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile Search Bar */}
        <div className="pb-3 md:hidden">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search weird facts, history, science..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full bg-[#131424] text-sm text-slate-100 placeholder-slate-500 rounded-full pl-10 pr-9 py-1.5 border border-white/10 focus:outline-none focus:border-violet-400"
            />
            {searchQuery && (
              <button
                onClick={() => onSearchChange('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-0.5"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* View Mode Switcher Sub-Navbar */}
        <div className="flex items-center justify-between py-2 border-t border-white/5 overflow-x-auto no-scrollbar gap-3">
          <div className="flex items-center gap-1.5 text-xs">
            <button
              onClick={() => onViewChange('feed')}
              className={`px-3.5 py-1.5 rounded-full font-semibold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                activeView === 'feed'
                  ? 'bg-gradient-to-r from-violet-400 to-cyan-400 text-slate-950 font-bold shadow-md shadow-violet-500/20'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Daily Feed</span>
            </button>
            <button
              onClick={() => onViewChange('quick-flip')}
              className={`px-3.5 py-1.5 rounded-full font-semibold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                activeView === 'quick-flip'
                  ? 'bg-gradient-to-r from-violet-400 to-cyan-400 text-slate-950 font-bold shadow-md shadow-violet-500/20'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Quick-Flip</span>
            </button>
            <button
              onClick={() => onViewChange('archive')}
              className={`px-3.5 py-1.5 rounded-full font-semibold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                activeView === 'archive'
                  ? 'bg-gradient-to-r from-violet-400 to-cyan-400 text-slate-950 font-bold shadow-md shadow-violet-500/20'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Archive</span>
            </button>
          </div>

          <div className="text-[11px] hidden sm:flex items-center gap-1.5 shrink-0">
            {goalComplete ? (
              <span className="text-emerald-300 font-semibold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Daily goal crushed!
              </span>
            ) : (
              <span className="text-slate-400">
                <span className="text-cyan-300 font-semibold">{remainingForGoal}</span> more{' '}
                {remainingForGoal === 1 ? 'idea' : 'ideas'} for today&apos;s goal
              </span>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
