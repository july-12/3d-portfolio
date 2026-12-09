'use client';

import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Canvas } from '@react-three/fiber';
import { Center, Environment, Lightformer, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import {
  AlertTriangle,
  ArrowUpRight,
  Box,
  CheckCircle2,
  FileUp,
  Layers,
  Sparkles,
  X,
} from 'lucide-react';
import type { Locale } from '../../types';
import { withBasePath } from '../../utils/assetPath';

interface GlbAuditReport {
  fileName: string;
  fileSizeKb: number;
  meshes: number;
  estimatedDrawCalls: number;
  triangles: number;
  vertices: number;
  materials: number;
  textures: number;
  dimensions: [number, number, number];
  score: number;
  recommendations: string[];
}

const PRESET_MODELS: { labelEn: string; labelZh: string; url: string; sizeKb: number }[] = [
  { labelEn: 'ESP32-S3 IMU DevKit', labelZh: 'ESP32-S3 传感器板', url: withBasePath('/models/esp32-devkit.glb'), sizeKb: 41.1 },
  { labelEn: 'Architect Brass Lamp', labelZh: '建筑师黄铜台灯', url: withBasePath('/models/architect-lamp.glb'), sizeKb: 46.0 },
  { labelEn: '3D Desk Workstation', labelZh: '极客双屏工作站', url: withBasePath('/models/desk-workstation.glb'), sizeKb: 327.0 },
];

function LoadedScenePreview({
  scene,
  shadingMode,
}: {
  scene: THREE.Group;
  shadingMode: 'pbr' | 'wireframe' | 'normals';
}) {
  const displayScene = useMemo(() => {
    const clone = scene.clone(true);
    const normalMat = new THREE.MeshNormalMaterial({ wireframe: false });
    clone.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        if (shadingMode === 'normals') {
          mesh.material = normalMat;
        } else {
          const orig = Array.isArray(mesh.material)
            ? mesh.material.map((m) => m.clone())
            : mesh.material.clone();
          const arr = Array.isArray(orig) ? orig : [orig];
          arr.forEach((m) => {
            if ('wireframe' in m) {
              (m as THREE.MeshStandardMaterial).wireframe = shadingMode === 'wireframe';
            }
          });
          mesh.material = Array.isArray(orig) ? arr : arr[0];
        }
      }
    });
    return clone;
  }, [scene, shadingMode]);

  return (
    <Center>
      <primitive object={displayScene} />
    </Center>
  );
}

interface GlbInspectorToolProps {
  locale: Locale;
  mode: 'modal' | 'standalone';
  onClose?: () => void;
}

