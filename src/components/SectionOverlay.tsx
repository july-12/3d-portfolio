'use client';

import {
  ArrowUpRight,
  Briefcase,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Copy,
  Cpu,
  Expand,
  Footprints,
  Github,
  GraduationCap,
  Layers,
  Mail,
  MapPin,
  Orbit,
  PanelBottomOpen,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import type { PortfolioConfig } from '../config/portfolio.config';
import type {
  ActiveLabTool,
  CameraMode,
  LightingMode,
  SectionId,
  WorldMode,
} from '../types';

interface SectionOverlayProps {
  config: PortfolioConfig;
  worldMode: WorldMode;
  activeSection: SectionId;
  cameraMode: CameraMode;
  selectedProjectIndex: number;
  lightingMode: LightingMode;
  explodedView: boolean;
  overdrive: boolean;
  copiedEmail: boolean;
  toastMessage: string | null;
  activeTool: ActiveLabTool;
  overlayOpen: boolean;
  onToggleOverlay: () => void;
  onSelectSection: (section: SectionId) => void;
  onToggleCameraMode: () => void;
  onToggleExploded: () => void;
  onTriggerOverdrive: () => void;
  onSelectProject: (index: number) => void;
  onCopyEmail: (value: string) => void;
  onOpenDossierMode: () => void;
  onOpenTool: (tool: ActiveLabTool) => void;
}

export function SectionOverlay({
  config,
  worldMode,
  activeSection,
  cameraMode,
  selectedProjectIndex,
  lightingMode,
  explodedView,
  overdrive,
  copiedEmail,
  toastMessage,
  activeTool,
  overlayOpen,
  onToggleOverlay,
  onSelectSection,
  onToggleCameraMode,
  onToggleExploded,
  onTriggerOverdrive,
  onSelectProject,
  onCopyEmail,
  onOpenDossierMode,
  onOpenTool,
}: SectionOverlayProps) {
  const isEn = config.locale === 'en';
  const isDay = lightingMode === 'day' && !overdrive;
  const cardClass = isDay ? 'studio-glass-day text-slate-900' : 'studio-glass-dark text-slate-100';
  const mutedText = isDay ? 'text-slate-600' : 'text-slate-400';
  const subtleBg = isDay ? 'bg-slate-900/5 border-slate-900/10' : 'bg-white/[0.04] border-white/10';
  const closeBtnClass = isDay
    ? 'rounded-full border border-slate-900/10 bg-slate-900/5 p-1.5 text-slate-600 transition hover:bg-slate-900/15 hover:text-slate-950'
    : 'rounded-full border border-white/10 bg-white/5 p-1.5 text-slate-400 transition hover:bg-white/15 hover:text-white';

  const { profile, projects, skillGroups, experiences, education, chapters, services } = config;
  const currentProject = projects[selectedProjectIndex] ?? projects[0];
  const currentChapter = chapters.find((c) => c.id === activeSection) ?? chapters[0];

  if (activeTool) {
    return null;
  }

  const mailtoHref = `mailto:${profile.email}?subject=${encodeURIComponent(
    isEn
      ? 'Project Inquiry — 3D Web / Technical SEO / Hardware-Web'
      : '技术合作咨询 — 3D 交互 / 海外 SEO / 软硬结合'
  )}`;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-end p-4 pb-16 sm:p-6 sm:pb-20">
      {toastMessage && (
        <div className="pointer-events-none fixed left-1/2 top-20 z-40 -translate-x-1/2">
          <div className="flex items-center gap-2 rounded-full border border-sky-400/35 bg-slate-950/90 px-4 py-1.5 font-mono text-xs text-sky-200 shadow-xl backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5 text-amber-400" />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}

      {cameraMode === 'orbit' && (
        <div className="pointer-events-auto fixed left-1/2 top-20 z-30 -translate-x-1/2">
          <div className={`flex items-center gap-3 rounded-full px-4 py-1.5 text-xs ${cardClass}`}>
            {worldMode === 'gallery' ? (
              <Footprints className="h-3.5 w-3.5 text-sky-400" />
            ) : (
              <Orbit className="h-3.5 w-3.5 text-sky-400" />
            )}
            <span>
              {worldMode === 'gallery'
                ? isEn
                  ? 'Free Walk · WASD Move / Click Floor to Teleport / Drag 360°'
                  : '展厅漫步 · WASD 走动 / 点击地板传送 / 拖拽环视'
                : isEn
                  ? 'Free 360° Orbit · Drag to Rotate / Scroll Zoom / Click Props'
                  : '自由 360° 漫游 · 拖拽旋转 / 滚轮缩放 / 点击任意桌面道具'}
            </span>
            <button
              type="button"
              onClick={onToggleCameraMode}
              className="inline-flex items-center gap-1 rounded-full bg-sky-400 px-2.5 py-0.5 text-[11px] font-semibold text-slate-950 transition hover:bg-sky-300"
            >
              <Compass className="h-3 w-3" />
              <span>{isEn ? 'Guided' : '回导览'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Minimized state: discreet floating pill at bottom-right to restore info card anytime */}
      {cameraMode === 'guided' && !overlayOpen && (
        <button
          type="button"
          onClick={onToggleOverlay}
          title={isEn ? 'Restore Info Card (Key C)' : '展开介绍面板 (快捷键 C)'}
          className={`no-print pointer-events-auto fixed bottom-4 right-4 z-30 flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-mono text-[11px] font-medium transition hover:scale-105 ${cardClass}`}
        >
          <PanelBottomOpen className="h-3.5 w-3.5 text-sky-400" />
          <span>
            {currentChapter.index} · {isEn ? `Show ${currentChapter.shortLabel}` : `展开${currentChapter.label}`}
          </span>
          <kbd className="hidden rounded bg-current/10 px-1 py-0.5 text-[10px] opacity-70 sm:inline">C</kbd>
        </button>
      )}

      {cameraMode === 'guided' && overlayOpen && (
        <>
          {/* 01. OVERVIEW */}
          {activeSection === 'overview' && (
            <div className="flex items-end justify-start">
              <div className={`pointer-events-auto relative max-w-lg rounded-2xl p-5 ${cardClass}`}>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 font-mono text-[11px] tracking-wide text-emerald-400">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                    <span>{profile.brandLabel}</span>
                  </div>
                  <button
                    type="button"
                    onClick={onToggleOverlay}
                    title={isEn ? 'Minimize Panel (Esc / C)' : '收起介绍面板 (Esc / C)'}
                    aria-label="Minimize overview card"
                    className={closeBtnClass}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                <h1 className="font-display text-2xl font-bold tracking-tight">
                  {profile.displayName}
                </h1>
                <p className="mt-0.5 font-mono text-xs font-medium text-sky-400">{profile.title}</p>
                <p className={`mt-2 text-xs leading-relaxed ${mutedText}`}>{profile.tagline}</p>

                <div className="mt-3.5 grid grid-cols-3 gap-2">
                  {profile.keyAchievements.map((item) => (
                    <div key={item.label} className={`rounded-xl border px-2.5 py-2 ${subtleBg}`}>
                      <div className="font-display text-base font-bold text-amber-400">
                        {item.metric}
                      </div>
                      <div className={`text-[10px] leading-tight ${mutedText}`}>{item.label}</div>
                    </div>
                  ))}
                </div>

                <div className="mt-3.5 flex flex-wrap items-center gap-2">
                  {worldMode === 'gallery' ? (
                    <button
                      type="button"
                      onClick={onTriggerOverdrive}
                      className="flex items-center gap-1.5 rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-semibold text-slate-950 shadow-lg shadow-amber-400/25 transition hover:bg-amber-300"
                    >
                      <Zap className="h-3.5 w-3.5" />
                      <span>{isEn ? 'Overdrive (Space)' : '空间脉冲 (Space)'}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onOpenTool('hardware')}
                      className="flex items-center gap-1.5 rounded-xl bg-emerald-400 px-3 py-1.5 text-xs font-semibold text-slate-950 shadow-lg shadow-emerald-400/20 transition hover:bg-emerald-300"
                    >
                      <Cpu className="h-3.5 w-3.5" />
                      <span>{isEn ? 'ESP32 WebSerial' : 'ESP32 串口姿态台'}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onOpenTool('glb-inspector')}
                    className="flex items-center gap-1.5 rounded-xl bg-sky-400 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-sky-300"
                  >
                    <Layers className="h-3.5 w-3.5" />
                    <span>{isEn ? 'GLB Profiler' : 'GLB 体检器'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectSection('projects')}
                    className={`flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${subtleBg}`}
                  >
                    <span>{isEn ? 'Cases' : '代表案例'}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-sky-400" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectSection('contact')}
                    className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${subtleBg}`}
                  >
                    <Briefcase className="h-3.5 w-3.5 text-amber-400" />
                    <span>{isEn ? 'Services' : '服务合作'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 02. CASE STUDIES */}
          {activeSection === 'projects' && (
            <div className="flex h-full items-end justify-end pt-14 sm:items-center">
              <div className={`pointer-events-auto flex max-h-[75vh] w-full max-w-[430px] flex-col rounded-2xl p-5 ${cardClass}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-sky-400">
                    02 / {isEn ? 'VERIFIED CASE STUDIES' : '实战量化案例'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          onSelectProject((selectedProjectIndex - 1 + projects.length) % projects.length)
                        }
                        aria-label="Previous case study"
                        className={`rounded-lg border p-1 transition ${subtleBg}`}
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                      </button>
                      <span className="px-1 font-mono text-[11px]">
                        {selectedProjectIndex + 1}/{projects.length}
                      </span>
                      <button
                        type="button"
                        onClick={() => onSelectProject((selectedProjectIndex + 1) % projects.length)}
                        aria-label="Next case study"
                        className={`rounded-lg border p-1 transition ${subtleBg}`}
                      >
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={onToggleOverlay}
                      title={isEn ? 'Minimize Panel (Esc / C)' : '收起面板 (Esc / C)'}
                      aria-label="Minimize case study card"
                      className={closeBtnClass}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-4 gap-1.5">
                  {projects.map((p, idx) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => onSelectProject(idx)}
                      className={`truncate rounded-lg border px-2 py-1.5 font-mono text-[11px] font-medium transition ${
                        idx === selectedProjectIndex
                          ? 'border-sky-400/60 bg-sky-400/15 text-sky-300'
                          : `${subtleBg} ${mutedText}`
                      }`}
                    >
                      0{idx + 1}
                    </button>
                  ))}
                </div>

                <div className="mt-3.5 overflow-y-auto pr-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-mono text-[11px]">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: currentProject.accentColor }} />
                      <span className={mutedText}>
                        {currentProject.period} · {currentProject.role}
                      </span>
                    </div>
                    {worldMode === 'gallery' && (
                      <button
                        type="button"
                        onClick={onToggleExploded}
                        className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[10px] transition ${
                          explodedView
                            ? 'border-amber-400/50 bg-amber-400/20 text-amber-300'
                            : `${subtleBg} text-sky-400`
                        }`}
                      >
                        <Expand className="h-3 w-3" />
                        <span>{explodedView ? (isEn ? 'Assemble' : '还原') : isEn ? 'Explode (E)' : '拆解 (E)'}</span>
                      </button>
                    )}
                  </div>

                  <h2 className="mt-1.5 font-display text-lg font-bold leading-snug">{currentProject.title}</h2>
                  <p className={`mt-1 text-xs leading-relaxed ${mutedText}`}>{currentProject.situation}</p>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {currentProject.impactMetrics.map((metric) => (
                      <span
                        key={metric}
                        className="rounded-md border border-amber-400/30 bg-amber-400/10 px-2 py-1 font-mono text-[11px] font-medium text-amber-400"
                      >
                        {metric}
                      </span>
                    ))}
                  </div>

                  <div className="mt-3 space-y-1.5">
                    <div className="font-mono text-[10px] uppercase tracking-wider text-sky-400">
                      {isEn ? 'ARCHITECTURE & EXECUTION' : '核心架构动作'}
                    </div>
                    <ul className={`space-y-1.5 text-xs leading-relaxed ${isDay ? 'text-slate-700' : 'text-slate-300'}`}>
                      {currentProject.highlights.map((h) => (
                        <li key={h} className="flex gap-2">
                          <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-sky-400" />
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-3 space-y-1.5">
                    <div className="font-mono text-[10px] uppercase tracking-wider text-emerald-400">
                      {isEn ? 'VERIFIED OUTCOMES' : '可量化成果'}
                    </div>
                    <ul className={`space-y-1 text-xs leading-relaxed ${isDay ? 'text-slate-800' : 'text-slate-200'}`}>
                      {currentProject.results.map((r) => (
                        <li key={r} className="flex gap-2">
                          <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-emerald-400" />
                          <span>{r}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-3.5 flex flex-wrap gap-1.5">
                    {currentProject.techStack.map((tech) => (
                      <span key={tech} className={`rounded-md border px-2 py-0.5 font-mono text-[10px] ${subtleBg}`}>
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-3.5 flex items-center gap-2 border-t border-white/10 pt-3">
                  <button
                    type="button"
                    onClick={() => onOpenTool('glb-inspector')}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-sky-400 px-3 py-2 text-xs font-semibold text-slate-950 transition hover:bg-sky-300"
                  >
                    <Layers className="h-3.5 w-3.5" />
                    <span>{isEn ? 'Open 3D GLB Profiler' : '打开 GLB 体检器'}</span>
                  </button>
                  {currentProject.liveUrl && (
                    <a
                      href={currentProject.liveUrl}
                      target="_blank"
                      rel="noreferrer"
                      className={`flex items-center justify-center gap-1 rounded-xl border px-3 py-2 text-xs font-medium transition ${subtleBg}`}
                    >
                      <span>{isEn ? 'Live Site' : '线上站点'}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 03. FULL-STACK MOAT */}
          {activeSection === 'architecture' && (
            <div className="flex h-full items-end justify-start pt-14 sm:items-center">
              <div className={`pointer-events-auto max-h-[75vh] w-full max-w-[430px] overflow-y-auto rounded-2xl p-5 ${cardClass}`}>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-sky-400">
                    <Layers className="h-3.5 w-3.5" />
                    <span>03 / {isEn ? 'FULL-STACK & GRAPHICS MOAT' : '全栈与图形技术壁垒'}</span>
                  </div>
                  <button
                    type="button"
                    onClick={onToggleOverlay}
                    title={isEn ? 'Minimize Panel (Esc / C)' : '收起面板 (Esc / C)'}
                    aria-label="Minimize skills card"
                    className={closeBtnClass}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <h2 className="mt-1.5 font-display text-xl font-bold">
                  {isEn ? 'Silicon-to-Browser Engineering' : '从芯片串口到全球流量闭环'}
                </h2>
                <p className={`mt-1 text-xs leading-relaxed ${mutedText}`}>
                  {isEn
                    ? 'Combining 60 FPS WebGL/GLSL shaders, 80× programmatic SEO, Embedded C drivers, and Ruby on Rails business systems.'
                    : '兼具 WebGL/GLSL 图形渲染、80 倍海外技术 SEO、C 语言嵌入式驱动与 Rails 商业 ERP 全栈交付能力。'}
                </p>

                <div className="mt-4 space-y-3">
                  {skillGroups.map((group) => (
                    <div key={group.category} className={`rounded-xl border p-3.5 ${subtleBg}`}>
                      <h3 className="font-display text-sm font-semibold">{group.category}</h3>
                      <p className={`mt-0.5 text-[11px] ${mutedText}`}>{group.summary}</p>
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {group.items.map((item) => (
                          <span
                            key={item.name}
                            className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 font-mono text-[10px] ${
                              isDay
                                ? 'border-slate-300 bg-white text-slate-800'
                                : 'border-white/10 bg-slate-950/60 text-slate-200'
                            }`}
                          >
                            <span>{item.name}</span>
                            <span className="text-sky-400">{item.level}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 04. TRACK RECORD */}
          {activeSection === 'experience' && (
            <div className="flex h-full items-end justify-start pt-14 sm:items-center">
              <div className={`pointer-events-auto max-h-[75vh] w-full max-w-[445px] overflow-y-auto rounded-2xl p-5 ${cardClass}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-amber-400">
                    04 / {isEn ? '12+ YEARS TRACK RECORD' : '12 年+ 跨界工程沉淀'}
                  </span>
                  <button
                    type="button"
                    onClick={onToggleOverlay}
                    title={isEn ? 'Minimize Panel (Esc / C)' : '收起面板 (Esc / C)'}
                    aria-label="Minimize track record card"
                    className={closeBtnClass}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <h2 className="mt-1.5 font-display text-xl font-bold">
                  {isEn ? 'Career & Engineering Span' : '职业履历与技术跨度'}
                </h2>
                <p className={`mt-1.5 text-xs leading-relaxed ${mutedText}`}>{profile.bio}</p>

                <div className="mt-4 space-y-3">
                  {experiences.map((exp) => (
                    <div key={exp.company} className={`rounded-xl border p-3.5 ${subtleBg}`}>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-semibold">{exp.company}</h3>
                          <p className={`text-xs ${mutedText}`}>
                            {exp.role} · {exp.location}
                          </p>
                        </div>
                        <span className="shrink-0 font-mono text-[10px] text-sky-400">{exp.period}</span>
                      </div>
                      <ul className={`mt-2 space-y-1 text-xs leading-relaxed ${isDay ? 'text-slate-700' : 'text-slate-300'}`}>
                        {exp.highlights.map((h) => (
                          <li key={h} className="flex gap-2">
                            <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-amber-400" />
                            <span>{h}</span>
                          </li>
                        ))}
                      </ul>
                      <div className="mt-2.5 flex flex-wrap gap-1">
                        {exp.techStack.map((t) => (
                          <span
                            key={t}
                            className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                              isDay ? 'bg-slate-200/70 text-slate-700' : 'bg-white/5 text-slate-400'
                            }`}
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}

                  {education.map((edu) => (
                    <div key={edu.school} className={`flex items-center justify-between rounded-xl border p-3.5 ${subtleBg}`}>
                      <div className="flex items-center gap-2.5">
                        <GraduationCap className="h-4 w-4 text-sky-400" />
                        <div>
                          <div className="text-xs font-semibold">
                            {edu.school} · {edu.degree}
                          </div>
                          <div className={`text-[11px] ${mutedText}`}>{edu.major}</div>
                        </div>
                      </div>
                      <span className="font-mono text-[10px] text-amber-400">{edu.period}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 05. PRODUCTIZED SERVICES & ASYNC INQUIRY */}
          {activeSection === 'contact' && (
            <div className="flex h-full items-end justify-end pt-14 sm:items-center">
              <div className={`pointer-events-auto max-h-[76vh] w-full max-w-[440px] overflow-y-auto rounded-2xl p-5 sm:p-6 ${cardClass}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-emerald-400">
                    05 / {isEn ? 'PRODUCTIZED SERVICES & INQUIRY' : '标准化技术服务与合作询盘'}
                  </span>
                  <button
                    type="button"
                    onClick={onToggleOverlay}
                    title={isEn ? 'Minimize Panel (Esc / C)' : '收起面板 (Esc / C)'}
                    aria-label="Minimize services card"
                    className={closeBtnClass}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <h2 className="mt-1 font-display text-xl font-bold sm:text-2xl">
                  {isEn ? 'Build High-Moat Web3D, SEO & Hardware Tools' : '合作打造高壁垒 3D、SEO 与软硬协同产品'}
                </h2>
                <p className={`mt-1.5 text-xs leading-relaxed ${mutedText}`}>{profile.availability}</p>

                <div className="mt-3.5 space-y-2">
                  {services.map((svc) => (
                    <div key={svc.id} className={`rounded-xl border p-3 ${subtleBg}`}>
                      <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                        <span style={{ color: svc.accentColor }}>{svc.badge}</span>
                      </div>
                      <div className="mt-0.5 font-display text-sm font-semibold">{svc.title}</div>
                      <p className={`mt-0.5 text-[11px] leading-relaxed ${mutedText}`}>{svc.summary}</p>
                    </div>
                  ))}
                </div>

                <div className={`mt-3.5 space-y-2 rounded-xl border p-3.5 text-xs ${subtleBg}`}>
                  <div className="flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                    <span>{profile.location}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    <span className="text-[11px]">{profile.timezoneNote}</span>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-2 font-mono text-xs">
                      <Mail className="h-3.5 w-3.5 text-sky-400" />
                      <span>{profile.email}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onCopyEmail(profile.email)}
                      className="inline-flex items-center gap-1 rounded-lg bg-sky-400/15 px-2.5 py-1 font-mono text-[11px] font-medium text-sky-400 transition hover:bg-sky-400/25"
                    >
                      {copiedEmail ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-400" />
                          <span className="text-emerald-400">{isEn ? 'Copied' : '已复制'}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>{isEn ? 'Copy' : '复制'}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2">
                  <a
                    href={mailtoHref}
                    className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-400 px-3 py-2.5 text-xs font-semibold text-slate-950 transition hover:bg-emerald-300"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    <span>{isEn ? 'Send Project Brief' : '发送合作需求邮件'}</span>
                  </a>
                  <button
                    type="button"
                    onClick={onOpenDossierMode}
                    className="flex items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-3 py-2.5 text-xs font-semibold text-slate-950 transition hover:bg-amber-300"
                  >
                    <Briefcase className="h-3.5 w-3.5" />
                    <span>{isEn ? 'Full Service Deck' : '完整服务与案例页'}</span>
                  </button>
                </div>

                <div className="mt-2.5 flex justify-center">
                  <a
                    href={profile.github}
                    target="_blank"
                    rel="noreferrer"
                    className={`inline-flex items-center gap-1.5 font-mono text-[11px] hover:underline ${mutedText}`}
                  >
                    <Github className="h-3.5 w-3.5" />
                    <span>{profile.githubDisplay}</span>
                  </a>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
