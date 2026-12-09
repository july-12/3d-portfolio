'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type { Locale } from '../../types';

export const PLINTH_POSITIONS: [number, number, number][] = [
  [-3.2, 1.02, 1.3],
  [-2.6, 1.02, -2.3],
  [2.6, 1.02, -2.3],
  [3.2, 1.02, 1.3],
];

interface ExhibitCommonProps {
  locale: Locale;
  active: boolean;
  exploded: boolean;
  overdrive: boolean;
  wireframeMode: boolean;
  reducedMotion: boolean;
  onSelect: () => void;
  onHoverChange: (hint: { label: string; pos: [number, number, number] } | null) => void;
}

function PlinthHoloHalo({ color, active }: { color: string; active: boolean }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
      <ringGeometry args={[0.31, 0.37, 32]} />
      <meshBasicMaterial
        color={color}
        transparent
        opacity={active ? 0.9 : 0.5}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

function SeoGrowthSculpture({
  locale,
  active,
  exploded,
  overdrive,
  wireframeMode,
  reducedMotion,
  onSelect,
  onHoverChange,
}: ExhibitCommonProps) {
  const globeRef = useRef<THREE.Group>(null);
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  const barsInstRef = useRef<THREE.InstancedMesh>(null);
  const explodeT = useRef(0);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const barHeights = useMemo(
    () => Array.from({ length: 12 }, (_, i) => 0.08 + Math.pow(i / 11, 2.2) * 0.62),
    []
  );

  useEffect(() => {
    const inst = barsInstRef.current;
    if (!inst) return;
    const gold = new THREE.Color('#E2A94B');
    const cyan = new THREE.Color('#38BDF8');
    for (let i = 0; i < 12; i++) {
      inst.setColorAt(i, i >= 8 ? cyan : gold);
    }
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const isExp = exploded || overdrive;
    explodeT.current = THREE.MathUtils.damp(explodeT.current, isExp ? 1 : 0, 5.2, dt);

    if (globeRef.current && !reducedMotion) {
      globeRef.current.rotation.y += dt * (overdrive ? 1.2 : active ? 0.65 : 0.28);
      globeRef.current.position.y = 0.68 + explodeT.current * 0.36 + Math.sin(t * 2.0) * 0.028;
    }
    if (ring1Ref.current) {
      ring1Ref.current.position.y = 0.68 + explodeT.current * 0.64;
      if (!reducedMotion) ring1Ref.current.rotation.z = t * (overdrive ? 1.2 : 0.5);
    }
    if (ring2Ref.current) {
      ring2Ref.current.position.y = 0.68 - explodeT.current * 0.14;
      if (!reducedMotion) ring2Ref.current.rotation.z = -t * (overdrive ? 0.9 : 0.38);
    }
    const inst = barsInstRef.current;
    if (inst) {
      const r = 0.31 + explodeT.current * 0.18;
      for (let i = 0; i < 12; i++) {
        const angle = (i / 12) * Math.PI * 2;
        const h = barHeights[i];
        dummy.position.set(Math.cos(angle) * r, h * 0.5 + 0.02, Math.sin(angle) * r);
        dummy.scale.set(1, h, 1);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
    }
  });

  const basePos = PLINTH_POSITIONS[0];
  const isEn = locale === 'en';

  return (
    <group
      position={basePos}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        onSelect();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        onHoverChange({
          label: active
            ? isEn
              ? 'Click to Explode (E) · Coohom 80× SEO'
              : '再次点击爆炸拆解 (E) · coohom 80× SEO'
            : isEn
              ? 'Inspect Exhibit 01 · Coohom.com 80× SEO'
              : '走近展台 01 · coohom.com 80× SEO',
          pos: [basePos[0], basePos[1] + 1.38, basePos[2]],
        });
      }}
      onPointerOut={() => onHoverChange(null)}
    >
      <PlinthHoloHalo color="#38BDF8" active={active || overdrive} />
      <instancedMesh ref={barsInstRef} args={[undefined, undefined, 12]}>
        <boxGeometry args={[0.046, 1, 0.046]} />
        <meshStandardMaterial metalness={0.8} roughness={0.22} emissive="#0EA5E9" emissiveIntensity={0.35} wireframe={wireframeMode} />
      </instancedMesh>
      <group ref={globeRef} position={[0, 0.68, 0]}>
        <mesh>
          <icosahedronGeometry args={[0.22, 1]} />
          <meshBasicMaterial color="#38BDF8" wireframe />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.15, 16, 16]} />
          <meshStandardMaterial color="#0A1B2E" metalness={0.6} roughness={0.18} wireframe={wireframeMode} />
        </mesh>
      </group>
      <mesh ref={ring1Ref} position={[0, 0.68, 0]} rotation={[Math.PI / 2.4, 0.2, 0]}>
        <torusGeometry args={[0.34, 0.011, 8, 40]} />
        <meshBasicMaterial color="#38BDF8" />
      </mesh>
      <mesh ref={ring2Ref} position={[0, 0.68, 0]} rotation={[Math.PI / 1.85, -0.35, 0]}>
        <torusGeometry args={[0.4, 0.009, 8, 40]} />
        <meshBasicMaterial color="#F59E0B" />
      </mesh>
    </group>
  );
}

