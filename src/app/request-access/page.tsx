import Link from 'next/link';

import { RequestAccessForm } from '@/app/request-access/RequestAccessForm';
import { PublicPage } from '@/components/PublicPage';
import { pageMetadata } from '@/lib/site';

export const metadata = pageMetadata(
  '/request-access',
  'Request Access',
  'Ask for a free Dia Balance account. Requests are reviewed by hand, usually within 24 hours.',
);

export default function RequestAccessPage() {
  return (
    <PublicPage>
      <div className="mx-auto max-w-md px-4 py-14">
        <h1 className="text-3xl font-semibold tracking-tight">Request access</h1>
        <p className="mt-3 text-slate-600 dark:text-slate-300">
          Dia Balance is free. We review each request by hand, usually within 24 hours, and email
          you when your account is ready. Please don&apos;t send any health details here.
        </p>
        <RequestAccessForm />
        <p className="mt-6 text-sm text-slate-600 dark:text-slate-400">
          By requesting access you agree to the{' '}
          <Link href="/terms" className="underline">
            terms
          </Link>
          . See how we handle your data in the{' '}
          <Link href="/privacy" className="underline">
            privacy policy
          </Link>
          .
        </p>
      </div>
    </PublicPage>
  );
}
