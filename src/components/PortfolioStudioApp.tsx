'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { getPortfolioConfig } from '../config/portfolio.config';
import { getShaderPresetMeta } from '../scene/ShaderOrb';
import { RGB_GI_PRESETS } from '../scene/rgbLightmapMaterial';
import { TopNav } from './TopNav';
import { SectionOverlay } from './SectionOverlay';
import { ClientDossierView } from './ClientDossierView';
import { SceneInspector } from './SceneInspector';
import { ToyboxDock } from './ToyboxDock';
import { RgbLightMixerPanel } from './RgbLightMixerPanel';
import { HardwareTelemetryTool } from './tools/HardwareTelemetryTool';
import { GlbInspectorTool } from './tools/GlbInspectorTool';
import { studioAudio } from '../utils/studioAudio';
import type {
  ActiveLabTool,
  CameraMode,
  ImuTelemetry,
  LightingMode,
  Locale,
  MascotMood,
  RgbGiMixState,
  SceneMetrics,
  SectionId,
  ShaderPresetId,
  ViewMode,
  WorldMode,
} from '../types';

const StudioScene = dynamic(() => import('../scene/StudioScene').then((m) => m.StudioScene), {
  ssr: false,
});
const GalleryScene = dynamic(() => import('../scene/gallery/GalleryScene').then((m) => m.GalleryScene), {
  ssr: false,
});

const LIGHTING_ORDER: LightingMode[] = ['sunset', 'night', 'day'];
const SHADER_ORDER: ShaderPresetId[] = ['hologram', 'topology', 'liquid', 'gold'];

