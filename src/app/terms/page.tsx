import { TextPage } from '@/components/PublicPage';
import { CONTACT_EMAIL, OPERATOR_NAME, pageMetadata } from '@/lib/site';

export const metadata = pageMetadata(
  '/terms',
  'Terms of Use',
  'The terms for using Dia Balance, a free diabetes log for adults in the United States.',
);

export default function TermsPage() {
  return (
    <TextPage title="Terms of use">
      <p>Last updated December 29, 2026. Dia Balance is run by {OPERATOR_NAME}.</p>
      <h2>Not medical advice</h2>
      <p>
        Dia Balance keeps records. It does not provide medical advice, diagnosis or treatment. Do
        not use it to decide insulin or medication doses. In an emergency, call 911.
      </p>
      <h2>Who can use it</h2>
      <p>
        Adults aged 18 or over in the United States whose access request has been approved. We may
        decline a request or close an account that is misused.
      </p>
      <h2>Your responsibilities</h2>
      <p>
        Check that what you enter is correct, keep your email account secure, and keep your own copy
        of any records you rely on.
      </p>
      <h2>The service</h2>
      <p>
        Dia Balance is free and provided as is. It may change, have errors or be unavailable. Your
        records remain yours.
      </p>
      <h2>Contact</h2>
      <p>{CONTACT_EMAIL}</p>
    </TextPage>
  );
}
