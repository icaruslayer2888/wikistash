import { ArticleCategory } from './types';

export interface CategoryTheme {
  label: ArticleCategory;
  emoji: string;
  shortLabel: string;
  text: string;
  badgeBg: string;
  border: string;
  glow: string;
  gradient: string;
  cardBorder: string;
  pillActive: string;
}

export const CATEGORIES: Array<{ value: 'All' | ArticleCategory; label: string; emoji: string }> = [
  { value: 'All', label: 'All Drops', emoji: '✨' },
  { value: 'Science & Tech', label: 'Science & Tech', emoji: '🚀' },
  { value: 'History & Culture', label: 'History & Culture', emoji: '🏛️' },
  { value: 'Psychology & Philosophy', label: 'Mind & Psych', emoji: '🧠' },
  { value: 'Biography', label: 'Icons & Bios', emoji: '⚡' },
  { value: 'Nature & Space', label: 'Nature & Space', emoji: '🌌' },
  { value: 'Society & Economics', label: 'Society & Money', emoji: '🌍' },
];

export const CATEGORY_THEMES: Record<ArticleCategory, CategoryTheme> = {
  'Science & Tech': {
    label: 'Science & Tech',
    emoji: '🚀',
    shortLabel: 'Science & Tech',
    text: 'text-cyan-300',
    badgeBg: 'bg-cyan-500/15 text-cyan-200 border-cyan-400/30',
    border: 'border-cyan-400/35',
    glow: 'shadow-cyan-500/15',
    gradient: 'from-cyan-400 via-sky-400 to-indigo-400',
    cardBorder: 'hover:border-cyan-400/50',
    pillActive: 'bg-cyan-400 text-slate-950 shadow-cyan-500/25',
  },
  'History & Culture': {
    label: 'History & Culture',
    emoji: '🏛️',
    shortLabel: 'History & Culture',
    text: 'text-amber-300',
    badgeBg: 'bg-amber-500/15 text-amber-200 border-amber-400/30',
    border: 'border-amber-400/35',
    glow: 'shadow-amber-500/15',
    gradient: 'from-amber-400 via-orange-400 to-rose-400',
    cardBorder: 'hover:border-amber-400/50',
    pillActive: 'bg-amber-400 text-slate-950 shadow-amber-500/25',
  },
  'Psychology & Philosophy': {
    label: 'Psychology & Philosophy',
    emoji: '🧠',
    shortLabel: 'Mind & Psych',
    text: 'text-violet-300',
    badgeBg: 'bg-violet-500/15 text-violet-200 border-violet-400/30',
    border: 'border-violet-400/35',
    glow: 'shadow-violet-500/15',
    gradient: 'from-violet-400 via-fuchsia-400 to-pink-400',
    cardBorder: 'hover:border-violet-400/50',
    pillActive: 'bg-violet-400 text-slate-950 shadow-violet-500/25',
  },
  'Biography': {
    label: 'Biography',
    emoji: '⚡',
    shortLabel: 'Icons & Bios',
    text: 'text-pink-300',
    badgeBg: 'bg-pink-500/15 text-pink-200 border-pink-400/30',
    border: 'border-pink-400/35',
    glow: 'shadow-pink-500/15',
    gradient: 'from-pink-400 via-rose-400 to-orange-400',
    cardBorder: 'hover:border-pink-400/50',
    pillActive: 'bg-pink-400 text-slate-950 shadow-pink-500/25',
  },
  'Nature & Space': {
    label: 'Nature & Space',
    emoji: '🌌',
    shortLabel: 'Nature & Space',
    text: 'text-emerald-300',
    badgeBg: 'bg-emerald-500/15 text-emerald-200 border-emerald-400/30',
    border: 'border-emerald-400/35',
    glow: 'shadow-emerald-500/15',
    gradient: 'from-emerald-400 via-teal-400 to-cyan-400',
    cardBorder: 'hover:border-emerald-400/50',
    pillActive: 'bg-emerald-400 text-slate-950 shadow-emerald-500/25',
  },
  'Society & Economics': {
    label: 'Society & Economics',
    emoji: '🌍',
    shortLabel: 'Society & Money',
    text: 'text-indigo-300',
    badgeBg: 'bg-indigo-500/15 text-indigo-200 border-indigo-400/30',
    border: 'border-indigo-400/35',
    glow: 'shadow-indigo-500/15',
    gradient: 'from-indigo-400 via-blue-400 to-cyan-400',
    cardBorder: 'hover:border-indigo-400/50',
    pillActive: 'bg-indigo-400 text-slate-950 shadow-indigo-500/25',
  },
};

export function getCategoryTheme(category: ArticleCategory): CategoryTheme {
  return CATEGORY_THEMES[category] || CATEGORY_THEMES['Science & Tech'];
}
