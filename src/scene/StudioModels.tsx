'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Html, useGLTF, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import type { PortfolioConfig } from '../config/portfolio.config';
import type {
  ActiveLabTool,
  CameraMode,
  ImuTelemetry,
  LightingMode,
  MascotMood,
  RgbGiMixState,
  SectionId,
  ShaderPresetId,
} from '../types';
import { ShaderOrb } from './ShaderOrb';
import {
  createSharedRgbGiUniforms,
  enhanceMaterialWithRgbCyclesGi,
} from './rgbLightmapMaterial';
import {
  createMascotFaceTexture,
  createNamePlateTexture,
  createUltrawideScreenTexture,
  createVerticalScreenTexture,
  createWallBlueprintTexture,
  createWalnutGrainTexture,
  createWalnutRoughnessTexture,
  drawDevBoardOledCanvas,
} from './textures';
import { withBasePath } from '../utils/assetPath';

const DRACO_PATH = withBasePath('/draco/');
const MODEL_WORKSTATION = withBasePath('/models/desk-workstation.glb');
const MODEL_LAMP = withBasePath('/models/architect-lamp.glb');
const MODEL_COMPANIONS = withBasePath('/models/desk-companions.glb');
const MODEL_ROOM = withBasePath('/models/studio-room.glb');
const MODEL_DEVKIT = withBasePath('/models/esp32-devkit.glb');

if (typeof window !== 'undefined') {
  useGLTF.preload(MODEL_WORKSTATION, DRACO_PATH);
  useGLTF.preload(MODEL_LAMP, DRACO_PATH);
  useGLTF.preload(MODEL_COMPANIONS, DRACO_PATH);
  useGLTF.preload(MODEL_ROOM, DRACO_PATH);
  useGLTF.preload(MODEL_DEVKIT, DRACO_PATH);
}

const DYNAMIC_OR_SCREEN_EXACT = new Set([
  'Screen_Main',
  'Screen_Side',
  'Wall_Blueprint',
  'Mascot_Face',
  'Name_Plate_Face',
  'DevBoard_OLED',
  'Lamp_Bulb',
  'PC_Status_LED',
  'Wall_LED_Strip',
  'Window_Glass',
  'Shader_Pedestal_Core',
  'Coffee_Liquid',
  'Turntable_LED',
  'MiniHouse_Window',
  'Shelf_Sculpture',
]);

function isLightmappedMesh(mesh: THREE.Mesh): boolean {
  if (!mesh.geometry.attributes.uv1) return false;
  if (DYNAMIC_OR_SCREEN_EXACT.has(mesh.name)) return false;
  if (
    mesh.name.startsWith('Mascot_') ||
    mesh.name.startsWith('Vinyl_') ||
    mesh.name.startsWith('Tonearm_') ||
    mesh.name.startsWith('DevBoard_PCB') ||
    mesh.name.startsWith('DevBoard_GoldTrim') ||
    mesh.name.startsWith('DevBoard_Shield') ||
    mesh.name.startsWith('DevBoard_Antenna') ||
    mesh.name.startsWith('DevBoard_IMU') ||
    mesh.name.startsWith('DevBoard_OLED') ||
    mesh.name.startsWith('DevBoard_USBC') ||
    mesh.name.startsWith('DevBoard_Btn') ||
    mesh.name.startsWith('DevBoard_TX_LED') ||
    mesh.name.startsWith('DevBoard_PWR_LED') ||
    mesh.name.startsWith('DevBoard_Pins')
  ) {
    return false;
  }
  return true;
}

interface StudioModelsProps {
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
}

