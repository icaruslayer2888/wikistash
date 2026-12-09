'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Bookmark,
  Trash2,
  Download,
  Share2,
  Check,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Eye,
} from 'lucide-react';
import { StashedIdea, ArticleCategory } from '@/lib/types';
import { saveStashedIdeas } from '@/lib/storage';
import { getCategoryTheme } from '@/lib/category-styles';

interface StashDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  stashedIdeas: StashedIdea[];
  onUpdate: () => void;
}

export function StashDrawer({
  isOpen,
  onClose,
  stashedIdeas,
  onUpdate,
}: StashDrawerProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [copiedAll, setCopiedAll] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [reviewMode, setReviewMode] = useState(false);
  const [reviewIndex, setReviewIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);

  const categories: string[] = useMemo(
    () => ['All', ...Array.from(new Set(stashedIdeas.map((s) => s.category)))],
    [stashedIdeas]
  );

  useEffect(() => {
    if (selectedCategory !== 'All' && !categories.includes(selectedCategory)) {
      setSelectedCategory('All');
    }
  }, [selectedCategory, categories]);

  useEffect(() => {
    if (!isOpen) {
      setConfirmClear(false);
      setReviewMode(false);
      setRevealed(false);
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const filtered =
    selectedCategory === 'All'
      ? stashedIdeas
      : stashedIdeas.filter((s) => s.category === selectedCategory);

  useEffect(() => {
    if (reviewIndex >= filtered.length && filtered.length > 0) {
      setReviewIndex(0);
      setRevealed(false);
    }
  }, [reviewIndex, filtered.length]);

  if (!isOpen) return null;

  const safeReviewIndex =
    filtered.length > 0 ? Math.min(reviewIndex, filtered.length - 1) : 0;
  const reviewItem = filtered[safeReviewIndex];

  const handleRemove = (id: string) => {
    const updated = stashedIdeas.filter((s) => s.id !== id);
    saveStashedIdeas(updated);
    onUpdate();
  };

  const handleClearAll = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    saveStashedIdeas([]);
    setConfirmClear(false);
    setReviewMode(false);
    onUpdate();
  };

  const handleExportMarkdown = () => {
    if (stashedIdeas.length === 0) return;
    const md = `# My WikiStash Collection
Generated on ${new Date().toLocaleDateString()}

${stashedIdeas
  .map(
    (item, idx) => `## ${idx + 1}. ${item.card.title}
*Category: ${item.category} | Source: ${item.article_title}*

> ${item.card.insight}

**🔑 Key Takeaway:** ${item.card.key_takeaway}

---`
  )
  .join('\n\n')}
`;

    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `wikistash-export-${new Date().toISOString().split('T')[0]}.md`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleCopyAll = async () => {
    if (stashedIdeas.length === 0) return;
    const text = stashedIdeas
      .map(
        (item) => `💡 ${item.card.title} (${item.article_title})
${item.card.insight}
🔑 Takeaway: ${item.card.key_takeaway}`
      )
      .join('\n\n---\n\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 2000);
    } catch {}
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Drawer */}
      <div className="relative w-full max-w-md bg-[#0d0e1a] border-l border-white/10 shadow-2xl h-full flex flex-col z-10 text-slate-100">
        {/* Header */}
        <div className="p-5 border-b border-white/10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Bookmark className="w-5 h-5 text-cyan-300 fill-cyan-300/25" />
            <h2 className="text-lg font-extrabold">My Stash</h2>
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-200 border border-violet-400/30">
              {stashedIdeas.length}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {filtered.length > 0 && (
              <button
                onClick={() => {
                  setReviewMode((v) => !v);
                  setReviewIndex(0);
                  setRevealed(false);
                }}
                className={`px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all ${
                  reviewMode
                    ? 'bg-gradient-to-r from-violet-400 to-cyan-400 text-slate-950'
                    : 'bg-white/5 hover:bg-white/10 text-violet-200 border border-white/10'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{reviewMode ? 'List View' : 'Review'}</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
              aria-label="Close stash"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Toolbar: Category filters & Actions */}
        {stashedIdeas.length > 0 && (
          <div className="px-5 py-3 border-b border-white/10 bg-[#121322]/60">
            {/* Category pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-2">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => {
                    setSelectedCategory(cat);
                    setReviewIndex(0);
                    setRevealed(false);
                  }}
                  className={`text-xs px-3 py-1 rounded-full whitespace-nowrap transition-all font-semibold ${
                    selectedCategory === cat
                      ? 'bg-gradient-to-r from-violet-400 to-cyan-400 text-slate-950 font-bold'
                      : 'bg-white/5 text-slate-300 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Export & Clear toolbar */}
            <div className="flex items-center justify-between pt-2 text-xs">
              <div className="flex items-center gap-3">
                <button
                  onClick={handleExportMarkdown}
                  className="flex items-center gap-1 text-slate-300 hover:text-cyan-300 transition-colors font-semibold"
                  title="Export as Markdown"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export .MD</span>
                </button>
                <button
                  onClick={handleCopyAll}
                  className="flex items-center gap-1 text-slate-300 hover:text-cyan-300 transition-colors font-semibold"
                  title="Copy all stashed ideas"
                >
                  {copiedAll ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Share2 className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedAll ? 'Copied!' : 'Copy All'}</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                {confirmClear && (
                  <button
                    onClick={() => setConfirmClear(false)}
                    className="text-slate-400 hover:text-white transition-colors"
                  >
                    Cancel
                  </button>
                )}
                <button
                  onClick={handleClearAll}
                  className={`flex items-center gap-1 transition-colors font-semibold ${
                    confirmClear
                      ? 'px-2.5 py-1 rounded-full bg-rose-500/20 text-rose-300 border border-rose-400/40'
                      : 'text-rose-400 hover:text-rose-300'
                  }`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{confirmClear ? 'Confirm Clear?' : 'Clear All'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Content: Empty, Flashcard Review Mode, or List */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {stashedIdeas.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-500">
              <Bookmark className="w-12 h-12 stroke-1 mb-3 opacity-30 text-violet-300" />
              <p className="text-sm font-bold text-slate-200 mb-1">
                Your Stash is Empty
              </p>
              <p className="text-xs max-w-xs text-slate-400">
                Tap &ldquo;Stash&rdquo; on any card to save your favorite facts and takeaways here.
              </p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-12 text-xs text-slate-400">
              No ideas saved under &ldquo;{selectedCategory}&rdquo;.
            </div>
          ) : reviewMode && reviewItem ? (
            (() => {
              const theme = getCategoryTheme(reviewItem.category as ArticleCategory);
              return (
                <div className="h-full flex flex-col justify-between gap-4">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="font-bold text-violet-300 uppercase tracking-wider">
                      Active Recall
                    </span>
                    <span className="font-mono">
                      {safeReviewIndex + 1} / {filtered.length}
                    </span>
                  </div>

                  <div className="flex-1 rounded-3xl p-5 bg-gradient-to-b from-[#17192d] to-[#10111f] border border-white/15 flex flex-col justify-between gap-4">
                    <div>
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full border mb-3 ${theme.badgeBg}`}
                      >
                        <span>{theme.emoji}</span>
                        <span>{theme.shortLabel}</span>
                      </span>
                      <p className="text-xs text-slate-400 mb-1">
                        From: {reviewItem.article_title}
                      </p>
                      <h3 className="text-lg font-extrabold text-white leading-snug">
                        {reviewItem.card.title}
                      </h3>
                    </div>

                    {revealed ? (
                      <div className="space-y-3">
                        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                          {reviewItem.card.insight}
                        </p>
                        <div className={`p-3 rounded-xl bg-[#090a14] border ${theme.border} text-xs text-slate-100 font-semibold`}>
                          <span className="text-cyan-300 font-bold">🔑 </span>
                          {reviewItem.card.key_takeaway}
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => setRevealed(true)}
                        className="w-full py-4 rounded-2xl bg-white/5 hover:bg-white/10 border border-dashed border-white/20 text-xs font-bold text-cyan-300 flex items-center justify-center gap-2 transition-all"
                      >
                        <Eye className="w-4 h-4" />
                        <span>Tap to Reveal Insight &amp; Takeaway</span>
                      </button>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <button
                      onClick={() => {
                        setReviewIndex((i) => Math.max(0, i - 1));
                        setRevealed(false);
                      }}
                      disabled={safeReviewIndex === 0}
                      className="flex-1 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 disabled:opacity-30 text-xs font-bold text-slate-200 flex items-center justify-center gap-1"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>Prev</span>
                    </button>
                    <button
                      onClick={() => {
                        setReviewIndex((i) => Math.min(filtered.length - 1, i + 1));
                        setRevealed(false);
                      }}
                      disabled={safeReviewIndex === filtered.length - 1}
                      className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-violet-500 to-cyan-400 disabled:opacity-30 text-xs font-extrabold text-slate-950 flex items-center justify-center gap-1"
                    >
                      <span>Next</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })()
          ) : (
            filtered.map((item) => {
              const theme = getCategoryTheme(item.category as ArticleCategory);
              return (
                <div
                  key={item.id}
                  className="p-4 rounded-2xl bg-[#121322] border border-white/10 hover:border-white/20 transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span
                        className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border flex items-center gap-1 ${theme.badgeBg}`}
                      >
                        <span>{theme.emoji}</span>
                        <span>{theme.shortLabel}</span>
                      </span>
                      <button
                        onClick={() => handleRemove(item.id)}
                        className="text-slate-500 hover:text-rose-400 p-1 transition-colors"
                        title="Remove from stash"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <h3 className="text-sm font-bold text-white mb-1.5">
                      {item.card.title}
                    </h3>
                    <p className="text-xs text-slate-300 leading-relaxed mb-3">
                      {item.card.insight}
                    </p>
                  </div>

                  <div className="p-2.5 rounded-xl bg-[#090a14] border border-white/10 text-[11px] text-slate-200">
                    <span className="font-bold text-cyan-300">🔑 Takeaway: </span>
                    {item.card.key_takeaway}
                  </div>

                  <div className="mt-3 pt-2 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-400">
                    <span>From: {item.article_title}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
