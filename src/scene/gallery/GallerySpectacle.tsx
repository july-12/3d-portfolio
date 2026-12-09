'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type { PortfolioConfig } from '../../config/portfolio.config';
import type { LightingMode } from '../../types';
import { PLINTH_POSITIONS } from './GalleryExhibits';

const SINGULARITY_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uOverdrive;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying float vNoise;

  void main() {
    float freq = mix(4.2, 7.2, uOverdrive);
    float amp = mix(0.042, 0.095, uOverdrive);
    float n = sin(position.x * freq + uTime * 2.4)
            * cos(position.y * freq - uTime * 1.9)
            * sin(position.z * freq + uTime * 2.1);
    float n2 = cos((position.x + position.y) * 8.0 - uTime * 3.0) * 0.32;
    vNoise = n + n2;

    vec3 displaced = position + normal * (vNoise * amp);
    vec4 mv = modelViewMatrix * vec4(displaced, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewPos = -mv.xyz;
    gl_Position = projectionMatrix * mv;
  }
`;

const SINGULARITY_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uOverdrive;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying float vNoise;

  void main() {
    vec3 viewDir = normalize(vViewPos);
    float fresnel = pow(1.0 - max(dot(normalize(vNormal), viewDir), 0.0), 2.0);

    vec3 obsidian = vec3(0.03, 0.06, 0.12);
    vec3 gold = vec3(1.0, 0.68, 0.16);
    vec3 cyan = vec3(0.22, 0.82, 1.0);
    vec3 magenta = vec3(0.76, 0.35, 1.0);

    vec3 activeTint = mix(gold, cyan, 0.5 + 0.5 * sin(uTime * 1.2 + vNoise * 3.0));
    vec3 overdriveTint = mix(cyan, magenta, 0.5 + 0.5 * cos(uTime * 2.6 + vNoise * 5.0));
    vec3 glowColor = mix(activeTint, overdriveTint, uOverdrive);

    float coreBands = smoothstep(0.15, 0.85, vNoise * 0.5 + 0.5);
    vec3 col = mix(obsidian, glowColor, clamp(fresnel * 1.3 + coreBands * 0.45, 0.0, 1.0));
    col += vec3(1.0, 0.96, 0.88) * pow(fresnel, 3.2) * mix(0.45, 0.95, uOverdrive);

    gl_FragColor = vec4(col, 1.0);
  }
`;

const AURA_VERT = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewPos = -mv.xyz;
    gl_Position = projectionMatrix * mv;
  }
`;

const AURA_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uIntensity;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    float ndv = abs(dot(normalize(vNormal), normalize(vViewPos)));
    float rim = pow(ndv, 2.2) * (1.0 - smoothstep(0.65, 1.0, ndv) * 0.4);
    gl_FragColor = vec4(uColor, rim * uIntensity);
  }
`;

const WATER_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const WATER_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uOverdrive;
  uniform vec3 uCoreColor;
  varying vec2 vUv;

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);

    float rippleSpeed = mix(2.2, 5.2, uOverdrive);
    float ripple = sin(r * 22.0 - uTime * rippleSpeed) * 0.5 + 0.5;
    ripple *= smoothstep(1.25, 0.05, r);

    float coreReflect = exp(-r * r * mix(4.2, 2.6, uOverdrive));
    float ringReflect = exp(-pow((r - 0.52) / 0.09, 2.0)) * 0.55;
    float edgeGlow = smoothstep(0.75, 1.0, max(abs(p.x), abs(p.y))) * 0.16;

    vec3 deepWater = vec3(0.02, 0.045, 0.075);
    vec3 highlight = mix(vec3(1.0, 0.72, 0.28), vec3(0.25, 0.85, 1.0), uOverdrive * 0.8 + ripple * 0.25);

    vec3 col = deepWater
             + uCoreColor * coreReflect * mix(0.95, 1.35, uOverdrive)
             + highlight * (ringReflect + ripple * 0.22 + edgeGlow);

    gl_FragColor = vec4(col, 0.96);
  }
