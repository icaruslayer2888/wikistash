// Shared site constants + slug helpers. Client-safe: no fs imports here.
export const SITE_URL = 'https://wikistash.pages.dev';
export const SITE_NAME = 'WikiStash';
export const SITE_TITLE = 'WikiStash — Bite-Sized Daily Brain Fuel';
export const SITE_DESCRIPTION =
  'Daily bite-sized stories from Wikipedia: 3-minute idea cards, takeaways and quick quizzes. Read, quiz, stash, repeat.';
export const REPO_URL = 'https://github.com/icaruslayer2888/wikistash';
export const CC_BY_SA_URL = 'https://creativecommons.org/licenses/by-sa/4.0/';

export function slugifyTitle(title: string): string {
  const slug = title
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/g, '');
  return slug || 'story';
}

/** Stable, unique story slug: title slug + Wikipedia page id. */
export function storySlug(article: {
  article_title: string;
  wikipedia_page_id: number;
}): string {
  return `${slugifyTitle(article.article_title)}-${article.wikipedia_page_id}`;
}

export function storyPath(article: {
  article_title: string;
  wikipedia_page_id: number;
}): string {
  return `/story/${storySlug(article)}/`;
}

export function truncate(text: string, max = 155): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).replace(/\s+\S*$/, '')}…`;
}
