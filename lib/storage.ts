import { StashedIdea, UserStats } from './types';

const STASH_KEY = 'wikistash_saved_ideas_v1';
const STATS_KEY = 'wikistash_user_stats_v1';
const QUIZ_KEY = 'wikistash_quiz_answers_v1';
const READ_CARDS_KEY = 'wikistash_read_cards_v1';

export const DAILY_GOAL_TARGET = 5;

function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayString(): string {
  return formatLocalDate(new Date());
}

function getYesterdayString(): string {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  return formatLocalDate(yesterday);
}

export function loadStashedIdeas(): StashedIdea[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STASH_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveStashedIdeas(ideas: StashedIdea[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STASH_KEY, JSON.stringify(ideas));
  } catch {}
}

export function isIdeaStashed(articleId: number, cardNumber: number): boolean {
  const ideas = loadStashedIdeas();
  const id = `${articleId}-${cardNumber}`;
  return ideas.some((item) => item.id === id);
}

export function toggleStashIdea(item: Omit<StashedIdea, 'saved_at'>): boolean {
  const ideas = loadStashedIdeas();
  const exists = ideas.some((i) => i.id === item.id);

  let updated: StashedIdea[];
  if (exists) {
    updated = ideas.filter((i) => i.id !== item.id);
  } else {
    updated = [
      {
        ...item,
        saved_at: new Date().toISOString(),
      },
      ...ideas,
    ];
  }

  saveStashedIdeas(updated);
  return !exists; // returns true if now stashed, false if removed
}

export function loadUserStats(): UserStats {
  const defaultStats: UserStats = {
    streak: 0,
    longestStreak: 0,
    lastReadDate: '',
    ideasReadToday: 0,
    quizzesSolved: 0,
    totalIdeasRead: 0,
  };

  if (typeof window === 'undefined') return defaultStats;

  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) return defaultStats;

    const parsed: UserStats = JSON.parse(raw);
    const today = getTodayString();

    if (parsed.lastReadDate === today) {
      return parsed;
    }

    const yesterdayStr = getYesterdayString();
    if (parsed.lastReadDate === yesterdayStr) {
      // Consecutive day: preserve streak until today's first activity
      return {
        ...parsed,
        ideasReadToday: 0,
      };
    }

    // Streak broken or not started yet
    return {
      ...parsed,
      streak: 0,
      ideasReadToday: 0,
    };
  } catch {
    return defaultStats;
  }
}

function saveUserStats(stats: UserStats): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {}
}

function resolveStreakOnActivity(current: UserStats): number {
  const today = getTodayString();
  if (current.lastReadDate === today) {
    return Math.max(1, current.streak);
  }
  const yesterdayStr = getYesterdayString();
  if (current.lastReadDate === yesterdayStr && current.streak > 0) {
    return current.streak + 1;
  }
  return 1;
}

function buildUpdatedStats(
  current: UserStats,
  delta: { ideas?: number; quizzes?: number }
): UserStats {
  const nextStreak = resolveStreakOnActivity(current);
  const nextLongest = Math.max(current.longestStreak ?? 0, nextStreak);
  return {
    ...current,
    streak: nextStreak,
    longestStreak: nextLongest,
    lastReadDate: getTodayString(),
    ideasReadToday: current.ideasReadToday + (delta.ideas ?? 0),
    totalIdeasRead: current.totalIdeasRead + (delta.ideas ?? 0),
    quizzesSolved: current.quizzesSolved + (delta.quizzes ?? 0),
  };
}

export function incrementIdeasRead(): UserStats {
  const current = loadUserStats();
  const updated = buildUpdatedStats(current, { ideas: 1 });
  saveUserStats(updated);
  return updated;
}

export function markIdeaCardRead(articleId: number, cardNumber: number): UserStats {
  if (typeof window === 'undefined') return loadUserStats();
  const today = getTodayString();
  const cardId = `${articleId}-${cardNumber}`;

  try {
    const raw = localStorage.getItem(READ_CARDS_KEY);
    const parsed: { date?: string; ids?: string[] } = raw ? JSON.parse(raw) : {};
    const ids = parsed.date === today && Array.isArray(parsed.ids) ? parsed.ids : [];

    if (ids.includes(cardId)) {
      return loadUserStats();
    }

    localStorage.setItem(
      READ_CARDS_KEY,
      JSON.stringify({ date: today, ids: [...ids, cardId] })
    );
  } catch {}

  return incrementIdeasRead();
}

export function recordQuizSolved(articleId: number): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = localStorage.getItem(QUIZ_KEY);
    const solved: number[] = raw ? JSON.parse(raw) : [];
    if (!solved.includes(articleId)) {
      solved.push(articleId);
      localStorage.setItem(QUIZ_KEY, JSON.stringify(solved));

      const current = loadUserStats();
      const updated = buildUpdatedStats(current, { quizzes: 1 });
      saveUserStats(updated);
    }
  } catch {}
}

export function isQuizSolved(articleId: number): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = localStorage.getItem(QUIZ_KEY);
    const solved: number[] = raw ? JSON.parse(raw) : [];
    return solved.includes(articleId);
  } catch {
    return false;
  }
}
