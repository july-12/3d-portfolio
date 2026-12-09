import * as THREE from 'three';
import type { PortfolioConfig, ProjectItem } from '../config/portfolio.config';
import type { ImuTelemetry, LightingMode, MascotMood, SectionId } from '../types';

function configureGltfCanvasTexture(canvas: HTMLCanvasElement, isColor = true): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.flipY = false;
  tex.anisotropy = 8;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.closePath();
}

export function createWalnutGrainTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#4B3223';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 140; i++) {
    const y = (i / 140) * 512;
    const alpha = 0.06 + (i % 5) * 0.022;
    ctx.strokeStyle = i % 2 === 0 ? `rgba(22, 12, 7, ${alpha})` : `rgba(114, 78, 52, ${alpha * 0.85})`;
    ctx.lineWidth = 1.2 + (i % 4) * 0.8;
    ctx.beginPath();
    for (let x = 0; x <= 512; x += 24) {
      const wave = Math.sin(x * 0.016 + i * 0.42) * 3.6 + Math.cos(x * 0.04 - i) * 1.1;
      if (x === 0) ctx.moveTo(x, y + wave);
      else ctx.lineTo(x, y + wave);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.5, 1.2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createWalnutRoughnessTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#737373'; // base roughness ~0.45
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 90; i++) {
    const y = (i / 90) * 256;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(92, 92, 92, 0.35)' : 'rgba(138, 138, 138, 0.28)';
    ctx.lineWidth = 1.5 + (i % 3);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y + Math.sin(i) * 3);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.5, 1.2);
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Miniature 0.96" SSD1306 OLED Live Telemetry Display texture mounted on DevBoard_OLED!
 */
export function drawDevBoardOledCanvas(canvas: HTMLCanvasElement, imu: ImuTelemetry) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#03080F';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // SSD1306 yellow/amber top status band + cyan main matrix
  ctx.fillStyle = '#0F1F30';
  ctx.fillRect(0, 0, 256, 28);

  ctx.fillStyle = imu.connected ? '#34D399' : '#F59E0B';
  ctx.font = '700 15px "JetBrains Mono", monospace';
  ctx.fillText(
    imu.source === 'webserial' ? 'USB SERIAL · 115200' : 'ESP32-S3 · 6-AXIS IMU',
    10,
    19
  );

  ctx.fillStyle = '#38BDF8';
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.fillText(`P:${imu.pitch >= 0 ? '+' : ''}${imu.pitch.toFixed(1)}°`, 10, 56);
  ctx.fillText(`R:${imu.roll >= 0 ? '+' : ''}${imu.roll.toFixed(1)}°`, 132, 56);

  ctx.fillStyle = '#A78BFA';
  ctx.font = '600 16px "JetBrains Mono", monospace';
  ctx.fillText(`YAW:${imu.yaw >= 0 ? '+' : ''}${imu.yaw.toFixed(0)}°`, 10, 84);
  ctx.fillStyle = '#34D399';
  ctx.fillText(`${imu.hz}Hz`, 182, 84);

  // Horizon tilt indicator bar at bottom of OLED
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(10, 98, 236, 18);
  const barX = 128 + Math.max(-105, Math.min(105, (imu.roll / 35) * 105));
  ctx.fillStyle = '#38BDF8';
  ctx.fillRect(barX - 16, 101, 32, 12);
}