`;

const SHOCKWAVE_VERT = /* glsl */ `
  varying vec2 vWorldXZ;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldXZ = wp.xz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SHOCKWAVE_FRAG = /* glsl */ `
  uniform float uProgress;
  uniform float uOverdrive;
  uniform float uTime;
  varying vec2 vWorldXZ;

  void main() {
    vec2 center = vec2(0.0, -0.45);
    float dist = length(vWorldXZ - center);

    float radius = uProgress * 10.5;
    float ring = exp(-pow((dist - radius) / 0.55, 2.0)) * (1.0 - smoothstep(0.72, 1.0, uProgress));

    vec2 gridUv = abs(fract(vWorldXZ - 0.5) - 0.5) / 0.032;
    float gridLine = 1.0 - min(min(gridUv.x, gridUv.y), 1.0);
    float radialFade = 1.0 - smoothstep(1.2, 7.4, dist);

    float ambientGrid = gridLine * radialFade * mix(0.08, 0.34, uOverdrive) * (0.8 + 0.2 * sin(uTime * 2.0 - dist * 1.4));
    float waveGrid = gridLine * ring * 1.4;

    vec3 cyan = vec3(0.22, 0.82, 1.0);
    vec3 gold = vec3(1.0, 0.68, 0.18);
    vec3 color = mix(gold, cyan, clamp(uOverdrive + ring * 0.6, 0.0, 1.0));

    float alpha = clamp(ring * 0.9 + waveGrid + ambientGrid, 0.0, 0.92);
    if (alpha < 0.01) discard;

    gl_FragColor = vec4(color, alpha);
  }
`;

const GODRAY_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const GODRAY_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  uniform float uTime;
  varying vec2 vUv;

  void main() {
    float horiz = pow(max(sin(vUv.x * 3.14159265), 0.0), 2.4);
    float vert = smoothstep(0.0, 0.28, vUv.y) * smoothstep(1.0, 0.12, vUv.y);
    float shimmer = 0.88 + 0.12 * sin(vUv.x * 12.0 + uTime * 0.7);
    gl_FragColor = vec4(uColor, horiz * vert * shimmer * uOpacity);
  }
