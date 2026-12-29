import { TextPage } from '@/components/PublicPage';
import { CONTACT_EMAIL, OPERATOR_NAME, pageMetadata } from '@/lib/site';

export const metadata = pageMetadata(
  '/health-data-privacy',
  'Consumer Health Data Privacy Policy',
  'The health data Dia Balance collects, how it is used and shared, and your rights over it.',
);

export default function HealthDataPrivacyPage() {
  return (
    <TextPage title="Consumer health data privacy policy">
      <p>Last updated December 29, 2026. Dia Balance is run by {OPERATOR_NAME}.</p>
      <h2>Health data we collect</h2>
      <p>
        Blood sugar and blood pressure readings, insulin and medication, food and food photos,
        exercise, sleep, symptoms, weight, hydration, and any notes you add. Having an account may
        itself suggest that you have an interest in diabetes.
      </p>
      <h2>Where it comes from</h2>
      <p>Only from you, when you enter it.</p>
      <h2>Why we collect it and how we use it</h2>
      <p>To store your records, chart them for you and create the reports you ask for.</p>
      <h2>What we share, and with whom</h2>
      <p>
        We do not sell consumer health data, and we share it with no affiliates or other third
        parties for their own use. The data above is stored with service providers that process it
        on our behalf: Railway (hosting and database) and Cloudflare (food photos).
      </p>
      <h2>Your rights</h2>
      <p>
        You can ask us to confirm whether we hold your health data, get a copy of it, withdraw your
        consent, or have it deleted. You can delete your data yourself from Settings. For anything
        else, or to appeal a decision, contact {CONTACT_EMAIL}. If an appeal is refused, you can
        complain to your state&apos;s attorney general.
      </p>
    </TextPage>
  );
}