export function createUltrawideScreenTexture(
  project: ProjectItem,
  lightingMode: LightingMode,
  config: PortfolioConfig
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1440;
  canvas.height = 640;
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, 1440, 640);
  if (lightingMode === 'sunset') {
    bg.addColorStop(0, '#120F18');
    bg.addColorStop(1, '#1A1624');
  } else if (lightingMode === 'night') {
    bg.addColorStop(0, '#0B1017');
    bg.addColorStop(1, '#111926');
  } else {
    bg.addColorStop(0, '#0E1520');
    bg.addColorStop(1, '#172131');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1440, 640);

  ctx.fillStyle = 'rgba(148, 163, 184, 0.12)';
  for (let gx = 32; gx < 1440; gx += 36) {
    for (let gy = 72; gy < 640; gy += 36) {
      ctx.fillRect(gx, gy, 2, 2);
    }
  }

  const glow = ctx.createRadialGradient(1120, 180, 20, 1120, 180, 420);
  glow.addColorStop(0, `${project.accentColor}38`);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1440, 640);

  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  ctx.fillRect(0, 0, 1440, 56);

  ['#EF4444', '#F59E0B', '#22C55E'].forEach((c, idx) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(34 + idx * 24, 28, 7, 0, Math.PI * 2);
    ctx.fill();
  });

  drawRoundedRect(ctx, 130, 13, 560, 30, 8);
  ctx.fillStyle = 'rgba(30, 41, 59, 0.85)';
  ctx.fill();
  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 16px "JetBrains Mono", monospace';
  ctx.fillText(`https://${project.screenUrl}`, 152, 33);

  drawRoundedRect(ctx, 1160, 14, 246, 28, 14);
  ctx.fillStyle = `${project.accentColor}22`;
  ctx.fill();
  ctx.strokeStyle = `${project.accentColor}66`;
  ctx.stroke();
  ctx.fillStyle = project.accentColor;
  ctx.beginPath();
  ctx.arc(1182, 28, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = '600 13px "JetBrains Mono", monospace';
  ctx.fillText('PRESS [T] GLB INSPECTOR', 1198, 33);

  ctx.fillStyle = project.accentColor;
  ctx.font = '600 16px "JetBrains Mono", monospace';
  ctx.fillText(`${project.period}  //  ${project.role}`, 44, 108);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 32px "Space Grotesk", "PingFang SC", sans-serif';
  const displayTitle = project.title.length > 42 ? `${project.title.slice(0, 42)}…` : project.title;
  ctx.fillText(displayTitle, 44, 154);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '400 19px "Inter", "PingFang SC", sans-serif';
  const displaySub = project.subtitle.length > 62 ? `${project.subtitle.slice(0, 62)}…` : project.subtitle;
  ctx.fillText(displaySub, 44, 192);

  drawRoundedRect(ctx, 44, 232, 760, 272, 16);
  ctx.fillStyle = 'rgba(10, 14, 22, 0.88)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = 'rgba(30, 41, 59, 0.65)';
  drawRoundedRect(ctx, 44, 232, 760, 40, 16);
  ctx.fill();
  ctx.fillStyle = project.accentColor;
  ctx.font = '600 14px "JetBrains Mono", monospace';
  ctx.fillText('●  architecture-core.ts', 68, 257);
  ctx.fillStyle = '#64748B';
  ctx.fillText(`${config.profile.englishName} · 3D & SEO LAB`, 520, 257);

  ctx.font = '400 17px "JetBrains Mono", monospace';
  project.screenCodeSnippet.forEach((line, idx) => {
    const y = 310 + idx * 32;
    ctx.fillStyle = '#475569';
    ctx.fillText(String(idx + 1).padStart(2, '0'), 66, y);
    ctx.fillStyle = line.trim().startsWith('//') ? '#64748B' : '#E2E8F0';
    ctx.fillText(line, 108, y);
  });

  let px = 44;
  ctx.font = '500 15px "JetBrains Mono", monospace';
  project.techStack.slice(0, 5).forEach((tag) => {
    const tw = ctx.measureText(tag).width + 28;
    drawRoundedRect(ctx, px, 534, tw, 36, 10);
    ctx.fillStyle = 'rgba(30, 41, 59, 0.78)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.stroke();
    ctx.fillStyle = '#CBD5E1';
    ctx.fillText(tag, px + 14, 557);
    px += tw + 12;
  });

  drawRoundedRect(ctx, 846, 94, 550, 476, 18);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.74)';
  ctx.fill();
  ctx.strokeStyle = `${project.accentColor}44`;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 15px "JetBrains Mono", monospace';
  ctx.fillText(
    config.locale === 'en' ? 'MEASURABLE GROWTH & GPU TELEMETRY' : '业务增长与渲染管线指标',
    878,
    134
  );

  project.screenTelemetry.forEach((m, i) => {
    const mx = 878 + i * 168;
    drawRoundedRect(ctx, mx, 158, 152, 92, 12);
    ctx.fillStyle = 'rgba(2, 6, 23, 0.68)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.stroke();

    ctx.fillStyle = '#64748B';
    ctx.font = '600 13px "JetBrains Mono", monospace';
    ctx.fillText(m.label, mx + 14, 186);

    ctx.fillStyle = i === 0 ? project.accentColor : '#F8FAFC';
    ctx.font = '700 21px "Space Grotesk", monospace';
    ctx.fillText(m.value, mx + 14, 228);
  });

  drawRoundedRect(ctx, 878, 274, 486, 168, 14);
  ctx.fillStyle = 'rgba(2, 6, 23, 0.65)';
  ctx.fill();

  ctx.strokeStyle = project.accentColor;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  const samples = [0.2, 0.26, 0.34, 0.45, 0.58, 0.66, 0.77, 0.85, 0.92, 0.96, 0.99];
  samples.forEach((val, idx) => {
    const sx = 900 + (idx / (samples.length - 1)) * 442;
    const sy = 422 - val * 118;
    if (idx === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  });
  ctx.stroke();

  ctx.lineTo(1342, 428);
  ctx.lineTo(900, 428);
  ctx.closePath();
  const areaGrad = ctx.createLinearGradient(0, 290, 0, 430);
  areaGrad.addColorStop(0, `${project.accentColor}44`);
  areaGrad.addColorStop(1, `${project.accentColor}00`);
  ctx.fillStyle = areaGrad;
  ctx.fill();

  ctx.fillStyle = '#E2E8F0';
  ctx.font = '600 16px "Inter", "PingFang SC", sans-serif';
  ctx.fillText(`★  ${project.impactMetrics.join('  ·  ')}`, 878, 496);

  ctx.fillStyle = '#64748B';
  ctx.font = '500 13px "JetBrains Mono", monospace';
  ctx.fillText('[H] ESP32 WEBSERIAL LAB · [T] 3D GLB INSPECTOR · [G] SWITCH WORLD', 878, 538);

  return configureGltfCanvasTexture(canvas);
}

