'use client';

import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import {
  Activity,
  ArrowUpRight,
  Check,
  Code2,
  Copy,
  Cpu,
  Play,
  Sliders,
  Usb,
  X,
} from 'lucide-react';
import type { ImuTelemetry, Locale } from '../../types';
import { withBasePath } from '../../utils/assetPath';

const FIRMWARE_C_SNIPPET = `// esp32_webserial_imu.h — Minimal 115200-baud UART -> WebSerial 3D Bridge
// Compatible with ESP-IDF / Arduino / STM32 HAL (JSON or CSV line framing)
#include <stdio.h>
#include <stdint.h>

typedef struct {
    float pitch_deg;
    float roll_deg;
    float yaw_deg;
} imu_attitude_t;

static inline void webserial_send_imu_frame(const imu_attitude_t *att) {
    // Emit newline-delimited JSON consumed directly by navigator.serial at 60Hz
    printf("{\\"pitch\\":%.2f,\\"roll\\":%.2f,\\"yaw\\":%.2f}\\n",
           att->pitch_deg, att->roll_deg, att->yaw_deg);
}`;

interface WebSerialPort {
  open: (options: { baudRate: number }) => Promise<void>;
  close: () => Promise<void>;
  readable?: ReadableStream<Uint8Array>;
}

function StandaloneEsp32Preview({ imu }: { imu: ImuTelemetry }) {
  const gltf = useGLTF(withBasePath('/models/esp32-devkit.glb'), withBasePath('/draco/'));
  const cloned = useRef<THREE.Group | null>(null);
  const pivotRef = useRef<THREE.Object3D | null>(null);

  if (!cloned.current) {
    cloned.current = gltf.scene.clone(true);
    // Re-center around the dock position (-0.23, 0, 0.30)
    cloned.current.position.set(0.23, -0.02, -0.3);
    pivotRef.current = cloned.current.getObjectByName('DevBoard_Pivot') ?? null;
  }

  useFrame((_, delta) => {
    if (!pivotRef.current) return;
    const dt = Math.min(delta, 0.05);
    pivotRef.current.rotation.x = THREE.MathUtils.damp(
      pivotRef.current.rotation.x,
      THREE.MathUtils.degToRad(imu.pitch + 8),
      12,
      dt
    );
    pivotRef.current.rotation.z = THREE.MathUtils.damp(
      pivotRef.current.rotation.z,
      THREE.MathUtils.degToRad(-imu.roll),
      12,
      dt
    );
    pivotRef.current.rotation.y = THREE.MathUtils.damp(
      pivotRef.current.rotation.y,
      THREE.MathUtils.degToRad(10 + imu.yaw * 0.35),
      10,
      dt
    );
  });

  return <primitive object={cloned.current} />;
}

interface HardwareTelemetryToolProps {
  locale: Locale;
  mode: 'modal' | 'standalone';
  imu?: ImuTelemetry;
  onImuChange?: (updater: (prev: ImuTelemetry) => ImuTelemetry) => void;
  onClose?: () => void;
}

