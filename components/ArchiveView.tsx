'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Calendar, Search, Clock, ExternalLink, ChevronRight, BookOpen, X } from 'lucide-react';
import { ArticleCategory } from '@/lib/types';
import { CATEGORIES, getCategoryTheme } from '@/lib/category-styles';

interface ArchiveIndexEntry {
  wikipedia_page_id: number;
  published_date: string;
  article_title: string;
  category: ArticleCategory;
  read_time_minutes: number;
  hook: string;
  thumbnail_url?: string | null;
  idea_cards_count?: number;
}

interface ArchiveViewProps {
  latestArticleIds: Set<number>;
  onSelectArticle: (pageId: number) => void;
}

export function ArchiveView({ latestArticleIds, onSelectArticle }: ArchiveViewProps) {
  const [archive, setArchive] = useState<ArchiveIndexEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  useEffect(() => {
    async function loadArchive() {
      try {
        const res = await fetch('/data/archive-index.json');
        if (res.ok) {
          const data = await res.json();
          setArchive(data);
        }
      } catch (err) {
        console.error('Failed to load archive index:', err);
      } finally {
        setLoading(false);
      }
    }
    loadArchive();
  }, []);

  const { groupedByDate, sortedDates } = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = archive.filter((item) => {
      const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
      const matchesSearch =
        !q ||
        item.article_title.toLowerCase().includes(q) ||
        item.hook.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });

    const grouped: Record<string, ArchiveIndexEntry[]> = {};
    filtered.forEach((item) => {
      const date = item.published_date || 'Earlier';
      if (!grouped[date]) grouped[date] = [];
      grouped[date].push(item);
    });

    return {
      groupedByDate: grouped,
      sortedDates: Object.keys(grouped).sort((a, b) => b.localeCompare(a)),
    };
  }, [archive, selectedCategory, search]);

  return (
    <div className="w-full max-w-5xl mx-auto py-4 sm:py-6">
      {/* Archive Header */}
      <div className="mb-6">
        <div className="flex items-center gap-2 text-violet-300 text-xs uppercase font-extrabold tracking-wider mb-1.5">
          <BookOpen className="w-4 h-4" />
          <span>Past Drops</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white mb-1.5">
          Story Archive
        </h1>
        <p className="text-sm text-slate-400">
          Revisit past daily topics or explore older rabbit holes on Wikipedia.
        </p>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mb-7">
        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 sm:pb-0">
          {CATEGORIES.map((cat) => {
            const isActive = selectedCategory === cat.value;
            const activeClass =
              cat.value === 'All'
                ? 'bg-gradient-to-r from-violet-400 to-cyan-400 text-slate-950'
                : getCategoryTheme(cat.value).pillActive;
            return (
              <button
                key={cat.value}
                onClick={() => setSelectedCategory(cat.value)}
                className={`text-xs px-3 py-1.5 rounded-full whitespace-nowrap transition-all flex items-center gap-1.5 font-semibold border ${
                  isActive
                    ? `${activeClass} font-bold border-transparent`
                    : 'bg-[#121322] border-white/10 text-slate-300 hover:text-white'
                }`}
              >
                <span>{cat.emoji}</span>
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-64 shrink-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search archive..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-[#121322] border border-white/10 rounded-full pl-9 pr-8 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-violet-400"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              aria-label="Clear archive search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Archive Groups */}
      {loading ? (
        <div className="text-center py-16 text-slate-400 text-sm">
          Loading past drops...
        </div>
      ) : sortedDates.length === 0 ? (
        <div className="text-center py-16 text-slate-400 text-sm">
          No stories match that search.
        </div>
      ) : (
        <div className="space-y-8">
          {sortedDates.map((date) => (
            <div key={date} className="space-y-3">
              {/* Date Header */}
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400 pb-1.5 border-b border-white/10">
                <Calendar className="w-3.5 h-3.5 text-cyan-300" />
                <span>{date}</span>
                <span className="text-[11px] font-mono text-slate-500">
                  ({groupedByDate[date].length} stories)
                </span>
              </div>

              {/* Grid of articles for this date */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {groupedByDate[date].map((art) => {
                  const theme = getCategoryTheme(art.category);
                  const inLatestFeed = latestArticleIds.has(art.wikipedia_page_id);

                  return (
                    <button
                      key={art.wikipedia_page_id}
                      type="button"
                      onClick={() => onSelectArticle(art.wikipedia_page_id)}
                      className={`text-left p-4 rounded-2xl bg-[#121322]/90 border border-white/10 ${theme.cardBorder} hover:bg-[#17192d] transition-all flex flex-col justify-between group`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span
                            className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border flex items-center gap-1 ${theme.badgeBg}`}
                          >
                            <span>{theme.emoji}</span>
                            <span>{theme.shortLabel}</span>
                          </span>
                          <span className="flex items-center gap-1 text-[11px] text-slate-400">
                            <Clock className="w-3 h-3" />
                            <span>{art.read_time_minutes}m</span>
                          </span>
                        </div>

                        <h3 className="text-base font-bold text-white group-hover:text-cyan-200 transition-colors mb-1.5">
                          {art.article_title}
                        </h3>

                        <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed mb-3">
                          {art.hook}
                        </p>
                      </div>

                      <div className="pt-2.5 border-t border-white/10 flex items-center justify-between text-xs font-semibold">
                        <span className={inLatestFeed ? 'text-cyan-300' : 'text-slate-400 group-hover:text-violet-300'}>
                          {typeof art.idea_cards_count === 'number'
                            ? `${art.idea_cards_count} Idea Cards`
                            : inLatestFeed
                              ? 'Open idea cards'
                              : 'Read on Wikipedia'}
                        </span>
                        {inLatestFeed ? (
                          <ChevronRight className="w-4 h-4 text-cyan-300 group-hover:translate-x-1 transition-transform" />
                        ) : (
                          <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-violet-300 transition-colors" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
