# 🌅 NEXT_530.md — 晨间 5:30–7:30 微冲刺接力板

> **铁律**：每天早上 `07:25` 准时停手提交代码，用 3 分钟更新本文件顶部的「明早第一斧」，确保次日 `05:30` 打开电脑零冷启动、直接进入心流。

---

## 🎯 明早 05:30 第一斧（Day 1 Sprint · 120 分钟）

- **启动命令**：
  ```bash
  cd /Users/tank/ai-works/3d-resume-porfolia && npm run dev
  ```
- **具体验收小目标（不超过 2 小时）**：
  1. **[05:30–06:10] 真机与视觉巡检**：在浏览器打开 `http://localhost:3000/en` 与 `/zh`，检查胡桃木桌面的 Cycles 烘焙接触阴影（`desk-ao.png`）、ESP32-S3 开发板的实时 OLED 读数与倾斜角度；如果你手头有 ESP32/Arduino，插上 USB 实测一次 `115200` 波特率的 `WebSerial` 真机联动。
  2. **[06:10–07:00] 域名绑定与一键上线**：绑定你的海外个人技术品牌域名（如 `tanyubin.dev` 或 `yubinlab.dev`），配置环境变量 `NEXT_PUBLIC_SITE_URL=https://你的域名`，部署到 Vercel / Cloudflare，提交 `https://你的域名/sitemap.xml` 到 Google Search Console（先把域名年龄和 SEO 收录飞轮转起来！）。
  3. **[07:00–07:25] 首发 #buildinpublic 预热**：录一段 20 秒的「点击桌面 ESP32 开发板 → 弹出实时三通道串口示波器 + 拖入 GLB 秒测 Draw Call」的录屏，趁北美下午活跃窗口发一条英文 X / Reddit (`r/threejs` 或 `r/esp32`)。

---

## 🗺️ 后续两周晨间 2 小时微冲刺排期（7 × 2h = 14h/周）

| 冲刺批次 | 聚焦模块 | 核心改动文件 | 预期商业/技术产出 |
| :--- | :--- | :--- | :--- |
| **✅ Sprint 02 (已提前完成!)** | Bruno Simon 同款 RGB 三通道全局光 | `blender/build_upgraded_studio.py` · `src/scene/rgbLightmapMaterial.ts` | 全屋 135 个网格双图集 `LightmapUV` 离线 Cycles 烘焙（R=侧窗天光、G=黄铜台灯、B=格栅灯带与双屏漫射），实现 **0 实时光源、0 阴影贴图** + 按 `B` 键无极混光与原始 RGB 通道透视！ |
| **Sprint 03** | 微工具 01 深化（软硬结合 SEO） | `src/components/tools/HardwareTelemetryTool.tsx` | 为 `/tools/webserial-imu` 增加 CSV 数据一键导出、十六进制（HEX）Modbus 帧监视模式与自定义波特率选择，吃透 `online serial monitor` 搜索词。 |
| **Sprint 04** | 微工具 02 深化（3D 打印/PBR SEO） | `src/app/[locale]/tools/` | 新增 `/tools/image-to-pbr`（纯浏览器 GLSL 一键将普通贴图转为 Normal/Roughness/AO 并实时包裹在材质球预览导出），零服务器成本切入海外游戏与 3D 创作者长尾词。 |
| **Sprint 05** | 程序化 SEO (pSEO) 落地页裂变 | `src/app/[locale]/tools/[slug]/` | 针对细分芯片与格式（如 `esp32-mpu6050-3d-visualizer`、`stm32-uart-plotter`、`shopify-glb-size-checker`）利用 AI 批量生成 5–8 语种静态高意图着陆页。 |
| **Sprint 06** | 海外接单询盘漏斗闭环 | `src/components/ClientDossierView.tsx` | 接入 Cal.com 异步预约链接或 Resend 轻量级需求表单，并在 Upwork / LinkedIn 挂上你的 3D 实验室线上链接。 |