function RenderingPavilionSculpture({
  locale,
  active,
  exploded,
  overdrive,
  wireframeMode,
  reducedMotion,
  onSelect,
  onHoverChange,
}: ExhibitCommonProps) {
  const spinRef = useRef<THREE.Group>(null);
  const layer0Ref = useRef<THREE.Group>(null);
  const layer1Ref = useRef<THREE.Group>(null);
  const layer2Ref = useRef<THREE.Group>(null);
  const layer3Ref = useRef<THREE.Group>(null);
  const haloRef = useRef<THREE.Mesh>(null);
  const explodeT = useRef(0);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const isExp = exploded || overdrive;
    explodeT.current = THREE.MathUtils.damp(explodeT.current, isExp ? 1 : 0, 5.0, dt);

    if (spinRef.current && !reducedMotion) {
      spinRef.current.rotation.y += dt * (overdrive ? 0.95 : active ? 0.42 : 0.18);
    }

    const e = explodeT.current;
    if (layer0Ref.current) layer0Ref.current.position.y = 0.08 + e * 0.04;
    if (layer1Ref.current) layer1Ref.current.position.y = 0.3 + e * 0.28;
    if (layer2Ref.current) layer2Ref.current.position.y = 0.54 + e * 0.56;
    if (layer3Ref.current) layer3Ref.current.position.y = 0.76 + e * 0.86;
    if (haloRef.current) {
      haloRef.current.position.y = 0.5 + e * 0.46 + Math.sin(t * 2.2) * 0.025;
      if (!reducedMotion) haloRef.current.rotation.z = t * (overdrive ? 1.4 : 0.55);
    }
  });

  const basePos = PLINTH_POSITIONS[1];
  const isEn = locale === 'en';

  return (
    <group
      position={basePos}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        onSelect();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        onHoverChange({
          label: active
            ? isEn
              ? 'Toggle Exploded View (E) · WebGL +70% FPS'
              : '切换爆炸拆解 (E) · 3D 渲染 +70% FPS'
            : isEn
              ? 'Inspect Exhibit 02 · 3D Engine & GLSL'
              : '走近展台 02 · 3D 渲染管线优化',
          pos: [basePos[0], basePos[1] + 1.48, basePos[2]],
        });
      }}
      onPointerOut={() => onHoverChange(null)}
    >
      <PlinthHoloHalo color="#F59E0B" active={active || overdrive} />
      <group ref={spinRef}>
        <group ref={layer0Ref} position={[0, 0.08, 0]}>
          <mesh>
            <boxGeometry args={[0.58, 0.06, 0.58]} />
            <meshStandardMaterial color="#181E27" metalness={0.65} roughness={0.28} wireframe={wireframeMode} />
          </mesh>
        </group>
        <group ref={layer1Ref} position={[0, 0.3, 0]}>
          <mesh>
            <boxGeometry args={[0.44, 0.22, 0.44]} />
            <meshStandardMaterial
              color="#38BDF8"
              emissive="#38BDF8"
              emissiveIntensity={overdrive ? 1.2 : 0.65}
              transparent
              opacity={0.48}
              roughness={0.12}
              wireframe={wireframeMode}
            />
          </mesh>
        </group>
        <group ref={layer2Ref} position={[0, 0.54, 0]}>
          <mesh position={[0.05, 0, -0.02]}>
            <boxGeometry args={[0.54, 0.18, 0.38]} />
            <meshStandardMaterial color="#D6D1C7" roughness={0.48} metalness={0.1} wireframe={wireframeMode} />
          </mesh>
          <mesh position={[0.05, 0, 0.18]}>
            <boxGeometry args={[0.42, 0.09, 0.016]} />
            <meshBasicMaterial color="#F59E0B" />
          </mesh>
        </group>
        <group ref={layer3Ref} position={[0, 0.76, 0]}>
          <mesh>
            <boxGeometry args={[0.62, 0.045, 0.48]} />
            <meshStandardMaterial
              color="#F59E0B"
              emissive="#F59E0B"
              emissiveIntensity={overdrive ? 1.1 : 0.45}
              metalness={0.85}
              roughness={0.22}
              wireframe={wireframeMode}
            />
          </mesh>
        </group>
      </group>
      <mesh ref={haloRef} position={[0, 0.5, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.46, 0.011, 8, 40]} />
        <meshBasicMaterial color="#F59E0B" />
      </mesh>
    </group>
  );
}

