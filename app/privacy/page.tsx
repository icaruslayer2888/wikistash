import type { Metadata } from 'next';
import Link from 'next/link';
import { SITE_URL } from '@/lib/site';

export const dynamic = 'force-static';

export const metadata: Metadata = {
  title: 'Privacy — WikiStash',
  description:
    'WikiStash has no accounts. Your streak, stash and quiz progress are stored only in your browser.',
  alternates: { canonical: `${SITE_URL}/privacy/` },
  openGraph: {
    title: 'Privacy — WikiStash',
    description: 'No accounts. Progress is stored only in your browser.',
    url: `${SITE_URL}/privacy/`,
    type: 'website',
    images: [{ url: `${SITE_URL}/og.png`, alt: 'WikiStash' }],
  },
};

export default function PrivacyPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
      <h1 className="text-3xl font-extrabold tracking-tight text-white">Privacy</h1>
      <div className="mt-5 space-y-4 leading-relaxed text-slate-300">
        <p>
          WikiStash has no accounts and does not ask for your name, email or phone number. There
          is nothing to sign up for.
        </p>
        <h2 className="pt-2 text-xl font-extrabold text-white">Stored on your device</h2>
        <p>
          Your streak, daily progress, saved (“stashed”) cards, read cards and solved quizzes are
          stored in your browser&apos;s local storage on this device only. They are not sent to
          WikiStash. Clearing your browser data, or switching device or browser, will reset your
          streak and stash.
        </p>
        <h2 className="pt-2 text-xl font-extrabold text-white">Hosting</h2>
        <p>
          The site is served as static pages by Cloudflare Pages. Like any web host, Cloudflare
          may process standard request data (such as IP address and browser type) to deliver the
          site and protect it from abuse, under Cloudflare&apos;s own privacy policy. Story images
          load from Wikimedia servers, and links to Wikipedia take you to Wikipedia&apos;s site,
          each under their own policies.
        </p>
        <h2 className="pt-2 text-xl font-extrabold text-white">Analytics</h2>
        <p>
          WikiStash uses GoatCounter, a privacy-friendly analytics service,
          to count page views and understand how the site is used in
          aggregate (for example, pages visited, referrers, browser and
          device type, and country). GoatCounter does not use cookies and
          does not track you across websites. WikiStash does not use
          advertising cookies.
        </p>
        <h2 className="pt-2 text-xl font-extrabold text-white">Changes</h2>
        <p>
          If WikiStash ever adds accounts or advertising, this page will be updated
          before those features launch.
        </p>
        <p className="flex flex-wrap gap-4 pt-2">
          <Link className="font-bold text-cyan-300" href="/">
            ← Today&apos;s stories
          </Link>
          <Link className="text-slate-300 underline" href="/about/">
            About &amp; method
          </Link>
        </p>
      </div>
    </main>
  );
}
