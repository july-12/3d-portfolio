'use client';

import { useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type { Locale, ShaderPresetId } from '../types';

export interface ShaderPresetMeta {
  name: string;
  tag: string;
  color: string;
  description: string;
}

const SHADER_META_BY_LOCALE: Record<Locale, Record<ShaderPresetId, ShaderPresetMeta>> = {
  en: {
    hologram: {
      name: 'Fresnel Hologram',
      tag: 'GLSL FRAGMENT',
      color: '#38BDF8',
      description: 'Custom GLSL Fresnel rim emission + 3D vertex wave + scanlines',
    },
    topology: {
      name: 'Topology Displacement',
      tag: 'GLSL VERTEX',
      color: '#34D399',
      description: 'Real-time vertex displacement & contour pulses echoing large-scale graph engines',
    },
    liquid: {
      name: 'Iridescent Liquid Metal',
      tag: 'PBR IRIDESCENT',
      color: '#A78BFA',
      description: 'Clearcoat physical metal + thin-film iridescence & orbital gimbal',
    },
    gold: {
      name: 'Brushed Architect Gold',
      tag: 'PBR ARCHITECT',
      color: '#F59E0B',
      description: 'Anisotropic-inspired PBR metallic roughness + geodesic wireframe cage',
    },
  },
  zh: {
    hologram: {
      name: 'Fresnel 全息着色器',
      tag: 'GLSL FRAGMENT',
      color: '#38BDF8',
      description: '自定义 GLSL 菲涅尔边缘发光 + 3D 波动位移 + 扫描线',
    },
    topology: {
      name: '拓扑波形位移场',
      tag: 'GLSL VERTEX',
      color: '#34D399',
      description: '实时顶点位移网格与等高脉冲，呼应自研大规模拓扑引擎',
    },
    liquid: {
      name: '虹彩液态金属',
      tag: 'PBR IRIDESCENT',
      color: '#A78BFA',
      description: '高光泽物理金属清漆材质 + 薄膜干涉折射与轨道环',
    },
    gold: {
      name: '建筑拉丝暖金',
      tag: 'PBR ARCHITECT',
      color: '#F59E0B',
      description: 'PBR 物理金属粗糙度展示 + 测地线笼架实时光照预览',
    },
  },
};

export function getShaderPresetMeta(locale: Locale, preset: ShaderPresetId): ShaderPresetMeta {
  return SHADER_META_BY_LOCALE[locale][preset];
}

const HOLOGRAM_VERTEX = /* glsl */ `
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;

  void main() {
    vLocalPos = position;
    float wave = sin(position.y * 18.0 + uTime * 3.0) * 0.0032
               + cos(position.x * 16.0 - uTime * 2.2) * 0.0024;
    vec3 displaced = position + normal * wave;
    vec4 mvPos = modelViewMatrix * vec4(displaced, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewPos = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const HOLOGRAM_FRAGMENT = /* glsl */ `
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;

  void main() {
    vec3 viewDir = normalize(vViewPos);
    float fresnel = pow(1.0 - max(dot(normalize(vNormal), viewDir), 0.0), 2.4);
    float scan = 0.5 + 0.5 * sin(vLocalPos.y * 130.0 - uTime * 5.2);
    float band = smoothstep(0.35, 0.95, scan);

    vec3 core = vec3(0.05, 0.16, 0.28);
    vec3 cyan = vec3(0.22, 0.78, 0.99);
    vec3 amber = vec3(0.98, 0.65, 0.12);
    vec3 rimColor = mix(cyan, amber, 0.5 + 0.5 * sin(uTime * 1.4 + vLocalPos.x * 12.0));

    vec3 color = mix(core, rimColor, clamp(fresnel * 1.35 + band * 0.25, 0.0, 1.0));
    gl_FragColor = vec4(color, 0.94);
  }
`;

const TOPOLOGY_VERTEX = /* glsl */ `
  uniform float uTime;
  varying float vElevation;
  varying vec3 vLocalPos;

  void main() {
    vLocalPos = position;
    float elev = sin(position.x * 24.0 + uTime * 2.4) * cos(position.z * 24.0 - uTime * 1.8) * 0.0055
               + sin(position.y * 30.0 + uTime * 3.1) * 0.0025;
    vElevation = elev;
    vec3 displaced = position + normal * elev;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
  }
`;

const TOPOLOGY_FRAGMENT = /* glsl */ `
  uniform float uTime;
  varying float vElevation;
  varying vec3 vLocalPos;

  void main() {
    float contour = abs(fract(vLocalPos.y * 28.0 + uTime * 0.4) - 0.5);
    float line = 1.0 - smoothstep(0.02, 0.09, contour);
    vec3 lowCol = vec3(0.04, 0.12, 0.14);
    vec3 highCol = vec3(0.18, 0.88, 0.62);
    vec3 accent = vec3(0.22, 0.78, 0.99);
    float t = smoothstep(-0.006, 0.006, vElevation);
    vec3 col = mix(lowCol, highCol, t * 0.78) + accent * line * 0.65;
    gl_FragColor = vec4(col, 1.0);
  }
`;

interface ShaderOrbProps {
  locale: Locale;
  preset: ShaderPresetId;
  wireframeMode: boolean;
  reducedMotion: boolean;
  onCyclePreset: () => void;
  onHoverChange: (hint: { label: string; pos: [number, number, number] } | null) => void;
}

export function ShaderOrb({
  locale,
  preset,
  wireframeMode,
  reducedMotion,
  onCyclePreset,
  onHoverChange,
}: ShaderOrbProps) {
  const groupRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  const hologramMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: HOLOGRAM_VERTEX,
        fragmentShader: HOLOGRAM_FRAGMENT,
        uniforms: { uTime: { value: 0 } },
        transparent: true,
      }),
    []
  );

  const topologyMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: TOPOLOGY_VERTEX,
        fragmentShader: TOPOLOGY_FRAGMENT,
        uniforms: { uTime: { value: 0 } },
      }),
    []
  );

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    hologramMat.uniforms.uTime.value = t;
    topologyMat.uniforms.uTime.value = t;
    hologramMat.wireframe = wireframeMode;
    topologyMat.wireframe = wireframeMode || preset === 'topology';

    if (groupRef.current && !reducedMotion) {
      groupRef.current.position.y = 0.096 + Math.sin(t * 2.2) * 0.008;
      groupRef.current.rotation.y += Math.min(delta, 0.05) * 0.55;
    }
    if (ringRef.current && !reducedMotion) {
      ringRef.current.rotation.z = t * 0.8;
      ringRef.current.rotation.x = Math.PI / 3 + Math.sin(t * 1.1) * 0.18;
    }
  });

  const meta = getShaderPresetMeta(locale, preset);

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onCyclePreset();
  };

  return (
    <group position={[-0.52, 0, 0.30]}>
      <group
        ref={groupRef}
        position={[0, 0.096, 0]}
        onClick={handleClick}
        onPointerOver={(e) => {
          e.stopPropagation();
          onHoverChange({
            label:
              locale === 'en'
                ? `Cycle GLSL Shader · ${meta.name} (M)`
                : `点击切换 GLSL 材质 · ${meta.name} (M)`,
            pos: [-0.52, 0.19, 0.30],
          });
        }}
        onPointerOut={() => onHoverChange(null)}
      >
        {preset === 'hologram' && (
          <mesh material={hologramMat}>
            <icosahedronGeometry args={[0.044, 5]} />
          </mesh>
        )}

        {preset === 'topology' && (
          <mesh material={topologyMat}>
            <icosahedronGeometry args={[0.044, 4]} />
          </mesh>
        )}

        {preset === 'liquid' && (
          <mesh>
            <torusKnotGeometry args={[0.028, 0.011, 110, 20]} />
            <meshPhysicalMaterial
              color="#C4B5FD"
              metalness={0.96}
              roughness={0.08}
              clearcoat={1}
              clearcoatRoughness={0.06}
              iridescence={1}
              iridescenceIOR={1.45}
              wireframe={wireframeMode}
            />
          </mesh>
        )}

        {preset === 'gold' && (
          <group>
            <mesh>
              <sphereGeometry args={[0.04, 40, 40]} />
              <meshStandardMaterial
                color="#F5B841"
                metalness={0.92}
                roughness={0.22}
                wireframe={wireframeMode}
              />
            </mesh>
            <mesh>
              <icosahedronGeometry args={[0.048, 1]} />
              <meshBasicMaterial color="#F59E0B" wireframe transparent opacity={0.42} />
            </mesh>
          </group>
        )}

        <mesh ref={ringRef} rotation={[Math.PI / 3, 0, 0]}>
          <torusGeometry args={[0.056, 0.0018, 12, 48]} />
          <meshStandardMaterial
            color={meta.color}
            emissive={meta.color}
            emissiveIntensity={0.8}
            metalness={0.8}
            roughness={0.2}
          />
        </mesh>
      </group>
    </group>
  );
}
