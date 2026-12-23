import type { MetadataRoute } from 'next';
import { SITE_URL, storyPath } from '@/lib/site';
import { getAllStories } from '@/lib/stories';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const stories = getAllStories();
  const latestDate = stories[0]?.published_date;
  const staticPages: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, lastModified: latestDate, changeFrequency: 'daily', priority: 1 },
    { url: `${SITE_URL}/about/`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${SITE_URL}/privacy/`, changeFrequency: 'monthly', priority: 0.3 },
  ];
  const storyPages: MetadataRoute.Sitemap = stories.map((story) => ({
    url: `${SITE_URL}${storyPath(story)}`,
    lastModified: story.published_date || undefined,
    changeFrequency: 'monthly',
    priority: story.published_date === latestDate ? 0.8 : 0.6,
  }));
  return [...staticPages, ...storyPages];
}
