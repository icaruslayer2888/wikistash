'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Bookmark,
  ExternalLink,
  Share2,
  Check,
  Volume2,
  VolumeX,
  Sparkles,
  X,
} from 'lucide-react';
import { ArticleDigest, IdeaCard } from '@/lib/types';
import { getCategoryTheme } from '@/lib/category-styles';
import { isIdeaStashed, toggleStashIdea, markIdeaCardRead } from '@/lib/storage';

interface DeckItem {
  article: ArticleDigest;
  card: IdeaCard;
}

interface QuickFlipDeckProps {
  articles: ArticleDigest[];
  onClose: () => void;
  onStashChange?: () => void;
  onIdeaRead?: () => void;
}

export function QuickFlipDeck({
  articles,
  onClose,
  onStashChange,
  onIdeaRead,
}: QuickFlipDeckProps) {
  const deck: DeckItem[] = useMemo(() => {
    const list: DeckItem[] = [];
    articles.forEach((art) => {
      art.idea_cards.forEach((c) => {
        list.push({ article: art, card: c });
      });
    });
    return list;
  }, [articles]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [copied, setCopied] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const safeIndex = deck.length > 0 ? Math.min(currentIndex, deck.length - 1) : 0;
  const currentItem = deck[safeIndex];

  useEffect(() => {
    if (currentIndex >= deck.length && deck.length > 0) {
      setCurrentIndex(0);
    }
  }, [currentIndex, deck.length]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const stopSpeechIfActive = useCallback(() => {
    if (isSpeaking && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  }, [isSpeaking]);

  const handleNext = useCallback(() => {
    if (safeIndex >= deck.length - 1) return;
    stopSpeechIfActive();

    const current = deck[safeIndex];
    const next = deck[safeIndex + 1];
    if (safeIndex === 0 && current) {
      markIdeaCardRead(current.article.wikipedia_page_id, current.card.card_number);
    }
    if (next) {
      markIdeaCardRead(next.article.wikipedia_page_id, next.card.card_number);
      onIdeaRead?.();
    }

    setCurrentIndex(safeIndex + 1);
  }, [safeIndex, deck, stopSpeechIfActive, onIdeaRead]);

  const handlePrev = useCallback(() => {
    if (safeIndex <= 0) return;
    stopSpeechIfActive();
    setCurrentIndex(safeIndex - 1);
  }, [safeIndex, stopSpeechIfActive]);

  const toggleStash = useCallback(() => {
    if (!currentItem) return;
    toggleStashIdea({
      id: `${currentItem.article.wikipedia_page_id}-${currentItem.card.card_number}`,
      article_id: currentItem.article.wikipedia_page_id,
      article_title: currentItem.article.article_title,
      category: currentItem.article.category,
      card: currentItem.card,
    });
    markIdeaCardRead(currentItem.article.wikipedia_page_id, currentItem.card.card_number);
    onIdeaRead?.();
    onStashChange?.();
  }, [currentItem, onIdeaRead, onStashChange]);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);
      if (isTyping) return;

      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      } else if (e.key === 'Escape') {
        onClose();
      } else if (e.key.toLowerCase() === 's' && currentItem) {
        toggleStash();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleNext, handlePrev, onClose, toggleStash, currentItem]);

  const handleCopy = async () => {
    if (!currentItem) return;
    const text = `💡 "${currentItem.card.title}" — WikiStash
${currentItem.card.insight}

🔑 ${currentItem.card.key_takeaway}

Source: ${currentItem.article.article_title} (${currentItem.article.wikipedia_url})`;

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const handleSpeech = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    if (!currentItem) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(
      `${currentItem.card.title}. ${currentItem.card.insight} ${currentItem.card.key_takeaway}`
    );
    utterance.rate = 1.0;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
    markIdeaCardRead(currentItem.article.wikipedia_page_id, currentItem.card.card_number);
    onIdeaRead?.();
  };

  if (!currentItem) {
    return (
      <div className="py-20 text-center text-slate-400">
        No idea cards available for the current filter.
      </div>
    );
  }

  const theme = getCategoryTheme(currentItem.article.category);
  const isStashed = isIdeaStashed(
    currentItem.article.wikipedia_page_id,
    currentItem.card.card_number
  );

  return (
    <div className="w-full max-w-2xl mx-auto py-4 sm:py-8 px-2 sm:px-4">
      {/* Top Deck Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2.5">
          <span className="text-xs uppercase font-extrabold tracking-widest text-violet-300 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-cyan-300" /> Quick-Flip Deck
          </span>
          <span className="text-xs text-slate-400 font-mono bg-white/5 px-2 py-0.5 rounded-full border border-white/10">
            {safeIndex + 1} / {deck.length}
          </span>
        </div>

        <button
          onClick={onClose}
          className="px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-white transition-colors text-xs font-semibold flex items-center gap-1.5"
        >
          <X className="w-3.5 h-3.5" />
          <span>Exit</span>
        </button>
      </div>

      {/* Progress Bar */}
      <div className="w-full h-1.5 bg-white/10 rounded-full mb-6 overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-violet-400 to-cyan-400 rounded-full transition-all duration-300"
          style={{ width: `${((safeIndex + 1) / deck.length) * 100}%` }}
        />
      </div>

      {/* Flashcard Body */}
      <div className="relative rounded-3xl bg-gradient-to-b from-[#17192d] via-[#121322] to-[#0b0c16] border border-white/15 p-6 sm:p-9 shadow-2xl min-h-[420px] flex flex-col justify-between overflow-hidden">
        <div className={`absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r ${theme.gradient}`} />

        {/* Top Meta */}
        <div>
          <div className="flex items-center justify-between gap-3 mb-5 flex-wrap">
            <span
              className={`text-xs font-bold px-3 py-1 rounded-full border flex items-center gap-1.5 ${theme.badgeBg}`}
            >
              <span>{theme.emoji}</span>
              <span>{theme.shortLabel}</span>
            </span>

            <a
              href={currentItem.article.wikipedia_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-slate-400 hover:text-cyan-300 flex items-center gap-1 transition-colors font-medium"
            >
              <span>{currentItem.article.article_title}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          {/* Headline */}
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white mb-4 leading-tight">
            {currentItem.card.title}
          </h2>

          {/* Insight */}
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed mb-6">
            {currentItem.card.insight}
          </p>
        </div>

        {/* Takeaway */}
        <div className="space-y-6">
          <div
            className={`p-4 rounded-2xl border bg-[#090a14]/90 ${theme.border} ${theme.glow} shadow-md`}
          >
            <div className="flex items-start gap-3">
              <span className="text-xl leading-none">🔑</span>
              <div>
                <span className={`text-[11px] uppercase tracking-wider font-extrabold block mb-1 ${theme.text}`}>
                  Key Takeaway
                </span>
                <p className="text-sm font-semibold text-slate-100 leading-snug">
                  {currentItem.card.key_takeaway}
                </p>
              </div>
            </div>
          </div>

          {/* Bottom Card Controls */}
          <div className="flex items-center justify-between pt-4 border-t border-white/10">
            <div className="flex items-center gap-2">
              <button
                onClick={toggleStash}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 active:scale-95 transition-all ${
                  isStashed
                    ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                    : 'bg-white/5 text-slate-200 hover:bg-white/10 border border-white/10'
                }`}
                title="Press 'S' on keyboard"
              >
                <Bookmark
                  className={`w-3.5 h-3.5 ${isStashed ? 'fill-cyan-300 text-cyan-300' : ''}`}
                />
                <span>{isStashed ? 'Stashed' : 'Stash'}</span>
              </button>

              <button
                onClick={handleSpeech}
                className={`p-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 active:scale-95 transition-all border ${
                  isSpeaking
                    ? 'bg-violet-500/20 text-violet-200 border-violet-400/40'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10 border-white/10'
                }`}
                title={isSpeaking ? 'Stop audio' : 'Listen'}
              >
                {isSpeaking ? (
                  <VolumeX className="w-4 h-4 text-violet-300" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </button>

              <button
                onClick={handleCopy}
                className="p-2 rounded-xl bg-white/5 text-slate-300 hover:bg-white/10 border border-white/10 text-xs active:scale-95 transition-all"
                title="Copy card"
              >
                {copied ? (
                  <Check className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Share2 className="w-4 h-4" />
                )}
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handlePrev}
                disabled={safeIndex === 0}
                className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 disabled:opacity-30 disabled:hover:bg-white/5 text-slate-200 border border-white/10 active:scale-95 transition-all"
                title="Previous card (Left Arrow)"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                onClick={handleNext}
                disabled={safeIndex === deck.length - 1}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-violet-500 to-cyan-400 hover:from-violet-400 hover:to-cyan-300 disabled:opacity-30 disabled:from-white/5 disabled:to-white/5 disabled:text-slate-400 text-slate-950 font-extrabold active:scale-95 transition-all flex items-center gap-1 shadow-lg shadow-violet-500/20"
                title="Next card (Right Arrow / Space)"
              >
                <span>Next</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Keyboard hints */}
      <div className="mt-4 flex items-center justify-center gap-4 text-xs text-slate-500">
        <span>← / → Flip</span>
        <span>•</span>
        <span>S to Stash</span>
        <span>•</span>
        <span>Esc to Exit</span>
      </div>
    </div>
  );
}
