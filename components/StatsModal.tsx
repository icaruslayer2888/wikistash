'use client';

import React, { useEffect } from 'react';
import { X, Flame, Trophy, Sparkles, Brain, Bookmark, CheckCircle2, Lock } from 'lucide-react';
import { UserStats } from '@/lib/types';
import { DAILY_GOAL_TARGET } from '@/lib/storage';

interface StatsModalProps {
  isOpen: boolean;
  onClose: () => void;
  stats: UserStats;
  stashedCount: number;
}

export function StatsModal({ isOpen, onClose, stats, stashedCount }: StatsModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const bestStreak = Math.max(stats.longestStreak ?? 0, stats.streak);
  const goalProgress = Math.min(100, Math.round((stats.ideasReadToday / DAILY_GOAL_TARGET) * 100));
  const goalComplete = stats.ideasReadToday >= DAILY_GOAL_TARGET;

  const badges = [
    {
      title: 'First Spark',
      desc: 'Read your 1st idea card',
      unlocked: stats.totalIdeasRead >= 1,
      emoji: '⚡',
    },
    {
      title: 'Daily Crusher',
      desc: `Hit ${DAILY_GOAL_TARGET} ideas in one day`,
      unlocked: goalComplete,
      emoji: '🎯',
    },
    {
      title: '3-Day Flame',
      desc: 'Keep a 3-day learning streak',
      unlocked: bestStreak >= 3,
      emoji: '🔥',
    },
    {
      title: 'Week Legend',
      desc: 'Reach a 7-day streak',
      unlocked: bestStreak >= 7,
      emoji: '👑',
    },
    {
      title: 'Quiz Whiz',
      desc: 'Solve 5 article quizzes',
      unlocked: stats.quizzesSolved >= 5,
      emoji: '🧠',
    },
    {
      title: 'Collector',
      desc: 'Stash 10 favorite ideas',
      unlocked: stashedCount >= 10,
      emoji: '💎',
    },
  ];

  const unlockedCount = badges.filter((b) => b.unlocked).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="relative w-full max-w-lg rounded-3xl bg-[#0e0f1c] border border-white/15 shadow-2xl p-6 sm:p-7 z-10 text-slate-100">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          aria-label="Close stats"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-lg shadow-amber-500/20">
            <Flame className="w-6 h-6 text-slate-950 fill-slate-950" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-white">Your Brain Stats</h2>
            <p className="text-xs text-slate-400">
              Daily habit progress &amp; unlocked milestones
            </p>
          </div>
        </div>

        {/* Daily Goal Bar */}
        <div className="p-4 rounded-2xl bg-[#15172a] border border-white/10 mb-5">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="font-bold text-slate-200 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
              Today&apos;s Goal
            </span>
            <span className={`font-mono font-bold ${goalComplete ? 'text-emerald-300' : 'text-cyan-300'}`}>
              {stats.ideasReadToday} / {DAILY_GOAL_TARGET} ideas
            </span>
          </div>
          <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                goalComplete
                  ? 'bg-gradient-to-r from-emerald-400 to-lime-400'
                  : 'bg-gradient-to-r from-violet-400 to-cyan-400'
              }`}
              style={{ width: `${goalProgress}%` }}
            />
          </div>
        </div>

        {/* Stat Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-6">
          <div className="p-3 rounded-2xl bg-[#141526] border border-white/10 text-center">
            <Flame className="w-4 h-4 text-amber-400 mx-auto mb-1" />
            <div className="text-lg font-extrabold text-white">{stats.streak}d</div>
            <div className="text-[11px] text-slate-400">Streak</div>
          </div>

          <div className="p-3 rounded-2xl bg-[#141526] border border-white/10 text-center">
            <Trophy className="w-4 h-4 text-yellow-300 mx-auto mb-1" />
            <div className="text-lg font-extrabold text-white">{bestStreak}d</div>
            <div className="text-[11px] text-slate-400">Best Streak</div>
          </div>

          <div className="p-3 rounded-2xl bg-[#141526] border border-white/10 text-center">
            <Brain className="w-4 h-4 text-violet-300 mx-auto mb-1" />
            <div className="text-lg font-extrabold text-white">{stats.totalIdeasRead}</div>
            <div className="text-[11px] text-slate-400">Ideas Read</div>
          </div>

          <div className="p-3 rounded-2xl bg-[#141526] border border-white/10 text-center">
            <Bookmark className="w-4 h-4 text-cyan-300 mx-auto mb-1" />
            <div className="text-lg font-extrabold text-white">{stats.quizzesSolved}</div>
            <div className="text-[11px] text-slate-400">Quizzes</div>
          </div>
        </div>

        {/* Milestones */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
              Milestones
            </h3>
            <span className="text-xs font-mono text-violet-300">
              {unlockedCount} / {badges.length} unlocked
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {badges.map((badge) => (
              <div
                key={badge.title}
                className={`p-3 rounded-2xl border flex items-center gap-3 transition-all ${
                  badge.unlocked
                    ? 'bg-gradient-to-r from-violet-500/10 to-cyan-500/10 border-violet-400/35'
                    : 'bg-[#111220] border-white/5 opacity-55'
                }`}
              >
                <div className="text-xl shrink-0">{badge.emoji}</div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-white flex items-center gap-1">
                    <span className="truncate">{badge.title}</span>
                    {badge.unlocked ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    ) : (
                      <Lock className="w-3 h-3 text-slate-500 shrink-0" />
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400 truncate">{badge.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
