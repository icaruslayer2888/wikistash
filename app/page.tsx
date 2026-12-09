'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Sparkles, Zap, RotateCcw, Filter } from 'lucide-react';
import { ArticleDigest, UserStats, StashedIdea } from '@/lib/types';
import { loadStashedIdeas, loadUserStats } from '@/lib/storage';
import { CATEGORIES, getCategoryTheme } from '@/lib/category-styles';
import { Navbar } from '@/components/Navbar';
import { ArticleCard } from '@/components/ArticleCard';
import { QuickFlipDeck } from '@/components/QuickFlipDeck';
import { StashDrawer } from '@/components/StashDrawer';
import { ArchiveView } from '@/components/ArchiveView';
import { StatsModal } from '@/components/StatsModal';

export default function HomePage() {
  const [articles, setArticles] = useState<ArticleDigest[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [activeView, setActiveView] = useState<'feed' | 'quick-flip' | 'archive'>('feed');

  const [stashedIdeas, setStashedIdeas] = useState<StashedIdea[]>([]);
  const [userStats, setUserStats] = useState<UserStats>({
    streak: 0,
    longestStreak: 0,
    lastReadDate: '',
    ideasReadToday: 0,
    quizzesSolved: 0,
    totalIdeasRead: 0,
  });

  const [isStashOpen, setIsStashOpen] = useState(false);
  const [isStatsOpen, setIsStatsOpen] = useState(false);
  const [highlightedId, setHighlightedId] = useState<number | null>(null);

  // Load static JSON feed (/data/latest.json)
  useEffect(() => {
    async function fetchLatestFeed() {
      try {
        const res = await fetch('/data/latest.json');
        if (res.ok) {
          const data: ArticleDigest[] = await res.json();
          setArticles(data);
        }
      } catch (err) {
        console.warn('Failed to load latest feed:', err);
      } finally {
        setLoading(false);
      }
    }

    fetchLatestFeed();
    setStashedIdeas(loadStashedIdeas());
    setUserStats(loadUserStats());
  }, []);

  // Support deep-linking via ?story=<wikipedia_page_id>
  useEffect(() => {
    if (loading || articles.length === 0 || typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const storyParam = params.get('story');
    if (!storyParam) return;

    const storyId = Number.parseInt(storyParam, 10);
    if (Number.isNaN(storyId)) return;

    const focusStory = (id: number) => {
      setActiveView('feed');
      setSelectedCategory('All');
      setSearchQuery('');
      setHighlightedId(id);
      setTimeout(() => {
        const el = document.getElementById(`article-${id}`);
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 120);
      setTimeout(() => setHighlightedId((curr) => (curr === id ? null : curr)), 3500);
    };

    if (articles.some((a) => a.wikipedia_page_id === storyId)) {
      focusStory(storyId);
      return;
    }

    // Fallback: look up older story via archive-index + per-date JSON
    let cancelled = false;
    void (async () => {
      try {
        const idxRes = await fetch('/data/archive-index.json');
        if (!idxRes.ok) return;
        const indexEntries = (await idxRes.json()) as Array<{
          wikipedia_page_id: number;
          published_date: string;
        }>;
        const match = indexEntries.find((e) => e.wikipedia_page_id === storyId);
        if (!match || !/^\d{4}-\d{2}-\d{2}$/.test(match.published_date)) return;

        const dayRes = await fetch(`/data/by-date/${match.published_date}.json`);
        if (!dayRes.ok) return;
        const dayStories = (await dayRes.json()) as ArticleDigest[];
        const found = dayStories.find((s) => s.wikipedia_page_id === storyId);
        if (!found || cancelled) return;

        setArticles((prev) =>
          prev.some((a) => a.wikipedia_page_id === storyId) ? prev : [found, ...prev]
        );
        focusStory(storyId);
      } catch {}
    })();

    return () => {
      cancelled = true;
    };
  }, [loading, articles]);

  const refreshStash = () => {
    setStashedIdeas(loadStashedIdeas());
  };

  const refreshStats = () => {
    setUserStats(loadUserStats());
  };

  const latestArticleIds = useMemo(
    () => new Set(articles.map((a) => a.wikipedia_page_id)),
    [articles]
  );

  // Filter articles based on search & category
  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return articles.filter((art) => {
      const matchesCat = selectedCategory === 'All' || art.category === selectedCategory;
      const matchesSearch =
        !q ||
        art.article_title.toLowerCase().includes(q) ||
        art.hook.toLowerCase().includes(q) ||
        art.idea_cards.some(
          (c) =>
            c.title.toLowerCase().includes(q) ||
            c.key_takeaway.toLowerCase().includes(q) ||
            c.insight.toLowerCase().includes(q)
        );
      return matchesCat && matchesSearch;
    });
  }, [articles, selectedCategory, searchQuery]);

  const handleSelectArchiveArticle = (pageId: number) => {
    if (!latestArticleIds.has(pageId)) {
      window.open(`https://en.wikipedia.org/?curid=${pageId}`, '_blank', 'noopener,noreferrer');
      return;
    }
    setActiveView('feed');
    setSelectedCategory('All');
    setSearchQuery('');
    setTimeout(() => {
      const el = document.getElementById(`article-${pageId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 100);
  };

  return (
    <div className="min-h-screen flex flex-col text-slate-100">
      {/* Sticky Navigation Header */}
      <Navbar
        stats={userStats}
        stashedCount={stashedIdeas.length}
        onOpenStash={() => setIsStashOpen(true)}
        onOpenStats={() => setIsStatsOpen(true)}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        activeView={activeView}
        onViewChange={setActiveView}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7">
        {/* VIEW 1: Quick-Flip Flashcard Mode */}
        {activeView === 'quick-flip' && (
          <QuickFlipDeck
            articles={filteredArticles}
            onClose={() => setActiveView('feed')}
            onStashChange={refreshStash}
            onIdeaRead={refreshStats}
          />
        )}

        {/* VIEW 2: Historical Archive */}
        {activeView === 'archive' && (
          <ArchiveView
            latestArticleIds={latestArticleIds}
            onSelectArticle={handleSelectArchiveArticle}
            onStashChange={refreshStash}
            onIdeaRead={refreshStats}
          />
        )}

        {/* VIEW 3: Standard Card Feed */}
        {activeView === 'feed' && (
          <>
            {/* Compact Category Filter & Quick-Flip Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 sm:pb-0">
                {CATEGORIES.map((cat) => {
                  const isActive = selectedCategory === cat.value;
                  const activeClass =
                    cat.value === 'All'
                      ? 'bg-gradient-to-r from-violet-400 to-cyan-400 text-slate-950 shadow-md shadow-violet-500/20'
                      : `${getCategoryTheme(cat.value).pillActive} shadow-md`;

                  return (
                    <button
                      key={cat.value}
                      onClick={() => setSelectedCategory(cat.value)}
                      className={`text-xs px-3.5 py-2 rounded-full whitespace-nowrap transition-all flex items-center gap-1.5 font-semibold active:scale-95 border ${
                        isActive
                          ? `${activeClass} font-bold border-transparent`
                          : 'bg-[#121322] text-slate-300 hover:text-white border-white/10 hover:border-white/20'
                      }`}
                    >
                      <span>{cat.emoji}</span>
                      <span>{cat.label}</span>
                    </button>
                  );
                })}

                {selectedCategory !== 'All' && (
                  <button
                    onClick={() => setSelectedCategory('All')}
                    className="text-xs text-slate-400 hover:text-white flex items-center gap-1 px-2.5 py-2 shrink-0"
                    title="Reset category filter"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset</span>
                  </button>
                )}
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                <span className="text-xs text-slate-400 font-medium">
                  {loading ? 'Loading...' : `${filteredArticles.length} stories`}
                </span>
                <button
                  onClick={() => setActiveView('quick-flip')}
                  disabled={filteredArticles.length === 0}
                  className="px-4 py-2 rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 hover:from-violet-400 hover:to-cyan-300 disabled:opacity-40 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-violet-500/20 active:scale-95 transition-all"
                >
                  <Zap className="w-3.5 h-3.5 fill-slate-950" />
                  <span>Quick-Flip Mode</span>
                </button>
              </div>
            </div>

            {/* Articles Grid */}
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {[0, 1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="rounded-3xl bg-[#121322]/80 border border-white/10 p-6 h-80 animate-pulse"
                  />
                ))}
              </div>
            ) : filteredArticles.length === 0 ? (
              <div className="rounded-3xl p-12 text-center bg-[#121322]/70 border border-white/10 text-slate-400">
                <Filter className="w-10 h-10 mx-auto mb-3 opacity-40 text-violet-300" />
                <p className="text-base font-bold text-white mb-1">
                  No drops match that vibe
                </p>
                <p className="text-xs text-slate-400 mb-5">
                  Try clearing your search or switching to another topic.
                </p>
                <button
                  onClick={() => {
                    setSelectedCategory('All');
                    setSearchQuery('');
                  }}
                  className="px-4 py-2 rounded-full bg-white/10 hover:bg-white/15 text-xs font-bold text-cyan-300 transition-colors"
                >
                  Show All Topics
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                {filteredArticles.map((article) => (
                  <div
                    key={article.wikipedia_page_id}
                    id={`article-${article.wikipedia_page_id}`}
                    className={
                      highlightedId === article.wikipedia_page_id
                        ? 'rounded-3xl ring-2 ring-cyan-400 shadow-lg shadow-cyan-500/20 transition-all'
                        : ''
                    }
                  >
                    <ArticleCard
                      article={article}
                      onStashChange={refreshStash}
                      onIdeaRead={refreshStats}
                    />
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </main>

      {/* Clean Footer */}
      <footer className="mt-auto border-t border-white/10 bg-[#07070d] py-6 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-violet-400" />
            <span className="font-bold text-slate-200">WikiStash</span>
            <span>• Daily bite-sized knowledge from Wikipedia</span>
          </div>

          <a
            href="https://en.wikipedia.org"
            target="_blank"
            rel="noopener noreferrer"
            className="text-slate-400 hover:text-cyan-300 transition-colors"
          >
            Powered by Wikipedia
          </a>
        </div>
      </footer>

      {/* Stash Drawer Modal */}
      <StashDrawer
        isOpen={isStashOpen}
        onClose={() => setIsStashOpen(false)}
        stashedIdeas={stashedIdeas}
        onUpdate={refreshStash}
      />

      {/* Habit Stats & Milestones Modal */}
      <StatsModal
        isOpen={isStatsOpen}
        onClose={() => setIsStatsOpen(false)}
        stats={userStats}
        stashedCount={stashedIdeas.length}
      />
    </div>
  );
}
