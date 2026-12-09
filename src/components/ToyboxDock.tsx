'use client';

import {
  Box,
  Compass,
  Cpu,
  Disc3,
  Expand,
  Footprints,
  Layers,
  Moon,
  Orbit,
  Sliders,
  Sparkles,
  Sun,
  Sunset,
  Zap,
} from 'lucide-react';
import { getShaderPresetMeta } from '../scene/ShaderOrb';
import type {
  ActiveLabTool,
  CameraMode,
  LightingMode,
  Locale,
  ShaderPresetId,
  WorldMode,
} from '../types';

interface ToyboxDockProps {
  locale: Locale;
  worldMode: WorldMode;
  cameraMode: CameraMode;
  lightingMode: LightingMode;
  shaderPreset: ShaderPresetId;
  vinylPlaying: boolean;
  explodedView: boolean;
  overdrive: boolean;
  wireframeMode: boolean;
  rgbMixerOpen: boolean;
  activeTool: ActiveLabTool;
  onToggleCameraMode: () => void;
  onCycleLighting: () => void;
  onToggleRgbMixer: () => void;
  onCycleShader: () => void;
  onToggleVinyl: () => void;
  onToggleExploded: () => void;
  onTriggerOverdrive: () => void;
  onToggleWireframe: () => void;
  onOpenTool: (tool: ActiveLabTool) => void;
}

