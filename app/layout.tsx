import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'WikiStash — Bite-Sized Daily Brain Fuel',
  description:
    'Turn wild Wikipedia rabbit holes into 3-minute swipeable idea cards, takeaways, and quick quizzes every day.',
  manifest: '/manifest.json',
  icons: {
    icon: '/icon.svg',
    apple: '/icon.svg',
  },
  keywords: [
    'micro-learning',
    'Wikipedia facts',
    'daily trivia',
    'bite-sized learning',
    'flashcards',
    'study app',
  ],
  authors: [{ name: 'WikiStash' }],
  openGraph: {
    title: 'WikiStash — Bite-Sized Daily Brain Fuel',
    description: 'Turn Wikipedia rabbit holes into 3-minute swipeable idea cards and quizzes.',
    type: 'website',
  },
};

export const viewport: Viewport = {
  themeColor: '#090910',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#090910] text-slate-100 antialiased selection:bg-violet-500/30 selection:text-violet-200">
        {children}
      </body>
    </html>
  );
}
