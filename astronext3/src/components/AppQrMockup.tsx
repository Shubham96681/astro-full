import SiteLogo from './SiteLogo';
import { WHATSAPP_CHAT_URL, WHATSAPP_QR_IMAGE } from '@/content/siteCopy';

/** Phone frame with logo + WhatsApp QR — Why Astronext section */
export default function AppQrMockup() {
  return (
    <div className="why-app-phone-crop">
      <div className="app-qr-phone-glow" aria-hidden="true" />
      <div className="app-qr-phone">
        <span className="app-qr-side-btn app-qr-side-btn--vol" aria-hidden="true" />
        <span className="app-qr-side-btn app-qr-side-btn--power" aria-hidden="true" />
        <div className="app-qr-bezel">
          <div className="app-qr-screen">
            <div className="app-qr-brand">
              <SiteLogo variant="phone" priority />
            </div>
            <a
              href={WHATSAPP_CHAT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="app-qr-code app-qr-code--link"
              aria-label="Scan to chat on WhatsApp"
            >
              <img
                src={WHATSAPP_QR_IMAGE}
                alt="WhatsApp QR code — scan to chat with AstroNext"
                className="app-qr-image"
                width={148}
                height={148}
                decoding="async"
              />
            </a>
            <p className="app-qr-caption">Scan to chat on WhatsApp</p>
          </div>
        </div>
      </div>
    </div>
  );
}
