import Link from 'next/link';

const linkClass = 'hover:text-sky-700 hover:underline dark:hover:text-sky-400';

/** Header and footer shared by the public pages. */
export function PublicPage({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-50">
      <header className="border-b border-slate-200 dark:border-slate-800">
        <nav
          aria-label="Main"
          className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4"
        >
          <Link href="/" className="font-semibold">
            Dia Balance
          </Link>
          <div className="flex items-center gap-5 text-sm">
            <Link href="/auth/signin" className={linkClass}>
              Sign in
            </Link>
            <Link
              href="/request-access"
              className="rounded-xl bg-sky-700 px-4 py-2 font-medium text-white hover:bg-sky-800"
            >
              Request access
            </Link>
          </div>
        </nav>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-slate-200 dark:border-slate-800">
        <div className="mx-auto max-w-5xl space-y-4 px-4 py-8 text-sm text-slate-600 dark:text-slate-400">
          <p>
            Dia Balance is a record-keeping tool. It does not give medical advice, and it is not a
            substitute for your care team.
          </p>
          <ul className="flex flex-wrap gap-x-5 gap-y-2">
            {[
              ['/about', 'About'],
              ['/privacy', 'Privacy'],
              ['/health-data-privacy', 'Consumer health data privacy'],
              ['/terms', 'Terms'],
            ].map(([href, label]) => (
              <li key={href}>
                <Link href={href} className={linkClass}>
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </footer>
    </div>
  );
}

/** Long-form text page: about and legal. */
export function TextPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <PublicPage>
      <article className="mx-auto max-w-2xl space-y-4 px-4 py-12 leading-relaxed [&_a]:text-sky-700 [&_a]:underline dark:[&_a]:text-sky-400 [&_h2]:pt-4 [&_h2]:text-xl [&_h2]:font-semibold [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        {children}
      </article>
    </PublicPage>
  );
}
