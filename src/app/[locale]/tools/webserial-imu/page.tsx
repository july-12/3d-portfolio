import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Globe, Layers, Mail } from 'lucide-react';
import { HardwareTelemetryTool } from '@/components/tools/HardwareTelemetryTool';
import { getPortfolioConfig } from '@/config/portfolio.config';
import type { Locale } from '@/types';

export function generateMetadata({ params }: { params: { locale: string } }): Metadata {
  const isEn = params.locale !== 'zh';
  const base = process.env.NEXT_PUBLIC_SITE_URL || 'https://tanyubin.dev';
  const locale = isEn ? 'en' : 'zh';
  const url = `${base}/${locale}/tools/webserial-imu`;

  const title = isEn
    ? 'Online WebSerial 3D IMU Visualizer & Serial Plotter (ESP32 / STM32 / Arduino)'
    : '在线 WebSerial 3D 姿态可视化与串口波形示波器 (ESP32 / STM32 / Arduino)';
  const description = isEn
    ? 'Free zero-install browser WebSerial 3D IMU attitude visualizer and 60 FPS multi-channel serial oscilloscope for ESP32, STM32, Arduino, and MPU6050.'
    : '免安装浏览器原生 WebSerial 3D 姿态调试台与 60 FPS 多通道串口波形示波器，支持 ESP32、STM32、Arduino 与 MPU6050 实时直连。';

  return {
    title,
    description,
    keywords: [
      'WebSerial plotter online',
      'ESP32 IMU 3D visualizer',
      'online serial monitor graphing',
      'MPU6050 3D attitude browser',
      'STM32 UART web oscilloscope',
    ],
    alternates: {
      canonical: url,
      languages: {
        en: `${base}/en/tools/webserial-imu`,
        zh: `${base}/zh/tools/webserial-imu`,
        'x-default': `${base}/en/tools/webserial-imu`,
      },
    },
    openGraph: { title, description, url, type: 'website' },
  };
}