function TopologyNetworkSculpture({
  locale,
  active,
  exploded,
  overdrive,
  wireframeMode,
  reducedMotion,
  onSelect,
  onHoverChange,
}: ExhibitCommonProps) {
  const groupRef = useRef<THREE.Group>(null);
  const nodesInstRef = useRef<THREE.InstancedMesh>(null);
  const packetsInstRef = useRef<THREE.InstancedMesh>(null);
  const explodeT = useRef(0);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const { nodes, edges, lineGeo } = useMemo(() => {
    const n: [number, number, number][] = [
      [0, 0, 0],
      [0.24, 0.16, 0.08],
      [-0.24, 0.18, 0.06],
      [0.06, 0.26, -0.2],
      [-0.18, -0.14, 0.22],
      [0.22, -0.16, -0.18],
      [0.0, -0.24, 0.04],
      [-0.26, 0.02, -0.18],
      [0.28, 0.04, 0.18],
      [0.0, 0.3, 0.16],
    ];
    const e: [number, number][] = [
      [0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6], [0, 7], [0, 8], [0, 9],
      [1, 3], [2, 3], [1, 8], [2, 7], [4, 6], [5, 6], [4, 7], [1, 9], [2, 9],
    ];
    const verts = new Float32Array(e.length * 6);
    e.forEach(([a, b], idx) => {
      verts[idx * 6] = n[a][0];
      verts[idx * 6 + 1] = n[a][1];
      verts[idx * 6 + 2] = n[a][2];
      verts[idx * 6 + 3] = n[b][0];
      verts[idx * 6 + 4] = n[b][1];
      verts[idx * 6 + 5] = n[b][2];
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    return { nodes: n, edges: e, lineGeo: g };
  }, []);

  useEffect(() => () => lineGeo.dispose(), [lineGeo]);

  useEffect(() => {
    const inst = nodesInstRef.current;
    if (!inst) return;
    const purple = new THREE.Color('#C084FC');
    const cyan = new THREE.Color('#38BDF8');
    nodes.forEach((pos, idx) => {
      dummy.position.set(pos[0], pos[1], pos[2]);
      dummy.scale.setScalar(idx === 0 ? 1.9 : 1.0);
      dummy.updateMatrix();
      inst.setMatrixAt(idx, dummy.matrix);
      inst.setColorAt(idx, idx === 0 ? purple : cyan);
    });
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  }, [nodes, dummy]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const isExp = exploded || overdrive;
    explodeT.current = THREE.MathUtils.damp(explodeT.current, isExp ? 1 : 0, 5.0, dt);

    if (groupRef.current) {
      groupRef.current.scale.setScalar(1 + explodeT.current * 0.5);
      if (!reducedMotion) {
        groupRef.current.rotation.y += dt * (overdrive ? 1.15 : active ? 0.5 : 0.24);
        groupRef.current.position.y = 0.6 + Math.sin(t * 1.9) * 0.025 + explodeT.current * 0.18;
      }
    }

    const pInst = packetsInstRef.current;
    if (pInst && !reducedMotion) {
      const speed = overdrive ? 1.5 : 0.78;
      for (let i = 0; i < 8; i++) {
        const [a, b] = edges[i % edges.length];
        const pA = nodes[a];
        const pB = nodes[b];
        const phase = (t * speed + i * 0.19) % 1;
        dummy.position.set(
          THREE.MathUtils.lerp(pA[0], pB[0], phase),
          THREE.MathUtils.lerp(pA[1], pB[1], phase),
          THREE.MathUtils.lerp(pA[2], pB[2], phase)
        );
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        pInst.setMatrixAt(i, dummy.matrix);
      }
      pInst.instanceMatrix.needsUpdate = true;
    }
  });

  const basePos = PLINTH_POSITIONS[2];
  const isEn = locale === 'en';

  return (
    <group
      position={basePos}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        onSelect();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        onHoverChange({
          label: active
            ? isEn
              ? 'Expand Topology Cluster (E) · Custom Engine'
              : '展开拓扑星团视图 (E) · 自研引擎'
            : isEn
              ? 'Inspect Exhibit 03 · Topology Graph Engine'
              : '走近展台 03 · 自研拓扑可视化引擎',
          pos: [basePos[0], basePos[1] + 1.38, basePos[2]],
        });
      }}
      onPointerOut={() => onHoverChange(null)}
    >
      <PlinthHoloHalo color="#A78BFA" active={active || overdrive} />
      <group ref={groupRef} position={[0, 0.6, 0]}>
        <instancedMesh ref={nodesInstRef} args={[undefined, undefined, nodes.length]}>
          <octahedronGeometry args={[0.044, 0]} />
          <meshStandardMaterial emissive="#A855F7" emissiveIntensity={0.85} metalness={0.5} roughness={0.2} wireframe={wireframeMode} />
        </instancedMesh>
        <lineSegments geometry={lineGeo}>
          <lineBasicMaterial color={overdrive ? '#38BDF8' : '#C084FC'} transparent opacity={0.72} />
        </lineSegments>
        <instancedMesh ref={packetsInstRef} args={[undefined, undefined, 8]}>
          <sphereGeometry args={[0.022, 6, 6]} />
          <meshBasicMaterial color="#F59E0B" />
        </instancedMesh>
      </group>
    </group>
  );
}

