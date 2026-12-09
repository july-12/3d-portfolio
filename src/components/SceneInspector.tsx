'use client';

import { Activity, X } from 'lucide-react';
import { getShaderPresetMeta } from '../scene/ShaderOrb';
import type {
  CameraMode,
  ImuTelemetry,
  LightingMode,
  Locale,
  RgbGiMixState,
  SceneMetrics,
  SectionId,
  ShaderPresetId,
  WorldMode,
} from '../types';

interface SceneInspectorProps {
  locale: Locale;
  open: boolean;
  worldMode: WorldMode;
  metrics: SceneMetrics;
  activeSection: SectionId;
  cameraMode: CameraMode;
  lightingMode: LightingMode;
  giMix: RgbGiMixState;
  shaderPreset: ShaderPresetId;
  explodedView: boolean;
  wireframeMode: boolean;
  imu: ImuTelemetry;
  onToggle: () => void;
}

export function SceneInspector({
  locale,
  open,
  worldMode,
  metrics,
  activeSection,
  cameraMode,
  lightingMode,
  giMix,
  shaderPreset,
  explodedView,
  wireframeMode,
  imu,
  onToggle,
}: SceneInspectorProps) {
  const isDay = lightingMode === 'day' && giMix.debugMode === 0;
  const glassClass = isDay ? 'studio-glass-day text-slate-900' : 'studio-glass-dark text-slate-100';

  if (!open) {
    return (
      <button
        type="button"
        onClick={onToggle}
        title="WebGL & 3-Channel Cycles GI Telemetry (Key I)"
        className={`no-print fixed bottom-4 left-4 z-30 hidden items-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-[11px] transition hover:border-sky-400/50 lg:flex ${glassClass}`}
      >
        <Activity className="h-3.5 w-3.5 text-emerald-400" />
        <span>{metrics.fps || 60} FPS</span>
        <span className="opacity-40">·</span>
        <span className="text-amber-400">{worldMode === 'studio' ? '0-Light RGB GI' : 'Instanced'}</span>
        <kbd className="rounded bg-white/10 px-1 py-0.5 text-[10px]">I</kbd>
      </button>
    );
  }

  return (
    <aside
      className={`no-print fixed bottom-4 left-4 z-30 w-76 rounded-2xl p-4 font-mono text-[11px] ${glassClass}`}
    >
      <div className="flex items-center justify-between border-b border-white/10 pb-2">
        <div className="flex items-center gap-1.5 font-semibold text-sky-400">
          <Activity className="h-3.5 w-3.5" />
          <span>WEBGL & CYCLES GI TELEMETRY</span>
        </div>
        <button type="button" onClick={onToggle} aria-label="Close scene inspector" className="opacity-70 hover:opacity-100">
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <dl className="mt-2.5 grid grid-cols-2 gap-y-1.5">
        <dt className="opacity-60">Active World</dt>
        <dd className="text-right font-semibold text-sky-400">
          {worldMode === 'gallery' ? 'LIGHT GALLERY' : '3D HARDWARE DESK'}
        </dd>

        <dt className="opacity-60">Framerate</dt>
        <dd className="text-right font-semibold text-emerald-400">{metrics.fps} fps</dd>

        <dt className="opacity-60">Draw Calls</dt>
        <dd className="text-right">{metrics.drawCalls}</dd>

        <dt className="opacity-60">Real-Time Lights</dt>
        <dd className="text-right font-semibold text-emerald-400">
          {worldMode === 'studio' ? '0 (0 SHADOWS)' : '1 CACHED'}
        </dd>

        <dt className="opacity-60">GI Pipeline</dt>
        <dd className="text-right text-amber-400">
          {worldMode === 'studio' ? '3-CH RGB CYCLES' : 'INSTANCED'}
        </dd>

        <dt className="opacity-60">Triangles</dt>
        <dd className="text-right">{metrics.triangles.toLocaleString()}</dd>

        <dt className="opacity-60">ESP32 IMU</dt>
        <dd className="text-right text-emerald-300">
          {imu.source.toUpperCase()} · {imu.hz}Hz
        </dd>

        <dt className="opacity-60">{worldMode === 'gallery' ? 'Exhibit State' : 'Active Shader'}</dt>
        <dd className="text-right text-sky-400">
          {worldMode === 'gallery'
            ? explodedView
              ? 'EXPLODED'
              : 'ASSEMBLED'
            : getShaderPresetMeta(locale, shaderPreset).tag}
        </dd>

        <dt className="opacity-60">Camera</dt>
        <dd className="text-right uppercase">
          {cameraMode === 'orbit' ? 'FREE ROAM' : activeSection}
        </dd>
      </dl>
    </aside>
  );
}
