import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getPortfolioConfig } from '../../config/portfolio.config';
import { PortfolioStudioApp } from '../../components/PortfolioStudioApp';
import type { Locale } from '../../types';

export function generateMetadata({ params }: { params: { locale: string } }): Metadata {
  const locale: Locale = params.locale === 'zh' ? 'zh' : 'en';
  const config = getPortfolioConfig(locale);
  const url = `${config.siteUrl}/${locale}`;

  return {
    title: config.seo.title,
    description: config.seo.description,
    keywords: config.seo.keywords,
    alternates: {
      canonical: url,
      languages: {
        en: `${config.siteUrl}/en`,
        zh: `${config.siteUrl}/zh`,
        'x-default': `${config.siteUrl}/en`,
      },
    },
    openGraph: {
      type: 'website',
      locale: locale === 'zh' ? 'zh_CN' : 'en_US',
      url,
      title: config.seo.title,
      description: config.seo.description,
      siteName: 'Tan Yubin · 3D & Hardware-Web Lab',
    },
    twitter: {
      card: 'summary_large_image',
      title: config.seo.title,
      description: config.seo.description,
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}

export default function LocaleHomePage({ params }: { params: { locale: string } }) {
  if (params.locale !== 'en' && params.locale !== 'zh') {
    notFound();
  }
  const locale: Locale = params.locale;
  const config = getPortfolioConfig(locale);

  // Rich Schema.org JSON-LD Graph proving Technical SEO mastery
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Person',
        '@id': `${config.siteUrl}/#person`,
        name: 'Tan Yubin',
        alternateName: '谭羽斌',
        jobTitle: config.profile.title,
        description: config.profile.bio,
        url: `${config.siteUrl}/${locale}`,
        email: `mailto:${config.profile.email}`,
        sameAs: [config.profile.github],
        knowsAbout: [
          'Three.js',
          'WebGL',
          'GLSL Shaders',
          'Next.js Technical SEO',
          'Programmatic SEO',
          'WebSerial API',
          'Embedded C',
          'Ruby on Rails',
        ],
      },
      {
        '@type': 'ProfessionalService',
        '@id': `${config.siteUrl}/#studio`,
        name: 'Tan Yubin · 3D WebGL, Technical SEO & Hardware-Web Lab',
        url: `${config.siteUrl}/${locale}`,
        founder: { '@id': `${config.siteUrl}/#person` },
        areaServed: 'Worldwide',
        hasOfferCatalog: {
          '@type': 'OfferCatalog',
          name: 'Productized Engineering Services',
          itemListElement: config.services.map((svc) => ({
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: svc.title,
              description: svc.summary,
            },
          })),
        },
      },
      ...config.labTools.map((tool) => ({
        '@type': 'SoftwareApplication',
        name: tool.name,
        applicationCategory: 'DeveloperApplication',
        operatingSystem: 'Web Browser',
        url: `${config.siteUrl}${tool.href}`,
        description: tool.summary,
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
        },
      })),
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Server-Rendered Crawlable Semantic SEO Dossier (100% indexable by Googlebot & AI Search) */}
      <article className="sr-only">
        <h1>{config.profile.displayName} — {config.profile.title}</h1>
        <p>{config.profile.tagline}</p>
        <p>{config.profile.bio}</p>

        <section>
          <h2>Key Engineering Achievements</h2>
          <ul>
            {config.profile.keyAchievements.map((k) => (
              <li key={k.label}>
                <strong>{k.metric} {k.label}:</strong> {k.detail}
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2>Productized Consulting & Development Services</h2>
          {config.services.map((svc) => (
            <div key={svc.id}>
              <h3>{svc.title} ({svc.turnaround})</h3>
              <p>{svc.summary}</p>
              <ul>
                {svc.deliverables.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            </div>
          ))}
        </section>

        <section>
          <h2>Free Online 3D WebGL & Hardware-Web Developer Tools</h2>
          <ul>
            {config.labTools.map((tool) => (
              <li key={tool.id}>
                <Link href={tool.href}>{tool.name}</Link> — {tool.summary}
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2>Case Studies</h2>
          {config.projects.map((p) => (
            <div key={p.id}>
              <h3>{p.title}</h3>
              <p>{p.subtitle}</p>
              <p>{p.situation}</p>
              <ul>
                {p.results.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </div>
          ))}
        </section>

        <footer>
          <a href={`mailto:${config.profile.email}`}>{config.profile.email}</a>
          <Link href={locale === 'en' ? '/zh' : '/en'}>
            {locale === 'en' ? '中文版本' : 'English Version'}
          </Link>
        </footer>
      </article>

      {/* Interactive 3D Hardware-Web Desk & Light Gallery */}
      <PortfolioStudioApp locale={locale} />
    </>
  );
}