export default function WebSerialImuToolPage({ params }: { params: { locale: string } }) {
  if (params.locale !== 'en' && params.locale !== 'zh') notFound();
  const locale: Locale = params.locale;
  const isEn = locale === 'en';
  const config = getPortfolioConfig(locale);

  const faqs = isEn
    ? [
        {
          q: 'How do I stream ESP32 or Arduino IMU data into this browser 3D visualizer?',
          a: 'Flash a 115200-baud UART sketch printing newline-delimited JSON like {"pitch":12.4,"roll":-5.1,"yaw":20.0} or CSV (pitch,roll,yaw), plug in your USB cable, and click "Connect USB (WebSerial)" in Chrome or Edge.',
        },
        {
          q: 'Does any serial telemetry leave my computer?',
          a: 'No. All UART packets are decoded locally inside your browser using the W3C WebSerial API and rendered directly on your GPU via WebGL.',
        },
      ]
    : [
        {
          q: '如何把 ESP32 或 STM32 的陀螺仪数据接入这个网页 3D 姿态仪？',
          a: '在固件中以 115200 波特率输出按行分隔的 JSON（如 {"pitch":12.4,"roll":-5.1,"yaw":20.0}）或 CSV（pitch,roll,yaw），插上 USB 线，在桌面端 Chrome 或 Edge 点击连接即可实时驱动 3D 模型。',
        },
        {
          q: '串口数据会上传到云端服务器吗？',
          a: '完全不会。所有串口字节流均在您的本地浏览器内通过原生 WebSerial API 解析，并由本地 GPU 实时渲染。',
        },
      ];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'SoftwareApplication',
        name: isEn
          ? 'WebSerial 3D IMU Visualizer & Serial Oscilloscope'
          : 'WebSerial 3D 姿态仪与串口波形示波器',
        applicationCategory: 'DeveloperApplication',
        operatingSystem: 'Chrome, Edge, Arc (WebSerial)',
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

      {/* Top Tool Navigation */}
      <header className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-5 sm:px-6">
        <Link
          href={`/${locale}`}
          className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-white/10"
        >
          <ArrowLeft className="h-3.5 w-3.5 text-emerald-400" />
          <span>{isEn ? 'Back to 3D Studio Desk' : '返回 3D 极客书桌'}</span>
        </Link>

        <div className="flex items-center gap-2">
          <Link
            href={`/${locale}/tools/glb-inspector`}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 font-mono text-xs text-sky-300 transition hover:bg-white/10"
          >
            <Layers className="h-3.5 w-3.5" />
            <span>{isEn ? '3D GLB Profiler →' : '3D GLB 体检器 →'}</span>
          </Link>
          <Link
            href={`/${isEn ? 'zh' : 'en'}/tools/webserial-imu`}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 font-mono text-xs font-semibold text-slate-200 hover:bg-white/10"
          >
            <Globe className="h-3.5 w-3.5 text-sky-400" />
            <span>{isEn ? '中文' : 'EN'}</span>
          </Link>
        </div>
      </header>

      {/* SEO Hero + Live Interactive Tool */}
      <main className="mx-auto max-w-5xl space-y-10 px-4 pb-20 sm:px-6">
        <section className="space-y-2">
          <span className="inline-block rounded-full bg-emerald-400/10 px-3 py-1 font-mono text-[11px] font-semibold text-emerald-300 ring-1 ring-emerald-400/30">
            FREE HARDWARE-WEB DEVELOPER TOOL · BY TAN YUBIN
          </span>
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-4xl">
            {isEn
              ? 'Online WebSerial 3D IMU Visualizer & Multi-Channel Serial Plotter'
              : '在线 WebSerial 3D 姿态可视化与多通道串口波形示波器'}
          </h1>
          <p className="max-w-3xl text-sm leading-relaxed text-slate-400">
            {isEn
              ? 'Plug in any ESP32, STM32, or Arduino over USB to inspect real-time 60 FPS 3D Pitch/Roll/Yaw attitude and waveform curves directly in Chrome—no Qt or desktop drivers required.'
              : '无需安装笨重的桌面上位机，通过浏览器原生 WebSerial 直连 ESP32 / STM32 / Arduino，即刻查看 60 FPS 3D 姿态数字孪生与实时串口示波曲线。'}
          </p>
        </section>

        <HardwareTelemetryTool locale={locale} mode="standalone" />

        {/* Crawlable Technical Guide & FAQ for Long-Tail Organic Search */}
        <section className="grid gap-6 rounded-3xl border border-white/10 bg-white/[0.02] p-6 md:grid-cols-2 sm:p-8">
          {faqs.map((item) => (
            <div key={item.q} className="space-y-2">
              <h2 className="font-display text-base font-bold text-slate-100">{item.q}</h2>
              <p className="text-xs leading-relaxed text-slate-400 sm:text-sm">{item.a}</p>
            </div>
          ))}
        </section>

        {/* Consulting Conversion CTA */}
        <section className="flex flex-col items-start justify-between gap-4 rounded-3xl border border-emerald-400/25 bg-gradient-to-r from-emerald-500/10 via-sky-500/10 to-transparent p-6 sm:flex-row sm:items-center sm:p-8">
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              {isEn
                ? 'Building smart hardware that needs a sleek WebSerial / WebBLE 3D app?'
                : '正在做出海智能硬件，需要定制高颜值免安装 WebSerial / WebBLE 3D 上位机？'}
            </h2>
            <p className="mt-1 text-xs text-slate-300 sm:text-sm">
              {isEn
                ? 'I architect custom browser hardware configurators, 3D digital twins, and embedded C serial protocols.'
                : '提供从嵌入式 C 通信协议到 60 FPS Three.js 硬件配置台的端到端定制交付。'}
            </p>
          </div>
          <a
            href={`mailto:${config.profile.email}?subject=Custom%20WebSerial%203D%20Hardware%20Studio`}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-emerald-400 px-5 py-2.5 text-xs font-semibold text-slate-950 transition hover:bg-emerald-300"
          >
            <Mail className="h-4 w-4" />
            <span>{isEn ? 'Discuss Your Hardware Project' : '邮件咨询软硬结合定制'}</span>
          </a>
        </section>
      </main>
    </div>
  );
}
