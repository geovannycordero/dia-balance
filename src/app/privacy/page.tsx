import Link from 'next/link';

import { TextPage } from '@/components/PublicPage';
import { CONTACT_EMAIL, OPERATOR_NAME, pageMetadata } from '@/lib/site';

export const metadata = pageMetadata(
  '/privacy',
  'Privacy Policy',
  'What Dia Balance collects, why, which companies process it, and how to delete it.',
);

export default function PrivacyPage() {
  return (
    <TextPage title="Privacy policy">
      <p>Last updated December 29, 2026. Dia Balance is run by {OPERATOR_NAME}.</p>
      <h2>What we collect</h2>
      <ul>
        <li>Your email address, and your name if you give it.</li>
        <li>
          The health records you enter: blood sugar, insulin, medication, food, exercise, sleep,
          symptoms, weight, hydration, blood pressure, notes and food photos.
        </li>
        <li>Your settings, and technical logs needed to run and protect the service.</li>
      </ul>
      <h2>How we use it</h2>
      <p>
        To review your access request, sign you in, show and export your records, and keep the
        service secure. We do not sell your data, show ads or use advertising trackers.
      </p>
      <h2>Companies that process it for us</h2>
      <ul>
        <li>Railway hosts the app and its database.</li>
        <li>Cloudflare R2 stores food photos.</li>
        <li>Resend delivers sign-in codes and account emails.</li>
      </ul>
      <h2>Cookies and device storage</h2>
      <p>
        We use cookies only to keep you signed in and protect the sign-in process. Your device also
        stores your theme choice and any entries waiting to be sent while you are offline.
      </p>
      <h2>Keeping and deleting data</h2>
      <p>
        We keep your records until you delete them. You can delete single entries, or your whole
        account with its records and photos from Settings. Copies in hosting backups, if any, are
        removed as those backups expire.
      </p>
      <h2>Consumer health data</h2>
      <p>
        See our separate{' '}
        <Link href="/health-data-privacy">consumer health data privacy policy</Link>.
      </p>
      <h2>Contact</h2>
      <p>{CONTACT_EMAIL}</p>
    </TextPage>
  );
}
