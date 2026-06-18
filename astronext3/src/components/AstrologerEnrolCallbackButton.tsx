import { ASTROLOGER_CALLBACK_FORM_URL } from '@/content/siteCopy';

/** Floating CTA on /astrologers/join — replaces the site-wide WhatsApp widget. */
export default function AstrologerEnrolCallbackButton() {
  return (
    <div className="enrol-callback-widget enrol-callback-widget--floating">
      <a
        href={ASTROLOGER_CALLBACK_FORM_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="enrol-callback-btn"
      >
        Register here for a call back
      </a>
    </div>
  );
}
