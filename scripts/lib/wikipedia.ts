import { WikipediaCandidate } from './types';

const WIKI_SUMMARY_URL = 'https://en.wikipedia.org/api/rest_v1/page/random/summary';
const WIKI_PAGE_SUMMARY_BASE = 'https://en.wikipedia.org/api/rest_v1/page/summary';
const WIKI_FEATURED_BASE = 'https://en.wikipedia.org/api/rest_v1/feed/featured';
const WIKI_TOP_VIEWS_BASE =
  'https://wikimedia.org/api/rest_v1/metrics/pageviews/top/en.wikipedia/all-access';
const WIKI_QUERY_URL = 'https://en.wikipedia.org/w/api.php';
const USER_AGENT = 'WikiStashBot/1.0 (https://wikistash.pages.dev; contact@wikistash.app)';

const BLOCKED_TITLE_PREFIXES = [
  'List of ',
  'Lists of ',
  'Index of ',
  'Outline of ',
  'Timeline of ',
  'Deaths in ',
  'Category:',
  'Template:',
  'Portal:',
  'Wikipedia:',
  'Special:',
  'File:',
  'Draft:',
  'Help:',
];

const BLOCKED_EXACT_TITLES = new Set([
  'Main Page',
  'Wikipedia',
  'Google',
  'YouTube',
  'Facebook',
  'Pornhub',
  'XHamster',
  'XNXX',
]);

interface WikiSummaryLike {
  pageid?: number;
  title?: string;
  normalizedtitle?: string;
  description?: string;
  content_urls?: { desktop?: { page?: string } };
  thumbnail?: { source?: string };
}

function isLowSignalCandidate(title: string, description: string): boolean {
  if (!title || !description.trim()) return true;
  if (BLOCKED_EXACT_TITLES.has(title)) return true;
  if (/^\d{4}$/.test(title.trim())) return true;
  if (BLOCKED_TITLE_PREFIXES.some((prefix) => title.startsWith(prefix))) return true;
  const descLower = description.toLowerCase();
  if (
    descLower.includes('disambiguation') ||
    descLower.includes('wikimedia list article') ||
    descLower.includes('wikipedia list')
  ) {
    return true;
  }
  return false;
}

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function utcDateParts(daysAgo: number): { year: string; month: string; day: string } {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - daysAgo);
  return {
    year: String(d.getUTCFullYear()),
    month: String(d.getUTCMonth() + 1).padStart(2, '0'),
    day: String(d.getUTCDate()).padStart(2, '0'),
  };
}

async function fetchFullArticleExtract(pageId: number): Promise<string> {
  const params = new URLSearchParams({
    action: 'query',
    pageids: String(pageId),
    prop: 'extracts',
    explaintext: '1',
    exsectionformat: 'plain',
    format: 'json',
    origin: '*',
  });

  const res = await fetch(`${WIKI_QUERY_URL}?${params.toString()}`, {
    headers: { 'User-Agent': USER_AGENT },
  });

  if (!res.ok) {
    throw new Error(`Wikipedia extracts API error: ${res.status} ${res.statusText}`);
  }

  const data = (await res.json()) as {
    query?: {
      pages?: Record<string, { extract?: string }>;
    };
  };

  return data.query?.pages?.[String(pageId)]?.extract?.trim() || '';
}

async function tryCollectSummary(
  summary: WikiSummaryLike,
  seenIds: Set<number>,
  minWords: number,
  collected: WikipediaCandidate[],
  targetCount: number,
  sourceLabel: string
): Promise<boolean> {
  const pageId = summary.pageid;
  const title = (summary.normalizedtitle || summary.title || '').trim();
  const description = (summary.description || '').trim();

  if (!pageId || seenIds.has(pageId) || isLowSignalCandidate(title, description)) {
    return false;
  }

  seenIds.add(pageId);

  const extractText = await fetchFullArticleExtract(pageId);
  const wordCount = countWords(extractText);
  if (wordCount < minWords) {
    return false;
  }

  const url =
    summary.content_urls?.desktop?.page ||
    `https://en.wikipedia.org/?curid=${pageId}`;

  collected.push({
    pageId,
    title,
    description,
    url,
    thumbnailUrl: summary.thumbnail?.source || null,
    extractText,
    wordCount,
  });

  if (collected.length % 5 === 0 || collected.length === targetCount) {
    console.log(
      `Sampling articles (${sourceLabel}): ${collected.length}/${targetCount} collected`
    );
  }

  return true;
}

