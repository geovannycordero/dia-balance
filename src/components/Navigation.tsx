'use client';

import { BarChart3, Home, LogOut, Menu, Settings, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut, useSession } from 'next-auth/react';
import { useRef, useState } from 'react';

import { DarkModeToggle } from '@/components/DarkModeToggle';

export function Navigation() {
  const { data: session } = useSession();
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDialogElement>(null);
  const firstLinkRef = useRef<HTMLAnchorElement>(null);

  const handleSignOut = () => signOut({ callbackUrl: '/auth/signin' });

  // The browser handles Escape, trapping focus and returning it to the button
  const openMenu = () => {
    menuRef.current?.showModal();
    firstLinkRef.current?.focus();
    setIsMenuOpen(true);
  };
  const closeMenu = () => menuRef.current?.close();

  if (!session?.user) {
    return null;
  }

  const userEmail = session.user.email ?? '';

  const navLinks = [
    { href: '/dashboard', icon: Home, label: 'Dashboard' },
    { href: '/analytics', icon: BarChart3, label: 'Analytics' },
    { href: '/settings', icon: Settings, label: 'Settings' },
  ];

  const isActive = (href: string) => pathname === href;

  return (
    <>
      <nav className="sticky top-0 z-10 border-b border-slate-200 bg-white/80 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-950/80">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          {/* Desktop Navigation */}
          <div className="hidden items-center gap-4 md:flex">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const active = isActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`flex items-center gap-2 rounded-xl px-3 py-1.5 text-sm font-medium transition ${
                    active
                      ? 'bg-sky-500/20 text-sky-600 dark:text-sky-300'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {link.label}
                </Link>
              );
            })}
          </div>

          {/* Mobile Hamburger Button */}
          <button
            type="button"
            onClick={openMenu}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 md:hidden"
            aria-label="Toggle menu"
            aria-expanded={isMenuOpen}
            aria-controls="mobile-menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          {/* Desktop User Controls */}
          <div className="hidden items-center gap-3 md:flex">
            <span className="hidden text-xs text-slate-600 dark:text-slate-400 sm:inline">
              {userEmail}
            </span>
            <DarkModeToggle />
            <button
              type="button"
              onClick={handleSignOut}
              className="flex items-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Sign out"
            >
              <LogOut className="h-3 w-3" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>

          {/* Mobile User Controls (visible when menu closed) */}
          <div className="flex items-center gap-2 md:hidden">
            <DarkModeToggle />
          </div>
        </div>
      </nav>

      {/* Mobile menu */}
      <dialog
        ref={menuRef}
        id="mobile-menu"
        aria-label="Navigation menu"
        onClose={() => setIsMenuOpen(false)}
        // The content fills the dialog, so a click on the dialog itself is on the backdrop
        onClick={(e) => e.target === e.currentTarget && closeMenu()}
        className="ml-auto h-dvh max-h-none w-80 max-w-[85vw] bg-white shadow-2xl backdrop:bg-black/50 dark:bg-slate-950"
      >
        <div className="flex h-full flex-col">
          {/* Drawer Header */}
          <div className="flex items-center justify-between border-b border-slate-200 p-4 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Menu</h2>
            <button
              type="button"
              onClick={closeMenu}
              className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              aria-label="Close menu"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="flex-1 overflow-y-auto p-4" aria-label="Main navigation">
            <ul className="space-y-2">
              {navLinks.map((link, index) => {
                const Icon = link.icon;
                const active = isActive(link.href);
                const isFirst = index === 0;
                return (
                  <li key={link.href}>
                    <Link
                      ref={isFirst ? firstLinkRef : null}
                      href={link.href}
                      onClick={closeMenu}
                      className={`flex min-h-[44px] items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
                        active
                          ? 'bg-sky-500/20 text-sky-600 dark:text-sky-300'
                          : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                      }`}
                      aria-current={active ? 'page' : undefined}
                    >
                      <Icon className="h-5 w-5 flex-shrink-0" />
                      {link.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* User Info Section */}
          <div className="border-t border-slate-200 p-4 dark:border-slate-800">
            <div className="mb-4">
              <p className="text-xs font-medium text-slate-600 dark:text-slate-400">Signed in as</p>
              <p className="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100">
                {userEmail}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <DarkModeToggle />
              <button
                type="button"
                onClick={() => {
                  closeMenu();
                  handleSignOut();
                }}
                className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                aria-label="Sign out"
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}
