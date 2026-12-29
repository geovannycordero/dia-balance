import type { Metadata } from 'next';

export const SITE_URL = 'https://dia-balance.app';

// Shown on the about and legal pages.
export const OPERATOR_NAME = 'Geovanny Cordero Valverde';
export const CONTACT_EMAIL = 'personal@geovannycordero.com';

/**
 * Metadata for one public page. Child metadata replaces the layout's `openGraph` object instead of
 * merging with it, so the shared fields are repeated here.
 */
export function pageMetadata(path: string, title: string, description: string): Metadata {
  return {
    title: path === '/' ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      url: path,
      siteName: 'Dia Balance',
      type: 'website',
      locale: 'en_US',
      images: [{ url: '/og.png', width: 1200, height: 630, alt: 'Dia Balance, a diabetes log' }],
    },
  };
}