export function PortfolioStudioApp({ locale }: { locale: Locale }) {
  const config = getPortfolioConfig(locale);
  const isEn = locale === 'en';

  const [worldMode, setWorldMode] = useState<WorldMode>('studio');
  const [activeSection, setActiveSection] = useState<SectionId>('overview');
  const [cameraMode, setCameraMode] = useState<CameraMode>('guided');
  const [selectedProjectIndex, setSelectedProjectIndex] = useState(0);
  const [lightingMode, setLightingMode] = useState<LightingMode>('sunset');
  const [giMix, setGiMix] = useState<RgbGiMixState>({
    ...RGB_GI_PRESETS.sunset,
    debugMode: 0,
  });
  const [rgbMixerOpen, setRgbMixerOpen] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('3d');
  const [shaderPreset, setShaderPreset] = useState<ShaderPresetId>('hologram');
  const [vinylPlaying, setVinylPlaying] = useState(false);
  const [explodedView, setExplodedView] = useState(false);
  const [overdrive, setOverdrive] = useState(false);
  const [pulseNonce, setPulseNonce] = useState(0);
  const [wireframeMode, setWireframeMode] = useState(false);
  const [keyPressSignal, setKeyPressSignal] = useState(0);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [overlayOpen, setOverlayOpen] = useState(true);
  const [activeTool, setActiveTool] = useState<ActiveLabTool>(null);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [mascotMood, setMascotMood] = useState<MascotMood>('idle');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [imu, setImu] = useState<ImuTelemetry>({
    pitch: 4.2,
    roll: -3.5,
    yaw: 12.0,
    hz: 60,
    source: 'simulated',
    connected: false,
    packets: 0,
  });

  const [metrics, setMetrics] = useState<SceneMetrics>({
    fps: 60,
    drawCalls: 0,
    triangles: 0,
    geometries: 0,
    cameraPos: [0.34, 0.65, 1.88],
  });

  const mascotReactionIndex = useRef(0);
  const toastTimerRef = useRef<number | null>(null);
  const wheelLockUntil = useRef(0);
  const savedLampIntensityRef = useRef<number>(RGB_GI_PRESETS.sunset.lampIntensity);

  const showToast = useCallback((msg: string, ms = 3200) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), ms);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    if (reducedMotion) return;
    let raf = 0;
    const start = performance.now();
    let frameDivider = 0;
    const tick = (now: number) => {
      frameDivider += 1;
      if (frameDivider % 2 === 0) {
        const t = (now - start) / 1000;
        setImu((prev) => {
          if (prev.source !== 'simulated') return prev;
          return {
            ...prev,
            pitch: Number((Math.sin(t * 1.45) * 13.5 + Math.cos(t * 0.65) * 3.8).toFixed(1)),
            roll: Number((Math.cos(t * 1.15) * 14.8).toFixed(1)),
            yaw: Number((Math.sin(t * 0.5) * 28.0).toFixed(1)),
            hz: 60,
            packets: prev.packets + 1,
          };
        });
      }
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [reducedMotion]);

  useEffect(() => {
    studioAudio.setVinylPlaying(vinylPlaying && viewMode === '3d' && worldMode === 'studio');
    return () => {
      studioAudio.setVinylPlaying(false);
    };
  }, [vinylPlaying, viewMode, worldMode]);

  useEffect(() => {
    if (activeSection === 'projects') setMascotMood('coding');
    else if (activeSection === 'contact') setMascotMood('happy');
    else setMascotMood('idle');
  }, [activeSection]);

  const applyLightingPreset = useCallback(
    (next: LightingMode) => {
      setLightingMode(next);
      const preset = RGB_GI_PRESETS[next];
      savedLampIntensityRef.current = Math.max(0.8, preset.lampIntensity);
      setGiMix((prev) => ({
        ...preset,
        debugMode: prev.debugMode,
      }));
    },
    []
  );

  const handleCycleLighting = useCallback(() => {
    studioAudio.playClick(760, 0.03);
    setLightingMode((prev) => {
      const next = LIGHTING_ORDER[(LIGHTING_ORDER.indexOf(prev) + 1) % LIGHTING_ORDER.length];
      const preset = RGB_GI_PRESETS[next];
      savedLampIntensityRef.current = Math.max(0.8, preset.lampIntensity);
      setGiMix((cur) => ({
        ...preset,
        debugMode: cur.debugMode,
      }));
      const names: Record<LightingMode, string> = isEn
        ? {
            sunset: 'Sunset GI · Warm Window Slant (R) + Brass Lamp (G) + Amber Cove (B)',
            night: 'Midnight Lab GI · Moonlight (R) + Desk Lamp (G) + Cyber Cyan Cove (B)',
            day: 'Daylight Gallery GI · Full Window Bounce (R) · Zero Real-Time Lights',
          }
        : {
            sunset: '落日三通道烘焙态 · 侧窗斜阳 (R) + 黄铜台灯 (G) + 暖金灯带 (B)',
            night: '深夜极客烘焙态 · 冷蓝月光 (R) + 聚光台灯 (G) + 赛博青灯带 (B)',
            day: '晨曦天光烘焙态 · 高亮侧窗全局光 (R) · 零实时光源',
          };
      showToast(names[next], 2600);
      return next;
    });
  }, [isEn, showToast]);

  // Independent Channel G toggle when clicking the 3D Architect Desk Lamp!
  const handleToggleDeskLampGi = useCallback(() => {
    studioAudio.playClick(820, 0.032);
    setGiMix((prev) => {
      const isCurrentlyOn = prev.lampIntensity > 0.12;
      if (isCurrentlyOn) {
        savedLampIntensityRef.current = prev.lampIntensity;
        showToast(
          isEn
            ? '💡 Desk Lamp GI OFF (Channel G = 0% · Window & Cove GI untouched!)'
            : '💡 台灯烘焙光已关闭（G 通道归零 · 窗光 R 与灯带 B 毫发无损！）',
          2600
        );
        return { ...prev, lampIntensity: 0.0, debugMode: 0 };
      } else {
        const restore = savedLampIntensityRef.current || 1.55;
        showToast(
          isEn
            ? `💡 Desk Lamp GI ON (Channel G = ${Math.round(restore * 100)}% · 0 Shadow Maps!)`
            : `💡 台灯烘焙光已点亮（G 通道 = ${Math.round(restore * 100)}% · 零实时阴影开销！）`,
          2600
        );
        return { ...prev, lampIntensity: restore, debugMode: 0 };
      }
    });
  }, [isEn, showToast]);

  const handleToggleRgbMixer = useCallback(() => {
    studioAudio.playClick(700, 0.028);
    setRgbMixerOpen((prev) => !prev);
  }, []);

  const handleSelectWorld = useCallback(
    (world: WorldMode) => {
      if (world === worldMode) return;
      studioAudio.playClick(580, 0.03);
      setActiveTool(null);
      setRgbMixerOpen(false);
      setWorldMode(world);
      setCameraMode('guided');
      setActiveSection('overview');
      setExplodedView(false);
      setOverdrive(false);
      showToast(
        world === 'gallery'
          ? isEn
            ? 'Teleported to Architectural Light Gallery · Press Space for Overdrive ⚡'
            : '已穿越至「建筑光影展厅」· 按 Space 触发全厅脉冲超频 ⚡'
          : isEn
            ? 'Teleported to 0-Light 3-Channel Cycles GI Desk · Press [B] for RGB GI Mixer!'
            : '已返回「零光源 RGB 三通道烘焙书桌」· 按 [B] 打开三通道混光台！',
        3400
      );
    },
    [worldMode, isEn, showToast]
  );

  const handleTriggerOverdrive = useCallback(() => {
    setOverdrive((prev) => {
      const next = !prev;
      setPulseNonce((n) => n + 1);
      studioAudio.playOverdrivePulse(next);
      showToast(
        next
          ? isEn
            ? '⚡ OVERDRIVE ACTIVE: Full-hall GLSL shockwave + exploded exhibits!'
            : '⚡ OVERDRIVE 超频激活：全厅 GLSL 冲击波 + 4 座展台升空拆解！'
          : isEn
            ? 'Gallery restored to serene architectural mode'
            : '空间脉冲已恢复静谧展厅态',
        3200
      );
      return next;
    });
  }, [isEn, showToast]);

  const handleSelectSection = useCallback((section: SectionId) => {
    setCameraMode('guided');
    setActiveSection(section);
    setOverlayOpen(true);
  }, []);

  const handleFocusGalleryExhibit = useCallback(
    (index: number) => {
      studioAudio.playClick(740, 0.03);
      if (activeSection === 'projects' && selectedProjectIndex === index && cameraMode === 'guided') {
        setExplodedView((prev) => !prev);
      } else {
        setSelectedProjectIndex(index);
        setCameraMode('guided');
        setActiveSection('projects');
        setExplodedView(false);
      }
    },
    [activeSection, selectedProjectIndex, cameraMode]
  );

  const handleToggleExploded = useCallback(() => {
    studioAudio.playClick(780, 0.03);
    setExplodedView((prev) => {
      const next = !prev;
      if (activeSection !== 'projects') {
        setCameraMode('guided');
        setActiveSection('projects');
      }
      return next;
    });
  }, [activeSection]);

  const handleToggleCameraMode = useCallback(() => {
    studioAudio.playClick(520, 0.025);
    setCameraMode((prev) => {
      const next = prev === 'guided' ? 'orbit' : 'guided';
      showToast(
        next === 'orbit'
          ? worldMode === 'gallery'
            ? isEn
              ? 'Walk Mode: WASD to move, click floor to teleport, drag 360°'
              : '展厅漫步模式：按 WASD 走动、点击地板传送'
            : isEn
              ? 'Free 360° Orbit: Inspect the Cycles multi-bounce GI & press [B] for Raw RGB Lightmap!'
              : '自由 360° 探索：近距离欣赏木格栅与桌面的三通道烘焙光影，按 [B] 查看原始 RGB 贴图！'
          : isEn
            ? 'Returned to guided camera chapters'
            : '已返回章节导览运镜模式'
      );
      return next;
    });
  }, [worldMode, isEn, showToast]);

  const handleCycleShader = useCallback(() => {
    studioAudio.playClick(880, 0.03);
    setShaderPreset((prev) => {
      const next = SHADER_ORDER[(SHADER_ORDER.indexOf(prev) + 1) % SHADER_ORDER.length];
      const meta = getShaderPresetMeta(locale, next);
      showToast(`GLSL: ${meta.name} — ${meta.description}`, 3200);
      return next;
    });
  }, [locale, showToast]);

  const handleToggleVinyl = useCallback(() => {
    studioAudio.playClick(420, 0.035);
    setVinylPlaying((prev) => {
      const next = !prev;
      showToast(
        next
          ? isEn
            ? '♪ Vinyl Spinning · Procedural WebAudio Lo-Fi Chords On'
            : '♪ 黑胶唱机旋转 · 程序化 Lo-Fi 和弦已开启'
          : isEn
            ? 'Vinyl Turntable Paused'
            : '黑胶唱机已暂停',
        2600
      );
      return next;
    });
  }, [isEn, showToast]);

  const handleToggleWireframe = useCallback(() => {
    studioAudio.playClick(620, 0.025);
    setWireframeMode((prev) => !prev);
  }, []);

  const handleTapKeyboard = useCallback(() => {
    studioAudio.playClick(920 + Math.random() * 180, 0.028);
    setKeyPressSignal((n) => n + 1);
    setSelectedProjectIndex((prev) => (prev + 1) % config.projects.length);
    showToast(
      isEn
        ? '⌨️ Mechanical Keypress · Switched Ultrawide Case Study'
        : '⌨️ 机械键盘敲击 · 已在带鱼屏切换下一个代表案例',
      2200
    );
  }, [config.projects.length, isEn, showToast]);

  const handleToggleViewMode = useCallback(() => {
    setViewMode((prev) => (prev === '3d' ? 'dossier' : '3d'));
  }, []);

  const handlePokeMascot = useCallback(() => {
    studioAudio.playClick(680, 0.035);
    const reactions: { mood: MascotMood; text: string }[] = isEn
      ? [
          { mood: 'happy', text: 'Bot: Press [B] to open the Bruno Simon 3-Channel RGB Cycles GI Mixer!' },
          { mood: 'coding', text: 'Bot: 0 real-time lights! Window=R, Desk Lamp=G, Acoustic Wall LED=B!' },
          { mood: 'wink', text: 'Bot: Press [H] to connect a real ESP32 over USB WebSerial at 115200 baud!' },
          { mood: 'idle', text: 'Bot: Click the Brass Desk Lamp to toggle Channel G ray-traced GI independently!' },
        ]
      : [
          { mood: 'happy', text: 'Bot: 按 [B] 打开 Bruno Simon 同款 RGB 三通道 Cycles 全局光混音台！' },
          { mood: 'coding', text: 'Bot: 全场 0 实时光源、0 阴影贴图！侧窗=R 通道，台灯=G 通道，格栅灯带=B 通道 ✨' },
          { mood: 'wink', text: 'Bot: 点击桌面黄铜台灯试试——只开关 G 通道烘焙光，其他光影毫发无损！' },
          { mood: 'idle', text: 'Bot: 按 [H] 打开 ESP32 WebSerial 姿态示波器，按 [T] 拖入 GLB 体检性能 🚀' },
        ];
    const item = reactions[mascotReactionIndex.current % reactions.length];
    mascotReactionIndex.current += 1;
    setMascotMood(item.mood);
    showToast(item.text, 3800);
  }, [isEn, showToast]);

  const handleCopyEmail = useCallback(async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2200);
    } catch {
      window.prompt('Copy email:', value);
    }
  }, []);

  const handleOpenTool = useCallback((tool: ActiveLabTool) => {
    studioAudio.playClick(720, 0.028);
    if (tool) setRgbMixerOpen(false);
    setActiveTool(tool);
  }, []);

  useEffect(() => {
    if (viewMode !== '3d' || cameraMode === 'orbit' || activeTool) return;
    const chapters = config.chapters;

    const onWheel = (e: WheelEvent) => {
      const target = e.target as HTMLElement | null;
      if (target) {
        const scrollable = target.closest('.overflow-y-auto');
        if (scrollable && scrollable.scrollHeight > scrollable.clientHeight + 4) {
          return;
        }
      }
      if (Math.abs(e.deltaY) < 24) return;
      const now = performance.now();
      if (now < wheelLockUntil.current) return;
      wheelLockUntil.current = now + 680;

      const direction = e.deltaY > 0 ? 1 : -1;
      setActiveSection((prev) => {
        const idx = chapters.findIndex((c) => c.id === prev);
        const nextIdx = Math.min(chapters.length - 1, Math.max(0, idx + direction));
        return chapters[nextIdx].id;
      });
    };

    window.addEventListener('wheel', onWheel, { passive: true });
    return () => window.removeEventListener('wheel', onWheel);
  }, [viewMode, cameraMode, activeTool, config.chapters]);

  useEffect(() => {
    const chapters = config.chapters;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.key === 'Escape') {
        if (activeTool) {
          setActiveTool(null);
          return;
        }
        if (rgbMixerOpen) {
          setRgbMixerOpen(false);
          return;
        }
        if (overlayOpen) {
          setOverlayOpen(false);
          return;
        }
      }

      if (e.code === 'Space' && viewMode === '3d' && worldMode === 'gallery' && !activeTool) {
        e.preventDefault();
        handleTriggerOverdrive();
        return;
      }

      const key = e.key.toLowerCase();
      if (key === 'r') {
        setActiveTool(null);
        handleToggleViewMode();
      } else if (viewMode === '3d') {
        if (key === 'b' && worldMode === 'studio') {
          setActiveTool(null);
          handleToggleRgbMixer();
        } else if (key === 'h') {
          setRgbMixerOpen(false);
          setActiveTool((prev) => (prev === 'hardware' ? null : 'hardware'));
        } else if (key === 't') {
          setRgbMixerOpen(false);
          setActiveTool((prev) => (prev === 'glb-inspector' ? null : 'glb-inspector'));
        } else if (key === 'g') {
          handleSelectWorld(worldMode === 'gallery' ? 'studio' : 'gallery');
        } else if (key === 'f' && !activeTool) {
          handleToggleCameraMode();
        } else if (key === 'l') {
          handleCycleLighting();
        } else if (key === 'c' && !activeTool) {
          setOverlayOpen((prev) => !prev);
        } else if (key === 'x') {
          handleToggleWireframe();
        } else if (key === 'i') {
          setInspectorOpen((prev) => !prev);
        } else if (key === 'e' && worldMode === 'gallery' && !activeTool) {
          handleToggleExploded();
        } else if (key === 'm' && worldMode === 'studio') {
          handleCycleShader();
        } else if (key === 'p' && worldMode === 'studio') {
          handleToggleVinyl();
        } else if ((e.key === 'ArrowDown' || e.key === 'PageDown') && cameraMode === 'guided' && !activeTool) {
          e.preventDefault();
          setActiveSection((prev) => {
            const idx = chapters.findIndex((c) => c.id === prev);
            return chapters[Math.min(chapters.length - 1, idx + 1)].id;
          });
        } else if ((e.key === 'ArrowUp' || e.key === 'PageUp') && cameraMode === 'guided' && !activeTool) {
          e.preventDefault();
          setActiveSection((prev) => {
            const idx = chapters.findIndex((c) => c.id === prev);
            return chapters[Math.max(0, idx - 1)].id;
          });
        } else if (worldMode === 'studio' && e.key.length === 1 && !activeTool) {
          setKeyPressSignal((n) => n + 1);
          studioAudio.playClick(860 + Math.random() * 220, 0.018);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    viewMode,
    worldMode,
    cameraMode,
    activeTool,
    rgbMixerOpen,
    overlayOpen,
    config.chapters,
    handleCycleLighting,
    handleCycleShader,
    handleSelectWorld,
    handleToggleCameraMode,
    handleToggleExploded,
    handleToggleRgbMixer,
    handleToggleViewMode,
    handleToggleVinyl,
    handleToggleWireframe,
    handleTriggerOverdrive,
  ]);

  return (
    <div className="relative h-screen w-screen overflow-hidden">
      <TopNav
        config={config}
        worldMode={worldMode}
        activeSection={activeSection}
        cameraMode={cameraMode}
        lightingMode={lightingMode}
        viewMode={viewMode}
        activeTool={activeTool}
        onSelectWorld={handleSelectWorld}
        onSelectSection={handleSelectSection}
        onCycleLighting={handleCycleLighting}
        onToggleViewMode={handleToggleViewMode}
        onOpenTool={handleOpenTool}
      />

      {viewMode === '3d' ? (
        <>
          {worldMode === 'gallery' ? (
            <GalleryScene
              config={config}
              activeSection={activeSection}
              cameraMode={cameraMode}
              selectedProjectIndex={selectedProjectIndex}
              lightingMode={lightingMode}
              explodedView={explodedView}
              overdrive={overdrive}
              pulseNonce={pulseNonce}
              wireframeMode={wireframeMode}
              reducedMotion={reducedMotion}
              onFocusExhibit={handleFocusGalleryExhibit}
              onTriggerOverdrive={handleTriggerOverdrive}
              onWalkTeleport={() => studioAudio.playClick(460, 0.02)}
              onMetricsUpdate={setMetrics}
              onWebGLFallback={() => {
                setWebglUnavailable(true);
                setViewMode('dossier');
              }}
            />
          ) : (
            <StudioScene
              config={config}
              activeSection={activeSection}
              cameraMode={cameraMode}
              selectedProjectIndex={selectedProjectIndex}
              lightingMode={lightingMode}
              giMix={giMix}
              mascotMood={mascotMood}
              shaderPreset={shaderPreset}
              vinylPlaying={vinylPlaying}
              wireframeMode={wireframeMode}
              keyPressSignal={keyPressSignal}
              reducedMotion={reducedMotion}
              imu={imu}
              onSelectSection={handleSelectSection}
              onToggleDeskLampGi={handleToggleDeskLampGi}
              onOpenRgbMixer={() => {
                setActiveTool(null);
                setRgbMixerOpen(true);
              }}
              onPokeMascot={handlePokeMascot}
              onCycleShader={handleCycleShader}
              onToggleVinyl={handleToggleVinyl}
              onTapKeyboard={handleTapKeyboard}
              onOpenTool={handleOpenTool}
              onMetricsUpdate={setMetrics}
              onWebGLFallback={() => {
                setWebglUnavailable(true);
                setViewMode('dossier');
              }}
            />
          )}

          <SectionOverlay
            config={config}
            worldMode={worldMode}
            activeSection={activeSection}
            cameraMode={cameraMode}
            selectedProjectIndex={selectedProjectIndex}
            lightingMode={lightingMode}
            explodedView={explodedView}
            overdrive={overdrive}
            copiedEmail={copiedEmail}
            toastMessage={toastMessage}
            activeTool={activeTool}
            overlayOpen={overlayOpen}
            onToggleOverlay={() => setOverlayOpen((prev) => !prev)}
            onSelectSection={handleSelectSection}
            onToggleCameraMode={handleToggleCameraMode}
            onToggleExploded={handleToggleExploded}
            onTriggerOverdrive={handleTriggerOverdrive}
            onSelectProject={(idx) => {
              setSelectedProjectIndex(idx);
              setExplodedView(false);
            }}
            onCopyEmail={handleCopyEmail}
            onOpenDossierMode={() => setViewMode('dossier')}
            onOpenTool={handleOpenTool}
          />

          {/* Interactive 3-Channel RGB Cycles GI Lightmap Mixer (Key B) */}
          {worldMode === 'studio' && !activeTool && (
            <RgbLightMixerPanel
              locale={locale}
              open={rgbMixerOpen}
              lightingMode={lightingMode}
              giMix={giMix}
              onChange={setGiMix}
              onApplyPreset={applyLightingPreset}
              onClose={() => setRgbMixerOpen(false)}
            />
          )}

          {activeTool === 'hardware' && (
            <HardwareTelemetryTool
              locale={locale}
              mode="modal"
              imu={imu}
              onImuChange={setImu}
              onClose={() => setActiveTool(null)}
            />
          )}

          {activeTool === 'glb-inspector' && (
            <GlbInspectorTool
              locale={locale}
              mode="modal"
              onClose={() => setActiveTool(null)}
            />
          )}

          <ToyboxDock
            locale={locale}
            worldMode={worldMode}
            cameraMode={cameraMode}
            lightingMode={lightingMode}
            shaderPreset={shaderPreset}
            vinylPlaying={vinylPlaying}
            explodedView={explodedView}
            overdrive={overdrive}
            wireframeMode={wireframeMode}
            rgbMixerOpen={rgbMixerOpen}
            activeTool={activeTool}
            onToggleCameraMode={handleToggleCameraMode}
            onCycleLighting={handleCycleLighting}
            onToggleRgbMixer={handleToggleRgbMixer}
            onCycleShader={handleCycleShader}
            onToggleVinyl={handleToggleVinyl}
            onToggleExploded={handleToggleExploded}
            onTriggerOverdrive={handleTriggerOverdrive}
            onToggleWireframe={handleToggleWireframe}
            onOpenTool={handleOpenTool}
          />

          <SceneInspector
            locale={locale}
            open={inspectorOpen}
            worldMode={worldMode}
            metrics={metrics}
            activeSection={activeSection}
            cameraMode={cameraMode}
            lightingMode={lightingMode}
            giMix={giMix}
            shaderPreset={shaderPreset}
            explodedView={explodedView || overdrive}
            wireframeMode={wireframeMode}
            imu={imu}
            onToggle={() => setInspectorOpen((prev) => !prev)}
          />
        </>
      ) : (
        <ClientDossierView
          config={config}
          copiedEmail={copiedEmail}
          webglUnavailable={webglUnavailable}
          onCopyEmail={handleCopyEmail}
        />
      )}
    </div>
  );
}
