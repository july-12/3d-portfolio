import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Cpu, Globe, Mail } from 'lucide-react';
import { GlbInspectorTool } from '@/components/tools/GlbInspectorTool';
import { getPortfolioConfig } from '@/config/portfolio.config';
import type { Locale } from '@/types';

export function generateMetadata({ params }: { params: { locale: string } }): Metadata {
  const isEn = params.locale !== 'zh';
  const base = process.env.NEXT_PUBLIC_SITE_URL || 'https://tanyubin.dev';
  const locale = isEn ? 'en' : 'zh';
  const url = `${base}/${locale}/tools/glb-inspector`;

  const title = isEn
    ? 'Online GLB / glTF Viewer, Draw-Call Profiler & WebGL Performance Inspector'
    : '在线 GLB / glTF 模型查看器、Draw-Call 检测与 WebGL 性能体检工具';
  const description = isEn
    ? '100% client-side GLB & glTF 3D model inspector. Audit WebGL draw calls, triangle count, vertices, Draco payloads, wireframe topology, and mobile readiness.'
    : '100% 浏览器本地运行的 GLB / glTF 3D 模型性能体检工具：秒测 Draw Call、三角面数、材质数量、线框拓扑与移动端 60 FPS 适配评分。';

  return {
    title,
    description,
    keywords: [
      'GLB inspector online',
      'glTF draw call analyzer',
      'online GLB viewer wireframe',
      'Three.js model performance checker',
      'check GLB triangle count',
    ],
    alternates: {
      canonical: url,
      languages: {
        en: `${base}/en/tools/glb-inspector`,
        zh: `${base}/zh/tools/glb-inspector`,
        'x-default': `${base}/en/tools/glb-inspector`,
      },
    },
    openGraph: { title, description, url, type: 'website' },
  };
}

