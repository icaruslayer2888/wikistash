'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { motion, AnimatePresence, PanInfo } from 'framer-motion';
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
  Headphones,
} from 'lucide-react';
import { ArticleDigest, IdeaCard } from '@/lib/types';
import { getCategoryTheme } from '@/lib/category-styles';
import { isIdeaStashed, toggleStashIdea, markIdeaCardRead } from '@/lib/storage';
import {
  playCardNarration,
  stopNarration,
  PLAYBACK_RATES,
  PlaybackRate,
  getSavedPlaybackRate,
  savePlaybackRate,
} from '@/lib/speech';
import { shareOrCopyCard } from '@/lib/share';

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
  const [podcastMode, setPodcastMode] = useState(false);
  const [playbackRate, setPlaybackRate] = useState<PlaybackRate>(1);

  const speechTokenRef = useRef<number | undefined>(undefined);
  const podcastModeRef = useRef(false);
  const playbackRateRef = useRef<PlaybackRate>(1);

  useEffect(() => {
    const saved = getSavedPlaybackRate();
    setPlaybackRate(saved);
    playbackRateRef.current = saved;
  }, []);

  useEffect(() => {
    podcastModeRef.current = podcastMode;
  }, [podcastMode]);

  useEffect(() => {
    playbackRateRef.current = playbackRate;
  }, [playbackRate]);

  const safeIndex = deck.length > 0 ? Math.min(currentIndex, deck.length - 1) : 0;
  const currentItem = deck[safeIndex];

  useEffect(() => {
    if (currentIndex >= deck.length && deck.length > 0) {
      setCurrentIndex(0);
    }
  }, [currentIndex, deck.length]);

  useEffect(() => {
    return () => {
      if (speechTokenRef.current !== undefined) {
        stopNarration(speechTokenRef.current);
      }
    };
  }, []);

  const stopSpeechIfActive = useCallback(() => {
    if (speechTokenRef.current !== undefined) {
      stopNarration(speechTokenRef.current);
      speechTokenRef.current = undefined;
      setIsSpeaking(false);
    }
  }, []);

  const playCardAtIndex = useCallback(
    (idx: number) => {
      const target = deck[idx];
      if (!target) return;

      markIdeaCardRead(target.article.wikipedia_page_id, target.card.card_number);
      onIdeaRead?.();

      speechTokenRef.current = playCardNarration({
        articleId: target.article.wikipedia_page_id,
        card: target.card,
        playbackRate: playbackRateRef.current,
        onStart: () => setIsSpeaking(true),
        onEnd: () => {
          speechTokenRef.current = undefined;
          setIsSpeaking(false);
        },
        onComplete: () => {
          if (podcastModeRef.current && idx < deck.length - 1) {
            const nextIdx = idx + 1;
            setCurrentIndex(nextIdx);
            playCardAtIndex(nextIdx);
          }
        },
      });
    },
    [deck, onIdeaRead]
  );

  const goToIndex = useCallback(
    (nextIdx: number, trackRead: boolean) => {
      if (nextIdx < 0 || nextIdx >= deck.length || nextIdx === safeIndex) return;

      if (trackRead) {
        const current = deck[safeIndex];
        const next = deck[nextIdx];
        if (safeIndex === 0 && current) {
          markIdeaCardRead(current.article.wikipedia_page_id, current.card.card_number);
        }
        if (next) {
          markIdeaCardRead(next.article.wikipedia_page_id, next.card.card_number);
          onIdeaRead?.();
        }
      }

      if (podcastModeRef.current) {
        setCurrentIndex(nextIdx);
        playCardAtIndex(nextIdx);
      } else {
        stopSpeechIfActive();
        setCurrentIndex(nextIdx);
      }
    },
    [deck, safeIndex, onIdeaRead, playCardAtIndex, stopSpeechIfActive]
  );

  const handleNext = useCallback(() => {
    goToIndex(safeIndex + 1, true);
  }, [goToIndex, safeIndex]);

  const handlePrev = useCallback(() => {
    goToIndex(safeIndex - 1, false);
  }, [goToIndex, safeIndex]);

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
    const outcome = await shareOrCopyCard(currentItem.article, currentItem.card);
    if (outcome === 'copied' || outcome === 'shared') {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleSpeech = () => {
    if (isSpeaking) {
      setPodcastMode(false);
      podcastModeRef.current = false;
      stopSpeechIfActive();
      return;
    }
    playCardAtIndex(safeIndex);
  };

  const handleTogglePodcastMode = () => {
    const next = !podcastMode;
    setPodcastMode(next);
    podcastModeRef.current = next;
    if (next && !isSpeaking) {
      playCardAtIndex(safeIndex);
    }
  };

  const handleCycleSpeed = () => {
    const idx = PLAYBACK_RATES.indexOf(playbackRate);
    const next = PLAYBACK_RATES[(idx + 1) % PLAYBACK_RATES.length];
    setPlaybackRate(next);
    playbackRateRef.current = next;
    savePlaybackRate(next);
  };

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.x < -75 && safeIndex < deck.length - 1) {
      handleNext();
    } else if (info.offset.x > 75 && safeIndex > 0) {
      handlePrev();
    }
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
      <div className="flex items-center justify-between gap-2 mb-4 flex-wrap">
        <div className="flex items-center gap-2.5">
          <span className="text-xs uppercase font-extrabold tracking-widest text-violet-300 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-cyan-300" /> Quick-Flip Deck
          </span>
          <span className="text-xs text-slate-400 font-mono bg-white/5 px-2 py-0.5 rounded-full border border-white/10">
            {safeIndex + 1} / {deck.length}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Podcast Auto-Play Mode */}
          <button
            onClick={handleTogglePodcastMode}
            className={`px-3 py-1.5 rounded-full border text-xs font-bold flex items-center gap-1.5 transition-all active:scale-95 ${
              podcastMode
                ? 'bg-gradient-to-r from-violet-500 to-cyan-400 text-slate-950 border-transparent shadow-md shadow-violet-500/20'
                : 'bg-white/5 hover:bg-white/10 border-white/10 text-slate-300 hover:text-white'
            }`}
            title="Auto-play and advance through cards hands-free"
          >
            <Headphones className="w-3.5 h-3.5" />
            <span>{podcastMode ? 'Podcast On' : 'Podcast Mode'}</span>
          </button>

          <button
            onClick={onClose}
            className="px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-white transition-colors text-xs font-semibold flex items-center gap-1.5"
          >
            <X className="w-3.5 h-3.5" />
            <span>Exit</span>
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full h-1.5 bg-white/10 rounded-full mb-6 overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-violet-400 to-cyan-400 rounded-full transition-all duration-300"
          style={{ width: `${((safeIndex + 1) / deck.length) * 100}%` }}
        />
      </div>

      {/* Flashcard Body (Swipeable) */}
      <div className="relative rounded-3xl bg-gradient-to-b from-[#17192d] via-[#121322] to-[#0b0c16] border border-white/15 p-6 sm:p-9 shadow-2xl min-h-[420px] flex flex-col justify-between overflow-hidden">
        <div className={`absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r ${theme.gradient}`} />

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${currentItem.article.wikipedia_page_id}-${currentItem.card.card_number}`}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.2}
            onDragEnd={handleDragEnd}
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="flex-1 flex flex-col justify-between cursor-grab active:cursor-grabbing touch-pan-y"
          >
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
            <div
              className={`p-4 rounded-2xl border bg-[#090a14]/90 ${theme.border} ${theme.glow} shadow-md mb-6`}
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
          </motion.div>
        </AnimatePresence>

        {/* Bottom Card Controls */}
        <div className="flex items-center justify-between pt-4 border-t border-white/10">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              onClick={toggleStash}
              className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 active:scale-95 transition-all ${
                isStashed
                  ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                  : 'bg-white/5 text-slate-200 hover:bg-white/10 border border-white/10'
              }`}
              title="Press 'S' on keyboard"
            >
              <Bookmark
                className={`w-3.5 h-3.5 ${isStashed ? 'fill-cyan-300 text-cyan-300' : ''}`}
              />
              <span className="hidden sm:inline">{isStashed ? 'Stashed' : 'Stash'}</span>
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
              onClick={handleCycleSpeed}
              className="px-2.5 py-2 rounded-xl bg-white/5 text-slate-300 hover:text-cyan-300 hover:bg-white/10 border border-white/10 text-[11px] font-mono font-bold active:scale-95 transition-all"
              title="Change playback speed"
            >
              {playbackRate}x
            </button>

            <button
              onClick={handleCopy}
              className="p-2 rounded-xl bg-white/5 text-slate-300 hover:bg-white/10 border border-white/10 text-xs active:scale-95 transition-all"
              title="Share card"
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

      {/* Hints */}
      <div className="mt-4 flex items-center justify-center gap-3 text-xs text-slate-500 flex-wrap">
        <span>Swipe or ← / → to flip</span>
        <span>•</span>
        <span>S to Stash</span>
        <span>•</span>
        <span>Esc to Exit</span>
      </div>
    </div>
  );
}
