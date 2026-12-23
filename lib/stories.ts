// Server-only story loader for static generation (build time only).
// Reads the committed daily JSON feeds in public/data/by-date/*.json plus
// public/data/latest.json, dedupes by Wikipedia page id (newest date wins).
import fs from 'node:fs';
import path from 'node:path';
import type { ArticleDigest } from './types';
import { storySlug } from './site';

// Cap generated story pages so the daily build stays bounded as the archive
// grows (~50/day). Newest stories win. Raise via env when build budget allows.
const MAX_STORY_PAGES = Number(process.env.MAX_STORY_PAGES || 5000);

function readDigestFile(filePath: string): ArticleDigest[] {
  try {
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    return Array.isArray(parsed) ? (parsed as ArticleDigest[]) : [];
  } catch {
    return [];
  }
}

let cache: ArticleDigest[] | null = null;

export function getAllStories(): ArticleDigest[] {
  if (cache) return cache;
  const dataDir = path.join(process.cwd(), 'public', 'data');
  const byDateDir = path.join(dataDir, 'by-date');
  const byId = new Map<number, ArticleDigest>();

  const consider = (story: ArticleDigest) => {
    if (!story || typeof story.wikipedia_page_id !== 'number') return;
    if (!story.article_title || !Array.isArray(story.idea_cards)) return;
    const existing = byId.get(story.wikipedia_page_id);
    if (!existing || (story.published_date || '') >= (existing.published_date || '')) {
      byId.set(story.wikipedia_page_id, story);
    }
  };

  try {
    for (const name of fs.readdirSync(byDateDir).sort()) {
      if (!/^\d{4}-\d{2}-\d{2}\.json$/.test(name)) continue;
      for (const story of readDigestFile(path.join(byDateDir, name))) consider(story);
    }
  } catch {
    // by-date dir missing: fall through to latest.json only
  }
  for (const story of readDigestFile(path.join(dataDir, 'latest.json'))) consider(story);

  cache = Array.from(byId.values())
    .sort((a, b) => (b.published_date || '').localeCompare(a.published_date || ''))
    .slice(0, MAX_STORY_PAGES);
  return cache;
}

export function getLatestStories(limit = 50): ArticleDigest[] {
  const all = getAllStories();
  if (all.length === 0) return [];
  const latestDate = all[0].published_date;
  const todays = all.filter((s) => s.published_date === latestDate);
  return (todays.length >= 5 ? todays : all).slice(0, limit);
}

let slugCache: Map<string, ArticleDigest> | null = null;

export function getStoryBySlug(slug: string): ArticleDigest | undefined {
  if (!slugCache) {
    slugCache = new Map(getAllStories().map((s) => [storySlug(s), s]));
  }
  return slugCache.get(slug);
}