export function createVerticalScreenTexture(
  config: PortfolioConfig,
  activeSection: SectionId
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, 640, 1024);
  bg.addColorStop(0, '#0B111A');
  bg.addColorStop(1, '#101827');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 640, 1024);

  ctx.fillStyle = '#38BDF8';
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillText('// FULL-STACK & 3D MOAT MATRIX', 40, 66);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 30px "Space Grotesk", "PingFang SC", sans-serif';
  ctx.fillText(
    config.locale === 'en' ? `${config.profile.name} · Stack` : `${config.profile.name} · 全栈图谱`,
    40,
    114
  );

  ctx.fillStyle = '#64748B';
  ctx.font = '500 15px "JetBrains Mono", monospace';
  ctx.fillText(`MODE: ${activeSection.toUpperCase()} · GLOBAL REMOTE`, 40, 150);

  let y = 204;
  const accents = ['#F59E0B', '#38BDF8', '#34D399'];
  config.skillGroups.forEach((group, gIdx) => {
    const color = accents[gIdx % accents.length];
    drawRoundedRect(ctx, 40, y, 560, 218, 16);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
    ctx.fill();
    ctx.strokeStyle = `${color}40`;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.font = '700 19px "Space Grotesk", "PingFang SC", sans-serif';
    const cat = group.category.length > 34 ? `${group.category.slice(0, 34)}…` : group.category;
    ctx.fillText(`0${gIdx + 1}  ${cat}`, 60, y + 38);

    group.items.forEach((item, iIdx) => {
      const iy = y + 84 + iIdx * 30;
      ctx.fillStyle = '#E2E8F0';
      ctx.font = '500 14px "JetBrains Mono", "PingFang SC", sans-serif';
      ctx.fillText(`▸ ${item.name}`, 60, iy);

      const pct = item.level === 'Expert' ? 0.94 : 0.84;
      drawRoundedRect(ctx, 422, iy - 11, 148, 9, 4);
      ctx.fillStyle = 'rgba(51, 65, 85, 0.7)';
      ctx.fill();
      drawRoundedRect(ctx, 422, iy - 11, 148 * pct, 9, 4);
      ctx.fillStyle = color;
      ctx.fill();
    });

    y += 238;
  });

  drawRoundedRect(ctx, 40, 932, 560, 54, 12);
  ctx.fillStyle = 'rgba(2, 6, 23, 0.85)';
  ctx.fill();
  ctx.fillStyle = '#34D399';
  ctx.font = '600 14px "JetBrains Mono", monospace';
  ctx.fillText('● 80x SEO · +70% FPS · C/WEBSERIAL · CYCLES AO', 56, 965);

  return configureGltfCanvasTexture(canvas);
}

