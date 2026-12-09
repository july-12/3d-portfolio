'use client';

import { Component, Suspense, useEffect, useRef, type ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls, useProgress } from '@react-three/drei';
import * as THREE from 'three';
import type { PortfolioConfig } from '../config/portfolio.config';
import type {
  ActiveLabTool,
  CameraMode,
  ImuTelemetry,
  LightingMode,
  MascotMood,
  RgbGiMixState,
  SceneMetrics,
  SectionId,
  ShaderPresetId,
} from '../types';
import { CAMERA_WAYPOINTS, CameraRig } from './CameraRig';
import { StudioModels } from './StudioModels';

interface StudioSceneProps {
  config: PortfolioConfig;
  activeSection: SectionId;
  cameraMode: CameraMode;
  selectedProjectIndex: number;
  lightingMode: LightingMode;
  giMix: RgbGiMixState;
  mascotMood: MascotMood;
  shaderPreset: ShaderPresetId;
  vinylPlaying: boolean;
  wireframeMode: boolean;
  keyPressSignal: number;
  reducedMotion: boolean;
  imu: ImuTelemetry;
  onSelectSection: (section: SectionId) => void;
  onToggleDeskLampGi: () => void;
  onOpenRgbMixer: () => void;
  onPokeMascot: () => void;
  onCycleShader: () => void;
  onToggleVinyl: () => void;
  onTapKeyboard: () => void;
  onOpenTool: (tool: ActiveLabTool) => void;
  onMetricsUpdate: (metrics: SceneMetrics) => void;
  onWebGLFallback: () => void;
}

/**
 * Zero Real-Time Lights, Zero Shadow Maps, Zero ContactShadow FBO Passes!
 * 100% of diffuse Global Illumination & soft shadows come from our 3-Channel RGB Cycles Lightmaps,
 * paired with a 1-frame static PMREM Environment cubemap solely for physical metallic specular highlights.
 */
function ZeroLightAtmosphereAndTelemetry({
  lightingMode,
  giMix,
  onMetricsUpdate,
  cameraPosRef,
}: {
  lightingMode: LightingMode;
  giMix: RgbGiMixState;
  onMetricsUpdate: (m: SceneMetrics) => void;
  cameraPosRef: React.MutableRefObject<[number, number, number]>;
}) {
  const { scene, gl } = useThree();
  const bgColor = useRef(new THREE.Color('#141015'));
  const targetBg = useRef(new THREE.Color('#141015'));
  const framesRef = useRef(0);
  const lastMetricTick = useRef(performance.now());

  useEffect(() => {
    if (giMix.debugMode > 0) {
      targetBg.current.set('#080B10');
      return;
    }
    targetBg.current.set(
      lightingMode === 'night' ? '#121722' : lightingMode === 'sunset' ? '#1E1A22' : '#E5E0D5'
    );
  }, [lightingMode, giMix.debugMode]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.08);
    bgColor.current.lerp(targetBg.current, 1 - Math.exp(-5 * dt));
    scene.background = bgColor.current;
    if (scene.fog instanceof THREE.Fog) {
      scene.fog.color.copy(bgColor.current);
    }

    framesRef.current += 1;
    const now = performance.now();
    if (now - lastMetricTick.current >= 500) {
      const fps = Math.round((framesRef.current * 1000) / (now - lastMetricTick.current));
      framesRef.current = 0;
      lastMetricTick.current = now;
      onMetricsUpdate({
        fps,
        drawCalls: gl.info.render.calls,
        triangles: gl.info.render.triangles,
        geometries: gl.info.memory.geometries,
        cameraPos: cameraPosRef.current,
      });
    }
  });

  const isDay = lightingMode === 'day';
  const isSunset = lightingMode === 'sunset';

  return (
    <>
      <fog attach="fog" args={[isDay ? '#E5E0D5' : isSunset ? '#1E1A22' : '#121722', 5.4, 12.5]} />

      {/* 1-frame prefiltered specular IBL cubemap (0 per-frame light loops, 0 shadow passes!) */}
      <Environment resolution={128} frames={1}>
        <Lightformer
          form="rect"
          intensity={isDay ? 3.0 : isSunset ? 2.2 : 1.75}
          color={isDay ? '#FFFFFF' : isSunset ? '#FFE0B8' : '#D8E7FF'}
          position={[0, 3.2, 1.2]}
          rotation={[Math.PI / 2.2, 0, 0]}
          scale={[5.2, 2.8, 1]}
        />
        <Lightformer
          form="rect"
          intensity={isSunset ? 2.8 : 2.0}
          color="#FFB85C"
          position={[-3.2, 1.4, 0.5]}
          rotation={[0, Math.PI / 2, 0]}
          scale={[2.8, 1.9, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.85}
          color="#5CC8FF"
          position={[3.4, 1.5, -1.0]}
          rotation={[0, -Math.PI / 2, 0]}
          scale={[2.8, 2.0, 1]}
        />
      </Environment>
    </>
  );
}