async function fetchFeaturedFeedSummaries(daysAgo: number): Promise<WikiSummaryLike[]> {
  const { year, month, day } = utcDateParts(daysAgo);
  const url = `${WIKI_FEATURED_BASE}/${year}/${month}/${day}`;

  try {
    const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
    if (!res.ok) return [];

    const data = (await res.json()) as {
      tfa?: WikiSummaryLike;
      mostread?: { articles?: WikiSummaryLike[] };
      onthisday?: Array<{ pages?: WikiSummaryLike[] }>;
    };

    const summaries: WikiSummaryLike[] = [];
    if (data.tfa) summaries.push(data.tfa);
    if (Array.isArray(data.mostread?.articles)) {
      summaries.push(...data.mostread.articles);
    }
    if (Array.isArray(data.onthisday)) {
      for (const item of data.onthisday.slice(0, 12)) {
        if (Array.isArray(item.pages) && item.pages[0]) {
          summaries.push(item.pages[0]);
        }
      }
    }
    return summaries;
  } catch (err) {
    console.warn(`[Featured Feed Warning] ${year}-${month}-${day}: ${(err as Error)?.message || err}`);
    return [];
  }
}

async function fetchTopPageviewTitles(daysAgo: number): Promise<string[]> {
  const { year, month, day } = utcDateParts(daysAgo);
  const url = `${WIKI_TOP_VIEWS_BASE}/${year}/${month}/${day}`;

  try {
    const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
    if (!res.ok) return [];

    const data = (await res.json()) as {
      items?: Array<{ articles?: Array<{ article?: string }> }>;
    };

    return (data.items?.[0]?.articles || [])
      .map((a) => a.article)
      .filter((t): t is string => Boolean(t))
      .slice(0, 80);
  } catch (err) {
    console.warn(`[Top Pageviews Warning] ${year}-${month}-${day}: ${(err as Error)?.message || err}`);
    return [];
  }
}

export async function fetchQualityWikipediaArticles(
  targetCount: number,
  excludedPageIds: Set<number> = new Set(),
  minWords: number = 450
): Promise<WikipediaCandidate[]> {
  const collected: WikipediaCandidate[] = [];
  const seenIds = new Set<number>(excludedPageIds);

  // 1. Pull Featured, Most-Read, and On-This-Day articles (yesterday & 2 days ago UTC)
  for (const daysAgo of [1, 2]) {
    if (collected.length >= targetCount) break;
    const summaries = await fetchFeaturedFeedSummaries(daysAgo);
    for (const summary of summaries) {
      if (collected.length >= targetCount) break;
      try {
        await tryCollectSummary(summary, seenIds, minWords, collected, targetCount, 'featured/trending');
        await new Promise((r) => setTimeout(r, 80));
      } catch (err) {
        console.warn(`[Wiki Featured Warning] ${(err as Error)?.message || err}`);
      }
    }
  }

  // 2. Backfill from Wikimedia Top Pageviews if still below targetCount
  if (collected.length < targetCount) {
    const topTitles = await fetchTopPageviewTitles(2);
    for (const rawTitle of topTitles) {
      if (collected.length >= targetCount) break;
      const cleanTitle = rawTitle.replace(/_/g, ' ');
      if (BLOCKED_EXACT_TITLES.has(cleanTitle) || BLOCKED_TITLE_PREFIXES.some((p) => cleanTitle.startsWith(p))) {
        continue;
      }
      try {
        const res = await fetch(`${WIKI_PAGE_SUMMARY_BASE}/${encodeURIComponent(rawTitle)}`, {
          headers: { 'User-Agent': USER_AGENT },
        });
        if (!res.ok) continue;
        const summary = (await res.json()) as WikiSummaryLike;
        await tryCollectSummary(summary, seenIds, minWords, collected, targetCount, 'top-views');
        await new Promise((r) => setTimeout(r, 90));
      } catch (err) {
        console.warn(`[Wiki TopViews Warning] ${(err as Error)?.message || err}`);
      }
    }
  }

  // 3. Random summary fallback for any remaining slots
  const maxRandomAttempts = Math.max(150, (targetCount - collected.length) * 8);
  let attempts = 0;

  while (collected.length < targetCount && attempts < maxRandomAttempts) {
    attempts++;
    try {
      const summaryRes = await fetch(WIKI_SUMMARY_URL, {
        headers: { 'User-Agent': USER_AGENT },
      });

      if (!summaryRes.ok) {
        await new Promise((r) => setTimeout(r, 250));
        continue;
      }

      const summary = (await summaryRes.json()) as WikiSummaryLike;
      const added = await tryCollectSummary(
        summary,
        seenIds,
        minWords,
        collected,
        targetCount,
        'random-backfill'
      );
      await new Promise((r) => setTimeout(r, added ? 120 : 80));
    } catch (err) {
      console.warn(`[Wiki Sampling Warning] Attempt ${attempts}: ${(err as Error)?.message || err}`);
      await new Promise((r) => setTimeout(r, 250));
    }
  }

  return collected;
}
