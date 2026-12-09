import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL || 'https://tanyubin.dev';
  const now = new Date();

  const routes = [
    { path: '', priority: 1.0, freq: 'weekly' as const },
    { path: '/tools/webserial-imu', priority: 0.9, freq: 'weekly' as const },
    { path: '/tools/glb-inspector', priority: 0.9, freq: 'weekly' as const },
  ];

  return routes.flatMap((route) =>
    (['en', 'zh'] as const).map((locale) => ({
      url: `${base}/${locale}${route.path}`,
      lastModified: now,
      changeFrequency: route.freq,
      priority: route.priority,
      alternates: {
        languages: {
          en: `${base}/en${route.path}`,
          zh: `${base}/zh${route.path}`,
        },
      },
    }))
  );
}