export function createWallBlueprintTexture(config: PortfolioConfig): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 768, 1024);
  grad.addColorStop(0, '#0D1B2A');
  grad.addColorStop(1, '#13263B');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 768, 1024);

  ctx.strokeStyle = 'rgba(125, 211, 252, 0.11)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= 768; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 1024);
    ctx.stroke();
  }
  for (let y = 0; y <= 1024; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(768, y);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 28, 712, 968);

  ctx.fillStyle = '#7DD3FC';
  ctx.font = '600 17px "JetBrains Mono", monospace';
  ctx.fillText('FIG. 01 // SILICON-TO-WEBGL ARCHITECTURE LAB', 60, 92);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 44px "Space Grotesk", "PingFang SC", sans-serif';
  ctx.fillText(config.profile.englishName, 60, 152);

  ctx.fillStyle = '#F59E0B';
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.fillText('THREE.JS · GLSL · NEXT.JS SEO · WEBSERIAL', 60, 192);

  const cx = 384;
  const cy = 440;
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
  ctx.lineWidth = 2;
  [120, 175, 220].forEach((r, idx) => {
    ctx.setLineDash(idx === 1 ? [8, 8] : []);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  });
  ctx.setLineDash([]);

  const rad = 116;
  const pts: [number, number][] = [];
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i - Math.PI / 6;
    pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]);
  }
  ctx.strokeStyle = '#F8FAFC';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  ctx.stroke();

  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 2.2;
  [0, 2, 4].forEach((idx) => {
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(pts[idx][0], pts[idx][1]);
    ctx.stroke();
  });

  const kpis = [
    { val: '80×', sub: 'GLOBAL SEO TRAFFIC' },
    { val: '+70%', sub: 'WEBGL SCENE FPS' },
    { val: 'C→3D', sub: 'WEBSERIAL BRIDGE' },
  ];
  kpis.forEach((k, i) => {
    const kx = 60 + i * 220;
    const ky = 720;
    drawRoundedRect(ctx, kx, ky, 204, 128, 12);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = i === 1 ? '#F59E0B' : i === 2 ? '#34D399' : '#38BDF8';
    ctx.font = '700 44px "Space Grotesk", monospace';
    ctx.fillText(k.val, kx + 18, ky + 66);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '600 13px "JetBrains Mono", monospace';
    ctx.fillText(k.sub, kx + 18, ky + 102);
  });

  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 16px "JetBrains Mono", monospace';
  ctx.fillText(`GLOBAL CONSULTING & INDIE TOOLS · ${config.profile.githubDisplay.toUpperCase()}`, 60, 940);

  return configureGltfCanvasTexture(canvas);
}

export function createMascotFaceTexture(mood: MascotMood): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#09111B';
  ctx.fillRect(0, 0, 512, 320);

  ctx.fillStyle = 'rgba(56, 189, 248, 0.05)';
  for (let y = 0; y < 320; y += 8) {
    ctx.fillRect(0, y, 512, 2);
  }

  const eyeColor = mood === 'happy' ? '#F59E0B' : mood === 'coding' ? '#34D399' : '#38BDF8';
  ctx.fillStyle = eyeColor;
  ctx.strokeStyle = eyeColor;
  ctx.shadowColor = eyeColor;
  ctx.shadowBlur = 22;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (mood === 'idle') {
    drawRoundedRect(ctx, 134, 96, 56, 78, 28);
    ctx.fill();
    drawRoundedRect(ctx, 322, 96, 56, 78, 28);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#E0F2FE';
    ctx.beginPath();
    ctx.arc(152, 118, 9, 0, Math.PI * 2);
    ctx.arc(340, 118, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = eyeColor;
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.arc(256, 198, 34, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  } else if (mood === 'happy') {
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(124, 152);
    ctx.quadraticCurveTo(162, 92, 200, 152);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(312, 152);
    ctx.quadraticCurveTo(350, 92, 388, 152);
    ctx.stroke();
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(256, 194, 42, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();
  } else if (mood === 'coding') {
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.moveTo(126, 108);
    ctx.lineTo(188, 140);
    ctx.lineTo(126, 172);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(386, 108);
    ctx.lineTo(324, 140);
    ctx.lineTo(386, 172);
    ctx.stroke();
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(222, 222);
    ctx.lineTo(290, 222);
    ctx.stroke();
  } else {
    drawRoundedRect(ctx, 134, 96, 56, 78, 28);
    ctx.fill();
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(314, 138);
    ctx.quadraticCurveTo(350, 114, 386, 138);
    ctx.stroke();
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.arc(256, 196, 36, 0.12 * Math.PI, 0.88 * Math.PI);
    ctx.stroke();
  }

  return configureGltfCanvasTexture(canvas);
}

export function createNamePlateTexture(profile: PortfolioConfig['profile']): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 1024, 320);
  grad.addColorStop(0, '#0A0F18');
  grad.addColorStop(1, '#141D2B');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 320);

  // Machined brass outer & inner inlay border
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.85)';
  ctx.lineWidth = 6;
  ctx.strokeRect(16, 16, 992, 288);

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
  ctx.lineWidth = 2;
  ctx.strokeRect(28, 28, 968, 264);

  // Top status indicator
  ctx.fillStyle = '#34D399';
  ctx.beginPath();
  ctx.arc(64, 72, 10, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#38BDF8';
  ctx.font = '700 26px "JetBrains Mono", monospace';
  ctx.fillText('3D WEBGL · 80x SEO · WEBSERIAL LAB', 92, 81);

  // High-contrast bold engraved name
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 72px "Space Grotesk", "PingFang SC", sans-serif';
  ctx.fillText(profile.displayName, 54, 178);

  // Clear bottom contact email
  ctx.fillStyle = '#FBBF24';
  ctx.font = '600 30px "JetBrains Mono", monospace';
  ctx.fillText(profile.email, 54, 248);

  const tex = configureGltfCanvasTexture(canvas);
  tex.anisotropy = 16;
  return tex;
}
