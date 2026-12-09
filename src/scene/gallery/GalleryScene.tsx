'use client';

import { Component, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { Environment, Html, Lightformer, useGLTF, useProgress } from '@react-three/drei';
import * as THREE from 'three';
import type { PortfolioConfig } from '../../config/portfolio.config';
import type { CameraMode, LightingMode, SceneMetrics, SectionId } from '../../types';
import { GalleryExhibits, PLINTH_POSITIONS } from './GalleryExhibits';
import { GalleryRig } from './GalleryRig';
import {
  AtriumSingularityPortal,
  EnergyConduitBeams,
  FloorClickRipple,
  FloorShockwaveOverlay,
  GalleryMirrorWater,
  VolumetricSkylightBeams,
} from './GallerySpectacle';
import { createGalleryHeroWallTexture, createPlinthPlaqueTexture } from './galleryTextures';
import { withBasePath } from '../../utils/assetPath';

const DRACO_PATH = withBasePath('/draco/');
const MODEL_GALLERY = withBasePath('/models/gallery-hall.glb');
if (typeof window !== 'undefined') {
  useGLTF.preload(MODEL_GALLERY, DRACO_PATH);
}

interface GallerySceneProps {
  config: PortfolioConfig;
  activeSection: SectionId;
  cameraMode: CameraMode;
  selectedProjectIndex: number;
  lightingMode: LightingMode;
  explodedView: boolean;
  overdrive: boolean;
  pulseNonce: number;
  wireframeMode: boolean;
  reducedMotion: boolean;
  onFocusExhibit: (index: number) => void;
  onTriggerOverdrive: () => void;
  onWalkTeleport: () => void;
  onMetricsUpdate: (metrics: SceneMetrics) => void;
  onWebGLFallback: () => void;
}

function GalleryArchitecture({
  config,
  activeSection,
  cameraMode,
  selectedProjectIndex,
  lightingMode,
  explodedView,
  overdrive,
  pulseNonce,
  wireframeMode,
  reducedMotion,
  clickRipple,
  onFocusExhibit,
  onTriggerOverdrive,
  onTeleportTo,
}: {
  config: PortfolioConfig;
  activeSection: SectionId;
  cameraMode: CameraMode;
  selectedProjectIndex: number;
  lightingMode: LightingMode;
  explodedView: boolean;
  overdrive: boolean;
  pulseNonce: number;
  wireframeMode: boolean;
  reducedMotion: boolean;
  clickRipple: { xz: [number, number]; nonce: number } | null;
  onFocusExhibit: (index: number) => void;
  onTriggerOverdrive: () => void;
  onTeleportTo: (xz: [number, number]) => void;
}) {
  const isEn = config.locale === 'en';
  const gltf = useGLTF(MODEL_GALLERY, DRACO_PATH);
  const [hoveredHint, setHoveredHint] = useState<{ label: string; pos: [number, number, number] } | null>(null);
  const selectedProject = config.projects[selectedProjectIndex] ?? config.projects[0];

  const sharedLedMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#FFB84D' }), []);
  const wetStoneFloorMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#191D26',
        roughness: 0.2,
        metalness: 0.36,
        envMapIntensity: 1.5,
      }),
    []
  );

  useEffect(
    () => () => {
      sharedLedMat.dispose();
      wetStoneFloorMat.dispose();
    },
    [sharedLedMat, wetStoneFloorMat]
  );

  const heroWallTex = useMemo(
    () => createGalleryHeroWallTexture(config, selectedProject, lightingMode),
    [config, selectedProject, lightingMode]
  );

  const plaqueTextures = useMemo(
    () => config.projects.map((p, idx) => createPlinthPlaqueTexture(p, idx)),
    [config.projects]
  );

  useEffect(() => () => heroWallTex.dispose(), [heroWallTex]);
  useEffect(() => () => plaqueTextures.forEach((t) => t.dispose()), [plaqueTextures]);

  useEffect(() => {
    gltf.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        const isMajorStructure = mesh.name.includes('Travertine') || mesh.name.startsWith('Plinth_Body_');
        mesh.castShadow = isMajorStructure;
        mesh.receiveShadow = mesh.name === 'Gallery_Floor' || mesh.name.includes('Travertine');

        if (mesh.name === 'Reflecting_Water') {
          mesh.visible = false;
          return;
        }
        if (mesh.name === 'Gallery_Floor') {
          mesh.material = wetStoneFloorMat;
          return;
        }
        if (mesh.name.includes('LED')) {
          mesh.material = sharedLedMat;
        }
      }
    });
  }, [gltf.scene, sharedLedMat, wetStoneFloorMat]);

  useEffect(() => {
    sharedLedMat.color.set(overdrive ? '#38BDF8' : '#FFB84D');
    sharedLedMat.wireframe = wireframeMode;

    wetStoneFloorMat.color.set(lightingMode === 'day' && !overdrive ? '#4C5058' : '#161A22');
    wetStoneFloorMat.wireframe = wireframeMode;

    gltf.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        if (
          mesh.name === 'Gallery_Hero_Screen' ||
          mesh.name.startsWith('Plinth_Plaque_') ||
          mesh.name === 'Gallery_Floor' ||
          mesh.name.includes('LED')
        ) {
          return;
        }
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => {
          if ('wireframe' in m) {
            (m as THREE.MeshStandardMaterial).wireframe = wireframeMode;
          }
        });
      }
    });
  }, [gltf.scene, wireframeMode, overdrive, lightingMode, sharedLedMat, wetStoneFloorMat]);

  useEffect(() => {
    const heroMesh = gltf.scene.getObjectByName('Gallery_Hero_Screen') as THREE.Mesh | undefined;
    if (!heroMesh) return;
    const mat = new THREE.MeshBasicMaterial({ map: heroWallTex });
    heroMesh.material = mat;
    return () => mat.dispose();
  }, [gltf.scene, heroWallTex]);

  useEffect(() => {
    const mats: THREE.MeshBasicMaterial[] = [];
    plaqueTextures.forEach((tex, idx) => {
      const plaqueMesh = gltf.scene.getObjectByName(`Plinth_Plaque_${idx}`) as THREE.Mesh | undefined;
      if (!plaqueMesh) return;
      const mat = new THREE.MeshBasicMaterial({ map: tex });
      plaqueMesh.material = mat;
      mats.push(mat);
    });
    return () => mats.forEach((m) => m.dispose());
  }, [gltf.scene, plaqueTextures]);

  useEffect(() => {
    document.body.style.cursor = hoveredHint ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hoveredHint]);

  const floorWaypoints: { label: string; xz: [number, number] }[] = [
    { label: isEn ? 'Atrium Entrance' : '中庭入口', xz: [0, 5.2] },
    { label: isEn ? 'West Pool' : '水镜西侧', xz: [-1.5, 2.2] },
    { label: isEn ? 'East Pool' : '水镜东侧', xz: [1.5, 2.2] },
    { label: isEn ? 'Monolith Wall' : '策展主墙前', xz: [0, -2.6] },
  ];

  const handleHallClick = (e: ThreeEvent<MouseEvent>) => {
    const name = e.object.name;
    if (name.startsWith('Plinth_')) {
      const match = name.match(/_(\d)$/);
      if (match) {
        e.stopPropagation();
        onFocusExhibit(Number(match[1]));
        return;
      }
    }
    if (name === 'Gallery_Floor' && cameraMode === 'orbit') {
      e.stopPropagation();
      const px = THREE.MathUtils.clamp(e.point.x, -4.8, 4.8);
      const pz = THREE.MathUtils.clamp(e.point.z, -4.2, 6.0);
      onTeleportTo([px, pz]);
    }
  };

  const activePlinth = PLINTH_POSITIONS[selectedProjectIndex] ?? PLINTH_POSITIONS[0];

  return (
    <group>
      <primitive object={gltf.scene} onClick={handleHallClick} />

      {!wireframeMode && <GalleryMirrorWater overdrive={overdrive} />}

      <AtriumSingularityPortal
        isEn={isEn}
        overdrive={overdrive}
        wireframeMode={wireframeMode}
        reducedMotion={reducedMotion}
        onTriggerOverdrive={onTriggerOverdrive}
        onHoverChange={setHoveredHint}
      />

      <EnergyConduitBeams config={config} overdrive={overdrive} selectedProjectIndex={selectedProjectIndex} />
      <FloorShockwaveOverlay overdrive={overdrive} pulseNonce={pulseNonce} />
      <VolumetricSkylightBeams lightingMode={lightingMode} overdrive={overdrive} />
      <FloorClickRipple ripple={clickRipple} />

      <GalleryExhibits
        locale={config.locale}
        selectedProjectIndex={selectedProjectIndex}
        isProjectsFocused={activeSection === 'projects'}
        exploded={explodedView}
        overdrive={overdrive}
        wireframeMode={wireframeMode}
        reducedMotion={reducedMotion}
        onFocusExhibit={onFocusExhibit}
        onHoverChange={setHoveredHint}
      />

      <pointLight
        position={[activePlinth[0], 3.1, activePlinth[2]]}
        intensity={overdrive ? 6.5 : 4.2}
        distance={7.5}
        decay={1.6}
        color={selectedProject.accentColor}
      />

      {cameraMode === 'orbit' &&
        floorWaypoints.map((wp) => (
          <group
            key={wp.label}
            position={[wp.xz[0], 0.025, wp.xz[1]]}
            onClick={(e: ThreeEvent<MouseEvent>) => {
              e.stopPropagation();
              onTeleportTo(wp.xz);
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              setHoveredHint({
                label: isEn ? `Teleport · ${wp.label}` : `漫步至此 · ${wp.label}`,
                pos: [wp.xz[0], 0.45, wp.xz[1]],
              });
            }}
            onPointerOut={() => setHoveredHint(null)}
          >
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.2, 0.27, 24]} />
              <meshBasicMaterial color="#38BDF8" transparent opacity={0.85} side={THREE.DoubleSide} />
            </mesh>
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.075, 16]} />
              <meshBasicMaterial color="#F59E0B" transparent opacity={0.9} side={THREE.DoubleSide} />
            </mesh>
          </group>
        ))}

      {hoveredHint && (
        <Html
          position={hoveredHint.pos}
          center
          zIndexRange={[15, 0]}
          style={{ pointerEvents: 'none' }}
        >
          <div className="whitespace-nowrap rounded-full border border-sky-400/35 bg-slate-950/95 px-3.5 py-1 font-mono text-[11px] font-medium tracking-wide text-slate-100 shadow-xl">
            {hoveredHint.label}
          </div>
        </Html>
      )}
    </group>
  );
}

