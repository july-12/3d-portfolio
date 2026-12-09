'use client';

import Link from 'next/link';
import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Cpu,
  Github,
  GraduationCap,
  Layers,
  Mail,
  MapPin,
  Printer,
} from 'lucide-react';
import type { PortfolioConfig } from '../config/portfolio.config';

interface ClientDossierViewProps {
  config: PortfolioConfig;
  copiedEmail: boolean;
  webglUnavailable: boolean;
  onCopyEmail: (value: string) => void;
}

export function ClientDossierView({
  config,
  copiedEmail,
  webglUnavailable,
  onCopyEmail,
}: ClientDossierViewProps) {
  const isEn = config.locale === 'en';
  const { profile, services, labTools, projects, skillGroups, experiences, education } = config;

  const mailtoHref = `mailto:${profile.email}?subject=${encodeURIComponent(
    isEn
      ? 'Project Inquiry — 3D Web / Technical SEO / Hardware-Web'
      : '技术合作咨询 — 3D 交互 / 海外 SEO / 软硬结合'
  )}`;

  return (
    <div className="h-full w-full overflow-y-auto bg-[#F4F3EE] px-4 pb-16 pt-24 text-slate-900 sm:px-8">
      <main className="print-sheet mx-auto max-w-5xl rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-10">
        {webglUnavailable && (
          <div className="no-print mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
            {isEn
              ? 'WebGL is disabled in this environment — switched automatically to the high-readability Services & Engineering Brief.'
              : '当前环境未启用 WebGL，已自动切换至高可读性的技术服务与实战档案视图。'}
          </div>
        )}

        {/* Executive Studio Header */}
        <section className="flex flex-col justify-between gap-5 border-b border-slate-200 pb-6 lg:flex-row lg:items-start">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 font-mono text-[11px] font-medium text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              {profile.availability}
            </div>
            <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-slate-950">
              {profile.displayName}
            </h1>
            <p className="mt-1 font-mono text-sm font-semibold text-sky-700">{profile.title}</p>
            <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-slate-600">{profile.bio}</p>

            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5 font-mono">
                <Mail className="h-3.5 w-3.5 text-slate-400" />
                {profile.email}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-slate-400" />
                {profile.location}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-slate-400" />
                {profile.timezoneNote}
              </span>
              <a
                href={profile.github}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 font-mono text-slate-700 hover:text-sky-600"
              >
                <Github className="h-3.5 w-3.5 text-slate-400" />
                {profile.githubDisplay}
              </a>
            </div>
          </div>

          <div className="no-print flex shrink-0 flex-wrap items-center gap-2">
            <a
              href={mailtoHref}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500"
            >
              <Mail className="h-3.5 w-3.5" />
              <span>{isEn ? 'Inquire via Email' : '发送合作邮件'}</span>
            </a>
            <button
              type="button"
              onClick={() => onCopyEmail(profile.email)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
            >
              {copiedEmail ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  <span className="text-emerald-700">{isEn ? 'Email Copied' : '邮箱已复制'}</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>{isEn ? 'Copy Email' : '复制邮箱'}</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>{isEn ? 'Export PDF Brief' : '导出 PDF 档案'}</span>
            </button>
          </div>
        </section>

        {/* Key Proof Metrics */}
        <section className="mt-6 grid gap-3 sm:grid-cols-3">
          {profile.keyAchievements.map((item) => (
            <div key={item.label} className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
              <div className="font-display text-2xl font-bold text-slate-950">{item.metric}</div>
              <div className="mt-0.5 text-xs font-semibold text-sky-700">{item.label}</div>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-600">{item.detail}</p>
            </div>
          ))}
        </section>

        {/* Productized Consulting Packages */}
        <section className="mt-8">
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-lg font-bold text-slate-950">
              {isEn ? 'Productized Engineering Services' : '标准化高壁垒技术服务包'}
            </h2>
            <span className="font-mono text-[11px] text-slate-400">PRODUCTIZED ENGAGEMENTS</span>
          </div>
          <div className="mt-3.5 grid gap-4 md:grid-cols-3">
            {services.map((svc) => (
              <div key={svc.id} className="flex flex-col justify-between rounded-2xl border border-slate-200 p-5">
                <div>
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-sky-700">
                    {svc.badge}
                  </span>
                  <h3 className="mt-1.5 font-display text-base font-bold text-slate-950">{svc.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{svc.summary}</p>
                  <ul className="mt-3 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-700">
                    {svc.deliverables.map((d) => (
                      <li key={d} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Live Interactive Lab Micro-Tools (SEO Flywheel Hub) */}
        <section className="no-print mt-8">
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-lg font-bold text-slate-950">
              {isEn ? 'Live Browser 3D & Hardware Micro-Tools' : '在线自研 3D 与软硬结合微工具'}
            </h2>
            <span className="font-mono text-[11px] text-slate-400">OPEN LAB TOOLS</span>
          </div>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            {labTools.map((tool) => (
              <Link
                key={tool.id}
                href={tool.href}
                className="group flex items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 transition hover:border-sky-400 hover:bg-white hover:shadow-md"
              >
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white">
                    {tool.id === 'hardware' ? <Cpu className="h-4 w-4 text-emerald-400" /> : <Layers className="h-4 w-4 text-sky-400" />}
                  </span>
                  <div>
                    <span className="font-mono text-[10px] font-semibold text-sky-700">{tool.badge}</span>
                    <h3 className="font-display text-sm font-bold text-slate-950 group-hover:text-sky-700">
                      {tool.name}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">{tool.summary}</p>
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-sky-600" />
              </Link>
            ))}
          </div>
        </section>

        {/* Verified Case Studies */}
        <section className="mt-8">
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-lg font-bold text-slate-950">
              {isEn ? 'Selected Case Studies (STAR Impact)' : '代表实战案例（量化业务成果）'}
            </h2>
            <span className="font-mono text-[11px] text-slate-400">PROVEN CASE STUDIES</span>
          </div>
          <div className="mt-3.5 grid gap-4 md:grid-cols-2">
            {projects.map((p) => (
              <article
                key={p.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-slate-50/50 p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-slate-500">
                    <span>{p.role}</span>
                    <span>{p.period}</span>
                  </div>
                  <h3 className="mt-1 font-display text-base font-bold text-slate-950">{p.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{p.situation}</p>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {p.impactMetrics.map((m) => (
                      <span
                        key={m}
                        className="rounded-md bg-amber-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-amber-800"
                      >
                        {m}
                      </span>
                    ))}
                  </div>

                  <ul className="mt-3 space-y-1.5 text-xs leading-relaxed text-slate-700">
                    {p.highlights.map((h) => (
                      <li key={h} className="flex gap-2">
                        <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-sky-500" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                  <ul className="mt-2.5 space-y-1 border-t border-slate-200/70 pt-2.5 text-xs font-medium leading-relaxed text-emerald-800">
                    {p.results.map((r) => (
                      <li key={r} className="flex gap-2">
                        <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-emerald-500" />
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-3">
                  <div className="flex flex-wrap gap-1">
                    {p.techStack.slice(0, 5).map((t) => (
                      <span
                        key={t}
                        className="rounded bg-white px-2 py-0.5 font-mono text-[10px] text-slate-600 ring-1 ring-slate-200"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                  {p.liveUrl && (
                    <a
                      href={p.liveUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="no-print inline-flex items-center gap-0.5 text-xs font-medium text-sky-600 hover:underline"
                    >
                      {isEn ? 'Live' : '线上站点'}
                      <ArrowUpRight className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Full-Stack Moat Matrix */}
        <section className="mt-8">
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-lg font-bold text-slate-950">
              {isEn ? 'Full-Stack & Hardware-Web Capability Matrix' : '全栈与软硬协同能力矩阵'}
            </h2>
            <span className="font-mono text-[11px] text-slate-400">TECHNICAL STACK</span>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {skillGroups.map((group) => (
              <div key={group.category} className="rounded-xl border border-slate-200 p-4">
                <h3 className="font-display text-sm font-bold text-slate-900">{group.category}</h3>
                <p className="mt-0.5 text-[11px] text-slate-500">{group.summary}</p>
                <ul className="mt-3 space-y-1.5 font-mono text-xs text-slate-700">
                  {group.items.map((item) => (
                    <li key={item.name} className="flex items-center justify-between gap-2">
                      <span>{item.name}</span>
                      <span className="text-[10px] text-sky-600">{item.level}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* Experience & Education */}
        <section className="mt-8">
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-lg font-bold text-slate-950">
              {isEn ? 'Career Track Record' : '工作履历与技术沉淀'}
            </h2>
            <span className="font-mono text-[11px] text-slate-400">EXPERIENCE</span>
          </div>
          <div className="mt-3 space-y-3">
            {experiences.map((exp) => (
              <div key={exp.company} className="rounded-xl border border-slate-200 p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-slate-950">
                    {exp.company} · <span className="font-semibold text-slate-700">{exp.role}</span>
                  </h3>
                  <span className="font-mono text-xs text-slate-500">{exp.period}</span>
                </div>
                <ul className="mt-2 space-y-1 text-xs leading-relaxed text-slate-700">
                  {exp.highlights.map((h) => (
                    <li key={h} className="flex gap-2">
                      <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-sky-500" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="mt-4">
            {education.map((edu) => (
              <div
                key={edu.school}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-4 py-3"
              >
                <div className="flex items-center gap-2.5">
                  <GraduationCap className="h-4 w-4 text-sky-600" />
                  <span className="font-display text-sm font-bold text-slate-950">{edu.school}</span>
                  <span className="text-xs text-slate-600">
                    {edu.degree} · {edu.major}
                  </span>
                </div>
                <span className="font-mono text-xs text-slate-500">{edu.period}</span>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
