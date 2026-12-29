import Link from 'next/link';

import { PublicPage } from '@/components/PublicPage';

export default function NotFound() {
  return (
    <PublicPage>
      <div className="mx-auto max-w-2xl px-4 py-20">
        <h1 className="text-3xl font-semibold tracking-tight">Page not found</h1>
        <p className="mt-3">
          <Link href="/" className="text-sky-700 underline dark:text-sky-400">
            Go to the home page
          </Link>
        </p>
      </div>
    </PublicPage>
  );
}
