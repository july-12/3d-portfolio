import { ImageResponse } from 'next/og';
import { getPortfolioConfig } from '../../config/portfolio.config';
import type { Locale } from '../../types';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export function generateStaticParams() {
  return [{ locale: 'en' }, { locale: 'zh' }];
}

export default function OpenGraphImage({ params }: { params: { locale: string } }) {
  const locale: Locale = params.locale === 'zh' ? 'zh' : 'en';
  const config = getPortfolioConfig(locale);

  return new ImageResponse(
    (
      <div
        style={{
          height: '100%',
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#0B1018',
          backgroundImage:
            'radial-gradient(circle at 82% 22%, rgba(56,189,248,0.25), transparent 48%), radial-gradient(circle at 18% 85%, rgba(245,158,11,0.22), transparent 45%)',
          padding: '64px 72px',
          color: '#F8FAFC',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              padding: '8px 18px',
              borderRadius: '999px',
              backgroundColor: 'rgba(16, 185, 129, 0.14)',
              border: '1px solid rgba(52, 211, 153, 0.4)',
              color: '#34D399',
              fontSize: 20,
              fontWeight: 600,
            }}
          >
            <span>● {config.profile.brandLabel}</span>
          </div>
          <div style={{ color: '#94A3B8', fontSize: 20 }}>{config.profile.githubDisplay}</div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ fontSize: 66, fontWeight: 800, letterSpacing: '-0.02em' }}>
            {config.profile.displayName}
          </div>
          <div style={{ fontSize: 30, color: '#38BDF8', fontWeight: 600 }}>
            {config.profile.title}
          </div>
          <div style={{ fontSize: 22, color: '#CBD5E1', maxWidth: '960px', lineHeight: 1.4 }}>
            {config.profile.tagline}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '24px' }}>
          {config.profile.keyAchievements.map((item, idx) => (
            <div
              key={item.label}
              style={{
                display: 'flex',
                flexDirection: 'column',
                padding: '18px 28px',
                borderRadius: '20px',
                backgroundColor: 'rgba(15, 23, 42, 0.85)',
                border: '1px solid rgba(148, 163, 184, 0.22)',
                minWidth: '280px',
              }}
            >
              <div
                style={{
                  fontSize: 42,
                  fontWeight: 800,
                  color: idx === 0 ? '#38BDF8' : idx === 1 ? '#F59E0B' : '#34D399',
                }}
              >
                {item.metric}
              </div>
              <div style={{ fontSize: 18, color: '#E2E8F0', marginTop: '4px' }}>{item.label}</div>
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size }
  );
}
