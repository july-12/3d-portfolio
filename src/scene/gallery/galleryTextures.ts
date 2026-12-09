import * as THREE from 'three';
import type { PortfolioConfig, ProjectItem } from '../../config/portfolio.config';
import type { LightingMode } from '../../types';

function toGltfCanvasTex(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.flipY = false;
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.closePath();
}

export function createGalleryHeroWallTexture(
  config: PortfolioConfig,
  activeProject: ProjectItem,
  lightingMode: LightingMode
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1920;
  canvas.height = 880;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 1920, 880);
  if (lightingMode === 'day') {
    grad.addColorStop(0, '#0F1722');
    grad.addColorStop(1, '#1A2433');
  } else if (lightingMode === 'sunset') {
    grad.addColorStop(0, '#141016');
    grad.addColorStop(1, '#1F1820');
  } else {
    grad.addColorStop(0, '#090D14');
    grad.addColorStop(1, '#111927');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1920, 880);

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.07)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= 1920; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 880);
    ctx.stroke();
  }
  for (let y = 0; y <= 880; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1920, y);
    ctx.stroke();
  }

  const glow = ctx.createRadialGradient(1420, 320, 40, 1420, 320, 620);
  glow.addColorStop(0, `${activeProject.accentColor}30`);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1920, 880);

  ctx.strokeStyle = 'rgba(245, 158, 11, 0.32)';
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, 1848, 808);

  ctx.fillStyle = '#F59E0B';
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.fillText('GLOBAL 3D, SEO & HARDWARE-WEB EXHIBITION  //  REMOTE STUDIO', 84, 108);

  ctx.fillStyle = '#64748B';
  ctx.font = '500 20px "JetBrains Mono", monospace';
  ctx.fillText(config.profile.githubDisplay.toUpperCase(), 1540, 108);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 84px "Space Grotesk", "PingFang SC", sans-serif';
  ctx.fillText(config.profile.displayName, 84, 226);

  ctx.fillStyle = '#38BDF8';
  ctx.font = '600 30px "Inter", "PingFang SC", sans-serif';
  ctx.fillText(config.profile.title, 84, 288);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '400 22px "Inter", "PingFang SC", sans-serif';
  const tagText = config.profile.tagline.length > 88 ? `${config.profile.tagline.slice(0, 88)}…` : config.profile.tagline;
  ctx.fillText(tagText, 84, 342);

  config.profile.keyAchievements.forEach((item, idx) => {
    const kx = 84 + idx * 365;
    const ky = 418;
    roundedRect(ctx, kx, ky, 336, 188, 16);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.fill();
    ctx.strokeStyle = idx === 1 ? 'rgba(245, 158, 11, 0.4)' : 'rgba(56, 189, 248, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = idx === 1 ? '#F59E0B' : idx === 2 ? '#34D399' : '#38BDF8';
    ctx.font = '700 54px "Space Grotesk", sans-serif';
    ctx.fillText(item.metric, kx + 26, ky + 86);

    ctx.fillStyle = '#F8FAFC';
    ctx.font = '600 22px "Inter", "PingFang SC", sans-serif';
    ctx.fillText(item.label, kx + 26, ky + 138);
  });

  roundedRect(ctx, 1210, 164, 626, 616, 20);
  ctx.fillStyle = 'rgba(10, 15, 24, 0.82)';
  ctx.fill();
  ctx.strokeStyle = `${activeProject.accentColor}55`;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = activeProject.accentColor;
  ctx.font = '600 19px "JetBrains Mono", monospace';
  ctx.fillText(`FOCUSED CASE STUDY  ·  ${activeProject.period}`, 1252, 224);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 30px "Space Grotesk", "PingFang SC", sans-serif';
  const t = activeProject.title;
  if (t.length > 26) {
    ctx.fillText(t.slice(0, 26), 1252, 282);
    ctx.fillText(t.slice(26, 54), 1252, 324);
  } else {
    ctx.fillText(t, 1252, 294);
  }

  ctx.fillStyle = '#94A3B8';
  ctx.font = '400 20px "Inter", "PingFang SC", sans-serif';
  ctx.fillText(activeProject.role, 1252, 380);

  let py = 434;
  activeProject.impactMetrics.forEach((m) => {
    roundedRect(ctx, 1252, py, 542, 56, 12);
    ctx.fillStyle = 'rgba(30, 41, 59, 0.72)';
    ctx.fill();
    ctx.fillStyle = activeProject.accentColor;
    ctx.font = '600 22px "JetBrains Mono", "PingFang SC", sans-serif';
    ctx.fillText(`▸  ${m}`, 1276, py + 36);
    py += 72;
  });

  ctx.fillStyle = '#64748B';
  ctx.font = '500 17px "JetBrains Mono", monospace';
  ctx.fillText('PRESS [G] FOR 3D HARDWARE DESK · [E] EXPLODE EXHIBIT', 1252, 742);

  ctx.fillStyle = '#64748B';
  ctx.font = '500 19px "JetBrains Mono", monospace';
  ctx.fillText('PRESS [SPACE] OVERDRIVE PULSE · [F] WASD MUSEUM WALK · CLICK FLOOR TO TELEPORT', 84, 796);

  return toGltfCanvasTex(canvas);
}

export function createPlinthPlaqueTexture(project: ProjectItem, index: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 340;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#10151E';
  ctx.fillRect(0, 0, 768, 340);

  ctx.strokeStyle = `${project.accentColor}77`;
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, 740, 312);

  ctx.fillStyle = project.accentColor;
  ctx.font = '600 23px "JetBrains Mono", monospace';
  ctx.fillText(`CASE 0${index + 1}  //  ${project.period}`, 44, 72);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 34px "Space Grotesk", "PingFang SC", sans-serif';
  const shortTitle = project.title.length > 26 ? `${project.title.slice(0, 26)}…` : project.title;
  ctx.fillText(shortTitle, 44, 144);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '500 23px "Inter", "PingFang SC", sans-serif';
  ctx.fillText(project.impactMetrics.slice(0, 2).join('  ·  '), 44, 210);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 19px "JetBrains Mono", monospace';
  ctx.fillText('CLICK SCULPTURE TO INSPECT / EXPLODE', 44, 286);

  return toGltfCanvasTex(canvas);
}
