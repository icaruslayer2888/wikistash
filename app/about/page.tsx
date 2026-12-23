import type { Metadata } from 'next';
import Link from 'next/link';
import { CC_BY_SA_URL, REPO_URL, SITE_URL } from '@/lib/site';

export const dynamic = 'force-static';

export const metadata: Metadata = {
  title: 'About & method — WikiStash',
  description:
    'How WikiStash picks and summarises Wikipedia stories, its licence and attribution, and how to report an error.',
  alternates: { canonical: `${SITE_URL}/about/` },
  openGraph: {
    title: 'About & method — WikiStash',
    description: 'How WikiStash picks and summarises Wikipedia stories.',
    url: `${SITE_URL}/about/`,
    type: 'website',
    images: [{ url: `${SITE_URL}/og.png`, alt: 'WikiStash' }],
  },
};

export default function AboutPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
      <h1 className="text-3xl font-extrabold tracking-tight text-white">About WikiStash</h1>
      <div className="mt-5 space-y-4 leading-relaxed text-slate-300">
        <p>
          WikiStash turns Wikipedia articles into bite-sized daily stories: a hook, a few idea
          cards, a takeaway and a quick quiz. No account, no paywall — read five ideas a day,
          keep a streak, stash what you want to remember.
        </p>
        <h2 className="pt-2 text-xl font-extrabold text-white">How stories are made</h2>
        <p>
          Each day an automated pipeline collects candidate articles from Wikipedia (featured,
          most-read and random articles, filtered for length and against list/disambiguation
          pages, deduplicated against everything already published). An AI model then summarises
          each article into idea cards and a quiz, and the result is published as static pages.
          Summaries are automated and can contain errors — every story links to its source
          article so you can check it.
        </p>
        <h2 className="pt-2 text-xl font-extrabold text-white">Licence &amp; attribution</h2>
        <p>
          Wikipedia text is available under{' '}
          <a className="text-cyan-300 underline" href={CC_BY_SA_URL}>
            CC BY-SA 4.0
          </a>
          . WikiStash stories are adaptations (condensed and reworded into cards and quizzes),
          attributed to the source article on every story page, and shared under the same
          licence. Images come via Wikimedia and may carry their own licences; see the source
          article for image credits.
        </p>
        <p>
          WikiStash is not affiliated with or endorsed by the Wikimedia Foundation. Wikipedia is
          a trademark of the Wikimedia Foundation.
        </p>
        <h2 className="pt-2 text-xl font-extrabold text-white">Corrections</h2>
        <p>
          Spotted a wrong fact or a broken quiz? Report it on{' '}
          <a className="text-cyan-300 underline" href={`${REPO_URL}/issues`}>
            GitHub issues
          </a>{' '}
          with the story link. Source-article fixes belong on Wikipedia itself.
        </p>
        <p className="flex flex-wrap gap-4 pt-2">
          <Link className="font-bold text-cyan-300" href="/">
            ← Today&apos;s stories
          </Link>
          <Link className="text-slate-300 underline" href="/privacy/">
            Privacy
          </Link>
        </p>
      </div>
    </main>
  );
}
