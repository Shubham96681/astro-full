import { BRAND_WHATSAPP_AVATAR, WHATSAPP_MOCKUP } from '@/content/siteCopy';

function ReadReceiptTicks() {
  return (
    <svg className="wa-bubble__ticks" viewBox="0 0 16 11" width="14" height="10" aria-hidden>
      <path
        fill="#53bdeb"
        d="M15.01 0.62 13.12 0 9.38 2.69 8.07 3.88 6.67 2.26 2.99 0 0 1.62l1.38 1.38 4.25 4.25 1.12-1.12 5.26-5.26ZM11.12 0 7.38 2.69 6.07 3.88 4.67 2.26 1 0 0 1.62l1.38 1.38 4.25 4.25 1.12-1.12 5.26-5.26Z"
      />
    </svg>
  );
}

/** WhatsApp chat mockup — Astronext profile + Hindi kundali guidance thread */
export default function WhatsAppPhoneMockup() {
  const { contactName, messages } = WHATSAPP_MOCKUP;

  return (
    <div className="wa-phone" aria-hidden="true">
      <div className="wa-phone-bezel">
        <div className="wa-phone-screen">
          <div className="wa-header">
            <span className="wa-back" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true">
                <path
                  d="M15 6l-6 6 6 6"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <div className="wa-avatar" aria-hidden="true">
              <img
                src={BRAND_WHATSAPP_AVATAR}
                alt=""
                className="wa-avatar-logo"
                width={36}
                height={36}
                decoding="async"
              />
            </div>
            <div className="wa-header-text">
              <span className="wa-name">{contactName}</span>
            </div>
            <div className="wa-header-actions" aria-hidden="true">
              <svg className="wa-header-icon wa-header-icon--video" viewBox="0 0 24 24" fill="currentColor">
                <path d="M17 10.5V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-3.5l4 4v-11l-4 4z" />
              </svg>
              <svg className="wa-header-icon" viewBox="0 0 24 24" fill="currentColor">
                <path d="M6.62 10.79a15.05 15.05 0 006.59 6.59l2.2-2.2a1 1 0 011.01-.24 11.36 11.36 0 003.56.57 1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.5a1 1 0 011 1 11.36 11.36 0 00.57 3.56 1 1 0 01-.25 1.01l-2.2 2.22z" />
              </svg>
              <svg className="wa-header-icon wa-header-icon--menu" viewBox="0 0 24 24" fill="currentColor">
                <circle cx="12" cy="5" r="1.6" />
                <circle cx="12" cy="12" r="1.6" />
                <circle cx="12" cy="19" r="1.6" />
              </svg>
            </div>
          </div>

          <div className="wa-chat-bg">
            {messages.map((msg) => {
              if ('type' in msg && msg.type === 'day') {
                return (
                  <div key={msg.id} className="wa-chat-day">
                    <span>{msg.text}</span>
                  </div>
                );
              }

              const chat = msg as Extract<typeof msg, { direction: 'in' | 'out' }>;

              return (
                <div
                  key={chat.id}
                  className={`wa-bubble wa-bubble--${chat.direction === 'out' ? 'out' : 'in'}`}
                >
                  <p className="wa-bubble__text" lang="hi">
                    {chat.text}
                  </p>
                  <span className="wa-bubble__meta">
                    <time dateTime={chat.time}>{chat.time}</time>
                    {chat.direction === 'out' && 'read' in chat && chat.read ? (
                      <ReadReceiptTicks />
                    ) : null}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
