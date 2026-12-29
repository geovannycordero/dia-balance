import Link from 'next/link';

import { TextPage } from '@/components/PublicPage';
import { CONTACT_EMAIL, OPERATOR_NAME, pageMetadata } from '@/lib/site';

export const metadata = pageMetadata(
  '/about',
  'About',
  'Who runs Dia Balance, what this free diabetes log does, and what it does not do.',
);

export default function AboutPage() {
  return (
    <TextPage title="About Dia Balance">
      <p>
        Dia Balance is a free web app for keeping a diabetes log. It is built and run by{' '}
        {OPERATOR_NAME}.
      </p>
      <h2>What it does</h2>
      <p>
        You record your readings, doses, meals and activity. Dia Balance charts them and turns them
        into a PDF you can share with your care team.
      </p>
      <h2>What it does not do</h2>
      <p>
        It does not diagnose, recommend doses, send emergency alerts or connect to medical devices.
        The charts describe what you entered. Talk to your care team before changing your treatment.
      </p>
      <h2>Your data</h2>
      <p>
        There are no ads and no advertising trackers. Read the{' '}
        <Link href="/privacy">privacy policy</Link> for details.
      </p>
      <h2>Contact</h2>
      <p>{CONTACT_EMAIL}</p>
    </TextPage>
  );
}