function GalleryAtmosphereAndTelemetry({
  lightingMode,
  overdrive,
  onMetricsUpdate,
  cameraPosRef,
}: {
  lightingMode: LightingMode;
  overdrive: boolean;
  onMetricsUpdate: (m: SceneMetrics) => void;
  cameraPosRef: React.MutableRefObject<[number, number, number]>;
}) {
  const { scene, gl } = useThree();
  const bgColor = useRef(new THREE.Color('#090C12'));
  const targetBg = useRef(new THREE.Color('#090C12'));
  const framesRef = useRef(0);
  const lastTick = useRef(performance.now());

  useEffect(() => {
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
    const t = window.setTimeout(() => {
      gl.shadowMap.needsUpdate = true;
    }, 350);
    return () => {
      window.clearTimeout(t);
      gl.shadowMap.autoUpdate = true;
    };
  }, [gl, lightingMode, overdrive]);

  useEffect(() => {
    targetBg.current.set(
      overdrive
        ? '#050B16'
        : lightingMode === 'day'
          ? '#D4CFC3'
          : lightingMode === 'sunset'
            ? '#120D10'
            : '#070A10'
    );
  }, [lightingMode, overdrive]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.08);
    bgColor.current.lerp(targetBg.current, 1 - Math.exp(-4.5 * dt));
    scene.background = bgColor.current;
    if (scene.fog instanceof THREE.Fog) {
      scene.fog.color.copy(bgColor.current);
    }

    framesRef.current += 1;
    const now = performance.now();
    if (now - lastTick.current >= 500) {
      const fps = Math.round((framesRef.current * 1000) / (now - lastTick.current));
      framesRef.current = 0;
      lastTick.current = now;
      onMetricsUpdate({
        fps,
        drawCalls: gl.info.render.calls,
        triangles: gl.info.render.triangles,
        geometries: gl.info.memory.geometries,
        cameraPos: cameraPosRef.current,
      });
    }
  });

  const isDay = lightingMode === 'day' && !overdrive;
  const isSunset = lightingMode === 'sunset' && !overdrive;

  return (
    <>
      <fog attach="fog" args={[isDay ? '#D4CFC3' : isSunset ? '#120D10' : '#070A10', 8.5, 20.5]} />
      <ambientLight
        intensity={isDay ? 0.65 : isSunset ? 0.3 : 0.22}
        color={overdrive ? '#67B8FF' : isDay ? '#FFFDF8' : isSunset ? '#FFC999' : '#7AA8E8'}
      />
      <directionalLight
        position={isSunset ? [-6.5, 8.0, 4.5] : isDay ? [3.2, 10.5, 4.2] : [2.4, 9.0, 3.6]}
        intensity={overdrive ? 2.4 : isDay ? 2.6 : isSunset ? 3.4 : 1.05}
        color={overdrive ? '#38BDF8' : isDay ? '#FFF6E8' : isSunset ? '#FF9442' : '#7CB5FF'}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-7.5}
        shadow-camera-right={7.5}
        shadow-camera-top={7.5}
        shadow-camera-bottom={-7.5}
        shadow-camera-near={1}
        shadow-camera-far={22}
        shadow-bias={-0.0005}
      />
      <Environment resolution={128} frames={1}>
        <Lightformer
          form="rect"
          intensity={isDay ? 2.5 : isSunset ? 1.8 : 1.1}
          color={overdrive ? '#38BDF8' : isDay ? '#FFFFFF' : isSunset ? '#FDBA74' : '#93C5FD'}
          position={[0, 7.5, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[10, 10, 1]}
        />
        <Lightformer form="rect" intensity={isSunset ? 2.6 : 1.6} color="#F59E0B" position={[-7, 3, 2]} rotation={[0, Math.PI / 2, 0]} scale={[6, 3, 1]} />
        <Lightformer form="rect" intensity={overdrive ? 2.8 : 1.5} color="#38BDF8" position={[7, 3, -2]} rotation={[0, -Math.PI / 2, 0]} scale={[6, 3, 1]} />
      </Environment>
    </>
  );
}

