// Server wrapper: interactive app (client) + crawlable story index (server).
// The previous app/page.tsx moves to components/HomeClient.tsx unchanged
// except its default export is renamed to a named export `HomeClient`.
import { HomeClient } from '@/components/HomeClient';
import { TodaysStories } from '@/components/TodaysStories';

export const dynamic = 'force-static';

export default function HomePage() {
  return (
    <>
      <HomeClient />
      <TodaysStories />
    </>
  );
}
