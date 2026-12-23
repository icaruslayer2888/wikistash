// Server component: crawlable list of today's stories with real links to the
// static story pages. Rendered into the homepage HTML at build time so search
// engines and no-JS visitors see actual content, not just "Loading...".
import Link from 'next/link';
import { CC_BY_SA_URL, storyPath } from '@/lib/site';
import { getLatestStories } from '@/lib/stories';

export function TodaysStories() {
  const stories = getLatestStories(50);
  if (stories.length === 0) return null;
  const date = stories[0].published_date;
  return (
    <section className="mx-auto w-full max-w-7xl px-4 pb-10 sm:px-6 lg:px-8">
      <h2 className="text-xl font-extrabold text-white">
        Today&apos;s stories{date ? ` — ${date}` : ''}
      </h2>
      <p className="mt-1 text-sm text-slate-400">
        Every story also has its own page you can share or bookmark.
      </p>
      <ul className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
        {stories.map((story) => (
          <li
            key={story.wikipedia_page_id}
            className="rounded-2xl border border-white/10 bg-[#121322] p-4"
          >
            <Link
              href={storyPath(story)}
              className="font-bold text-white hover:text-cyan-200"
            >
              {story.article_title}
            </Link>
            <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-cyan-300">
              {story.category}
            </p>
            <p className="mt-1 text-sm leading-relaxed text-slate-300">{story.hook}</p>
          </li>
        ))}
      </ul>
      <footer className="mt-8 space-y-2 border-t border-white/10 pt-5 text-sm text-slate-400">
        <p>
          Stories are summarised and adapted from Wikipedia, attributed on each story page, and
          shared under{' '}
          <a className="text-cyan-300 underline" href={CC_BY_SA_URL}>
            CC BY-SA 4.0
          </a>
          . WikiStash is not affiliated with or endorsed by the Wikimedia Foundation.
        </p>
        <p className="flex flex-wrap gap-4">
          <Link className="text-slate-300 underline" href="/about/">
            About &amp; method
          </Link>
          <Link className="text-slate-300 underline" href="/privacy/">
            Privacy
          </Link>
        </p>
      </footer>
    </section>
  );
}
