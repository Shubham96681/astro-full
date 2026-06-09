import { FACEBOOK_URL, INSTAGRAM_URL, WHATSAPP_CHAT_URL } from '../content/siteCopy';

const LINKS = [
  { href: WHATSAPP_CHAT_URL, label: 'WhatsApp', className: 'footer-social-btn--wa', external: true },
  { href: FACEBOOK_URL, label: 'Facebook', className: 'footer-social-btn--fb', external: true },
  { href: INSTAGRAM_URL, label: 'Instagram', className: 'footer-social-btn--ig', external: true },
] as const;

export default function FooterSocialLinks() {
  return (
    <div className="footer-social-row">
      {LINKS.map(({ href, label, className, external }) => (
        <a
          key={label}
          href={href}
          className={`footer-social-btn ${className}`}
          aria-label={label}
          {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
        />
      ))}
    </div>
  );
}
