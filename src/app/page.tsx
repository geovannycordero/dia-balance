import Image from 'next/image';
import Link from 'next/link';

import analyticsScreenshot from '../../public/screenshot-analytics.webp';

import { PublicPage } from '@/components/PublicPage';
import { pageMetadata, SITE_URL } from '@/lib/site';

const DESCRIPTION =
  'A free diabetes log that works in your browser. Record blood sugar, insulin, food and more, see your patterns, and export a PDF for your doctor.';

export const metadata = pageMetadata('/', 'Dia Balance: Free Online Diabetes Log', DESCRIPTION);

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'WebSite', name: 'Dia Balance', url: `${SITE_URL}/` },
    {
      '@type': 'WebApplication',
      name: 'Dia Balance',
      url: `${SITE_URL}/`,
      description: DESCRIPTION,
      applicationCategory: 'HealthApplication',
      operatingSystem: 'Any',
      offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD' },
    },
  ],
};

const FEATURES = [
  {
    title: 'Log the whole picture',
    text: 'Blood sugar, insulin, medication, food and carbs, exercise, sleep, symptoms, weight, hydration and blood pressure. Turn off what you do not need.',
  },
  {
    title: 'See your readings over time',
    text: 'Charts for glucose trends and time in range, plus side-by-side views with insulin, carbs, exercise and sleep.',
  },
  {
    title: 'Bring a report to your visit',
    text: 'Export any date range as a PDF with your averages, time in range and recent readings.',
  },
  {
    title: 'Keep logging offline',
    text: 'Once the dashboard is open, new entries are saved on your device if you lose connection, then sent when you are back online.',
  },
];

const FAQ = [
  {
    q: 'What does it cost?',
    a: 'Nothing. Dia Balance is free, with no ads and no paid tier.',
  },
  {
    q: 'Why do I have to request access?',
    a: 'Every account is approved by hand to keep the service small and safe. We aim to answer within 24 hours, by email.',
  },
  {
    q: 'Do I need to install anything?',
    a: 'No. It runs in the browser on your phone, tablet or computer. You can add it to your home screen if you like.',
  },
  {
    q: 'Which blood sugar units does it use?',
    a: 'mg/dL, the unit used in the United States. mmol/L is not supported.',
  },
  {
    q: 'Does it connect to my meter or CGM?',
    a: 'No. You enter readings yourself.',
  },
  {
    q: 'Can I delete my data?',
    a: 'Yes. You can delete your account, records and photos yourself from Settings at any time.',
  },
];

export default function Home() {
  return (
    <PublicPage>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />

      <section className="mx-auto max-w-5xl px-4 pb-12 pt-14">
        <h1 className="max-w-2xl text-4xl font-semibold tracking-tight sm:text-5xl">
          A diabetes log that works in your browser
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-slate-600 dark:text-slate-300">
          Record blood sugar, insulin, meals and more in one place. See how your readings change,
          and take a clear PDF to your next appointment. Free, with nothing to install.
        </p>
        <Link
          href="/request-access"
          className="mt-7 inline-block rounded-xl bg-sky-700 px-6 py-3 font-medium text-white hover:bg-sky-800"
        >
          Request access
        </Link>
        <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
          Accounts are approved by hand, usually within 24 hours.
        </p>
        <Image
          src={analyticsScreenshot}
          alt="Dia Balance analytics showing time in range and glucose statistics for sample data"
          preload
          sizes="(min-width: 1024px) 992px, 100vw"
          className="mt-10 h-auto w-full rounded-2xl border border-slate-200 dark:border-slate-800"
        />
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">Shown with sample data.</p>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-12">
        <h2 className="text-2xl font-semibold tracking-tight">What you can do with it</h2>
        <div className="mt-6 grid gap-x-10 gap-y-8 sm:grid-cols-2">
          {FEATURES.map(({ title, text }) => (
            <div key={title}>
              <h3 className="font-semibold">{title}</h3>
              <p className="mt-1 text-slate-600 dark:text-slate-300">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-12">
        <h2 className="text-2xl font-semibold tracking-tight">Common questions</h2>
        <dl className="mt-6 max-w-2xl space-y-6">
          {FAQ.map(({ q, a }) => (
            <div key={q}>
              <dt className="font-semibold">{q}</dt>
              <dd className="mt-1 text-slate-600 dark:text-slate-300">{a}</dd>
            </div>
          ))}
        </dl>
      </section>
    </PublicPage>
  );
}