function ModularMatrixSculpture({
  locale,
  active,
  exploded,
  overdrive,
  wireframeMode,
  reducedMotion,
  onSelect,
  onHoverChange,
}: ExhibitCommonProps) {
  const groupRef = useRef<THREE.Group>(null);
  const instRef = useRef<THREE.InstancedMesh>(null);
  const explodeT = useRef(0);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const coords = useMemo(() => {
    const arr: [number, number, number][] = [];
    for (let x = -1; x <= 1; x++) {
      for (let y = -1; y <= 1; y++) {
        for (let z = -1; z <= 1; z++) {
          arr.push([x, y, z]);
        }
      }
    }
    return arr;
  }, []);

  useEffect(() => {
    const inst = instRef.current;
    if (!inst) return;
    const emerald = new THREE.Color('#34D399');
    const sky = new THREE.Color('#38BDF8');
    const silver = new THREE.Color('#CBD5E1');
    coords.forEach(([gx, gy, gz], idx) => {
      const isCenter = gx === 0 && gy === 0 && gz === 0;
      const isAccent = (gx + gy + gz) % 3 === 0;
      inst.setColorAt(idx, isCenter ? emerald : isAccent ? sky : silver);
    });
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  }, [coords]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const isExp = exploded || overdrive;
    explodeT.current = THREE.MathUtils.damp(explodeT.current, isExp ? 1 : 0, 5.0, dt);

    if (groupRef.current && !reducedMotion) {
      groupRef.current.rotation.y += dt * (overdrive ? 1.1 : active ? 0.48 : 0.22);
      groupRef.current.position.y = 0.58 + Math.sin(t * 2.0) * 0.025 + explodeT.current * 0.2;
    }

    const inst = instRef.current;
    if (inst) {
      const spacing = 0.148 + explodeT.current * 0.135;
      for (let i = 0; i < coords.length; i++) {
        const [gx, gy, gz] = coords[i];
        const wave = reducedMotion ? 0 : Math.sin(t * 2.6 + gx + gy + gz) * 0.015;
        dummy.position.set(gx * spacing, gy * spacing + wave, gz * spacing);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
    }
  });

  const basePos = PLINTH_POSITIONS[3];
  const isEn = locale === 'en';

  return (
    <group
      position={basePos}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        onSelect();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        onHoverChange({
          label: active
            ? isEn
              ? 'Expand Full-Stack & Hardware Matrix (E)'
              : '展开全栈与软硬协同矩阵 (E)'
            : isEn
              ? 'Inspect Exhibit 04 · Rails ERP & C/WebSerial'
              : '走近展台 04 · 全栈 ERP 与 C 软硬协同',
          pos: [basePos[0], basePos[1] + 1.38, basePos[2]],
        });
      }}
      onPointerOut={() => onHoverChange(null)}
    >
      <PlinthHoloHalo color="#34D399" active={active || overdrive} />
      <group ref={groupRef} position={[0, 0.58, 0]}>
        <instancedMesh ref={instRef} args={[undefined, undefined, 27]}>
          <boxGeometry args={[0.105, 0.105, 0.105]} />
          <meshStandardMaterial
            metalness={0.78}
            roughness={0.2}
            emissive="#10B981"
            emissiveIntensity={overdrive ? 0.55 : 0.25}
            wireframe={wireframeMode}
          />
        </instancedMesh>
      </group>
    </group>
  );
}

