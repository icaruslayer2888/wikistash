import { ArticleDigest, IdeaCard } from './types';
import { SITE_URL, storyPath } from './site';

/** Canonical shareable URL: the static story page (not /?story=<id>). */
export function getStoryShareUrl(article: ArticleDigest): string {
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : SITE_URL;
  return `${origin}${storyPath(article)}`;
}

export async function shareOrCopyCard(
  article: ArticleDigest,
  card: IdeaCard
): Promise<'shared' | 'copied' | 'failed'> {
  const storyUrl = getStoryShareUrl(article);
  const text = `💡 "${card.title}" — ${article.article_title}\n${card.insight}\n\n🔑 ${card.key_takeaway}\n\n${storyUrl}`;

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: `${card.title} • WikiStash`,
        text: `${card.insight}\n\n🔑 ${card.key_takeaway}`,
        url: storyUrl,
      });
      return 'shared';
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') {
        return 'failed';
      }
    }
  }

  try {
    await navigator.clipboard.writeText(text);
    return 'copied';
  } catch {
    return 'failed';
  }
}