export function GlbInspectorTool({ locale, mode, onClose }: GlbInspectorToolProps) {
  const isEn = locale === 'en';
  const [loadedScene, setLoadedScene] = useState<THREE.Group | null>(null);
  const [report, setReport] = useState<GlbAuditReport | null>(null);
  const [shadingMode, setShadingMode] = useState<'pbr' | 'wireframe' | 'normals'>('pbr');
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const inspectGltfUrl = useCallback(
    (url: string, fileName: string, sizeKbHint: number, revokeAfter = false) => {
      setLoading(true);
      setErrorMsg(null);

      const draco = new DRACOLoader();
      draco.setDecoderPath(withBasePath('/draco/'));
      const loader = new GLTFLoader();
      loader.setDRACOLoader(draco);

      loader.load(
        url,
        (gltf) => {
          if (revokeAfter) URL.revokeObjectURL(url);
          draco.dispose();

          let meshes = 0;
          let triangles = 0;
          let vertices = 0;
          const matSet = new Set<string>();
          const texSet = new Set<string>();

          gltf.scene.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
              const mesh = obj as THREE.Mesh;
              meshes += 1;
              const geo = mesh.geometry;
              const pos = geo.attributes.position;
              if (pos) vertices += pos.count;
              if (geo.index) triangles += Math.round(geo.index.count / 3);
              else if (pos) triangles += Math.round(pos.count / 3);

              const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
              mats.forEach((m) => {
                if (!m) return;
                matSet.add(m.uuid);
                const std = m as THREE.MeshStandardMaterial;
                [std.map, std.normalMap, std.roughnessMap, std.metalnessMap, std.aoMap, std.emissiveMap].forEach(
                  (tex) => {
                    if (tex) texSet.add(tex.uuid);
                  }
                );
              });
            }
          });

          const bbox = new THREE.Box3().setFromObject(gltf.scene);
          const size = new THREE.Vector3();
          bbox.getSize(size);

          // Engineering performance score heuristics
          let score = 100;
          const recs: string[] = [];

          if (meshes > 45) {
            score -= Math.min(35, Math.round((meshes - 45) * 0.6));
            recs.push(
              isEn
                ? `High draw-call count (${meshes} meshes). Merge static meshes sharing materials or use InstancedMesh to cut draw calls by ~40%.`
                : `网格节点偏多（${meshes} 个 Draw Call），建议按材质合并静态几何体或改用 InstancedMesh（可降低约 40% Draw Call）。`
            );
          } else {
            recs.push(
              isEn
                ? `Low draw-call footprint (${meshes} calls) — ready for 60 FPS mobile & desktop WebGL.`
                : `Draw Call 控制极佳（仅 ${meshes} 次），非常适合移动端与桌面端 60 FPS 渲染。`
            );
          }

          if (triangles > 150000) {
            score -= 25;
            recs.push(
              isEn
                ? `Heavy triangle budget (${triangles.toLocaleString()} tris). Consider multi-tier LOD or meshopt simplification.`
                : `三角面超过 15 万（${triangles.toLocaleString()} 面），建议引入分级 LOD 或减面策略。`
            );
          }

          if (sizeKbHint > 2048) {
            score -= 15;
            recs.push(
              isEn
                ? 'Payload > 2 MB. Enable Draco geometry compression & KTX2/WebP textures for faster LCP.'
                : '包体超过 2 MB，建议开启 Draco 几何压缩与 KTX2/WebP 贴图以提升首屏加载。'
            );
          } else {
            recs.push(
              isEn
                ? `Compact payload (${sizeKbHint.toFixed(1)} KB) — zero network bottleneck.`
                : `紧凑的资产体积（${sizeKbHint.toFixed(1)} KB），首屏流式加载无压力。`
            );
          }

          setLoadedScene(gltf.scene);
          setReport({
            fileName,
            fileSizeKb: sizeKbHint,
            meshes,
            estimatedDrawCalls: meshes,
            triangles,
            vertices,
            materials: matSet.size,
            textures: texSet.size,
            dimensions: [
              Number(size.x.toFixed(2)),
              Number(size.y.toFixed(2)),
              Number(size.z.toFixed(2)),
            ],
            score: Math.max(25, score),
            recommendations: recs,
          });
          setLoading(false);
        },
        undefined,
        (err) => {
          if (revokeAfter) URL.revokeObjectURL(url);
          draco.dispose();
          setLoading(false);
          setErrorMsg(err instanceof Error ? err.message : 'Failed to parse GLB/glTF file.');
        }
      );
    },
    [isEn]
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const first = PRESET_MODELS[0];
    inspectGltfUrl(first.url, 'esp32-devkit.glb', first.sizeKb, false);
  }, [inspectGltfUrl]);

  const handleFile = (file: File) => {
    if (!file.name.toLowerCase().endsWith('.glb') && !file.name.toLowerCase().endsWith('.gltf')) {
      setErrorMsg(isEn ? 'Please select a .glb or .gltf 3D model file.' : '请拖入或选择 .glb / .gltf 格式的 3D 模型文件。');
      return;
    }
    const blobUrl = URL.createObjectURL(file);
    inspectGltfUrl(blobUrl, file.name, file.size / 1024, true);
  };

  const containerClass =
    mode === 'modal'
      ? 'pointer-events-auto fixed inset-x-4 bottom-16 top-20 z-40 mx-auto flex max-w-4xl flex-col overflow-hidden rounded-3xl studio-glass-dark text-slate-100 sm:inset-x-8 sm:top-20 sm:bottom-20'
      : 'mx-auto flex w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#0D121B] text-slate-100 shadow-2xl';

  return (
    <div
      className={containerClass}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        const f = e.dataTransfer.files?.[0];
        if (f) handleFile(f);
      }}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-slate-950/50 px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-sky-400/15 text-sky-400 ring-1 ring-sky-400/30">
            <Layers className="h-4 w-4" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display text-sm font-bold sm:text-base">
                {isEn
                  ? '3D GLB Draw-Call, Mesh & PBR Performance Profiler'
                  : '3D GLB Draw-Call 与渲染性能在线体检器'}
              </h2>
              <span className="rounded-full bg-sky-400/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-sky-300">
                100% CLIENT-SIDE
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              {isEn
                ? 'Drag & drop any local .glb file — zero server upload, instant WebGL draw-call & triangle audit'
                : '拖入任意本地 .glb 模型即刻体检 — 零服务器上传，秒级诊断 Draw Call 与三角面预算'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {mode === 'modal' && (
            <Link
              href={`/${locale}/tools/glb-inspector`}
              className="hidden items-center gap-1 rounded-full border border-white/10 bg-white/5 px-3 py-1 font-mono text-[11px] text-sky-300 transition hover:bg-white/10 sm:inline-flex"
            >
              <span>{isEn ? 'Standalone Tool URL' : '独立工具页'}</span>
              <ArrowUpRight className="h-3 w-3" />
            </Link>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close GLB inspector"
              className="rounded-full border border-white/10 bg-white/5 p-1.5 text-slate-300 transition hover:bg-white/15 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Presets & Upload Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-5 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 font-mono text-[10px] text-slate-400">{isEn ? 'PRESETS:' : '内置模型:'}</span>
          {PRESET_MODELS.map((preset) => {
            const fileSlug = preset.url.split('/').pop() ?? '';
            const active = report?.fileName === fileSlug;
            return (
              <button
                key={preset.url}
                type="button"
                onClick={() => inspectGltfUrl(preset.url, fileSlug, preset.sizeKb, false)}
                className={`rounded-full px-3 py-1 font-mono text-[11px] transition ${
                  active ? 'bg-sky-400 font-semibold text-slate-950' : 'bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {isEn ? preset.labelEn : preset.labelZh}
              </button>
            );
          })}
        </div>

        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-amber-400 px-3.5 py-1 font-mono text-[11px] font-semibold text-slate-950 transition hover:bg-amber-300">
          <FileUp className="h-3.5 w-3.5" />
          <span>{isEn ? 'Inspect Local .GLB' : '上传本地 .GLB 体检'}</span>
          <input
            type="file"
            accept=".glb,.gltf"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFile(f);
            }}
          />
        </label>
      </div>

      {/* Main Split Content */}
      <div className="grid flex-1 gap-4 overflow-y-auto p-5 lg:grid-cols-12">
        {/* Left 3D Sandbox Viewport */}
        <div
          className={`relative min-h-[260px] overflow-hidden rounded-2xl border bg-[#070B12] lg:col-span-7 ${
            isDragging ? 'border-amber-400 ring-2 ring-amber-400/40' : 'border-white/10'
          }`}
        >
          {loadedScene && !loading ? (
            <Canvas camera={{ fov: 38, position: [0.6, 0.45, 0.9], near: 0.01, far: 100 }}>
              <ambientLight intensity={0.65} />
              <directionalLight position={[3, 4, 3]} intensity={1.8} />
              <Environment resolution={128} frames={1}>
                <Lightformer form="rect" intensity={2} position={[0, 3, 2]} scale={[4, 2, 1]} />
                <Lightformer form="rect" intensity={1.4} color="#F59E0B" position={[-3, 1, 0]} scale={[2, 2, 1]} />
              </Environment>
              <OrbitControls makeDefault enableDamping dampingFactor={0.08} />
              <Suspense fallback={null}>
                <LoadedScenePreview scene={loadedScene} shadingMode={shadingMode} />
              </Suspense>
            </Canvas>
          ) : (
            <div className="flex h-full items-center justify-center font-mono text-xs text-slate-400">
              {isEn ? 'Parsing Draco / glTF buffers…' : '正在解析 Draco / glTF 几何缓冲…'}
            </div>
          )}

          {/* Shading switcher */}
          <div className="absolute bottom-3 left-3 flex items-center gap-1 rounded-full border border-white/10 bg-slate-950/85 p-1 font-mono text-[10px] backdrop-blur-md">
            {(
              [
                { id: 'pbr', label: 'PBR' },
                { id: 'wireframe', label: 'WIREFRAME' },
                { id: 'normals', label: 'NORMALS' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setShadingMode(m.id)}
                className={`rounded-full px-2.5 py-0.5 transition ${
                  shadingMode === m.id ? 'bg-sky-400 font-semibold text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {report && (
            <div className="pointer-events-none absolute right-3 top-3 rounded-full border border-white/10 bg-slate-950/80 px-2.5 py-1 font-mono text-[10px] text-slate-300">
              {report.fileName} · {report.dimensions.join(' × ')} m
            </div>
          )}
        </div>

        {/* Right Engineering Telemetry & Audit Card */}
        <div className="flex flex-col justify-between space-y-4 lg:col-span-5">
          {errorMsg && (
            <div className="rounded-xl border border-rose-400/30 bg-rose-500/10 p-3 text-xs text-rose-200">
              {errorMsg}
            </div>
          )}

          {report && (
            <>
              <div className="space-y-3">
                {/* Score Banner */}
                <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.03] p-3.5">
                  <div>
                    <div className="font-mono text-[10px] text-slate-400">
                      {isEn ? 'WEBGL PERFORMANCE SCORE' : 'WebGL 渲染健康度评分'}
                    </div>
                    <div className="mt-0.5 font-display text-2xl font-bold text-emerald-400">
                      {report.score} <span className="text-xs font-normal text-slate-400">/ 100</span>
                    </div>
                  </div>
                  <Sparkles className="h-6 w-6 text-amber-400" />
                </div>

                {/* Metrics Grid */}
                <div className="grid grid-cols-2 gap-2 font-mono">
                  <div className="rounded-xl border border-white/10 bg-slate-950/60 p-2.5">
                    <div className="text-[10px] text-slate-400">EST. DRAW CALLS</div>
                    <div className="mt-0.5 text-base font-bold text-sky-400">{report.estimatedDrawCalls}</div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-slate-950/60 p-2.5">
                    <div className="text-[10px] text-slate-400">TRIANGLES</div>
                    <div className="mt-0.5 text-base font-bold text-amber-400">
                      {report.triangles.toLocaleString()}
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-slate-950/60 p-2.5">
                    <div className="text-[10px] text-slate-400">VERTICES</div>
                    <div className="mt-0.5 text-base font-bold text-slate-100">
                      {report.vertices.toLocaleString()}
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-slate-950/60 p-2.5">
                    <div className="text-[10px] text-slate-400">MATERIALS / PAYLOAD</div>
                    <div className="mt-0.5 text-base font-bold text-emerald-300">
                      {report.materials} · {report.fileSizeKb.toFixed(0)} KB
                    </div>
                  </div>
                </div>

                {/* Automated Engineering Audit */}
                <div className="space-y-2 rounded-2xl border border-white/10 bg-white/[0.03] p-3.5">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-sky-400">
                    <Box className="h-3.5 w-3.5" />
                    <span>{isEn ? 'Pipeline Audit Diagnostics' : '渲染管线自动诊断建议'}</span>
                  </div>
                  <ul className="space-y-2 text-xs leading-relaxed text-slate-300">
                    {report.recommendations.map((rec, i) => (
                      <li key={i} className="flex items-start gap-2">
                        {report.score >= 85 ? (
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                        ) : (
                          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                        )}
                        <span>{rec}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="rounded-xl border border-sky-400/20 bg-sky-400/5 p-3 text-[11px] text-slate-300">
                {isEn ? (
                  <>
                    Need a custom 60 FPS Three.js configurator or draw-call overhaul?{' '}
                    <a href="mailto:seventanyb@gmail.com" className="font-semibold text-sky-300 underline">
                      Request an architecture audit →
                    </a>
                  </>
                ) : (
                  <>
                    需要定制 60 FPS Three.js 产品选配器或大规模 3D 场景性能优化？{' '}
                    <a href="mailto:seventanyb@gmail.com" className="font-semibold text-sky-300 underline">
                      邮件联系架构诊断 →
                    </a>
                  </>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