function GalleryLoaderOverlay() {
  const { active, progress } = useProgress();
  if (!active && progress >= 100) return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#070A10]/92 backdrop-blur-md transition-opacity duration-500">
      <div className="w-68 space-y-3">
        <div className="flex items-center justify-between font-mono text-xs text-slate-300">
          <span>INITIALIZING LIGHT CATHEDRAL</span>
          <span className="text-sky-400">{Math.round(progress)}%</span>
        </div>
        <div className="h-1 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-400 to-sky-400 transition-all duration-200"
            style={{ width: `${Math.max(8, progress)}%` }}
          />
        </div>
        <p className="font-mono text-[11px] text-slate-500">38 KB Batched GLB · InstancedMesh · Zero-FBO GLSL</p>
      </div>
    </div>
  );
}

class GalleryErrorBoundary extends Component<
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

export function GalleryScene(props: GallerySceneProps) {
  const cameraPosRef = useRef<[number, number, number]>([0.0, 2.08, 6.25]);
  const [teleportTarget, setTeleportTarget] = useState<[number, number] | null>(null);
  const [clickRipple, setClickRipple] = useState<{ xz: [number, number]; nonce: number } | null>(null);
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

  const handleTeleport = (xz: [number, number]) => {
    setTeleportTarget(xz);
    setClickRipple({ xz, nonce: Date.now() });
    props.onWalkTeleport();
  };

  return (
    <div className="relative h-full w-full">
      <GalleryErrorBoundary onFallback={props.onWebGLFallback}>
        <Canvas
          shadows
          dpr={[1, 1.5]}
          camera={{ fov: 46, near: 0.1, far: 40, position: [0.0, 2.08, 6.25] }}
          gl={{
            antialias: true,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.08,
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
          <GalleryAtmosphereAndTelemetry
            lightingMode={props.lightingMode}
            overdrive={props.overdrive}
            onMetricsUpdate={props.onMetricsUpdate}
            cameraPosRef={cameraPosRef}
          />
          <GalleryRig
            activeSection={props.activeSection}
            selectedProjectIndex={props.selectedProjectIndex}
            cameraMode={props.cameraMode}
            teleportTarget={teleportTarget}
            reducedMotion={props.reducedMotion}
            onTeleportComplete={() => setTeleportTarget(null)}
            onCameraMove={(pos) => {
              cameraPosRef.current = pos;
            }}
          />
          <Suspense fallback={null}>
            <GalleryArchitecture
              config={props.config}
              activeSection={props.activeSection}
              cameraMode={props.cameraMode}
              selectedProjectIndex={props.selectedProjectIndex}
              lightingMode={props.lightingMode}
              explodedView={props.explodedView}
              overdrive={props.overdrive}
              pulseNonce={props.pulseNonce}
              wireframeMode={props.wireframeMode}
              reducedMotion={props.reducedMotion}
              clickRipple={clickRipple}
              onFocusExhibit={props.onFocusExhibit}
              onTriggerOverdrive={props.onTriggerOverdrive}
              onTeleportTo={handleTeleport}
            />
          </Suspense>
        </Canvas>
      </GalleryErrorBoundary>
      <GalleryLoaderOverlay />
    </div>
  );
}
