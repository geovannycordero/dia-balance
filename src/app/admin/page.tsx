import { notFound } from 'next/navigation';

import type { Metadata } from 'next';

import { approveRequest, declineRequest } from '@/app/admin/actions';
import { Navigation } from '@/components/Navigation';
import { isAdmin } from '@/lib/admin';
import { prisma } from '@/lib/prisma';

export const metadata: Metadata = { title: 'Access requests', robots: { index: false } };

export default async function AdminPage() {
  if (!(await isAdmin())) notFound();

  const pending = await prisma.user.findMany({
    where: { isActive: false, actions: { none: {} } },
    select: { id: true, email: true, name: true, createdAt: true },
    orderBy: { createdAt: 'asc' },
  });

  return (
    <>
      <Navigation />
      <main className="min-h-screen bg-white px-4 py-6 text-slate-900 dark:bg-slate-950 dark:text-slate-50">
        <div className="mx-auto max-w-3xl">
          <h1 className="text-2xl font-semibold tracking-tight">Access requests</h1>
          {pending.length === 0 ? (
            <p className="mt-4 text-sm text-slate-600 dark:text-slate-400">No pending requests.</p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">
              {pending.map((user) => (
                <li key={user.id} className="flex flex-wrap items-center gap-3 py-4">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{user.email}</p>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      {user.name ? `${user.name} · ` : ''}
                      {user.createdAt.toISOString().slice(0, 16).replace('T', ' ')} UTC
                    </p>
                  </div>
                  <form className="flex gap-2">
                    <input type="hidden" name="id" value={user.id} />
                    <button
                      formAction={approveRequest}
                      className="rounded-xl bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800"
                    >
                      Approve
                    </button>
                    <button
                      formAction={declineRequest}
                      className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                    >
                      Decline
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>
    </>
  );
}
