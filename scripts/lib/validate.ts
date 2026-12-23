// Pre-publish validation gate for the daily digest batch.
// Pure functions, no I/O: safe to unit-test and to run in dry-run mode.
//
// Wire into scripts/ingest-daily.ts after batchSummarizeArticles():
//   import { validateDigests, normalizeDigests } from './lib/validate';
//   const digests = normalizeDigests(await batchSummarizeArticles(...));
//   const report = validateDigests(digests);
//   console.log(report.summary);
//   if (process.env.VALIDATION_STRICT === '1' && report.errors.length) {
//     throw new Error(`Validation gate failed:\n${report.errors.join('\n')}`);
//   }
// Default is warn-only so a bad day is visible in logs without silently
// stopping the site updating; flip VALIDATION_STRICT=1 once quotas hold.
import type { ArticleCategory, ArticleDigest } from './types';

export const CATEGORIES: ArticleCategory[] = [
  'Science & Tech',
  'History & Culture',
  'Psychology & Philosophy',
  'Biography',
  'Nature & Space',
  'Society & Economics',
];

/** Target share per category for a 50-story day (audit quotas, mapped to
 *  the category names actually used in code). Tolerance is ±1 story at 50. */
export const CATEGORY_QUOTAS: Record<ArticleCategory, number> = {
  'Science & Tech': 9,
  'History & Culture': 9,
  'Psychology & Philosophy': 8,
  Biography: 8,
  'Nature & Space': 8,
  'Society & Economics': 8,
};

// Sensitive subjects that must not be packaged as upbeat trivia with a
// curiosity hook + quiz. Matched against title + hook + card text.
const SENSITIVE_PATTERNS: RegExp[] = [
  /\bchild (abuse|sexual|pornograph)/i,
  /\b(rape|raped|sexual assault|sexually assaulted)\b/i,
  /\b(suicide|self-harm|killed (himself|herself|themselves))\b/i,
  /\b(mass shooting|school shooting|plane crash|air disaster)\b/i,
  /\b(murdered child|child murder|infanticide)\b/i,
];

export interface ValidationReport {
  ok: boolean;
  errors: string[];
  warnings: string[];
  categoryCounts: Record<string, number>;
  summary: string;
}

function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

/** Honest reading time from the actual card text (words / 200, min 1). */
export function computeReadTimeMinutes(digest: ArticleDigest): number {
  const words =
    wordCount(digest.hook || '') +
    digest.idea_cards.reduce(
      (sum, card) => sum + wordCount(card.title) + wordCount(card.insight) + wordCount(card.key_takeaway),
      0
    );
  return Math.max(1, Math.round(words / 200));
}

export function normalizeDigests(digests: ArticleDigest[]): ArticleDigest[] {
  return digests.map((d) => ({ ...d, read_time_minutes: computeReadTimeMinutes(d) }));
}

export function isSensitiveDigest(digest: ArticleDigest): boolean {
  const text = [
    digest.article_title,
    digest.hook,
    ...digest.idea_cards.flatMap((c) => [c.title, c.insight]),
  ].join(' ');
  return SENSITIVE_PATTERNS.some((re) => re.test(text));
}

export function validateDigests(digests: ArticleDigest[]): ValidationReport {
  const errors: string[] = [];
  const warnings: string[] = [];
  const categoryCounts: Record<string, number> = Object.fromEntries(
    CATEGORIES.map((c) => [c, 0])
  );

  const seenIds = new Set<number>();
  const seenTitles = new Set<string>();

  for (const d of digests) {
    if (seenIds.has(d.wikipedia_page_id)) {
      errors.push(`Duplicate page id ${d.wikipedia_page_id} (${d.article_title})`);
    }
    seenIds.add(d.wikipedia_page_id);

    const titleKey = d.article_title.trim().toLowerCase();
    if (seenTitles.has(titleKey)) errors.push(`Duplicate title: ${d.article_title}`);
    seenTitles.add(titleKey);

    if (!(d.category in categoryCounts)) {
      errors.push(`Unknown category "${d.category}" (${d.article_title})`);
    } else {
      categoryCounts[d.category] += 1;
    }

    if (!d.wikipedia_url?.startsWith('https://')) {
      errors.push(`Missing source URL (${d.article_title})`);
    }
    if (!d.hook?.trim()) errors.push(`Missing hook (${d.article_title})`);
    if (!Array.isArray(d.idea_cards) || d.idea_cards.length < 3) {
      errors.push(`Fewer than 3 idea cards (${d.article_title})`);
    }
    if (!d.quiz || d.quiz.options?.length !== 3) {
      errors.push(`Quiz must have exactly 3 options (${d.article_title})`);
    } else if (new Set(d.quiz.options.map((o) => o.trim().toLowerCase())).size !== 3) {
      errors.push(`Quiz options are not distinct (${d.article_title})`);
    }
    // Algorithmic fallback digests (no AI) have tell-tale placeholder text.
    if (d.quiz?.options?.includes('Unrelated peripheral documentation')) {
      warnings.push(`Fallback (non-AI) digest published: ${d.article_title}`);
    }
    if (isSensitiveDigest(d)) {
      errors.push(
        `Sensitive subject packaged as trivia — exclude or sober treatment only: ${d.article_title}`
      );
    }
  }

  // Quota check, scaled to batch size. Zero in any category is a blocker.
  const total = digests.length;
  if (total >= 12) {
    for (const category of CATEGORIES) {
      const count = categoryCounts[category];
      const target = Math.round((CATEGORY_QUOTAS[category] / 50) * total);
      if (count === 0) {
        errors.push(`Category "${category}" has 0/${total} stories (target ~${target})`);
      } else if (Math.abs(count - target) > Math.max(2, Math.round(total * 0.08))) {
        warnings.push(
          `Category "${category}" has ${count}/${total} stories (target ~${target})`
        );
      }
    }
  }

  const countsLine = CATEGORIES.map((c) => `${c}: ${categoryCounts[c]}`).join(' · ');
  const summary = [
    `Validation: ${total} stories | ${countsLine}`,
    errors.length ? `ERRORS (${errors.length}):\n- ${errors.join('\n- ')}` : 'Errors: none',
    warnings.length ? `Warnings (${warnings.length}):\n- ${warnings.join('\n- ')}` : 'Warnings: none',
  ].join('\n');

  return { ok: errors.length === 0, errors, warnings, categoryCounts, summary };
}

/**
 * Pick a quota-balanced subset from an oversampled batch.
 * Phase-2 wiring: fetch/summarise ~75 candidates, then publish
 * selectBalancedDigests(digests, 50). Sensitive digests are dropped first.
 */
export function selectBalancedDigests(
  digests: ArticleDigest[],
  limit: number
): ArticleDigest[] {
  const pool = digests.filter((d) => !isSensitiveDigest(d));
  const selected: ArticleDigest[] = [];
  const byCategory = new Map<ArticleCategory, ArticleDigest[]>();
  for (const category of CATEGORIES) {
    byCategory.set(category, pool.filter((d) => d.category === category));
  }
  // Round-robin by quota weight until limit or pool exhausted.
  const order = [...CATEGORIES].sort(
    (a, b) => CATEGORY_QUOTAS[b] - CATEGORY_QUOTAS[a]
  );
  let progressed = true;
  while (selected.length < limit && progressed) {
    progressed = false;
    for (const category of order) {
      if (selected.length >= limit) break;
      const next = byCategory.get(category)?.shift();
      if (next) {
        selected.push(next);
        progressed = true;
      }
    }
  }
  return selected;
}
