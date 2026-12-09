'use client';

import { RotateCcw, Sliders, Sparkles, X } from 'lucide-react';
import type { LightmapDebugMode, LightingMode, Locale, RgbGiMixState } from '../types';
import { RGB_GI_PRESETS } from '../scene/rgbLightmapMaterial';

interface RgbLightMixerPanelProps {
  locale: Locale;
  open: boolean;
  lightingMode: LightingMode;
  giMix: RgbGiMixState;
  onChange: (updater: (prev: RgbGiMixState) => RgbGiMixState) => void;
  onApplyPreset: (mode: LightingMode) => void;
  onClose: () => void;
}

const WINDOW_SWATCHES = ['#FF9248', '#FFF8EE', '#4B83F2', '#F472B6'];
const LAMP_SWATCHES = ['#FFB654', '#FEF08A', '#FB7185', '#34D399'];
const STRIP_SWATCHES = ['#FF9838', '#38BDF8', '#A855F7', '#34D399'];

export function RgbLightMixerPanel({
  locale,
  open,
  lightingMode,
  giMix,
  onChange,
  onApplyPreset,
  onClose,
}: RgbLightMixerPanelProps) {
  if (!open) return null;
  const isEn = locale === 'en';

  const debugModes: { id: LightmapDebugMode; label: string }[] = [
    { id: 0, label: isEn ? 'Final PBR+GI' : '最终渲染' },
    { id: 1, label: 'Raw RGB' },
    { id: 2, label: isEn ? 'R · Window' : 'R · 窗光' },
    { id: 3, label: isEn ? 'G · Lamp' : 'G · 台灯' },
    { id: 4, label: isEn ? 'B · Cove LED' : 'B · 灯带' },
    { id: 5, label: 'Cycles AO' },
  ];

  return (
    <aside className="no-print pointer-events-auto fixed bottom-20 right-4 z-40 w-80 rounded-2xl p-4 studio-glass-dark text-slate-100 sm:right-6 sm:w-88">
      <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
        <div className="flex items-center gap-2">
          <Sliders className="h-4 w-4 text-amber-400" />
          <div>
            <div className="font-mono text-xs font-bold text-white">
              {isEn ? '3-CH RGB CYCLES GI MIXER' : 'RGB 三通道 Cycles 光照混音台'}
            </div>
            <div className="font-mono text-[10px] text-emerald-400">
              0 REAL-TIME LIGHTS · 0 SHADOW MAPS
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close RGB GI Mixer"
          className="rounded-full p-1 text-slate-400 hover:bg-white/10 hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Shader Channel Debug View Switcher */}
      <div className="mt-3">
        <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] text-slate-400">
          <span>{isEn ? 'SHADER BUFFER VIEW' : '着色器烘焙通道透视'}</span>
          <Sparkles className="h-3 w-3 text-sky-400" />
        </div>
        <div className="grid grid-cols-3 gap-1 font-mono text-[10px]">
          {debugModes.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onChange((prev) => ({ ...prev, debugMode: m.id }))}
              className={`rounded-lg border px-2 py-1 font-medium transition ${
                giMix.debugMode === m.id
                  ? 'border-sky-400 bg-sky-400/20 text-sky-200'
                  : 'border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/10'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* 3 Independent Ray-Traced GI Sliders + Color Swatches */}
      <div className="mt-3.5 space-y-3">
        {/* R Channel: Window Slant + Skylight */}
        <div className="rounded-xl border border-rose-400/20 bg-rose-500/[0.04] p-2.5">
          <div className="flex items-center justify-between font-mono text-[11px]">
            <span className="font-semibold text-rose-300">
              R · {isEn ? 'Window & Skylight GI' : '建筑侧窗天光 GI'}
            </span>
            <span className="text-slate-300">{Math.round(giMix.windowIntensity * 100)}%</span>
          </div>
          <div className="mt-1.5 flex items-center gap-2.5">
            <input
              type="range"
              min={0}
              max={2.4}
              step={0.05}
              value={giMix.windowIntensity}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, windowIntensity: Number(e.target.value), debugMode: 0 }))
              }
              className="flex-1 accent-rose-400"
            />
            <div className="flex items-center gap-1">
              {WINDOW_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => onChange((prev) => ({ ...prev, windowColor: hex, debugMode: 0 }))}
                  className={`h-4 w-4 rounded-full border ${
                    giMix.windowColor === hex ? 'scale-110 border-white ring-1 ring-white' : 'border-white/20'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* G Channel: Architect Desk Lamp */}
        <div className="rounded-xl border border-emerald-400/20 bg-emerald-500/[0.04] p-2.5">
          <div className="flex items-center justify-between font-mono text-[11px]">
            <span className="font-semibold text-emerald-300">
              G · {isEn ? 'Architect Desk Lamp GI' : '黄铜工作台灯 GI'}
            </span>
            <span className="text-slate-300">{Math.round(giMix.lampIntensity * 100)}%</span>
          </div>
          <div className="mt-1.5 flex items-center gap-2.5">
            <input
              type="range"
              min={0}
              max={2.5}
              step={0.05}
              value={giMix.lampIntensity}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, lampIntensity: Number(e.target.value), debugMode: 0 }))
              }
              className="flex-1 accent-emerald-400"
            />
            <div className="flex items-center gap-1">
              {LAMP_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => onChange((prev) => ({ ...prev, lampColor: hex, debugMode: 0 }))}
                  className={`h-4 w-4 rounded-full border ${
                    giMix.lampColor === hex ? 'scale-110 border-white ring-1 ring-white' : 'border-white/20'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* B Channel: Slatted Cove LED + Monitors */}
        <div className="rounded-xl border border-sky-400/20 bg-sky-500/[0.04] p-2.5">
          <div className="flex items-center justify-between font-mono text-[11px]">
            <span className="font-semibold text-sky-300">
              B · {isEn ? 'Cove LED & Screens GI' : '格栅灯带与双屏漫射 GI'}
            </span>
            <span className="text-slate-300">{Math.round(giMix.stripIntensity * 100)}%</span>
          </div>
          <div className="mt-1.5 flex items-center gap-2.5">
            <input
              type="range"
              min={0}
              max={2.5}
              step={0.05}
              value={giMix.stripIntensity}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, stripIntensity: Number(e.target.value), debugMode: 0 }))
              }
              className="flex-1 accent-sky-400"
            />
            <div className="flex items-center gap-1">
              {STRIP_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => onChange((prev) => ({ ...prev, stripColor: hex, debugMode: 0 }))}
                  className={`h-4 w-4 rounded-full border ${
                    giMix.stripColor === hex ? 'scale-110 border-white ring-1 ring-white' : 'border-white/20'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Quick Presets Footer */}
      <div className="mt-3 flex items-center justify-between gap-1.5 border-t border-white/10 pt-2.5 font-mono text-[10px]">
        <div className="flex items-center gap-1">
          {(['sunset', 'night', 'day'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => onApplyPreset(m)}
              className={`rounded-md px-2 py-1 uppercase transition ${
                lightingMode === m && giMix.debugMode === 0
                  ? 'bg-amber-400 font-bold text-slate-950'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() =>
            onChange(() => ({
              ...RGB_GI_PRESETS[lightingMode],
              debugMode: 0,
            }))
          }
          className="inline-flex items-center gap-1 rounded-md bg-white/5 px-2 py-1 text-slate-300 hover:bg-white/10"
        >
          <RotateCcw className="h-3 w-3" />
          <span>{isEn ? 'Reset' : '重置'}</span>
        </button>
      </div>
    </aside>
  );
}
