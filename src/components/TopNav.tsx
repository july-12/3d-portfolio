'use client';

import Link from 'next/link';
import {
  Briefcase,
  Building2,
  Cpu,
  Globe,
  Layers,
  Monitor,
  Moon,
  Sparkles,
  Sun,
  Sunset,
} from 'lucide-react';
import type { PortfolioConfig } from '../config/portfolio.config';
import type {
  ActiveLabTool,
  CameraMode,
  LightingMode,
  SectionId,
  ViewMode,
  WorldMode,
} from '../types';

interface TopNavProps {
  config: PortfolioConfig;
  worldMode: WorldMode;
  activeSection: SectionId;
  cameraMode: CameraMode;
  lightingMode: LightingMode;
  viewMode: ViewMode;
  activeTool: ActiveLabTool;
  onSelectWorld: (world: WorldMode) => void;
  onSelectSection: (section: SectionId) => void;
  onCycleLighting: () => void;
  onToggleViewMode: () => void;
  onOpenTool: (tool: ActiveLabTool) => void;
}

export function TopNav({
  config,
  worldMode,
  activeSection,
  cameraMode,
  lightingMode,
  viewMode,
  activeTool,
  onSelectWorld,
  onSelectSection,
  onCycleLighting,
  onToggleViewMode,
  onOpenTool,
}: TopNavProps) {
  const isEn = config.locale === 'en';
  const isDay = lightingMode === 'day' && viewMode === '3d';
  const glassClass = isDay ? 'studio-glass-day text-slate-900' : 'studio-glass-dark text-slate-100';
  const targetLocale = isEn ? 'zh' : 'en';

  const lightingText: Record<LightingMode, string> = isEn
    ? { sunset: 'Sunset', night: 'Night', day: 'Daylight' }
    : { sunset: '落日', night: '深夜', day: '晨光' };

  return (
    <header className="no-print pointer-events-none fixed inset-x-0 top-0 z-40 flex items-center justify-between gap-2 px-4 py-3.5 sm:px-6">
      {/* Left: Personal Indie Brand + Dual-World Switcher */}
      <div className="pointer-events-auto flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            if (activeTool) onOpenTool(null);
            if (viewMode === 'dossier') onToggleViewMode();
            onSelectSection('overview');
          }}
          className={`flex items-center gap-2 rounded-full px-3.5 py-2 transition hover:scale-[1.01] ${glassClass}`}
        >
          <span className="flex h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.9)]" />
          <span className="font-display text-sm font-semibold tracking-tight">{config.profile.name}</span>
          <span className="hidden rounded bg-emerald-400/15 px-1.5 py-0.5 font-mono text-[10px] text-emerald-400 md:inline">
            LAB
          </span>
        </button>

        {viewMode === '3d' && (
          <div
            role="group"
            aria-label="Switch 3D World"
            title={isEn ? 'Switch 3D World (Key G)' : '切换 3D 场景世界 (快捷键 G)'}
            className={`flex items-center gap-0.5 rounded-full p-1 ${glassClass}`}
          >
            <button
              type="button"
              onClick={() => onSelectWorld('studio')}
              className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                worldMode === 'studio'
                  ? 'bg-amber-400 text-slate-950 shadow-sm'
                  : isDay
                    ? 'text-slate-600 hover:text-slate-950'
                    : 'text-slate-400 hover:text-white'
              }`}
            >
              <Monitor className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{isEn ? '3D Desk' : '极客书桌'}</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectWorld('gallery')}
              className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                worldMode === 'gallery'
                  ? 'bg-sky-400 text-slate-950 shadow-sm'
                  : isDay
                    ? 'text-slate-600 hover:text-slate-950'
                    : 'text-slate-400 hover:text-white'
              }`}
            >
              <Building2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{isEn ? 'Gallery' : '光影展厅'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Center: 5-Chapter Guided Camera Rail */}
      {viewMode === '3d' && (
        <nav
          aria-label="3D Chapters"
          className={`pointer-events-auto hidden items-center gap-1 rounded-full p-1 2xl:flex ${glassClass}`}
        >
          {config.chapters.map((chapter) => {
            const active = activeSection === chapter.id && cameraMode === 'guided' && !activeTool;
            return (
              <button
                key={chapter.id}
                type="button"
                onClick={() => {
                  if (activeTool) onOpenTool(null);
                  onSelectSection(chapter.id);
                }}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? isDay
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'bg-white text-slate-950 shadow-sm'
                    : isDay
                      ? 'text-slate-600 hover:text-slate-950'
                      : 'text-slate-400 hover:text-white'
                }`}
              >
                <span className="mr-1.5 font-mono text-[10px] opacity-65">{chapter.index}</span>
                {chapter.label}
              </button>
            );
          })}
        </nav>
      )}

      {/* Right: Live Micro-Tools + Bilingual Switcher + Lighting + Services Brief */}
      <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
        {/* Live Tools Quick Pills */}
        <div className={`hidden items-center gap-0.5 rounded-full p-1 lg:flex ${glassClass}`}>
          <button
            type="button"
            onClick={() => onOpenTool(activeTool === 'hardware' ? null : 'hardware')}
            title={isEn ? 'WebSerial 3D IMU & Oscilloscope (Key H)' : 'WebSerial 3D 硬件姿态实验室 (快捷键 H)'}
            className={`flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[11px] font-medium transition ${
              activeTool === 'hardware'
                ? 'bg-emerald-400 text-slate-950'
                : isDay
                  ? 'text-slate-700 hover:bg-slate-900/10'
                  : 'text-emerald-300 hover:bg-white/10'
            }`}
          >
            <Cpu className="h-3.5 w-3.5" />
            <span>IMU</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenTool(activeTool === 'glb-inspector' ? null : 'glb-inspector')}
            title={isEn ? 'Client-Side 3D GLB Performance Profiler (Key T)' : '在线 3D GLB 性能体检器 (快捷键 T)'}
            className={`flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[11px] font-medium transition ${
              activeTool === 'glb-inspector'
                ? 'bg-sky-400 text-slate-950'
                : isDay
                  ? 'text-slate-700 hover:bg-slate-900/10'
                  : 'text-sky-300 hover:bg-white/10'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>GLB</span>
          </button>
        </div>

        {/* Crawlable Localized URL Switcher (/en <-> /zh) */}
        <Link
          href={`/${targetLocale}`}
          hrefLang={targetLocale}
          title={isEn ? '切换至中文版 (/zh)' : 'Switch to English (/en)'}
          className={`flex items-center gap-1.5 rounded-full px-3 py-2 font-mono text-xs font-semibold transition hover:scale-[1.02] ${glassClass}`}
        >
          <Globe className="h-3.5 w-3.5 text-sky-400" />
          <span>{isEn ? '中文' : 'EN'}</span>
        </Link>

        {viewMode === '3d' && (
          <button
            type="button"
            onClick={onCycleLighting}
            title={isEn ? 'Cycle Lighting (Key L)' : '切换三态光照 (快捷键 L)'}
            className={`hidden items-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium transition xl:flex ${glassClass}`}
          >
            {lightingMode === 'night' && <Moon className="h-3.5 w-3.5 text-sky-400" />}
            {lightingMode === 'sunset' && <Sunset className="h-3.5 w-3.5 text-amber-400" />}
            {lightingMode === 'day' && <Sun className="h-3.5 w-3.5 text-amber-500" />}
            <span>{lightingText[lightingMode]}</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            if (activeTool) onOpenTool(null);
            onToggleViewMode();
          }}
          className={`flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition sm:px-4 ${
            viewMode === 'dossier'
              ? 'bg-sky-400 text-slate-950 shadow-lg shadow-sky-400/25 hover:bg-sky-300'
              : 'bg-amber-400 text-slate-950 shadow-lg shadow-amber-400/25 hover:bg-amber-300'
          }`}
        >
          {viewMode === 'dossier' ? (
            <>
              <Sparkles className="h-3.5 w-3.5" />
              <span>{isEn ? '3D Studio' : '返回 3D'}</span>
            </>
          ) : (
            <>
              <Briefcase className="h-3.5 w-3.5" />
              <span>{isEn ? 'Services & Brief' : '服务与档案'}</span>
            </>
          )}
          <kbd className="hidden rounded bg-slate-950/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold sm:inline">
            R
          </kbd>
        </button>
      </div>
    </header>
  );
}
