import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CC_BY_SA_URL, SITE_NAME, SITE_URL, storyPath, storySlug, truncate } from '@/lib/site';
import { getAllStories, getStoryBySlug } from '@/lib/stories';

export const dynamic = 'force-static';
export const dynamicParams = false;

export function generateStaticParams() {
  return getAllStories().map((story) => ({ slug: storySlug(story) }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const story = getStoryBySlug(params.slug);
  if (!story) return {};
  const title = `${story.article_title} — WikiStash`;
  const description = truncate(story.hook || story.idea_cards[0]?.insight || title);
  const url = `${SITE_URL}${storyPath(story)}`;
  const image = story.thumbnail_url || `${SITE_URL}/og.png`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      siteName: SITE_NAME,
      type: 'article',
      publishedTime: story.published_date,
      images: [{ url: image, alt: story.article_title }],
    },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  };
}

export default function StoryPage({ params }: { params: { slug: string } }) {
  const story = getStoryBySlug(params.slug);
  if (!story) notFound();
  const url = `${SITE_URL}${storyPath(story)}`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: story.article_title,
    description: truncate(story.hook || '', 300),
    datePublished: story.published_date,
    url,
    image: story.thumbnail_url || `${SITE_URL}/og.png`,
    author: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
    publisher: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
    isBasedOn: story.wikipedia_url,
    license: CC_BY_SA_URL,
  };

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <p className="text-xs font-bold uppercase tracking-wider text-cyan-300">
        {story.category} · {story.published_date} · {story.read_time_minutes} min
      </p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
        {story.article_title}
      </h1>
      <p className="mt-4 rounded-2xl border border-white/10 bg-[#0b0c16] p-4 text-slate-200">
        {story.hook}
      </p>
      {story.thumbnail_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={story.thumbnail_url}
          alt={story.article_title}
          loading="lazy"
          className="mt-6 max-h-80 w-full rounded-3xl border border-white/10 object-cover"
        />
      ) : null}

      <div className="mt-6 space-y-4">
        {story.idea_cards.map((card) => (
          <section
            key={card.card_number}
            className="rounded-3xl border border-white/10 bg-[#121322] p-5 sm:p-6"
          >
            <h2 className="text-lg font-extrabold text-white">{card.title}</h2>
            <p className="mt-2 leading-relaxed text-slate-300">{card.insight}</p>
            <p className="mt-3 rounded-xl border border-violet-400/30 bg-[#090a14] p-3 font-semibold text-slate-100">
              {card.key_takeaway}
            </p>
          </section>
        ))}
      </div>

      {story.quiz ? (
        <section className="mt-6 rounded-3xl border border-white/10 bg-[#121322] p-5 sm:p-6">
          <h2 className="text-lg font-extrabold text-white">Quick quiz</h2>
          <p className="mt-2 text-slate-200">{story.quiz.question}</p>
          <ol className="mt-3 list-decimal space-y-1 pl-5 text-slate-300">
            {story.quiz.options.map((option) => (
              <li key={option}>{option}</li>
            ))}
          </ol>
          <details className="mt-3 text-sm text-slate-300">
            <summary className="cursor-pointer font-bold text-cyan-300">Show answer</summary>
            <p className="mt-2">
              {story.quiz.options[story.quiz.correct_index]} — {story.quiz.explanation}
            </p>
          </details>
        </section>
      ) : null}

      <footer className="mt-8 space-y-3 border-t border-white/10 pt-5 text-sm text-slate-400">
        <p>
          Summarised and adapted from the Wikipedia article{' '}
          <a className="text-cyan-300 underline" href={story.wikipedia_url}>
            “{story.article_title}”
          </a>{' '}
          (changes: condensed into idea cards and a quiz). Wikipedia text is available under{' '}
          <a className="text-cyan-300 underline" href={CC_BY_SA_URL}>
            CC BY-SA 4.0
          </a>
          ; this adaptation is shared under the same licence. Any image shown comes via
          Wikimedia and may carry its own licence — see the source article for credits.
        </p>
        <p>
          WikiStash is not affiliated with or endorsed by the Wikimedia Foundation. Wikipedia is
          a trademark of the Wikimedia Foundation.
        </p>
        <p className="flex flex-wrap gap-4">
          <Link className="font-bold text-cyan-300" href="/">
            ← Today&apos;s stories
          </Link>
          <Link className="text-slate-300 underline" href="/about/">
            About &amp; method
          </Link>
          <Link className="text-slate-300 underline" href="/privacy/">
            Privacy
          </Link>
        </p>
      </footer>
    </main>
  );
}
