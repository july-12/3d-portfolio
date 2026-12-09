# Tan Yubin · 3D WebGL, Technical SEO & Hardware-Web Flagship Lab

Flagship bilingual (`EN` / `中文`) interactive 3D studio, consulting showcase, and SEO micro-tool hub built with **Next.js App Router (SSG/SSR)**, **React Three Fiber**, **Bruno Simon-style 3-Channel RGB Cycles GI Lightmaps (0 Real-Time Lights, 0 Shadow Passes)**, and **W3C WebSerial API**.

## Studio Keyboard Shortcuts

- **`B`**: Open 3-Channel RGB Cycles GI Lightmap Mixer & Raw Buffer Inspector (`Final` / `Raw RGB` / `R Window` / `G Lamp` / `B Cove LED` / `Cycles AO`)
- **`H`**: Open ESP32-S3 WebSerial 3D IMU & Multi-Channel Oscilloscope Lab
- **`T`**: Open 100% Client-Side 3D GLB Draw-Call & PBR Profiler
- **`G`**: Teleport between **3D Hardware-Web Desk** and **Architectural Light Gallery**
- **`F`** / **`L`** / **`M`** / **`P`** / **`X`** / **`I`**: Free 360° Orbit / Cycle Lighting / GLSL Shader Orb / Lo-Fi Vinyl / X-Ray Wireframe / WebGL Telemetry Inspector

## Quick Start

```bash
npm install
npm run dev
```

- **English Flagship (Default)**: `http://localhost:3000/en`
- **Chinese Flagship**: `http://localhost:3000/zh`
- **Live Tool 01 (WebSerial 3D IMU & Serial Oscilloscope)**: `http://localhost:3000/en/tools/webserial-imu`
- **Live Tool 02 (Client-Side 3D GLB Draw-Call Profiler)**: `http://localhost:3000/en/tools/glb-inspector`
- **Multilingual Sitemap & Robots**: `http://localhost:3000/sitemap.xml` · `http://localhost:3000/robots.txt`

## Deploy to GitHub Pages (Project Sub-Repository or Custom Domain)

This repository is pre-configured with `output: 'export'`, automatic sub-path `basePath` asset resolution (`src/utils/assetPath.ts`), `.nojekyll`, and a zero-config GitHub Actions workflow (`.github/workflows/deploy.yml`).

1. Create a new repository on GitHub (e.g. `july-12/3d-portfolio`).
2. In your GitHub repo **Settings → Pages → Build and deployment**, set **Source** to **GitHub Actions**.
3. Push this repository to `main`:
   ```bash
   git remote add origin git@github.com:july-12/<your-repo-name>.git
   git push -u origin main
   ```
   GitHub Actions will automatically detect `/<your-repo-name>`, build `./out`, and publish to `https://july-12.github.io/<your-repo-name>/en/`.

## Rebuild Blender 3D Assets & Cycles Baked AO Maps

```bash
/Applications/Blender.app/Contents/MacOS/Blender --background --python blender/build_upgraded_studio.py
```

## Daily 5:30–7:30 AM Micro-Sprint Workflow

See [`NEXT_530.md`](./NEXT_530.md) for the active morning sprint queue.