`;

export function AtriumSingularityPortal({
  isEn,
  overdrive,
  wireframeMode,
  reducedMotion,
  onTriggerOverdrive,
  onHoverChange,
}: {
  isEn: boolean;
  overdrive: boolean;
  wireframeMode: boolean;
  reducedMotion: boolean;
  onTriggerOverdrive: () => void;
  onHoverChange: (hint: { label: string; pos: [number, number, number] } | null) => void;
}) {
  const coreRef = useRef<THREE.Mesh>(null);
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  const ring3Ref = useRef<THREE.Mesh>(null);
  const pillarMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const overdriveSmooth = useRef(0);

  const coreMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: SINGULARITY_VERT,
        fragmentShader: SINGULARITY_FRAG,
        uniforms: { uTime: { value: 0 }, uOverdrive: { value: 0 } },
      }),
    []
  );

  const auraMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: AURA_VERT,
        fragmentShader: AURA_FRAG,
        uniforms: {
          uColor: { value: new THREE.Color('#FFA938') },
          uIntensity: { value: 0.48 },
        },
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    []
  );

  useEffect(
    () => () => {
      coreMaterial.dispose();
      auraMaterial.dispose();
    },
    [coreMaterial, auraMaterial]
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    overdriveSmooth.current = THREE.MathUtils.damp(overdriveSmooth.current, overdrive ? 1 : 0, 3.8, dt);

    coreMaterial.uniforms.uTime.value = t;
    coreMaterial.uniforms.uOverdrive.value = overdriveSmooth.current;
    coreMaterial.wireframe = wireframeMode;

    auraMaterial.uniforms.uColor.value.lerp(
      overdrive ? new THREE.Color('#38BDF8') : new THREE.Color('#FFA938'),
      1 - Math.exp(-5 * dt)
    );
    auraMaterial.uniforms.uIntensity.value = 0.45 + overdriveSmooth.current * 0.42 + Math.sin(t * 2.5) * 0.06;

    const speedMult = 1 + overdriveSmooth.current * 2.6;
    if (coreRef.current && !reducedMotion) {
      coreRef.current.rotation.y += dt * 0.4 * speedMult;
      coreRef.current.scale.setScalar(1 + overdriveSmooth.current * 0.16 + Math.sin(t * 2.4) * 0.025);
    }
    if (ring1Ref.current && !reducedMotion) {
      ring1Ref.current.rotation.y += dt * 0.45 * speedMult;
      ring1Ref.current.rotation.x = Math.PI / 6 + Math.sin(t * 0.7) * 0.25;
    }
    if (ring2Ref.current && !reducedMotion) {
      ring2Ref.current.rotation.x -= dt * 0.58 * speedMult;
      ring2Ref.current.rotation.z += dt * 0.38 * speedMult;
    }
    if (ring3Ref.current && !reducedMotion) {
      ring3Ref.current.rotation.z -= dt * 0.72 * speedMult;
      ring3Ref.current.rotation.y -= dt * 0.28 * speedMult;
    }
    if (pillarMatRef.current) {
      pillarMatRef.current.opacity = 0.09 + overdriveSmooth.current * 0.16;
    }
  });

  return (
    <group position={[0, 0, -0.45]}>
      <mesh position={[0, 2.65, 0]}>
        <cylinderGeometry args={[0.14, 0.58, 5.2, 18, 1, true]} />
        <meshBasicMaterial
          ref={pillarMatRef}
          color={overdrive ? '#38BDF8' : '#F59E0B'}
          transparent
          opacity={0.09}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      <group
        position={[0, 1.78, 0]}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          onTriggerOverdrive();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          onHoverChange({
            label: overdrive
              ? isEn
                ? '⚡ Overdrive Active · Click or Press Space to Restore'
                : '⚡ 空间脉冲超频中 · 点击或按 Space 恢复'
              : isEn
                ? '⚡ Click Atrium Core to Trigger Full-Hall Overdrive (Space)'
                : '⚡ 点击中庭奇点核心触发全厅超频脉冲 (Space)',
            pos: [0, 3.05, -0.45],
          });
        }}
        onPointerOut={() => onHoverChange(null)}
      >
        <mesh ref={coreRef} material={coreMaterial}>
          <icosahedronGeometry args={[0.38, 3]} />
        </mesh>
        <mesh material={auraMaterial}>
          <sphereGeometry args={[0.72, 20, 20]} />
        </mesh>
        <mesh ref={ring1Ref}>
          <torusGeometry args={[1.05, 0.025, 10, 48]} />
          <meshStandardMaterial color="#F59E0B" emissive="#F59E0B" emissiveIntensity={overdrive ? 1.8 : 1.1} metalness={0.88} roughness={0.18} wireframe={wireframeMode} />
        </mesh>
        <mesh ref={ring2Ref}>
          <torusGeometry args={[0.78, 0.019, 10, 44]} />
          <meshStandardMaterial color="#38BDF8" emissive="#38BDF8" emissiveIntensity={overdrive ? 2.2 : 1.3} metalness={0.85} roughness={0.16} wireframe={wireframeMode} />
        </mesh>
        <mesh ref={ring3Ref}>
          <torusGeometry args={[0.56, 0.014, 8, 40]} />
          <meshStandardMaterial color="#E2E8F0" emissive={overdrive ? '#A78BFA' : '#F8FAFC'} emissiveIntensity={overdrive ? 1.9 : 0.9} metalness={0.92} roughness={0.12} wireframe={wireframeMode} />
        </mesh>
      </group>

      <pointLight
        position={[0, 1.78, 0]}
        intensity={overdrive ? 9.0 : 4.2}
        distance={11.0}
        decay={1.6}
        color={overdrive ? '#38BDF8' : '#F59E0B'}
      />
    </group>
  );
}

export function EnergyConduitBeams({
  config,
  overdrive,
  selectedProjectIndex,
}: {
  config: PortfolioConfig;
  overdrive: boolean;
  selectedProjectIndex: number;
}) {
  const pulseInstRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const curves = useMemo(() => {
    const corePt = new THREE.Vector3(0, 1.78, -0.45);
    return PLINTH_POSITIONS.map(([px, py, pz]) => {
      const start = new THREE.Vector3(px, py + 0.62, pz);
      const mid = start.clone().lerp(corePt, 0.5);
      mid.y += 0.92;
      return new THREE.QuadraticBezierCurve3(start, mid, corePt);
    });
  }, []);

  const tubeGeos = useMemo(() => curves.map((c) => new THREE.TubeGeometry(c, 18, 0.012, 6, false)), [curves]);
  useEffect(() => () => tubeGeos.forEach((g) => g.dispose()), [tubeGeos]);

  useFrame(({ clock }) => {
    const inst = pulseInstRef.current;
    if (!inst) return;
    const t = clock.elapsedTime;
    const speed = overdrive ? 0.95 : 0.36;
    for (let i = 0; i < 8; i++) {
      const curve = curves[i % 4];
      const u = (t * speed + i * 0.25) % 1;
      const pt = curve.getPoint(u);
      dummy.position.copy(pt);
      const s = overdrive ? 1.45 : i % 4 === selectedProjectIndex ? 1.15 : 0.65;
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      {tubeGeos.map((geo, idx) => {
        const proj = config.projects[idx];
        const isActive = overdrive || idx === selectedProjectIndex;
        return (
          <mesh key={idx} geometry={geo}>
            <meshBasicMaterial
              color={proj?.accentColor ?? '#38BDF8'}
              transparent
              opacity={overdrive ? 0.72 : isActive ? 0.36 : 0.13}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        );
      })}
      <instancedMesh ref={pulseInstRef} args={[undefined, undefined, 8]}>
        <sphereGeometry args={[0.048, 8, 8]} />
        <meshBasicMaterial color={overdrive ? '#38BDF8' : '#F59E0B'} />
      </instancedMesh>
    </group>
  );
}

export function FloorShockwaveOverlay({ overdrive, pulseNonce }: { overdrive: boolean; pulseNonce: number }) {
  const progressRef = useRef(1);
  const overdriveSmooth = useRef(0);

  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: SHOCKWAVE_VERT,
        fragmentShader: SHOCKWAVE_FRAG,
        uniforms: { uProgress: { value: 1 }, uOverdrive: { value: 0 }, uTime: { value: 0 } },
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    []
  );

  useEffect(() => () => mat.dispose(), [mat]);
  useEffect(() => {
    if (pulseNonce > 0) progressRef.current = 0;
  }, [pulseNonce]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    if (progressRef.current < 1) {
      progressRef.current = Math.min(1, progressRef.current + dt * 0.72);
    }
    overdriveSmooth.current = THREE.MathUtils.damp(overdriveSmooth.current, overdrive ? 1 : 0, 3.2, dt);
    mat.uniforms.uProgress.value = progressRef.current;
    mat.uniforms.uOverdrive.value = overdriveSmooth.current;
    mat.uniforms.uTime.value = state.clock.elapsedTime;
  });

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.018, 0]} material={mat}>
      <planeGeometry args={[14.5, 14.5]} />
    </mesh>
  );
}

export function VolumetricSkylightBeams({ lightingMode, overdrive }: { lightingMode: LightingMode; overdrive: boolean }) {
  const pointsRef = useRef<THREE.Points>(null);

  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: GODRAY_VERT,
        fragmentShader: GODRAY_FRAG,
        uniforms: {
          uColor: { value: new THREE.Color('#FFB86B') },
          uOpacity: { value: 0.14 },
          uTime: { value: 0 },
        },
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    []
  );

  const dustGeo = useMemo(() => {
    const count = 90;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 10.5;
      pos[i * 3 + 1] = 0.4 + Math.random() * 4.2;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 10.5;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return g;
  }, []);

  useEffect(
    () => () => {
      mat.dispose();
      dustGeo.dispose();
    },
    [mat, dustGeo]
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    mat.uniforms.uTime.value = state.clock.elapsedTime;
    const targetColor = overdrive
      ? new THREE.Color('#38BDF8')
      : lightingMode === 'sunset'
        ? new THREE.Color('#FFA24C')
        : lightingMode === 'day'
          ? new THREE.Color('#FFF2DF')
          : new THREE.Color('#4FA8FF');
    mat.uniforms.uColor.value.lerp(targetColor, 1 - Math.exp(-4 * dt));
    const targetOpacity = overdrive ? 0.19 : lightingMode === 'sunset' ? 0.16 : lightingMode === 'day' ? 0.11 : 0.095;
    mat.uniforms.uOpacity.value = THREE.MathUtils.damp(mat.uniforms.uOpacity.value, targetOpacity, 4, dt);

    if (pointsRef.current) {
      pointsRef.current.rotation.y += dt * (overdrive ? 0.14 : 0.035);
    }
  });

  return (
    <group>
      {[-3.2, -0.4, 2.4].map((bz, idx) => (
        <mesh key={idx} position={[0.4, 2.7, bz]} rotation={[0.16, 0, -0.26]} material={mat}>
          <planeGeometry args={[8.2, 5.6]} />
        </mesh>
      ))}
      <points ref={pointsRef} geometry={dustGeo}>
        <pointsMaterial
          color={overdrive ? '#38BDF8' : '#FCD34D'}
          size={overdrive ? 0.065 : 0.045}
          transparent
          opacity={0.72}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </points>
    </group>
  );
}

export function GalleryMirrorWater({ overdrive }: { overdrive: boolean }) {
  const overdriveSmooth = useRef(0);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: WATER_VERT,
        fragmentShader: WATER_FRAG,
        uniforms: {
          uTime: { value: 0 },
          uOverdrive: { value: 0 },
          uCoreColor: { value: new THREE.Color('#F59E0B') },
        },
        transparent: true,
      }),
    []
  );

  useEffect(() => () => mat.dispose(), [mat]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    overdriveSmooth.current = THREE.MathUtils.damp(overdriveSmooth.current, overdrive ? 1 : 0, 3.8, dt);
    mat.uniforms.uTime.value = state.clock.elapsedTime;
    mat.uniforms.uOverdrive.value = overdriveSmooth.current;
    mat.uniforms.uCoreColor.value.lerp(
      overdrive ? new THREE.Color('#38BDF8') : new THREE.Color('#F59E0B'),
      1 - Math.exp(-5 * dt)
    );
  });

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.062, -0.45]} material={mat}>
      <planeGeometry args={[2.58, 2.58]} />
    </mesh>
  );
}

export function FloorClickRipple({ ripple }: { ripple: { xz: [number, number]; nonce: number } | null }) {
  const ringRef = useRef<THREE.Mesh>(null);
  const ageRef = useRef(1);

  useEffect(() => {
    if (ripple) ageRef.current = 0;
  }, [ripple]);

  useFrame((_, delta) => {
    if (!ringRef.current || !ripple) return;
    ageRef.current = Math.min(1, ageRef.current + Math.min(delta, 0.05) * 1.4);
    ringRef.current.scale.setScalar(0.25 + ageRef.current * 2.2);
    const mat = ringRef.current.material as THREE.MeshBasicMaterial;
    mat.opacity = (1 - ageRef.current) * 0.9;
  });

  if (!ripple) return null;

  return (
    <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[ripple.xz[0], 0.022, ripple.xz[1]]}>
      <ringGeometry args={[0.24, 0.3, 28]} />
      <meshBasicMaterial color="#38BDF8" transparent opacity={0.8} side={THREE.DoubleSide} />
    </mesh>
  );
}
