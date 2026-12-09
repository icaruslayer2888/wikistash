'use client';

import React, { useState, useEffect, useRef } from 'react';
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
  HelpCircle,
  Clock,
  Sparkles,
  Award,
  Lightbulb,
} from 'lucide-react';
import { ArticleDigest, IdeaCard } from '@/lib/types';
import { getCategoryTheme } from '@/lib/category-styles';
import {
  isIdeaStashed,
  toggleStashIdea,
  isQuizSolved,
  recordQuizSolved,
  markIdeaCardRead,
} from '@/lib/storage';
import {
  playCardNarration,
  stopNarration,
  PLAYBACK_RATES,
  PlaybackRate,
  getSavedPlaybackRate,
  savePlaybackRate,
} from '@/lib/speech';
import { shareOrCopyCard } from '@/lib/share';

interface ArticleCardProps {
  article: ArticleDigest;
  onStashChange?: () => void;
  onIdeaRead?: () => void;
}

export function ArticleCard({ article, onStashChange, onIdeaRead }: ArticleCardProps) {
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [copied, setCopied] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [showQuiz, setShowQuiz] = useState(false);
  const [selectedQuizOption, setSelectedQuizOption] = useState<number | null>(null);
  const [quizAnswered, setQuizAnswered] = useState(() => isQuizSolved(article.wikipedia_page_id));
  const [thumbError, setThumbError] = useState(false);
  const [playbackRate, setPlaybackRate] = useState<PlaybackRate>(1);
  const speechTokenRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    setPlaybackRate(getSavedPlaybackRate());
  }, []);

  const theme = getCategoryTheme(article.category);
  const ideaCards = article.idea_cards || [];
  const currentCard: IdeaCard | undefined = ideaCards[currentCardIndex];

  const isCurrentStashed = currentCard
    ? isIdeaStashed(article.wikipedia_page_id, currentCard.card_number)
    : false;

  useEffect(() => {
    return () => {
      if (speechTokenRef.current !== undefined) {
        stopNarration(speechTokenRef.current);
      }
    };
  }, []);

  const stopSpeechIfActive = () => {
    if (isSpeaking && speechTokenRef.current !== undefined) {
      stopNarration(speechTokenRef.current);
      speechTokenRef.current = undefined;
      setIsSpeaking(false);
    }
  };

  const goToCard = (nextIdx: number) => {
    if (nextIdx < 0 || nextIdx >= ideaCards.length || nextIdx === currentCardIndex) return;
    stopSpeechIfActive();

    if (currentCardIndex === 0 && ideaCards[0]) {
      markIdeaCardRead(article.wikipedia_page_id, ideaCards[0].card_number);
    }
    const targetCard = ideaCards[nextIdx];
    if (targetCard) {
      markIdeaCardRead(article.wikipedia_page_id, targetCard.card_number);
      onIdeaRead?.();
    }

    setCurrentCardIndex(nextIdx);
  };

  const handleNextCard = () => {
    goToCard(currentCardIndex + 1);
  };

  const handlePrevCard = () => {
    goToCard(currentCardIndex - 1);
  };

  const handleToggleStash = () => {
    if (!currentCard) return;
    toggleStashIdea({
      id: `${article.wikipedia_page_id}-${currentCard.card_number}`,
      article_id: article.wikipedia_page_id,
      article_title: article.article_title,
      category: article.category,
      card: currentCard,
    });
    markIdeaCardRead(article.wikipedia_page_id, currentCard.card_number);
    onIdeaRead?.();
    onStashChange?.();
  };

  const handleCopyCard = async () => {
    if (!currentCard) return;
    const outcome = await shareOrCopyCard(article, currentCard);
    if (outcome === 'copied' || outcome === 'shared') {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleCycleSpeed = () => {
    const idx = PLAYBACK_RATES.indexOf(playbackRate);
    const next = PLAYBACK_RATES[(idx + 1) % PLAYBACK_RATES.length];
    setPlaybackRate(next);
    savePlaybackRate(next);
  };

  const handleToggleSpeech = () => {
    if (isSpeaking) {
      stopSpeechIfActive();
      return;
    }

    if (!currentCard) return;
    markIdeaCardRead(article.wikipedia_page_id, currentCard.card_number);
    onIdeaRead?.();

    const rate = getSavedPlaybackRate();
    setPlaybackRate(rate);

    speechTokenRef.current = playCardNarration({
      articleId: article.wikipedia_page_id,
      card: currentCard,
      playbackRate: rate,
      onStart: () => setIsSpeaking(true),
      onEnd: () => {
        speechTokenRef.current = undefined;
        setIsSpeaking(false);
      },
    });
  };

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.x < -55 && currentCardIndex < ideaCards.length - 1) {
      handleNextCard();
    } else if (info.offset.x > 55 && currentCardIndex > 0) {
      handlePrevCard();
    }
  };

  const handleSelectQuizOption = (index: number) => {
    if (quizAnswered) return;
    setSelectedQuizOption(index);
    setQuizAnswered(true);
    if (index === article.quiz.correct_index) {
      recordQuizSolved(article.wikipedia_page_id);
      onIdeaRead?.();
    }
  };

  return (
    <article
      className={`group relative rounded-3xl bg-[#121322]/95 border border-white/10 ${theme.cardBorder} transition-all duration-300 shadow-xl overflow-hidden flex flex-col`}
    >
      {/* Top Category Accent Line */}
      <div className={`h-1.5 w-full bg-gradient-to-r ${theme.gradient}`} />

      {/* Article Header */}
      <div className="p-5 sm:p-6 pb-4">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 flex-wrap">
            {/* Category Pill */}
            <span
              className={`text-xs font-bold px-3 py-1 rounded-full border flex items-center gap-1.5 ${theme.badgeBg}`}
            >
              <span>{theme.emoji}</span>
              <span>{theme.shortLabel}</span>
            </span>

            {/* Read Time */}
            <span className="flex items-center gap-1 text-xs text-slate-400 font-medium">
              <Clock className="w-3.5 h-3.5" />
              <span>{article.read_time_minutes} min</span>
            </span>
          </div>

          {/* External Wikipedia Link */}
          <a
            href={article.wikipedia_url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 text-xs text-slate-400 hover:text-cyan-300 transition-colors font-medium"
            title="Read full article on Wikipedia"
          >
            <span className="hidden sm:inline">Source</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        {/* Article Title + Optional Thumbnail */}
        <div className="flex items-start gap-3 mb-3">
          {article.thumbnail_url && !thumbError && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={article.thumbnail_url}
              alt={article.article_title}
              loading="lazy"
              onError={() => setThumbError(true)}
              className="w-12 h-12 rounded-2xl object-cover border border-white/10 shrink-0 bg-slate-900"
            />
          )}
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white group-hover:text-cyan-200 transition-colors leading-snug">
            {article.article_title}
          </h2>
        </div>

        {/* Curiosity Hook Box */}
        <div className="p-3.5 rounded-2xl bg-[#0b0c16]/90 border border-white/10 flex items-start gap-2.5">
          <Sparkles className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            {article.hook}
          </p>
        </div>
      </div>

      {/* Idea Card Swiper Section */}
      {currentCard && (
        <div className="px-5 sm:px-6 pb-4 flex-1 flex flex-col">
          {/* Card Meta & Navigation Bar */}
          <div className="flex items-center justify-between mb-3">
            <span className={`text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ${theme.text}`}>
              <Lightbulb className="w-3.5 h-3.5" />
              Card {currentCard.card_number} of {ideaCards.length}
            </span>

            {/* Carousel Dots */}
            <div className="flex items-center gap-1.5">
              {ideaCards.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => goToCard(idx)}
                  className={`h-2 rounded-full transition-all ${
                    idx === currentCardIndex
                      ? 'w-6 bg-gradient-to-r from-violet-400 to-cyan-400'
                      : 'w-2 bg-slate-700 hover:bg-slate-500'
                  }`}
                  aria-label={`Jump to card ${idx + 1}`}
                />
              ))}
            </div>
          </div>

          {/* Active Idea Card Content (Swipeable) */}
          <div className="rounded-2xl p-4 sm:p-5 bg-gradient-to-br from-[#17192d] to-[#0e101d] border border-white/10 flex-1 flex flex-col justify-between shadow-inner overflow-hidden">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={currentCard.card_number}
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.18}
                onDragEnd={handleDragEnd}
                initial={{ opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -14 }}
                transition={{ duration: 0.16, ease: 'easeOut' }}
                className="flex-1 flex flex-col justify-between cursor-grab active:cursor-grabbing touch-pan-y"
              >
                <div>
                  {/* Card Title */}
                  <h3 className="text-base sm:text-lg font-extrabold text-white mb-2">
                    {currentCard.title}
                  </h3>

                  {/* Card Insight */}
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed mb-4">
                    {currentCard.insight}
                  </p>
                </div>

                {/* Key Takeaway Callout */}
                <div
                  className={`p-3.5 rounded-xl border bg-[#090a14]/90 ${theme.border} ${theme.glow} shadow-sm`}
                >
                  <div className="flex items-start gap-2.5">
                    <span className="text-base leading-none mt-0.5">🔑</span>
                    <p className="text-xs sm:text-sm font-semibold text-slate-100 leading-snug">
                      {currentCard.key_takeaway}
                    </p>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>

            {/* Quick Actions Bar */}
            <div className="flex items-center justify-between pt-4 mt-3.5 border-t border-white/10">
              <div className="flex items-center gap-1 sm:gap-1.5">
                {/* Audio Listen Button */}
                <button
                  onClick={handleToggleSpeech}
                  className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 active:scale-95 transition-all ${
                    isSpeaking
                      ? 'bg-violet-500/20 text-violet-200 border border-violet-400/40'
                      : 'text-slate-400 hover:text-white hover:bg-white/5'
                  }`}
                  title={isSpeaking ? 'Stop listening' : 'Listen to this card'}
                >
                  {isSpeaking ? (
                    <VolumeX className="w-3.5 h-3.5 text-violet-300" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5" />
                  )}
                  <span className="hidden sm:inline">{isSpeaking ? 'Stop' : 'Listen'}</span>
                </button>

                {/* Playback Speed Button */}
                <button
                  onClick={handleCycleSpeed}
                  className="px-2 py-1.5 rounded-xl text-[11px] font-mono font-bold text-slate-400 hover:text-cyan-300 hover:bg-white/5 active:scale-95 transition-all"
                  title="Change audio speed"
                >
                  {playbackRate}x
                </button>

                {/* Copy Card Button */}
                <button
                  onClick={handleCopyCard}
                  className="px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-white/5 active:scale-95 transition-all flex items-center gap-1.5"
                  title="Copy card to clipboard"
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Share2 className="w-3.5 h-3.5" />
                  )}
                  <span className="hidden sm:inline">{copied ? 'Copied!' : 'Share'}</span>
                </button>

                {/* Stash / Bookmark Button */}
                <button
                  onClick={handleToggleStash}
                  className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 active:scale-95 transition-all ${
                    isCurrentStashed
                      ? 'text-cyan-200 bg-cyan-500/20 border border-cyan-400/40'
                      : 'text-slate-400 hover:text-white hover:bg-white/5'
                  }`}
                  title={isCurrentStashed ? 'Remove from Stash' : 'Save to Stash'}
                >
                  <Bookmark
                    className={`w-3.5 h-3.5 ${
                      isCurrentStashed ? 'fill-cyan-300 text-cyan-300' : ''
                    }`}
                  />
                  <span className="hidden sm:inline">
                    {isCurrentStashed ? 'Stashed' : 'Stash'}
                  </span>
                </button>
              </div>

              {/* Prev / Next Pagination Controls */}
              <div className="flex items-center gap-1.5">
                <button
                  onClick={handlePrevCard}
                  disabled={currentCardIndex === 0}
                  className="p-2 rounded-xl bg-white/5 hover:bg-white/10 disabled:opacity-30 disabled:hover:bg-white/5 text-slate-200 active:scale-95 transition-all"
                  aria-label="Previous idea card"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={handleNextCard}
                  disabled={currentCardIndex === ideaCards.length - 1}
                  className="p-2 rounded-xl bg-gradient-to-r from-violet-500 to-cyan-400 hover:from-violet-400 hover:to-cyan-300 disabled:opacity-30 disabled:from-white/5 disabled:to-white/5 disabled:text-slate-400 text-slate-950 active:scale-95 transition-all"
                  aria-label="Next idea card"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Quiz Toggle & Drawer Section */}
      <div className="px-5 sm:px-6 pb-5 pt-1">
        <button
          onClick={() => setShowQuiz(!showQuiz)}
          className={`w-full py-2.5 px-3.5 rounded-2xl text-xs font-bold flex items-center justify-between border transition-all ${
            showQuiz
              ? 'bg-white/10 border-white/20 text-white'
              : 'bg-[#0c0d18] border-white/10 text-slate-300 hover:text-white hover:bg-white/5'
          }`}
        >
          <span className="flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-violet-300" />
            <span>Quick Quiz</span>
          </span>
          {quizAnswered && (
            <span className="text-[10px] uppercase font-extrabold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/35 flex items-center gap-1">
              <Award className="w-3 h-3" /> Solved
            </span>
          )}
        </button>

        {/* Expandable Quiz Content */}
        {showQuiz && (
          <div className="mt-3 p-4 rounded-2xl bg-[#0b0c16] border border-white/10 text-xs text-slate-200">
            <p className="font-bold text-white mb-3 leading-relaxed text-sm">
              {article.quiz.question}
            </p>

            <div className="space-y-2 mb-3">
              {article.quiz.options.map((option, idx) => {
                const isSelected = selectedQuizOption === idx;
                const isCorrect = idx === article.quiz.correct_index;
                let optionStyle =
                  'bg-[#131526] border-white/10 text-slate-200 hover:border-violet-400/50 hover:bg-white/5';

                if (quizAnswered) {
                  if (isCorrect) {
                    optionStyle =
                      'bg-emerald-500/20 border-emerald-400/60 text-emerald-200 font-semibold';
                  } else if (isSelected && !isCorrect) {
                    optionStyle =
                      'bg-rose-500/20 border-rose-400/60 text-rose-200 font-semibold';
                  } else {
                    optionStyle = 'opacity-45 bg-[#0e101c] border-white/5 text-slate-500';
                  }
                }

                return (
                  <button
                    key={idx}
                    disabled={quizAnswered}
                    onClick={() => handleSelectQuizOption(idx)}
                    className={`w-full text-left p-3 rounded-xl border transition-all text-xs flex items-center justify-between gap-2 ${optionStyle}`}
                  >
                    <span>{option}</span>
                    {quizAnswered && isCorrect && (
                      <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Explanation reveal */}
            {quizAnswered && (
              <div className="p-3 rounded-xl bg-[#131526] border border-white/10 text-slate-300 text-xs leading-relaxed">
                <span className="font-bold text-cyan-300">
                  {selectedQuizOption === article.quiz.correct_index
                    ? 'Nailed it! '
                    : selectedQuizOption !== null
                      ? 'Not quite — '
                      : 'Answer: '}
                </span>
                {article.quiz.explanation}
              </div>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