export default function GlbInspectorToolPage({ params }: { params: { locale: string } }) {
  if (params.locale !== 'en' && params.locale !== 'zh') notFound();
  const locale: Locale = params.locale;
  const isEn = locale === 'en';
  const config = getPortfolioConfig(locale);

  const faqs = isEn
    ? [
        {
          q: 'Why do high Draw Calls kill Three.js and WebGL framerate on mobile?',
          a: 'Each unbatched mesh-material pair submits a separate CPU-to-GPU draw command. Merging static geometries sharing PBR materials or switching repeated props to InstancedMesh routinely cuts draw calls by 40%–80% and locks 60 FPS.',
        },
        {
          q: 'Are my proprietary 3D CAD or product models uploaded to any server?',
          a: 'Never. Files are parsed exclusively in local browser memory via URL.createObjectURL and Three.js Draco WASM decoders.',
        },
      ]
    : [
        {
          q: '为什么 Draw Call 过高会导致 Three.js 网页在笔记本和手机上严重掉帧？',
          a: '每一次独立的网格材质绘制都会产生 CPU 到 GPU 的状态切换开销。通过按材质合并静态几何体或使用 InstancedMesh 实例化渲染，通常可削减 40%–80% 的 Draw Call，让复杂场景稳定在 55–60 FPS。',
        },
        {
          q: '我拖入的商业 3D 产品模型会上传到外部服务器吗？',
          a: '绝不会。所有 .glb / .gltf 文件均在浏览器本地内存中通过本地 Draco WASM 解码器解析，关闭标签页即刻释放。',
        },
      ];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'SoftwareApplication',
        name: isEn
          ? 'Online 3D GLB Draw-Call & Performance Inspector'
          : '在线 3D GLB Draw-Call 与渲染性能体检器',
        applicationCategory: 'DeveloperApplication',
        operatingSystem: 'Web Browser (WebGL 2.0)',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        author: { '@type': 'Person', name: 'Tan Yubin' },
      },
      {
        '@type': 'FAQPage',
        mainEntity: faqs.map((item) => ({
          '@type': 'Question',
          name: item.q,
          acceptedAnswer: { '@type': 'Answer', text: item.a },
        })),
      },
    ],
  };

  return (
    <div className="min-h-screen bg-[#080C13] text-slate-100">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <header className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-5 sm:px-6">
        <Link
          href={`/${locale}`}
          className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-white/10"
        >
          <ArrowLeft className="h-3.5 w-3.5 text-sky-400" />
          <span>{isEn ? 'Back to 3D Studio Desk' : '返回 3D 极客书桌'}</span>
        </Link>

        <div className="flex items-center gap-2">
          <Link
            href={`/${locale}/tools/webserial-imu`}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 font-mono text-xs text-emerald-300 transition hover:bg-white/10"
          >
            <Cpu className="h-3.5 w-3.5" />
            <span>{isEn ? 'WebSerial IMU Lab →' : 'WebSerial 姿态台 →'}</span>
          </Link>
          <Link
            href={`/${isEn ? 'zh' : 'en'}/tools/glb-inspector`}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 font-mono text-xs font-semibold text-slate-200 hover:bg-white/10"
          >
            <Globe className="h-3.5 w-3.5 text-sky-400" />
            <span>{isEn ? '中文' : 'EN'}</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-10 px-4 pb-20 sm:px-6">
        <section className="space-y-2">
          <span className="inline-block rounded-full bg-sky-400/10 px-3 py-1 font-mono text-[11px] font-semibold text-sky-300 ring-1 ring-sky-400/30">
            FREE WEBGL ENGINEERING TOOL · 100% LOCAL PRIVACY
          </span>
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-4xl">
            {isEn
              ? 'Online 3D GLB / glTF Draw-Call Profiler & Topology Inspector'
              : '在线 3D GLB / glTF Draw-Call 性能分析与拓扑体检工具'}
          </h1>
          <p className="max-w-3xl text-sm leading-relaxed text-slate-400">
            {isEn
              ? 'Drop any .glb or .gltf asset to audit draw calls, triangle budgets, surface normals, wireframe topology, and e-commerce configurator readiness.'
              : '拖入任意 .glb 或 .gltf 模型，即刻审计 Draw Call 批次、三角面开销、法线朝向与线框拓扑，保障电商 3D 选配器流畅运行。'}
          </p>
        </section>

        <GlbInspectorTool locale={locale} mode="standalone" />

        <section className="grid gap-6 rounded-3xl border border-white/10 bg-white/[0.02] p-6 md:grid-cols-2 sm:p-8">
          {faqs.map((item) => (
            <div key={item.q} className="space-y-2">
              <h2 className="font-display text-base font-bold text-slate-100">{item.q}</h2>
              <p className="text-xs leading-relaxed text-slate-400 sm:text-sm">{item.a}</p>
            </div>
          ))}
        </section>

        <section className="flex flex-col items-start justify-between gap-4 rounded-3xl border border-sky-400/25 bg-gradient-to-r from-sky-500/10 via-amber-500/10 to-transparent p-6 sm:flex-row sm:items-center sm:p-8">
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              {isEn
                ? 'Need a 60 FPS 3D Shopify Configurator or WebGL Performance Overhaul?'
                : '需要定制高转化海外独立站 3D 产品选配器，或治理现有 WebGL 卡顿？'}
            </h2>
            <p className="mt-1 text-xs text-slate-300 sm:text-sm">
              {isEn
                ? 'Proven track record boosting complex cloud 3D scene FPS by +70% and exports by +30%+.'
                : '曾将大型云端 3D 设计工具帧率提升 70%、Draw Call 降低 40%，推动海外导出转化提升 30%+。'}
            </p>
          </div>
          <a
            href={`mailto:${config.profile.email}?subject=3D%20Configurator%20%2F%20WebGL%20Optimization%20Inquiry`}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-sky-400 px-5 py-2.5 text-xs font-semibold text-slate-950 transition hover:bg-sky-300"
          >
            <Mail className="h-4 w-4" />
            <span>{isEn ? 'Book a 3D Architecture Review' : '邮件预约 3D 架构评估'}</span>
          </a>
        </section>
      </main>
    </div>
  );
}
