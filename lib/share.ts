import { ArticleDigest, IdeaCard } from './types';

export function getStoryShareUrl(pageId: number, fallbackUrl: string): string {
  if (typeof window === 'undefined') return fallbackUrl;
  return `${window.location.origin}/?story=${pageId}`;
}

export async function shareOrCopyCard(
  article: ArticleDigest,
  card: IdeaCard
): Promise<'shared' | 'copied' | 'failed'> {
  const storyUrl = getStoryShareUrl(article.wikipedia_page_id, article.wikipedia_url);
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