interface GalleryExhibitsProps {
  locale: Locale;
  selectedProjectIndex: number;
  isProjectsFocused: boolean;
  exploded: boolean;
  overdrive: boolean;
  wireframeMode: boolean;
  reducedMotion: boolean;
  onFocusExhibit: (index: number) => void;
  onHoverChange: (hint: { label: string; pos: [number, number, number] } | null) => void;
}

export function GalleryExhibits({
  locale,
  selectedProjectIndex,
  isProjectsFocused,
  exploded,
  overdrive,
  wireframeMode,
  reducedMotion,
  onFocusExhibit,
  onHoverChange,
}: GalleryExhibitsProps) {
  return (
    <group>
      <SeoGrowthSculpture
        locale={locale}
        active={isProjectsFocused && selectedProjectIndex === 0}
        exploded={exploded && selectedProjectIndex === 0}
        overdrive={overdrive}
        wireframeMode={wireframeMode}
        reducedMotion={reducedMotion}
        onSelect={() => onFocusExhibit(0)}
        onHoverChange={onHoverChange}
      />
      <RenderingPavilionSculpture
        locale={locale}
        active={isProjectsFocused && selectedProjectIndex === 1}
        exploded={exploded && selectedProjectIndex === 1}
        overdrive={overdrive}
        wireframeMode={wireframeMode}
        reducedMotion={reducedMotion}
        onSelect={() => onFocusExhibit(1)}
        onHoverChange={onHoverChange}
      />
      <TopologyNetworkSculpture
        locale={locale}
        active={isProjectsFocused && selectedProjectIndex === 2}
        exploded={exploded && selectedProjectIndex === 2}
        overdrive={overdrive}
        wireframeMode={wireframeMode}
        reducedMotion={reducedMotion}
        onSelect={() => onFocusExhibit(2)}
        onHoverChange={onHoverChange}
      />
      <ModularMatrixSculpture
        locale={locale}
        active={isProjectsFocused && selectedProjectIndex === 3}
        exploded={exploded && selectedProjectIndex === 3}
        overdrive={overdrive}
        wireframeMode={wireframeMode}
        reducedMotion={reducedMotion}
        onSelect={() => onFocusExhibit(3)}
        onHoverChange={onHoverChange}
      />
    </group>
  );
}