export function HardwareTelemetryTool({
  locale,
  mode,
  imu: externalImu,
  onImuChange,
  onClose,
}: HardwareTelemetryToolProps) {
  const isEn = locale === 'en';
  const [localImu, setLocalImu] = useState<ImuTelemetry>({
    pitch: 0,
    roll: 0,
    yaw: 0,
    hz: 60,
    source: 'simulated',
    connected: false,
    packets: 0,
  });

  const imu = externalImu ?? localImu;
  const updateImu = useCallback(
    (updater: (prev: ImuTelemetry) => ImuTelemetry) => {
      if (onImuChange) onImuChange(updater);
      else setLocalImu(updater);
    },
    [onImuChange]
  );

  const [activeTab, setActiveTab] = useState<'plotter' | 'firmware'>('plotter');
  const [serialError, setSerialError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const historyRef = useRef<{ p: number; r: number; y: number }[]>([]);
  const portRef = useRef<WebSerialPort | null>(null);
  const readerCancelRef = useRef<(() => Promise<void>) | null>(null);
  const imuLatestRef = useRef<ImuTelemetry>(imu);
  imuLatestRef.current = imu;

  // Standalone mode internal 60Hz simulation loop when not connected via WebSerial
  useEffect(() => {
    if (externalImu) return; // Parent studio runs simulation when mounted as modal
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = (now - start) / 1000;
      setLocalImu((prev) => {
        if (prev.source !== 'simulated') return prev;
        return {
          ...prev,
          pitch: Number((Math.sin(t * 1.6) * 14.5 + Math.cos(t * 0.7) * 4.2).toFixed(1)),
          roll: Number((Math.cos(t * 1.3) * 16.0).toFixed(1)),
          yaw: Number((Math.sin(t * 0.55) * 32.0).toFixed(1)),
          hz: 60,
          packets: prev.packets + 1,
        };
      });
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [externalImu]);

  // 60 FPS Multi-Channel Oscilloscope Canvas Renderer
  useEffect(() => {
    let raf = 0;
    const renderScope = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        const cur = imuLatestRef.current;
        const hist = historyRef.current;
        hist.push({ p: cur.pitch, r: cur.roll, y: cur.yaw * 0.4 });
        if (hist.length > 180) hist.shift();

        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          ctx.fillStyle = '#060B13';
          ctx.fillRect(0, 0, w, h);

          // Oscilloscope graticule grid
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.09)';
          ctx.lineWidth = 1;
          for (let gx = 0; gx <= w; gx += 40) {
            ctx.beginPath();
            ctx.moveTo(gx, 0);
            ctx.lineTo(gx, h);
            ctx.stroke();
          }
          for (let gy = 0; gy <= h; gy += 32) {
            ctx.beginPath();
            ctx.moveTo(0, gy);
            ctx.lineTo(w, gy);
            ctx.stroke();
          }

          // Zero-degree center baseline
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(0, h / 2);
          ctx.lineTo(w, h / 2);
          ctx.stroke();
          ctx.setLineDash([]);

          const drawChannel = (key: 'p' | 'r' | 'y', color: string) => {
            if (hist.length < 2) return;
            ctx.strokeStyle = color;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            hist.forEach((pt, idx) => {
              const x = (idx / 179) * w;
              const norm = Math.max(-42, Math.min(42, pt[key])) / 42;
              const y = h / 2 - norm * (h * 0.42);
              if (idx === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            });
            ctx.stroke();
          };

          drawChannel('y', '#A78BFA');
          drawChannel('r', '#F59E0B');
          drawChannel('p', '#38BDF8');
        }
      }
      raf = window.requestAnimationFrame(renderScope);
    };
    raf = window.requestAnimationFrame(renderScope);
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const disconnectSerial = useCallback(async () => {
    try {
      if (readerCancelRef.current) {
        await readerCancelRef.current();
        readerCancelRef.current = null;
      }
      if (portRef.current) {
        await portRef.current.close();
        portRef.current = null;
      }
    } catch {
      // Ignore close race errors
    }
    updateImu((prev) => ({
      ...prev,
      connected: false,
      source: 'simulated',
    }));
  }, [updateImu]);

  useEffect(() => {
    return () => {
      void disconnectSerial();
    };
  }, [disconnectSerial]);

  const connectWebSerial = async () => {
    setSerialError(null);
    const nav = navigator as unknown as {
      serial?: { requestPort: () => Promise<WebSerialPort> };
    };
    if (!nav.serial) {
      setSerialError(
        isEn
          ? 'WebSerial API requires Chrome / Edge / Arc on Desktop. Use Simulated or Manual Gimbal mode in this browser.'
          : '当前浏览器不支持原生 WebSerial API（需桌面端 Chrome / Edge），已可直接使用模拟波形或手动推杆测试。'
      );
      return;
    }

    try {
      const port = await nav.serial.requestPort();
      await port.open({ baudRate: 115200 });
      portRef.current = port;

      updateImu((prev) => ({
        ...prev,
        connected: true,
        source: 'webserial',
        packets: 0,
      }));

      if (!port.readable) return;
      const reader = port.readable.getReader();
      const decoder = new TextDecoder();
      let cancelled = false;

      readerCancelRef.current = async () => {
        cancelled = true;
        await reader.cancel();
        reader.releaseLock();
      };

      let buffer = '';
      let countInWindow = 0;
      let windowStart = performance.now();

      while (!cancelled) {
        const { value, done } = await reader.read();
        if (done) break;
        if (value) {
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split(/\r?\n/);
          buffer = lines.pop() ?? '';

          for (const rawLine of lines) {
            const line = rawLine.trim();
            if (!line) continue;
            let p: number | null = null;
            let r: number | null = null;
            let y: number | null = null;

            if (line.startsWith('{')) {
              try {
                const parsed = JSON.parse(line) as Record<string, unknown>;
                p = Number(parsed.pitch ?? parsed.p ?? 0);
                r = Number(parsed.roll ?? parsed.r ?? 0);
                y = Number(parsed.yaw ?? parsed.y ?? 0);
              } catch {
                // ignore malformed frame
              }
            } else {
              const nums = line.match(/-?\d+(\.\d+)?/g);
              if (nums && nums.length >= 2) {
                p = Number(nums[0]);
                r = Number(nums[1]);
                y = nums[2] ? Number(nums[2]) : 0;
              }
            }

            if (p !== null && r !== null && !Number.isNaN(p) && !Number.isNaN(r)) {
              countInWindow += 1;
              const now = performance.now();
              let measuredHz = imuLatestRef.current.hz;
              if (now - windowStart >= 1000) {
                measuredHz = countInWindow;
                countInWindow = 0;
                windowStart = now;
              }
              updateImu((prev) => ({
                ...prev,
                pitch: p!,
                roll: r!,
                yaw: y ?? 0,
                hz: measuredHz || 60,
                packets: prev.packets + 1,
                connected: true,
                source: 'webserial',
              }));
            }
          }
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!msg.toLowerCase().includes('no port selected')) {
        setSerialError(msg);
      }
    }
  };

  const copyFirmware = async () => {
    try {
      await navigator.clipboard.writeText(FIRMWARE_C_SNIPPET);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // ignore
    }
  };

  const containerClass =
    mode === 'modal'
      ? 'pointer-events-auto fixed inset-x-4 bottom-16 top-20 z-40 mx-auto flex max-w-3xl flex-col overflow-hidden rounded-3xl studio-glass-dark text-slate-100 sm:inset-x-8 sm:top-20 sm:bottom-20'
      : 'mx-auto flex w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#0D121B] text-slate-100 shadow-2xl';

  return (
    <div className={containerClass}>
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-slate-950/50 px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-emerald-400/15 text-emerald-400 ring-1 ring-emerald-400/30">
            <Cpu className="h-4 w-4" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display text-sm font-bold sm:text-base">
                {isEn
                  ? 'WebSerial 3D IMU & Hardware Telemetry Studio'
                  : 'WebSerial 3D 硬件姿态与串口示波器实验室'}
              </h2>
              <span className="rounded-full bg-emerald-400/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
                115200 BAUD
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              {isEn
                ? 'Live tilts the 3D ESP32-S3 PCB on the desk · Supports real USB devices via Chrome WebSerial'
                : '与桌面 3D ESP32-S3 开发板实时联动 · 支持 Chrome WebSerial 直连真实物理单片机'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {mode === 'modal' && (
            <Link
              href={`/${locale}/tools/webserial-imu`}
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
              aria-label="Close tool"
              className="rounded-full border border-white/10 bg-white/5 p-1.5 text-slate-300 transition hover:bg-white/15 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Mode & Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-5 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setActiveTab('plotter');
              updateImu((p) => ({ ...p, source: p.connected ? 'webserial' : 'simulated' }));
            }}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-medium transition ${
              activeTab === 'plotter' && imu.source === 'simulated'
                ? 'bg-sky-400 text-slate-950'
                : 'bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            <Play className="h-3 w-3" />
            <span>{isEn ? '60Hz Simulated IMU' : '60Hz 物理模拟流'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('plotter');
              updateImu((p) => ({ ...p, source: 'manual' }));
            }}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-medium transition ${
              activeTab === 'plotter' && imu.source === 'manual'
                ? 'bg-amber-400 text-slate-950'
                : 'bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            <Sliders className="h-3 w-3" />
            <span>{isEn ? 'Manual Gimbal Test' : '手动姿态推杆'}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('firmware')}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-medium transition ${
              activeTab === 'firmware'
                ? 'bg-purple-400 text-slate-950'
                : 'bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            <Code2 className="h-3 w-3" />
            <span>{isEn ? 'Embedded C Header' : '嵌入式 C 协议头文件'}</span>
          </button>
        </div>

        {imu.connected ? (
          <button
            type="button"
            onClick={() => void disconnectSerial()}
            className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/20 px-3.5 py-1 font-mono text-[11px] font-semibold text-rose-300 ring-1 ring-rose-400/40 hover:bg-rose-500/30"
          >
            <Usb className="h-3.5 w-3.5" />
            <span>{isEn ? 'Disconnect USB' : '断开 USB 串口'}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void connectWebSerial()}
            className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400 px-3.5 py-1 font-mono text-[11px] font-semibold text-slate-950 shadow-lg shadow-emerald-400/20 transition hover:bg-emerald-300"
          >
            <Usb className="h-3.5 w-3.5" />
            <span>{isEn ? 'Connect USB (WebSerial)' : '连接真实 USB 设备 (WebSerial)'}</span>
          </button>
        )}
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-5">
        {serialError && (
          <div className="mb-4 rounded-xl border border-amber-400/30 bg-amber-400/10 px-3.5 py-2.5 text-xs text-amber-200">
            {serialError}
          </div>
        )}

        {activeTab === 'plotter' ? (
          <div className={`grid gap-4 ${mode === 'standalone' ? 'lg:grid-cols-5' : 'grid-cols-1'}`}>
            {/* Standalone 3D Digital Twin Viewport */}
            {mode === 'standalone' && (
              <div className="relative h-64 overflow-hidden rounded-2xl border border-white/10 bg-[#080C14] lg:col-span-2 lg:h-auto">
                {mounted && (
                  <Canvas camera={{ fov: 32, position: [0.08, 0.14, 0.24] }}>
                    <ambientLight intensity={0.6} />
                    <directionalLight position={[1, 2, 1.5]} intensity={2} color="#FFF5E6" />
                    <Environment resolution={128} frames={1}>
                      <Lightformer form="rect" intensity={2} position={[0, 2, 1]} scale={[3, 2, 1]} />
                    </Environment>
                    <OrbitControls enablePan={false} minDistance={0.14} maxDistance={0.45} target={[0, 0.015, 0]} />
                    <Suspense fallback={null}>
                      <StandaloneEsp32Preview imu={imu} />
                    </Suspense>
                  </Canvas>
                )}
                <div className="pointer-events-none absolute bottom-2.5 left-3 rounded-full bg-slate-950/80 px-2.5 py-0.5 font-mono text-[10px] text-emerald-300">
                  ESP32-S3 + MPU6050 3D DIGITAL TWIN
                </div>
              </div>
            )}

            <div className={`space-y-4 ${mode === 'standalone' ? 'lg:col-span-3' : ''}`}>
              {/* Live 4-card readout */}
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div className="rounded-xl border border-sky-400/25 bg-sky-400/5 p-3">
                  <div className="font-mono text-[10px] text-sky-300">PITCH (X-AXIS)</div>
                  <div className="mt-1 font-mono text-xl font-bold text-sky-400">
                    {imu.pitch >= 0 ? '+' : ''}
                    {imu.pitch.toFixed(1)}°
                  </div>
                </div>
                <div className="rounded-xl border border-amber-400/25 bg-amber-400/5 p-3">
                  <div className="font-mono text-[10px] text-amber-300">ROLL (Z-AXIS)</div>
                  <div className="mt-1 font-mono text-xl font-bold text-amber-400">
                    {imu.roll >= 0 ? '+' : ''}
                    {imu.roll.toFixed(1)}°
                  </div>
                </div>
                <div className="rounded-xl border border-purple-400/25 bg-purple-400/5 p-3">
                  <div className="font-mono text-[10px] text-purple-300">YAW (HEADING)</div>
                  <div className="mt-1 font-mono text-xl font-bold text-purple-300">
                    {imu.yaw >= 0 ? '+' : ''}
                    {imu.yaw.toFixed(1)}°
                  </div>
                </div>
                <div className="rounded-xl border border-emerald-400/25 bg-emerald-400/5 p-3">
                  <div className="font-mono text-[10px] text-emerald-300">STREAM RATE</div>
                  <div className="mt-1 flex items-baseline gap-1.5 font-mono text-xl font-bold text-emerald-400">
                    <span>{imu.hz} Hz</span>
                    <span className="text-[10px] font-normal text-slate-400 uppercase">{imu.source}</span>
                  </div>
                </div>
              </div>

              {/* Oscilloscope Canvas */}
              <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#060B13] p-3">
                <div className="mb-2 flex items-center justify-between font-mono text-[11px]">
                  <span className="inline-flex items-center gap-1.5 text-slate-300">
                    <Activity className="h-3.5 w-3.5 text-emerald-400" />
                    <span>REAL-TIME 3-CHANNEL WAVEFORM OSCILLOSCOPE</span>
                  </span>
                  <div className="flex items-center gap-3 text-[10px]">
                    <span className="text-sky-400">● Pitch</span>
                    <span className="text-amber-400">● Roll</span>
                    <span className="text-purple-400">● Yaw</span>
                  </div>
                </div>
                <canvas
                  ref={canvasRef}
                  width={680}
                  height={188}
                  className="h-44 w-full rounded-xl border border-white/5"
                />
              </div>

              {/* Manual Gimbal Sliders when in manual mode */}
              {imu.source === 'manual' && (
                <div className="grid gap-3 rounded-2xl border border-amber-400/25 bg-amber-400/5 p-3.5 sm:grid-cols-3">
                  {(
                    [
                      { key: 'pitch', label: 'Pitch (°)', min: -30, max: 30 },
                      { key: 'roll', label: 'Roll (°)', min: -30, max: 30 },
                      { key: 'yaw', label: 'Yaw (°)', min: -90, max: 90 },
                    ] as const
                  ).map((ctrl) => (
                    <label key={ctrl.key} className="block space-y-1 font-mono text-[11px]">
                      <div className="flex justify-between">
                        <span className="text-slate-300">{ctrl.label}</span>
                        <span className="text-amber-300">{imu[ctrl.key].toFixed(1)}°</span>
                      </div>
                      <input
                        type="range"
                        min={ctrl.min}
                        max={ctrl.max}
                        step={0.5}
                        value={imu[ctrl.key]}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          updateImu((prev) => ({
                            ...prev,
                            source: 'manual',
                            [ctrl.key]: v,
                          }));
                        }}
                        className="w-full accent-amber-400"
                      />
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs text-slate-300">
                {isEn
                  ? 'Drop this 20-line C header into any ESP32 / STM32 / Arduino project and click "Connect USB (WebSerial)":'
                  : '将下方极简 C 语言串口帧头文件放入 ESP32 / STM32 固件即可与本网页 3D 姿态台零安装直连：'}
              </p>
              <button
                type="button"
                onClick={() => void copyFirmware()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-400/15 px-3 py-1.5 font-mono text-xs text-sky-300 hover:bg-sky-400/25"
              >
                {copiedCode ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedCode ? (isEn ? 'Copied' : '已复制') : isEn ? 'Copy C Header' : '复制 C 代码'}</span>
              </button>
            </div>
            <pre className="overflow-x-auto rounded-2xl border border-white/10 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-sky-200">
              <code>{FIRMWARE_C_SNIPPET}</code>
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