function StudioLoaderOverlay({ isEn }: { isEn: boolean }) {
  const { active, progress } = useProgress();
  if (!active && progress >= 100) return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#0E1117]/92 backdrop-blur-md transition-opacity duration-500">
      <div className="w-76 space-y-3">
        <div className="flex items-center justify-between font-mono text-xs text-slate-300">
          <span>{isEn ? 'STREAMING 3-CH CYCLES GI STUDIO' : '正在加载 RGB 三通道烘焙光影工作室'}</span>
          <span className="text-sky-400">{Math.round(progress)}%</span>
        </div>
        <div className="h-1 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full rounded-full bg-gradient-to-r from-rose-400 via-emerald-400 to-sky-400 transition-all duration-200"
            style={{ width: `${Math.max(8, progress)}%` }}
          />
        </div>
        <p className="font-mono text-[11px] text-slate-500">
          0 Real-Time Lights · 0 Shadow Maps · 3-Channel Cycles GI
        </p>
      </div>
    </div>
  );
}

class WebGLErrorBoundary extends Component<
  { onFallback: () => void; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    this.props.onFallback();
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

export function StudioScene(props: StudioSceneProps) {
  const cameraPosRef = useRef<[number, number, number]>(CAMERA_WAYPOINTS.overview.position);
  const mountedRef = useRef(true);
  const cleanupCtxListenerRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      cleanupCtxListenerRef.current?.();
      cleanupCtxListenerRef.current = null;
    };
  }, []);

  return (
    <div className="relative h-full w-full">
      <WebGLErrorBoundary onFallback={props.onWebGLFallback}>
        <Canvas
          shadows={false}
          dpr={[1, 2]}
          camera={{ fov: 36, near: 0.05, far: 30, position: CAMERA_WAYPOINTS.overview.position }}
          gl={{
            antialias: true,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.24,
          }}
          onCreated={({ gl }) => {
            cleanupCtxListenerRef.current?.();
            const onLost = (e: Event) => {
              if (!mountedRef.current) return;
              e.preventDefault();
              props.onWebGLFallback();
            };
            gl.domElement.addEventListener('webglcontextlost', onLost);
            cleanupCtxListenerRef.current = () => {
              gl.domElement.removeEventListener('webglcontextlost', onLost);
            };
          }}
        >
          <ZeroLightAtmosphereAndTelemetry
            lightingMode={props.lightingMode}
            giMix={props.giMix}
            onMetricsUpdate={props.onMetricsUpdate}
            cameraPosRef={cameraPosRef}
          />
          <CameraRig
            activeSection={props.activeSection}
            cameraMode={props.cameraMode}
            reducedMotion={props.reducedMotion}
            onCameraMove={(pos) => {
              cameraPosRef.current = pos;
            }}
          />

          {props.cameraMode === 'orbit' && (
            <OrbitControls
              makeDefault
              target={[-0.14, 0.23, -0.04]}
              enableDamping
              dampingFactor={0.07}
              minDistance={0.48}
              maxDistance={3.4}
              minPolarAngle={0.2}
              maxPolarAngle={Math.PI / 2 - 0.04}
              minAzimuthAngle={-Math.PI / 2.2}
              maxAzimuthAngle={Math.PI / 2.1}
            />
          )}

          <Suspense fallback={null}>
            <StudioModels
              config={props.config}
              activeSection={props.activeSection}
              cameraMode={props.cameraMode}
              selectedProjectIndex={props.selectedProjectIndex}
              lightingMode={props.lightingMode}
              giMix={props.giMix}
              mascotMood={props.mascotMood}
              shaderPreset={props.shaderPreset}
              vinylPlaying={props.vinylPlaying}
              wireframeMode={props.wireframeMode}
              keyPressSignal={props.keyPressSignal}
              reducedMotion={props.reducedMotion}
              imu={props.imu}
              onSelectSection={props.onSelectSection}
              onToggleDeskLampGi={props.onToggleDeskLampGi}
              onOpenRgbMixer={props.onOpenRgbMixer}
              onPokeMascot={props.onPokeMascot}
              onCycleShader={props.onCycleShader}
              onToggleVinyl={props.onToggleVinyl}
              onTapKeyboard={props.onTapKeyboard}
              onOpenTool={props.onOpenTool}
            />
          </Suspense>
        </Canvas>
      </WebGLErrorBoundary>
      <StudioLoaderOverlay isEn={props.config.locale === 'en'} />
    </div>
  );
}
