import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const alt = "Astronext.ai — India's Most Trusted Platform of Astrology";
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: 80,
          background: 'linear-gradient(135deg, #1c064f 0%, #3b1c7a 45%, #f8acd0 100%)',
          color: '#ffffff',
          fontFamily: 'system-ui, sans-serif',
        }}
      >
        <div style={{ fontSize: 28, opacity: 0.9, marginBottom: 16 }}>Vedic Astrology · Kundli · Consultation</div>
        <div style={{ fontSize: 72, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 }}>AstroNext.ai</div>
        <div style={{ fontSize: 32, marginTop: 24, maxWidth: 900, lineHeight: 1.35, opacity: 0.95 }}>
          India&apos;s Most Trusted Platform of Astrology
        </div>
      </div>
    ),
    { ...size },
  );
}