function CoffeeSteam({ lightingMode, reducedMotion }: { lightingMode: LightingMode; reducedMotion: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const particles = useMemo(
    () => [
      { offset: 0.0, radius: 0.008, speed: 0.42 },
      { offset: 0.33, radius: 0.011, speed: 0.38 },
      { offset: 0.66, radius: 0.009, speed: 0.45 },
    ],
    []
  );

  useFrame(({ clock }) => {
    if (!groupRef.current || reducedMotion) return;
    const t = clock.elapsedTime;
    groupRef.current.children.forEach((child, idx) => {
      const p = particles[idx];
      const phase = (t * p.speed + p.offset) % 1;
      child.position.y = phase * 0.11;
      child.position.x = Math.sin(t * 1.4 + idx * 2.1) * 0.012 * phase;
      child.position.z = Math.cos(t * 1.1 + idx * 1.7) * 0.009 * phase;
      child.scale.setScalar(0.45 + phase * 1.25);
      const mat = (child as THREE.Mesh).material as THREE.MeshBasicMaterial;
      mat.opacity = Math.sin(phase * Math.PI) * (lightingMode === 'day' ? 0.16 : 0.22);
    });
  });

  return (
    <group ref={groupRef} position={[0.46, 0.098, 0.22]}>
      {particles.map((p, i) => (
        <mesh key={i}>
          <sphereGeometry args={[p.radius, 10, 10]} />
          <meshBasicMaterial color="#E2E8F0" transparent opacity={0.14} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

function VinylAmbientParticles({ playing, reducedMotion }: { playing: boolean; reducedMotion: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const seeds = useMemo(
    () => [
      { offset: 0.0, radius: 0.06, color: '#F59E0B' },
      { offset: 0.25, radius: 0.08, color: '#38BDF8' },
      { offset: 0.5, radius: 0.05, color: '#F59E0B' },
      { offset: 0.75, radius: 0.09, color: '#34D399' },
    ],
    []
  );

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const t = clock.elapsedTime;
    groupRef.current.children.forEach((child, idx) => {
      const s = seeds[idx];
      if (!playing || reducedMotion) {
        child.scale.setScalar(0.0001);
        return;
      }
      const phase = (t * 0.34 + s.offset) % 1;
      const angle = t * 1.6 + idx * 1.5;
      child.position.set(Math.cos(angle) * s.radius, phase * 0.34, Math.sin(angle) * s.radius);
      const size = Math.sin(phase * Math.PI) * 1.0;
      child.scale.setScalar(Math.max(0.001, size));
    });
  });

  return (
    <group ref={groupRef} position={[-1.37, -0.04, -0.16]}>
      {seeds.map((s, i) => (
        <mesh key={i}>
          <octahedronGeometry args={[0.011, 0]} />
          <meshBasicMaterial color={s.color} transparent opacity={0.85} />
        </mesh>
      ))}
    </group>
  );
}

function InteractiveHotspots({
  visible,
  isEn,
  vinylPlaying,
  imuConnected,
  lampOn,
  onToggleVinyl,
  onToggleLamp,
  onOpenRgbMixer,
  onOpenHardwareLab,
  onOpenGlbInspector,
}: {
  visible: boolean;
  isEn: boolean;
  vinylPlaying: boolean;
  imuConnected: boolean;
  lampOn: boolean;
  onToggleVinyl: () => void;
  onToggleLamp: () => void;
  onOpenRgbMixer: () => void;
  onOpenHardwareLab: () => void;
  onOpenGlbInspector: () => void;
}) {
  if (!visible) return null;

  const pins: { label: string; pos: [number, number, number]; color: string; onClick: () => void }[] = [
    {
      label: imuConnected
        ? isEn
          ? '⚡ USB Serial Live'
          : '⚡ USB 串口已连'
        : isEn
          ? '⚡ ESP32 WebSerial IMU'
          : '⚡ ESP32 WebSerial 姿态板',
      pos: [-0.23, 0.11, 0.3],
      color: 'border-emerald-400/60 text-emerald-200',
      onClick: onOpenHardwareLab,
    },
    {
      label: isEn ? '◈ 3D GLB Profiler' : '◈ GLB 性能体检器',
      pos: [-0.05, 0.56, -0.2],
      color: 'border-sky-400/60 text-sky-200',
      onClick: onOpenGlbInspector,
    },
    {
      label: lampOn
        ? isEn
          ? '💡 Lamp GI: ON (Ch G)'
          : '💡 台灯烘焙光: 开 (G)'
        : isEn
          ? '💡 Lamp GI: OFF (Ch G)'
          : '💡 台灯烘焙光: 关 (G)',
      pos: [-0.52, 0.62, 0.12],
      color: 'border-amber-300/55 text-amber-100',
      onClick: onToggleLamp,
    },
    {
      label: isEn ? '🎛 3-Ch RGB GI Mixer (B)' : '🎛 RGB 三通道混光台 (B)',
      pos: [0.0, 0.88, -0.58],
      color: 'border-rose-400/55 text-rose-200',
      onClick: onOpenRgbMixer,
    },
    {
      label: vinylPlaying
        ? isEn
          ? '♪ Lo-Fi Playing'
          : '♪ 黑胶播放中'
        : isEn
          ? '♪ Spin Lo-Fi Vinyl'
          : '♪ 点击播黑胶',
      pos: [-1.35, 0.06, -0.16],
      color: 'border-amber-400/55 text-amber-200',
      onClick: onToggleVinyl,
    },
  ];

  return (
    <>
      {pins.map((pin) => (
        <Html key={pin.label} position={pin.pos} center distanceFactor={2.9}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              pin.onClick();
            }}
            className={`group flex items-center gap-1.5 whitespace-nowrap rounded-full border bg-slate-950/80 px-2.5 py-0.5 font-mono text-[10px] tracking-wide shadow-lg backdrop-blur-md transition hover:scale-105 hover:bg-slate-900 ${pin.color}`}
          >
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />
            <span>{pin.label}</span>
          </button>
        </Html>
      ))}
    </>
  );
}

export function StudioModels({
  config,
  activeSection,
  cameraMode,
  selectedProjectIndex,
  lightingMode,
  giMix,
  mascotMood,
  shaderPreset,
  vinylPlaying,
  wireframeMode,
  keyPressSignal,
  reducedMotion,
  imu,
  onSelectSection,
  onToggleDeskLampGi,
  onOpenRgbMixer,
  onPokeMascot,
  onCycleShader,
  onToggleVinyl,
  onTapKeyboard,
  onOpenTool,
}: StudioModelsProps) {
  const isEn = config.locale === 'en';
  const wsGltf = useGLTF(MODEL_WORKSTATION, DRACO_PATH);
  const lampGltf = useGLTF(MODEL_LAMP, DRACO_PATH);
  const compGltf = useGLTF(MODEL_COMPANIONS, DRACO_PATH);
  const roomGltf = useGLTF(MODEL_ROOM, DRACO_PATH);
  const hwGltf = useGLTF(MODEL_DEVKIT, DRACO_PATH);

  // Load 2 Dual-Atlas 3-Channel RGB Cycles GI Lightmaps + 2 Cycles AO Maps!
  const [roomGiTex, roomAoTex, deskGiTex, deskAoTex] = useTexture([
    withBasePath('/textures/room-gi-rgb.png'),
    withBasePath('/textures/room-ao.png'),
    withBasePath('/textures/desk-gi-rgb.png'),
    withBasePath('/textures/desk-ao.png'),
  ]);

  useMemo(() => {
    [roomGiTex, roomAoTex, deskGiTex, deskAoTex].forEach((t) => {
      t.flipY = false;
      t.colorSpace = THREE.NoColorSpace;
      t.channel = 1; // Bind deterministically to TEXCOORD_1 (LightmapUV)
      t.minFilter = THREE.LinearFilter;
      t.magFilter = THREE.LinearFilter;
      t.generateMipmaps = false;
      t.needsUpdate = true;
    });
  }, [roomGiTex, roomAoTex, deskGiTex, deskAoTex]);

  const sharedGiUniforms = useMemo(() => createSharedRgbGiUniforms(), []);
  const targetWinCol = useMemo(() => new THREE.Color(), []);
  const targetLampCol = useMemo(() => new THREE.Color(), []);
  const targetStripCol = useMemo(() => new THREE.Color(), []);
  const targetFloorCol = useMemo(() => new THREE.Color(), []);

  const [hoveredHint, setHoveredHint] = useState<{ label: string; pos: [number, number, number] } | null>(null);

  const mascotHeadRef = useRef<THREE.Object3D | null>(null);
  const mascotRootRef = useRef<THREE.Object3D | null>(null);
  const mascotBaseY = useRef<number>(0.004);
  const mascotBounceVel = useRef<number>(0);
  const mascotBounceOffset = useRef<number>(0);
  const mascotSpinImpulse = useRef<number>(0);

  const devBoardPivotRef = useRef<THREE.Object3D | null>(null);
  const devBoardTxLedMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const oledCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const oledTextureRef = useRef<THREE.CanvasTexture | null>(null);
  const lastOledDrawRef = useRef<number>(0);
  const imuRef = useRef<ImuTelemetry>(imu);
  imuRef.current = imu;

  const vinylPlatterRef = useRef<THREE.Object3D | null>(null);
  const tonearmRef = useRef<THREE.Object3D | null>(null);
  const shelfSculptureRef = useRef<THREE.Object3D | null>(null);
  const keycapMeshesRef = useRef<{ obj: THREE.Object3D; baseY: number }[]>([]);
  const keyPulseRef = useRef<number>(0);

  const lampBulbMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const pcLedMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const wallLedMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const windowGlassMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const dynamicIblMatsRef = useRef<THREE.MeshStandardMaterial[]>([]);

  const selectedProject = config.projects[selectedProjectIndex] ?? config.projects[0];

  const walnutTexture = useMemo(() => createWalnutGrainTexture(), []);
  const walnutRoughness = useMemo(() => createWalnutRoughnessTexture(), []);
  const mainScreenTexture = useMemo(
    () => createUltrawideScreenTexture(selectedProject, lightingMode, config),
    [selectedProject, lightingMode, config]
  );
  const sideScreenTexture = useMemo(
    () => createVerticalScreenTexture(config, activeSection),
    [config, activeSection]
  );
  const blueprintTexture = useMemo(() => createWallBlueprintTexture(config), [config]);
  const mascotFaceTexture = useMemo(() => createMascotFaceTexture(mascotMood), [mascotMood]);
  const namePlateTexture = useMemo(() => createNamePlateTexture(config.profile), [config.profile]);

  useEffect(() => () => walnutTexture.dispose(), [walnutTexture]);
  useEffect(() => () => walnutRoughness.dispose(), [walnutRoughness]);
  useEffect(() => () => mainScreenTexture.dispose(), [mainScreenTexture]);
  useEffect(() => () => sideScreenTexture.dispose(), [sideScreenTexture]);
  useEffect(() => () => blueprintTexture.dispose(), [blueprintTexture]);
  useEffect(() => () => mascotFaceTexture.dispose(), [mascotFaceTexture]);
  useEffect(() => () => namePlateTexture.dispose(), [namePlateTexture]);

  useEffect(() => {
    if (keyPressSignal > 0) {
      keyPulseRef.current = 1.0;
    }
  }, [keyPressSignal]);

  // Apply Bruno Simon 3-Channel RGB Cycles GI Shader across all 135 static room & workstation meshes!
  useEffect(() => {
    const keycaps: { obj: THREE.Object3D; baseY: number }[] = [];
    const dynMats: THREE.MeshStandardMaterial[] = [];

    const bindAtlasGroup = (
      root: THREE.Object3D,
      giTex: THREE.Texture,
      aoTex: THREE.Texture
    ) => {
      root.traverse((obj) => {
        if (!(obj as THREE.Mesh).isMesh) return;
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = false;
        mesh.receiveShadow = false;

        if (mesh.name.startsWith('Keyboard_Keycaps_')) {
          keycaps.push({ obj: mesh, baseY: mesh.position.y });
        }

        if (mesh.name === 'Lamp_Bulb') {
          const mat = (mesh.material as THREE.MeshStandardMaterial).clone();
          mat.emissive = new THREE.Color('#FFB84D');
          lampBulbMatRef.current = mat;
          mesh.material = mat;
          return;
        }

        if (mesh.name === 'PC_Status_LED') {
          const mat = (mesh.material as THREE.MeshStandardMaterial).clone();
          mat.emissive = new THREE.Color('#38BDF8');
          pcLedMatRef.current = mat;
          mesh.material = mat;
          return;
        }

        if (mesh.name === 'DevBoard_TX_LED') {
          const mat = (mesh.material as THREE.MeshStandardMaterial).clone();
          mat.emissive = new THREE.Color('#38BDF8');
          mat.emissiveIntensity = 2.4;
          devBoardTxLedMatRef.current = mat;
          mesh.material = mat;
          return;
        }

        if (mesh.name === 'Wall_LED_Strip') {
          const mat = (mesh.material as THREE.MeshStandardMaterial).clone();
          mat.emissive = new THREE.Color('#FFA940');
          wallLedMatRef.current = mat;
          mesh.material = mat;
          return;
        }

        if (mesh.name === 'Window_Glass') {
          const mat = (mesh.material as THREE.MeshStandardMaterial).clone();
          windowGlassMatRef.current = mat;
          mesh.material = mat;
          return;
        }

        if (isLightmappedMesh(mesh)) {
          const baseMat = (mesh.material as THREE.MeshStandardMaterial).clone();
          // Lift overly dark legacy palette albedos so Cycles GI bounce looks airy, warm, and crisp!
          if (mesh.name === 'Desk_Top') {
            baseMat.map = walnutTexture;
            baseMat.roughnessMap = walnutRoughness;
            baseMat.color.set('#DBA87E');
            baseMat.roughness = 0.62;
            baseMat.metalness = 0.03;
          } else if (mesh.name === 'Desk_Mat') {
            baseMat.color.set('#303744');
            baseMat.roughness = 0.9;
          } else if (mesh.name === 'Room_Back_Wall' || mesh.name === 'Room_Left_Wall') {
            baseMat.color.set('#323C4E');
            baseMat.roughness = 0.82;
          } else if (mesh.name === 'Room_Floor') {
            baseMat.color.set('#28303E');
            baseMat.roughness = 0.85;
          } else if (mesh.name === 'Studio_Rug') {
            baseMat.color.set('#3A4354');
            baseMat.roughness = 0.94;
          } else if (mesh.name === 'Acoustic_Backing') {
            baseMat.color.set('#1E2430');
          } else if (
            mesh.name === 'Acoustic_Walnut_Slats' ||
            mesh.name.startsWith('Credenza_') ||
            mesh.name === 'Wall_Shelf' ||
            mesh.name === 'Speaker_Left_Stand' ||
            mesh.name.startsWith('Headphone_Stand_')
          ) {
            baseMat.color.set('#8E5D3E');
            baseMat.roughness = 0.46;
            baseMat.metalness = 0.04;
          } else if (
            mesh.name.startsWith('Monitor_') ||
            mesh.name === 'Keyboard_Base' ||
            mesh.name === 'Mouse_Body' ||
            mesh.name === 'Turntable_Base' ||
            mesh.name === 'Name_Plate' ||
            mesh.name === 'Shader_Pedestal'
          ) {
            baseMat.color.set('#323946');
            baseMat.metalness = Math.min(baseMat.metalness, 0.48);
          }

          baseMat.envMapIntensity = 1.15;
          mesh.material = enhanceMaterialWithRgbCyclesGi(
            baseMat,
            giTex,
            aoTex,
            sharedGiUniforms,
            mesh.name === 'Desk_Top' ? 0.68 : 0.52
          );
        } else if (!DYNAMIC_OR_SCREEN_EXACT.has(mesh.name)) {
          // Moving rigid props (Mascot, ESP32 tilting PCB, spinning Vinyl) use IBL specular + modulated envMapIntensity
          const dynMat = (mesh.material as THREE.MeshStandardMaterial).clone();
          dynMats.push(dynMat);
          mesh.material = dynMat;
        }
      });
    };

    bindAtlasGroup(roomGltf.scene, roomGiTex, roomAoTex);
    bindAtlasGroup(wsGltf.scene, deskGiTex, deskAoTex);
    bindAtlasGroup(lampGltf.scene, deskGiTex, deskAoTex);
    bindAtlasGroup(compGltf.scene, deskGiTex, deskAoTex);
    bindAtlasGroup(hwGltf.scene, deskGiTex, deskAoTex);

    dynamicIblMatsRef.current = dynMats;
    keycapMeshesRef.current = keycaps;
    mascotHeadRef.current = compGltf.scene.getObjectByName('Mascot_Head') ?? null;
    mascotRootRef.current = compGltf.scene.getObjectByName('Mascot_Root') ?? null;
    if (mascotRootRef.current) {
      mascotBaseY.current = mascotRootRef.current.position.y;
    }

    devBoardPivotRef.current = hwGltf.scene.getObjectByName('DevBoard_Pivot') ?? null;
    vinylPlatterRef.current = roomGltf.scene.getObjectByName('Vinyl_Platter') ?? null;
    tonearmRef.current = roomGltf.scene.getObjectByName('Turntable_Tonearm') ?? null;
    shelfSculptureRef.current = roomGltf.scene.getObjectByName('Shelf_Sculpture') ?? null;
  }, [
    roomGltf.scene,
    wsGltf.scene,
    lampGltf.scene,
    compGltf.scene,
    hwGltf.scene,
    roomGiTex,
    roomAoTex,
    deskGiTex,
    deskAoTex,
    walnutTexture,
    walnutRoughness,
    sharedGiUniforms,
  ]);

  // Mount live 0.96" OLED Telemetry CanvasTexture onto DevBoard_OLED
  useEffect(() => {
    const oledMesh = hwGltf.scene.getObjectByName('DevBoard_OLED') as THREE.Mesh | undefined;
    if (!oledMesh) return;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    drawDevBoardOledCanvas(canvas, imuRef.current);

    const tex = new THREE.CanvasTexture(canvas);
    tex.flipY = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;

    oledCanvasRef.current = canvas;
    oledTextureRef.current = tex;

    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 1.15,
      roughness: 0.14,
      toneMapped: false,
    });
    oledMesh.material = mat;

    return () => {
      mat.dispose();
      tex.dispose();
    };
  }, [hwGltf.scene]);

  // Global Wireframe X-Ray Inspector Mode (Key X)
  useEffect(() => {
    const allScenes = [wsGltf.scene, lampGltf.scene, compGltf.scene, roomGltf.scene, hwGltf.scene];
    allScenes.forEach((root) => {
      root.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          if (
            mesh.name === 'Screen_Main' ||
            mesh.name === 'Screen_Side' ||
            mesh.name === 'Mascot_Face' ||
            mesh.name === 'Wall_Blueprint' ||
            mesh.name === 'DevBoard_OLED'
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
    });
  }, [wireframeMode, wsGltf.scene, lampGltf.scene, compGltf.scene, roomGltf.scene, hwGltf.scene]);

  useEffect(() => {
    const screenMain = wsGltf.scene.getObjectByName('Screen_Main') as THREE.Mesh | undefined;
    if (!screenMain) return;
    const mat = new THREE.MeshStandardMaterial({
      map: mainScreenTexture,
      emissiveMap: mainScreenTexture,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: lightingMode === 'day' ? 0.56 : 0.94,
      roughness: 0.16,
      metalness: 0.04,
      toneMapped: false,
    });
    screenMain.material = mat;
    return () => mat.dispose();
  }, [wsGltf.scene, mainScreenTexture, lightingMode]);

  useEffect(() => {
    const screenSide = wsGltf.scene.getObjectByName('Screen_Side') as THREE.Mesh | undefined;
    if (!screenSide) return;
    const mat = new THREE.MeshStandardMaterial({
      map: sideScreenTexture,
      emissiveMap: sideScreenTexture,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: lightingMode === 'day' ? 0.5 : 0.86,
      roughness: 0.18,
      metalness: 0.04,
      toneMapped: false,
    });
    screenSide.material = mat;
    return () => mat.dispose();
  }, [wsGltf.scene, sideScreenTexture, lightingMode]);

  useEffect(() => {
    const wallBp = roomGltf.scene.getObjectByName('Wall_Blueprint') as THREE.Mesh | undefined;
    if (!wallBp) return;
    const mat = new THREE.MeshStandardMaterial({
      map: blueprintTexture,
      emissiveMap: blueprintTexture,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: lightingMode === 'day' ? 0.18 : 0.36,
      roughness: 0.35,
      metalness: 0.05,
    });
    wallBp.material = mat;
    return () => mat.dispose();
  }, [roomGltf.scene, blueprintTexture, lightingMode]);

  useEffect(() => {
    const mascotFace = compGltf.scene.getObjectByName('Mascot_Face') as THREE.Mesh | undefined;
    if (!mascotFace) return;
    const mat = new THREE.MeshStandardMaterial({
      map: mascotFaceTexture,
      emissiveMap: mascotFaceTexture,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 1.05,
      roughness: 0.14,
      metalness: 0.05,
      toneMapped: false,
    });
    mascotFace.material = mat;
    return () => mat.dispose();
  }, [compGltf.scene, mascotFaceTexture]);

  useEffect(() => {
    const nameFace = compGltf.scene.getObjectByName('Name_Plate_Face') as THREE.Mesh | undefined;
    if (!nameFace) return;
    const mat = new THREE.MeshStandardMaterial({
      map: namePlateTexture,
      emissiveMap: namePlateTexture,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: lightingMode === 'day' ? 0.14 : 0.36,
      roughness: 0.3,
      metalness: 0.35,
    });
    nameFace.material = mat;
    return () => mat.dispose();
  }, [compGltf.scene, namePlateTexture, lightingMode]);

  useEffect(() => {
    document.body.style.cursor = hoveredHint ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hoveredHint]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const curImu = imuRef.current;

    // 1. Smooth 120FPS 3-Channel RGB Cycles GI Shader Uniform Mixing (0 real-time lights!)
    targetWinCol.set(giMix.windowColor);
    targetLampCol.set(giMix.lampColor);
    targetStripCol.set(giMix.stripColor);
    targetFloorCol.set(
      lightingMode === 'day' ? '#78746C' : lightingMode === 'sunset' ? '#3E3A46' : '#263044'
    );

    const lerpFactor = 1 - Math.exp(-7 * dt);
    sharedGiUniforms.uWindowColor.value.lerp(targetWinCol, lerpFactor);
    sharedGiUniforms.uLampColor.value.lerp(targetLampCol, lerpFactor);
    sharedGiUniforms.uStripColor.value.lerp(targetStripCol, lerpFactor);
    sharedGiUniforms.uAmbientFloor.value.lerp(targetFloorCol, lerpFactor);

    sharedGiUniforms.uWindowIntensity.value = THREE.MathUtils.damp(
      sharedGiUniforms.uWindowIntensity.value,
      giMix.windowIntensity,
      8,
      dt
    );
    sharedGiUniforms.uLampIntensity.value = THREE.MathUtils.damp(
      sharedGiUniforms.uLampIntensity.value,
      giMix.lampIntensity,
      8,
      dt
    );
    sharedGiUniforms.uStripIntensity.value = THREE.MathUtils.damp(
      sharedGiUniforms.uStripIntensity.value,
      giMix.stripIntensity,
      8,
      dt
    );
    sharedGiUniforms.uDebugMode.value = giMix.debugMode;

    // Sync physical emitter meshes (Bulb, Wall LED Strip, Window Glass) with their respective R/G/B GI channels!
    if (windowGlassMatRef.current) {
      windowGlassMatRef.current.emissive.copy(sharedGiUniforms.uWindowColor.value);
      windowGlassMatRef.current.emissiveIntensity = sharedGiUniforms.uWindowIntensity.value * 1.05;
    }
    if (lampBulbMatRef.current) {
      lampBulbMatRef.current.emissive.copy(sharedGiUniforms.uLampColor.value);
      lampBulbMatRef.current.emissiveIntensity = sharedGiUniforms.uLampIntensity.value * 2.4;
    }
    if (wallLedMatRef.current) {
      wallLedMatRef.current.emissive.copy(sharedGiUniforms.uStripColor.value);
      wallLedMatRef.current.emissiveIntensity = sharedGiUniforms.uStripIntensity.value * 2.2;
    }

    // Modulate moving props IBL brightness so Mascot & ESP32 PCB match total room illumination
    const totalRoomEnergy =
      0.75 +
      (sharedGiUniforms.uWindowIntensity.value +
        sharedGiUniforms.uLampIntensity.value * 0.7 +
        sharedGiUniforms.uStripIntensity.value * 0.5) *
        0.48;
    for (let i = 0; i < dynamicIblMatsRef.current.length; i++) {
      dynamicIblMatsRef.current[i].envMapIntensity = totalRoomEnergy;
    }

    // 2. Live 60Hz ESP32-S3 6-Axis IMU Physical Gimbal Attitude & OLED Refresh
    if (devBoardPivotRef.current) {
      const targetPitch = THREE.MathUtils.degToRad(THREE.MathUtils.clamp(curImu.pitch + 8, -32, 34));
      const targetRoll = THREE.MathUtils.degToRad(THREE.MathUtils.clamp(-curImu.roll, -32, 32));
      const targetYaw = THREE.MathUtils.degToRad(10 + THREE.MathUtils.clamp(curImu.yaw * 0.25, -28, 28));

      devBoardPivotRef.current.rotation.x = THREE.MathUtils.damp(
        devBoardPivotRef.current.rotation.x,
        targetPitch,
        12,
        dt
      );
      devBoardPivotRef.current.rotation.z = THREE.MathUtils.damp(
        devBoardPivotRef.current.rotation.z,
        targetRoll,
        12,
        dt
      );
      devBoardPivotRef.current.rotation.y = THREE.MathUtils.damp(
        devBoardPivotRef.current.rotation.y,
        targetYaw,
        10,
        dt
      );
    }

    if (devBoardTxLedMatRef.current) {
      const pulse = Math.sin(t * 28.0) > 0.15 ? 3.4 : 0.45;
      devBoardTxLedMatRef.current.emissive.set(curImu.connected ? '#34D399' : '#38BDF8');
      devBoardTxLedMatRef.current.emissiveIntensity = pulse;
    }

    if (oledCanvasRef.current && oledTextureRef.current && t - lastOledDrawRef.current > 0.09) {
      lastOledDrawRef.current = t;
      drawDevBoardOledCanvas(oledCanvasRef.current, curImu);
      oledTextureRef.current.needsUpdate = true;
    }

    // 3. Companion Robot cursor tracking + hop
    if (mascotHeadRef.current && !reducedMotion) {
      const targetYaw = THREE.MathUtils.clamp(state.pointer.x * 0.42, -0.45, 0.45);
      const targetPitch = THREE.MathUtils.clamp(-state.pointer.y * 0.24, -0.22, 0.22);
      mascotHeadRef.current.rotation.y = THREE.MathUtils.damp(mascotHeadRef.current.rotation.y, targetYaw, 6, dt);
      mascotHeadRef.current.rotation.x = THREE.MathUtils.damp(mascotHeadRef.current.rotation.x, targetPitch, 6, dt);
      mascotHeadRef.current.rotation.z = Math.sin(t * 2.1) * 0.035;
    }

    if (mascotRootRef.current) {
      if (mascotBounceOffset.current > 0 || mascotBounceVel.current !== 0) {
        mascotBounceVel.current -= 9.5 * dt;
        mascotBounceOffset.current += mascotBounceVel.current * dt;
        if (mascotBounceOffset.current <= 0) {
          mascotBounceOffset.current = 0;
          mascotBounceVel.current = 0;
        }
      }
      mascotRootRef.current.position.y = mascotBaseY.current + mascotBounceOffset.current;

      if (mascotSpinImpulse.current > 0.001) {
        const step = mascotSpinImpulse.current * dt * 8;
        mascotRootRef.current.rotation.y += step;
        mascotSpinImpulse.current = Math.max(0, mascotSpinImpulse.current - step);
      }
    }

    // 4. Vinyl Turntable
    if (vinylPlatterRef.current && vinylPlaying && !reducedMotion) {
      vinylPlatterRef.current.rotation.y -= dt * 1.95;
    }
    if (tonearmRef.current) {
      const targetArmYaw = vinylPlaying ? -0.34 : 0.02;
      tonearmRef.current.rotation.y = THREE.MathUtils.damp(tonearmRef.current.rotation.y, targetArmYaw, 5, dt);
    }

    // 5. Mechanical Keyboard keycap depression
    if (keyPulseRef.current > 0.001) {
      keyPulseRef.current = THREE.MathUtils.damp(keyPulseRef.current, 0, 14, dt);
      keycapMeshesRef.current.forEach((entry, idx) => {
        const drop = keyPulseRef.current * (0.0032 - idx * 0.0005);
        entry.obj.position.y = entry.baseY - drop;
      });
    }

    // 6. Floating shelf sculpture
    if (shelfSculptureRef.current && !reducedMotion) {
      shelfSculptureRef.current.rotation.y += dt * 0.35;
      shelfSculptureRef.current.rotation.x += dt * 0.18;
    }

    if (pcLedMatRef.current) {
      pcLedMatRef.current.emissiveIntensity = 1.4 + Math.sin(t * 2.4) * 0.65;
    }
  });

  const handleWorkstationClick = (e: ThreeEvent<MouseEvent>) => {
    const name = e.object.name;
    if (name.startsWith('Monitor_Main') || name === 'Screen_Main') {
      e.stopPropagation();
      if (activeSection === 'projects') {
        onOpenTool('glb-inspector');
      } else {
        onSelectSection('projects');
      }
    } else if (name.startsWith('Monitor_Side') || name === 'Screen_Side' || name.startsWith('PC_')) {
      e.stopPropagation();
      onSelectSection('architecture');
    } else if (name.startsWith('Keyboard_')) {
      e.stopPropagation();
      onTapKeyboard();
    }
  };

  const handleWorkstationHover = (e: ThreeEvent<PointerEvent>) => {
    const name = e.object.name;
    if (name.startsWith('Monitor_Main') || name === 'Screen_Main') {
      e.stopPropagation();
      setHoveredHint({
        label:
          activeSection === 'projects'
            ? isEn
              ? 'Click again to launch Live 3D GLB Profiler (T)'
              : '再次点击打开在线 3D GLB 性能体检器 (T)'
            : isEn
              ? 'Inspect Case Studies & 3D GLB Profiler'
              : '查看代表案例 & 在线 3D GLB 检视器',
        pos: [-0.05, 0.58, -0.2],
      });
    } else if (name.startsWith('Monitor_Side') || name === 'Screen_Side' || name.startsWith('PC_')) {
      e.stopPropagation();
      setHoveredHint({
        label: isEn ? 'Full-Stack Moat · WebGL / SEO / C / Rails' : '查看全栈技术壁垒',
        pos: [0.54, 0.65, -0.16],
      });
    } else if (name.startsWith('Keyboard_')) {
      e.stopPropagation();
      setHoveredHint({
        label: isEn ? 'Tap Mechanical Keyboard · Cycle Case Study' : '点击机械键盘 · 切换屏幕项目案例',
        pos: [-0.06, 0.11, 0.14],
      });
    } else {
      setHoveredHint(null);
    }
  };

  const handleCompanionClick = (e: ThreeEvent<MouseEvent>) => {
    const name = e.object.name;
    if (name.startsWith('Mascot_')) {
      e.stopPropagation();
      mascotBounceVel.current = 1.7;
      mascotSpinImpulse.current = Math.PI * 2;
      onPokeMascot();
    } else if (name.startsWith('Shader_Pedestal')) {
      e.stopPropagation();
      onCycleShader();
    } else if (name.startsWith('Desk_Notebook') || name.startsWith('Notebook_') || name.startsWith('Coffee_')) {
      e.stopPropagation();
      onSelectSection('experience');
    } else if (name.startsWith('Name_Plate')) {
      e.stopPropagation();
      onSelectSection('contact');
    }
  };

  const handleCompanionHover = (e: ThreeEvent<PointerEvent>) => {
    const name = e.object.name;
    if (name.startsWith('Mascot_')) {
      e.stopPropagation();
      setHoveredHint({
        label: isEn ? 'Poke Desk Bot · Engineering Insights' : '戳一戳桌面机器人助手',
        pos: [-0.38, 0.25, 0.17],
      });
    } else if (name.startsWith('Shader_Pedestal')) {
      e.stopPropagation();
      setHoveredHint({
        label: isEn ? 'Cycle Custom GLSL Shader Orb (M)' : '切换自定义 GLSL 材质球 (M)',
        pos: [-0.52, 0.19, 0.3],
      });
    } else if (name.startsWith('Desk_Notebook') || name.startsWith('Notebook_') || name.startsWith('Coffee_')) {
      e.stopPropagation();
      setHoveredHint({
        label: isEn ? '12+ Yrs Track Record & Full-Stack Span' : '查看 12 年+ 履历沉淀',
        pos: [0.54, 0.17, 0.1],
      });
    } else if (name.startsWith('Name_Plate')) {
      e.stopPropagation();
      setHoveredHint({
        label: isEn ? 'Productized Services & Project Inquiry' : '标准化技术服务包 & 合作询盘',
        pos: [0.18, 0.11, 0.32],
      });
    } else {
      setHoveredHint(null);
    }
  };

  const handleRoomClick = (e: ThreeEvent<MouseEvent>) => {
    const name = e.object.name;
    if (name.startsWith('Turntable') || name.startsWith('Vinyl') || name.startsWith('Tonearm')) {
      e.stopPropagation();
      onToggleVinyl();
    } else if (name.startsWith('Acoustic_') || name === 'Wall_LED_Strip') {
      e.stopPropagation();
      onOpenRgbMixer();
    } else if (name.startsWith('Wall_Blueprint')) {
      e.stopPropagation();
      onSelectSection('architecture');
    } else if (name.startsWith('MiniHouse')) {
      e.stopPropagation();
      onSelectSection('projects');
    }
  };

  const handleRoomHover = (e: ThreeEvent<PointerEvent>) => {
    const name = e.object.name;
    if (name.startsWith('Turntable') || name.startsWith('Vinyl') || name.startsWith('Tonearm')) {
      e.stopPropagation();
      setHoveredHint({
        label: vinylPlaying
          ? isEn
            ? 'Pause Lo-Fi Vinyl Turntable (P)'
            : '暂停黑胶唱机 (P)'
          : isEn
            ? 'Play Procedural Lo-Fi Vinyl Chords (P)'
            : '播放程序化 Lo-Fi 黑胶音乐 (P)',
        pos: [-1.35, 0.08, -0.16],
      });
    } else if (name.startsWith('Acoustic_') || name === 'Wall_LED_Strip') {
      e.stopPropagation();
      setHoveredHint({
        label: isEn
          ? '🎛 Click Slatted Wall · Open 3-Ch RGB Cycles GI Mixer (B)'
          : '🎛 点击木格栅背景墙 · 打开 RGB 三通道烘焙混光台 (B)',
        pos: [0.0, 0.92, -0.58],
      });
    } else if (name.startsWith('Wall_Blueprint')) {
      e.stopPropagation();
      setHoveredHint({
        label: isEn ? '80× SEO · +70% FPS · C-to-WebGL Blueprint' : '80× SEO · +70% FPS 架构蓝图',
        pos: [1.22, 1.02, -0.64],
      });
    } else if (name.startsWith('MiniHouse')) {
      e.stopPropagation();
      setHoveredHint({
        label: isEn ? '3D Interior Architecture Diorama' : '微缩建筑模型 · 致敬 3D 设计工具',
        pos: [-0.44, 1.08, -0.54],
      });
    } else {
      setHoveredHint(null);
    }
  };

  return (
    <group>
      {/* 1. Architectural Studio Room GLB (47 meshes on Atlas A 3-Channel Cycles GI + AO!) */}
      <primitive
        object={roomGltf.scene}
        onClick={handleRoomClick}
        onPointerOver={handleRoomHover}
        onPointerOut={() => setHoveredHint(null)}
      />

      {/* 2. Workstation Desk GLB (Atlas B 3-Channel Cycles GI + AO!) */}
      <primitive
        object={wsGltf.scene}
        onClick={handleWorkstationClick}
        onPointerOver={handleWorkstationHover}
        onPointerOut={() => setHoveredHint(null)}
      />

      {/* 3. Architect Lamp GLB — Clicking toggles Channel G (Ray-Traced Desk Lamp GI) ON/OFF independently! */}
      <primitive
        object={lampGltf.scene}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          onToggleDeskLampGi();
        }}
        onPointerOver={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          setHoveredHint({
            label: isEn
              ? '💡 Click Lamp to Toggle Baked GI Channel G ON / OFF!'
              : '💡 点击台灯独立开关 G 通道烘焙全局光！（零实时光源）',
            pos: [-0.52, 0.64, 0.12],
          });
        }}
        onPointerOut={() => setHoveredHint(null)}
      />

      {/* 4. Desk Companions GLB */}
      <primitive
        object={compGltf.scene}
        onClick={handleCompanionClick}
        onPointerOver={handleCompanionHover}
        onPointerOut={() => setHoveredHint(null)}
      />

      {/* 5. Interactive ESP32-S3 + MPU6050 6-Axis IMU Hardware Telemetry DevKit GLB */}
      <primitive
        object={hwGltf.scene}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          onOpenTool('hardware');
        }}
        onPointerOver={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          setHoveredHint({
            label: isEn
              ? '⚡ Click ESP32-S3 IMU Rig · Open Live WebSerial & Oscilloscope Lab (H)'
              : '⚡ 点击 ESP32-S3 传感器板 · 打开实时 WebSerial 串口姿态示波器 (H)',
            pos: [-0.23, 0.13, 0.3],
          });
        }}
        onPointerOut={() => setHoveredHint(null)}
      />

      {/* 6. Custom GLSL & PBR Shader Orb (zero pointLight needed!) */}
      <ShaderOrb
        locale={config.locale}
        preset={shaderPreset}
        wireframeMode={wireframeMode}
        reducedMotion={reducedMotion}
        onCyclePreset={onCycleShader}
        onHoverChange={setHoveredHint}
      />

      <CoffeeSteam lightingMode={lightingMode} reducedMotion={reducedMotion} />
      <VinylAmbientParticles playing={vinylPlaying} reducedMotion={reducedMotion} />

      {/* Outer abyss floor plane below Room_Floor (-0.785m) for seamless horizon fog fade */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.785, 0]}>
        <planeGeometry args={[18, 18]} />
        <meshBasicMaterial
          color={lightingMode === 'day' ? '#E2DDD2' : lightingMode === 'sunset' ? '#1E1A22' : '#121722'}
          wireframe={wireframeMode}
        />
      </mesh>

      <InteractiveHotspots
        visible={(activeSection === 'overview' || cameraMode === 'orbit') && !hoveredHint}
        isEn={isEn}
        vinylPlaying={vinylPlaying}
        imuConnected={imu.connected}
        lampOn={giMix.lampIntensity > 0.12}
        onToggleVinyl={onToggleVinyl}
        onToggleLamp={onToggleDeskLampGi}
        onOpenRgbMixer={onOpenRgbMixer}
        onOpenHardwareLab={() => onOpenTool('hardware')}
        onOpenGlbInspector={() => onOpenTool('glb-inspector')}
      />

      {hoveredHint && (
        <Html position={hoveredHint.pos} center distanceFactor={2.6} style={{ pointerEvents: 'none' }}>
          <div className="whitespace-nowrap rounded-full border border-white/15 bg-slate-950/92 px-3 py-1 font-mono text-[11px] font-medium tracking-wide text-slate-100 shadow-lg backdrop-blur-md">
            {hoveredHint.label}
          </div>
        </Html>
      )}
    </group>
  );
}