export function ToyboxDock({
  locale,
  worldMode,
  cameraMode,
  lightingMode,
  shaderPreset,
  vinylPlaying,
  explodedView,
  overdrive,
  wireframeMode,
  rgbMixerOpen,
  activeTool,
  onToggleCameraMode,
  onCycleLighting,
  onToggleRgbMixer,
  onCycleShader,
  onToggleVinyl,
  onToggleExploded,
  onTriggerOverdrive,
  onToggleWireframe,
  onOpenTool,
}: ToyboxDockProps) {
  const isEn = locale === 'en';
  const isDay = lightingMode === 'day' && !overdrive;
  const glassClass = isDay ? 'studio-glass-day text-slate-900' : 'studio-glass-dark text-slate-100';
  const inactiveBtn = isDay
    ? 'text-slate-600 hover:bg-slate-900/10 hover:text-slate-950'
    : 'text-slate-300 hover:bg-white/10 hover:text-white';

  const shaderMeta = getShaderPresetMeta(locale, shaderPreset);

  return (
    <div className="no-print pointer-events-auto fixed bottom-4 left-1/2 z-30 -translate-x-1/2">
      <div className={`flex items-center gap-1 rounded-full p-1.5 ${glassClass}`}>
        {worldMode === 'gallery' ? (
          <>
            <button
              type="button"
              onClick={onTriggerOverdrive}
              className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                overdrive
                  ? 'bg-gradient-to-r from-sky-400 to-amber-400 text-slate-950 shadow-lg shadow-sky-400/40'
                  : 'bg-amber-400/20 text-amber-300 ring-1 ring-amber-400/50 hover:bg-amber-400/30'
              }`}
            >
              <Zap className={`h-3.5 w-3.5 ${overdrive ? 'animate-pulse' : ''}`} />
              <span>{isEn ? 'Overdrive' : '脉冲超频'}</span>
              <kbd className="hidden rounded bg-black/20 px-1.5 font-mono text-[10px] md:inline">Space</kbd>
            </button>
            <span className="h-4 w-px bg-current opacity-15" />
          </>
        ) : (
          <>
            {/* Bruno Simon 3-Channel RGB Cycles GI Mixer */}
            <button
              type="button"
              onClick={onToggleRgbMixer}
              title={
                isEn
                  ? '3-Channel RGB Cycles GI Lightmap Mixer & Raw Buffer View (Key B)'
                  : 'RGB 三通道 Cycles 烘焙全局光混音台与通道透视 (快捷键 B)'
              }
              className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                rgbMixerOpen
                  ? 'bg-gradient-to-r from-rose-400 via-emerald-400 to-sky-400 text-slate-950 shadow-sm'
                  : 'bg-amber-400/15 text-amber-300 ring-1 ring-amber-400/35 hover:bg-amber-400/25'
              }`}
            >
              <Sliders className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{isEn ? 'RGB GI' : 'RGB 混光'}</span>
              <kbd className="hidden rounded bg-black/20 px-1 font-mono text-[10px] md:inline">B</kbd>
            </button>

            {/* Hardware WebSerial IMU Lab */}
            <button
              type="button"
              onClick={() => onOpenTool(activeTool === 'hardware' ? null : 'hardware')}
              title={isEn ? 'Open ESP32 WebSerial 3D IMU Lab (Key H)' : '打开 ESP32 WebSerial 姿态示波器 (快捷键 H)'}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                activeTool === 'hardware'
                  ? 'bg-emerald-400 text-slate-950 shadow-sm'
                  : 'bg-emerald-400/15 text-emerald-300 ring-1 ring-emerald-400/35 hover:bg-emerald-400/25'
              }`}
            >
              <Cpu className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{isEn ? 'ESP32' : '硬件姿态'}</span>
              <kbd className="hidden rounded bg-black/20 px-1 font-mono text-[10px] md:inline">H</kbd>
            </button>

            {/* 3D GLB Performance Profiler */}
            <button
              type="button"
              onClick={() => onOpenTool(activeTool === 'glb-inspector' ? null : 'glb-inspector')}
              title={isEn ? 'Open 3D GLB Draw-Call Profiler (Key T)' : '打开 3D GLB 性能体检器 (快捷键 T)'}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                activeTool === 'glb-inspector' ? 'bg-sky-400 text-slate-950 shadow-sm' : inactiveBtn
              }`}
            >
              <Layers className="h-3.5 w-3.5 text-sky-400" />
              <span className="hidden sm:inline">{isEn ? 'GLB' : 'GLB 体检'}</span>
              <kbd className="hidden rounded bg-current/10 px-1 font-mono text-[10px] opacity-60 md:inline">T</kbd>
            </button>
            <span className="h-4 w-px bg-current opacity-15" />
          </>
        )}

        <button
          type="button"
          onClick={onToggleCameraMode}
          className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
            cameraMode === 'orbit' ? 'bg-sky-400 text-slate-950 shadow-sm shadow-sky-400/30' : inactiveBtn
          }`}
        >
          {cameraMode === 'orbit' ? (
            <Compass className="h-3.5 w-3.5" />
          ) : worldMode === 'gallery' ? (
            <Footprints className="h-3.5 w-3.5" />
          ) : (
            <Orbit className="h-3.5 w-3.5" />
          )}
          <span className="hidden sm:inline">
            {cameraMode === 'orbit'
              ? isEn
                ? 'Guided'
                : '回导览'
              : worldMode === 'gallery'
                ? isEn
                  ? 'Walk'
                  : '漫步'
                : isEn
                  ? '360°'
                  : '漫游'}
          </span>
          <kbd className="hidden rounded bg-black/15 px-1 font-mono text-[10px] md:inline">F</kbd>
        </button>

        <button
          type="button"
          onClick={onCycleLighting}
          className={`flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-medium transition ${inactiveBtn}`}
        >
          {lightingMode === 'night' && <Moon className="h-3.5 w-3.5 text-sky-400" />}
          {lightingMode === 'sunset' && <Sunset className="h-3.5 w-3.5 text-amber-400" />}
          {lightingMode === 'day' && <Sun className="h-3.5 w-3.5 text-amber-500" />}
          <kbd className="hidden rounded bg-current/10 px-1 font-mono text-[10px] opacity-60 md:inline">L</kbd>
        </button>

        {worldMode === 'gallery' ? (
          <button
            type="button"
            onClick={onToggleExploded}
            className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
              explodedView ? 'bg-sky-400/20 text-sky-300 ring-1 ring-sky-400/40' : inactiveBtn
            }`}
          >
            <Expand className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{isEn ? 'Explode' : '拆解'}</span>
            <kbd className="hidden rounded bg-current/10 px-1 font-mono text-[10px] opacity-60 md:inline">E</kbd>
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={onCycleShader}
              title={shaderMeta.name}
              className={`flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-medium transition ${inactiveBtn}`}
            >
              <Sparkles className="h-3.5 w-3.5" style={{ color: shaderMeta.color }} />
              <span className="hidden md:inline">GLSL</span>
              <kbd className="hidden rounded bg-current/10 px-1 font-mono text-[10px] opacity-60 lg:inline">M</kbd>
            </button>

            <button
              type="button"
              onClick={onToggleVinyl}
              className={`flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-medium transition ${
                vinylPlaying ? 'bg-amber-400/20 text-amber-400 ring-1 ring-amber-400/40' : inactiveBtn
              }`}
            >
              <Disc3 className={`h-3.5 w-3.5 ${vinylPlaying ? 'animate-spin' : ''}`} />
              <span className="hidden md:inline">Lo-Fi</span>
              <kbd className="hidden rounded bg-current/10 px-1 font-mono text-[10px] opacity-60 lg:inline">P</kbd>
            </button>
          </>
        )}

        <button
          type="button"
          onClick={onToggleWireframe}
          className={`flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-medium transition ${
            wireframeMode ? 'bg-emerald-400/20 text-emerald-400 ring-1 ring-emerald-400/40' : inactiveBtn
          }`}
        >
          <Box className="h-3.5 w-3.5" />
          <span className="hidden lg:inline">X-Ray</span>
          <kbd className="hidden rounded bg-current/10 px-1 font-mono text-[10px] opacity-60 lg:inline">X</kbd>
        </button>
      </div>
    </div>
  );
}
