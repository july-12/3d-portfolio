import type { Locale, SectionId } from '../types';

export interface ProjectItem {
  id: string;
  title: string;
  subtitle: string;
  period: string;
  role: string;
  impactMetrics: string[];
  situation: string;
  task: string;
  highlights: string[];
  results: string[];
  techStack: string[];
  accentColor: string;
  screenUrl: string;
  screenCodeSnippet: string[];
  screenTelemetry: { label: string; value: string }[];
  liveUrl?: string;
  repoUrl?: string;
}

export interface SkillGroup {
  category: string;
  summary: string;
  items: { name: string; level: string }[];
}

export interface ExperienceItem {
  company: string;
  role: string;
  period: string;
  location: string;
  techStack: string[];
  highlights: string[];
}

export interface EducationItem {
  school: string;
  degree: string;
  major: string;
  period: string;
}

export interface ServicePackage {
  id: string;
  badge: string;
  title: string;
  turnaround: string;
  summary: string;
  deliverables: string[];
  accentColor: string;
}

export interface LabToolMeta {
  id: 'hardware' | 'glb-inspector';
  slug: 'webserial-imu' | 'glb-inspector';
  badge: string;
  name: string;
  shortName: string;
  summary: string;
  href: string;
}

export interface ChapterMeta {
  id: SectionId;
  index: string;
  label: string;
  shortLabel: string;
  propHint: string;
}

export interface PortfolioConfig {
  locale: Locale;
  siteUrl: string;
  seo: {
    title: string;
    description: string;
    keywords: string[];
  };
  profile: {
    name: string;
    displayName: string;
    englishName: string;
    brandLabel: string;
    handle: string;
    title: string;
    tagline: string;
    location: string;
    timezoneNote: string;
    availability: string;
    email: string;
    github: string;
    githubDisplay: string;
    bio: string;
    keyAchievements: { metric: string; label: string; detail: string }[];
    philosophy: { title: string; detail: string }[];
  };
  chapters: ChapterMeta[];
  services: ServicePackage[];
  labTools: LabToolMeta[];
  projects: ProjectItem[];
  skillGroups: SkillGroup[];
  experiences: ExperienceItem[];
  education: EducationItem[];
}

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://tanyubin.dev';

const EN_CONFIG: PortfolioConfig = {
  locale: 'en',
  siteUrl: SITE_URL,
  seo: {
    title: 'Tan Yubin · 3D WebGL, Technical SEO & Hardware-Web Principal Engineer',
    description:
      'Independent Full-Stack & 3D Graphics Engineer. Led Coohom.com SSR/SEO overhaul to 80x organic growth, boosted WebGL FPS by +70%, and builds WebSerial 3D hardware tools & configurators.',
    keywords: [
      'Three.js Freelance Engineer',
      'WebGL GLSL Consultant',
      '3D Product Configurator Developer',
      'Next.js Technical SEO Architect',
      'Programmatic SEO Engineer',
      'WebSerial 3D IMU Visualizer',
      'React Three Fiber Studio',
      'Embedded C WebSerial',
    ],
  },
  profile: {
    name: 'Tan Yubin',
    displayName: 'Tan Yubin',
    englishName: 'TAN YUBIN',
    brandLabel: 'YUBIN · 3D & HARDWARE-WEB LAB',
    handle: 'github.com/july-12',
    title: 'Principal 3D Web, Technical SEO & Full-Stack Engineer',
    tagline:
      'Architecting 60 FPS WebGL/GLSL configurators, 80× organic growth SSR engines, and C-to-Browser WebSerial hardware tools.',
    location: 'Hangzhou · Global Remote',
    timezoneNote: 'UTC+8 · Async-first · Daily US Afternoon & EU Morning Overlap',
    availability: 'Available for Global Consulting & Productized 3D / SEO / Hardware-Web Builds',
    email: 'seventanyb@gmail.com',
    github: 'https://github.com/july-12',
    githubDisplay: 'github.com/july-12',
    bio: 'Full-stack & graphics engineer with 12+ years spanning Embedded C drivers, Ruby on Rails commercial ERP/e-commerce systems, large-scale WebGL/Three.js 3D design tools, and global multilingual Next.js SSR/SEO growth engines.',
    keyAchievements: [
      {
        metric: '80×',
        label: 'Global Organic Traffic',
        detail: 'Architected Coohom.com Next.js SSR & multilingual SEO platform, scaling global organic traffic 80×.',
      },
      {
        metric: '+70%',
        label: 'WebGL Scene FPS',
        detail: 'Cut draw calls by 40% & locked 55+ FPS via custom GLSL PBR shaders, batching & LOD pipelines.',
      },
      {
        metric: 'C → WebGL',
        label: 'Full-Stack & Hardware',
        detail: 'Rare end-to-end span from Embedded C & WebSerial telemetry to Rails ERP & browser 3D engines.',
      },
    ],
    philosophy: [
      {
        title: '60 FPS Graphics Engineering',
        detail: 'Cycles baked lightmaps, geometry batching, LOD, and custom GLSL PBR shaders that stay smooth on low-spec devices.',
      },
      {
        title: 'Distribution-First Architecture',
        detail: 'Every engineering investment ties to measurable growth—from 80× organic search scale to +30% 3D export conversion.',
      },
      {
        title: 'Silicon-to-Browser Full Stack',
        detail: 'Bridging C embedded protocols, WebSerial/WebHID, and Rails/Next.js business workflows into zero-install web tools.',
      },
    ],
  },
  chapters: [
    {
      id: 'overview',
      index: '01',
      label: '3D Lab Desk',
      shortLabel: 'Studio',
      propHint: 'Click ESP32 DevKit (WebSerial IMU), Ultrawide (GLB Inspector), Shader Orb, or Vinyl',
    },
    {
      id: 'projects',
      index: '02',
      label: 'Case Studies',
      shortLabel: 'Cases',
      propHint: 'Ultrawide monitor syncs 4 battle-tested growth & graphics case studies',
    },
    {
      id: 'architecture',
      index: '03',
      label: 'Full-Stack Moat',
      shortLabel: 'Stack',
      propHint: 'WebGL/GLSL · Next.js 80× SEO · Embedded C & WebSerial · Rails ERP',
    },
    {
      id: 'experience',
      index: '04',
      label: 'Track Record',
      shortLabel: 'Track',
      propHint: 'Coohom (Manycore Tech) · Uyun Software · Full-Stack & Embedded Heritage',
    },
    {
      id: 'contact',
      index: '05',
      label: 'Services & Inquiry',
      shortLabel: 'Work With Me',
      propHint: 'Productized 3D / SEO / Hardware-Web engagements & async inquiry',
    },
  ],
  services: [
    {
      id: '3d-configurator',
      badge: 'PRODUCTIZED BUILD · 2–4 WEEKS',
      title: 'Interactive 3D Product Configurator',
      turnaround: '2–4 Weeks Turnaround',
      summary:
        'High-converting Three.js / React Three Fiber 3D customizer for Shopify, automotive parts, furniture, or industrial CPQ.',
      deliverables: [
        'Cycles-baked PBR materials, real-time variant switching & dynamic SKU pricing',
        'Draco/LOD asset pipeline engineered for 55–60 FPS on mobile & desktop',
        'Clean embeddable React/Shopify SDK + live telemetry profiling',
      ],
      accentColor: '#F59E0B',
    },
    {
      id: 'technical-seo',
      badge: 'GROWTH ARCHITECTURE · 2 WEEKS',
      title: 'Next.js SSR & Programmatic SEO Overhaul',
      turnaround: '2 Weeks Sprint',
      summary:
        'Turn stagnant SPA/SaaS sites into global organic acquisition engines—backed by the Coohom.com 80× traffic architecture.',
      deliverables: [
        'SSR/SSG rendering refactor, Core Web Vitals optimization & crawl-budget governance',
        'Multilingual hreflang + scalable Programmatic SEO (pSEO) landing page architecture',
        'Automated indexing health, Schema.org JSON-LD graph & CI SEO regression checks',
      ],
      accentColor: '#38BDF8',
    },
    {
      id: 'hardware-webserial',
      badge: 'HARDWARE-WEB · 2–4 WEEKS',
      title: 'WebSerial / WebBluetooth 3D Hardware Studio',
      turnaround: '2–4 Weeks Turnaround',
      summary:
        'Zero-install browser upper-computer, configurator, and 3D attitude/oscilloscope debugger for smart hardware & IoT.',
      deliverables: [
        'Chrome WebSerial / WebHID / WebBLE binary & JSON frame protocol engine',
        'Real-time 60 FPS Three.js digital-twin visualization + GPU waveform plotter',
        'Lightweight Embedded C / ESP32 / STM32 companion framing library',
      ],
      accentColor: '#34D399',
    },
  ],
  labTools: [
    {
      id: 'hardware',
      slug: 'webserial-imu',
      badge: 'LIVE HARDWARE-WEB TOOL',
      name: 'WebSerial 3D IMU & Serial Plotter',
      shortName: 'ESP32 IMU Lab',
      summary:
        'Zero-install 60 FPS 3D attitude visualizer & multi-channel serial oscilloscope for ESP32 / STM32 / Arduino via WebSerial.',
      href: '/en/tools/webserial-imu',
    },
    {
      id: 'glb-inspector',
      slug: 'glb-inspector',
      badge: 'LIVE WEBGL SEO TOOL',
      name: '3D GLB Draw-Call & PBR Inspector',
      shortName: 'GLB Profiler',
      summary:
        '100% client-side glTF/GLB performance auditor: inspect draw calls, triangle budgets, materials, wireframe & optimization score.',
      href: '/en/tools/glb-inspector',
    },
  ],
  projects: [
    {
      id: 'coohom-seo',
      title: 'Coohom.com Global SSR & 80× Technical SEO Engine',
      subtitle: 'Koa + Next.js SSR Migration · Multilingual pSEO & Automated Crawl Governance',
      period: '2024.07 — Present',
      role: 'Lead Frontend & SEO Architect',
      impactMetrics: ['80× Organic Traffic', 'Next.js + Koa SSR', 'Global Multi-Locale'],
      situation:
        'Coohom.com serves global 3D interior design users, but legacy CSR architecture throttled search indexing and international organic growth.',
      task: 'Re-architect the global web flagship for maximum crawler visibility, sub-120ms SSR TTFB, and scalable multi-region localization.',
      highlights: [
        'Led end-to-end SSR architecture migration (Koa + Next.js) with dynamic localized routing, canonical governance, and rich Schema.org graphs.',
        'Engineered a multi-language localization delivery system powering regional content matrices across global markets.',
        'Built an automated SEO telemetry & CI inspection platform tracking indexation health, Core Web Vitals, and ranking velocity.',
      ],
      results: [
        'Indexed pages expanded dramatically, driving an 80× surge in global organic search traffic.',
        'Significantly lifted daily active visitors and qualified SaaS signups across North America, Europe, and APAC.',
      ],
      techStack: ['Next.js SSR', 'Koa', 'TypeScript', 'Programmatic SEO', 'Core Web Vitals', 'i18n Architecture'],
      accentColor: '#38BDF8',
      screenUrl: 'www.coohom.com/global-ssr-seo',
      screenCodeSnippet: [
        '// Global Localized SSR & Schema Pipeline',
        'export async function resolveLocalizedRoute(req) {',
        '  const { locale, canonical, jsonLd } = await seoRouter.match(req);',
        '  return renderSSRWithMetadata({ locale, canonical, jsonLd });',
        '}',
        '// Result: 80x Organic Traffic · 118ms SSR TTFB',
      ],
      screenTelemetry: [
        { label: 'ORGANIC', value: '80×' },
        { label: 'SSR TTFB', value: '118 ms' },
        { label: 'INDEXING', value: 'AUTO CI' },
      ],
      liveUrl: 'https://www.coohom.com',
      repoUrl: 'https://github.com/july-12',
    },
    {
      id: 'kujiale-3d-engine',
      title: 'Cloud 3D Design Tool & WebGL Rendering Optimization',
      subtitle: 'WebGL / Three.js Pipeline · Custom GLSL PBR Shaders · -40% Draw Calls',
      period: '2022.07 — 2024.06',
      role: 'Core 3D Web Engineer',
      impactMetrics: ['FPS +70% (55+ FPS)', 'Draw Calls -40%', 'Exports +30%+'],
      situation:
        'Global users building large multi-room 3D interior scenes experienced frame drops and latency on mid-to-low-spec laptops.',
      task: 'Overhaul the browser 3D rendering pipeline to deliver desktop-grade PBR realism while maintaining locked interactive framerates.',
      highlights: [
        'Optimized WebGL/Three.js pipeline via static geometry batching, multi-tier LOD, and progressive asset streaming—cutting draw calls by 40%.',
        'Authored custom GLSL PBR shaders for realistic lighting & material swaps with automatic low-spec hardware fallback.',
        'Built real-time FPS, GPU memory, and interaction latency telemetry (<100ms drag response) across global user cohorts.',
      ],
      results: [
        'Complex scene average framerate jumped +70% to 55+ FPS with interaction latency under 100ms.',
        'International user retention rose +25% and 3D design export volume grew +30%+, adopted as company-wide 3D standard.',
      ],
      techStack: ['WebGL', 'Three.js', 'GLSL Shaders', 'PBR Lighting', 'LOD / Batching', 'Performance Telemetry'],
      accentColor: '#F59E0B',
      screenUrl: 'studio.coohom.com/webgl-pbr-pipeline',
      screenCodeSnippet: [
        '// Custom GLSL PBR + Static Geometry Batching + LOD',
        'const batch = mergeStaticGeometries(sceneNodes, { maxTris: 65536 });',
        'lodController.bind(batch, { lowSpecShaderFallback: true });',
        'perfTelemetry.assert({ fps: "55+", drawCalls: "-40%" });',
        '// Retention +25% · Global Exports +30%+',
      ],
      screenTelemetry: [
        { label: 'AVG FPS', value: '55+ (+70%)' },
        { label: 'DRAW CALL', value: '-40%' },
        { label: 'EXPORTS', value: '+30%+' },
      ],
      repoUrl: 'https://github.com/july-12',
    },
    {
      id: 'uyun-topology-viz',
      title: 'In-House Large-Scale Topology Visualization Engine',
      subtitle: 'Custom Canvas/WebGL Graph Renderer · CMDB & ITSM Visual Workflow Benchmark',
      period: '2017.01 — 2021.03',
      role: 'Visualization Lead & Core Engineer',
      impactMetrics: ['Custom Graph Engine', '0-to-1 CMDB/ITSM', 'Copied by Competitors'],
      situation:
        'Enterprise IT operations teams struggled with dense, form-heavy CMDB & ITSM interfaces when diagnosing massive infrastructure graphs.',
      task: 'Design and build a proprietary high-capacity topology rendering engine and reusable visualization toolkit from scratch.',
      highlights: [
        'Engineered a custom graph & topology rendering engine supporting smooth zoom, viewport culling, and real-time impact-path tracing.',
        'Packaged visualization primitives into a shared SDK and UI toolchain adopted across multiple enterprise product lines.',
        'Reimagined visual ticket orchestration for ITSM, slashing daily incident triage steps.',
      ],
      results: [
        'Became the #1 product differentiator in enterprise sales demos and reduced customer churn.',
        'Interaction paradigm was widely emulated by competing enterprise SaaS vendors.',
      ],
      techStack: ['Custom Graph Engine', 'D3.js', 'Canvas / SVG', 'React', 'Viewport Culling', 'Enterprise SaaS'],
      accentColor: '#A78BFA',
      screenUrl: 'lab.tanyubin.dev/topology-engine',
      screenCodeSnippet: [
        '// Large-Scale CMDB Force-Clustered Topology Engine',
        'const graph = new TopologyEngine(viewport, {',
        '  layout: "force-clustered",',
        '  frustumCulling: true,',
        '  interaction: ["drilldown", "impact-trace"],',
        '}); // Industry benchmark adopted across product lines',
      ],
      screenTelemetry: [
        { label: 'ENGINE', value: 'IN-HOUSE' },
        { label: 'CULLING', value: '60 FPS' },
        { label: 'STATUS', value: 'BENCHMARK' },
      ],
      repoUrl: 'https://github.com/july-12',
    },
    {
      id: 'fullstack-erp-hardware',
      title: 'Full-Stack SaaS, Rails Auto-ERP & Embedded C Hardware Bridge',
      subtitle: 'Merchant SaaS Architecture (+30% Velocity) · Ruby on Rails ERP · Embedded C & WebSerial',
      period: 'Full-Stack Career Span',
      role: 'Full-Stack & Embedded Systems Engineer',
      impactMetrics: ['Dev Velocity +30%+', 'Rails Mall & Auto ERP', 'C Drivers → WebSerial'],
      situation:
        'Real-world commercial and hardware products demand end-to-end ownership across firmware protocols, transactional backends, and reactive UIs.',
      task: 'Deliver high-concurrency B2B SaaS platforms, transactional ERP/e-commerce backends, and hardware-to-browser diagnostic pipelines.',
      highlights: [
        'Architected Kujiale Merchant SaaS modular UI kit & CI/CD build pipeline (+30% delivery velocity across orders, settlement & catalog).',
        'Built full-stack e-commerce mall and Automotive ERP systems with Ruby on Rails covering inventory, BOM quoting, and financial settlement.',
        'Developed C embedded device drivers and modern browser WebSerial 3D telemetry bridges for plug-and-play hardware debugging.',
      ],
      results: [
        'Supports thousands of concurrent SaaS merchant tenants with 99.95% production stability.',
        'Enables solo end-to-end delivery from microcontroller C firmware up to 3D web configurators and Stripe-ready SaaS.',
      ],
      techStack: ['Ruby on Rails', 'Embedded C', 'WebSerial API', 'React / TypeScript', 'Node.js', 'PostgreSQL'],
      accentColor: '#34D399',
      screenUrl: 'lab.tanyubin.dev/webserial-fullstack',
      screenCodeSnippet: [
        '// Embedded C UART Frame -> Browser WebSerial 3D Rig',
        'for await (const packet of webSerialImuStream(port, 115200)) {',
        '  devBoardPivot.rotation.set(packet.pitchRad, packet.yawRad, packet.rollRad);',
        '  oscilloscope.pushSample(packet);',
        '}',
        '// Silicon -> Rails/Next.js -> 60 FPS WebGL',
      ],
      screenTelemetry: [
        { label: 'VELOCITY', value: '+30%+' },
        { label: 'SERIAL', value: '115200 BD' },
        { label: 'STACK', value: 'C → WEB3D' },
      ],
      repoUrl: 'https://github.com/july-12',
    },
  ],
  skillGroups: [
    {
      category: '3D Graphics, Shaders & Visualization',
      summary: 'Production WebGL pipelines, Cycles lightmap baking, custom GLSL & large-scale graph engines',
      items: [
        { name: 'Three.js / React Three Fiber', level: 'Expert' },
        { name: 'GLSL Shaders / PBR / Baked GI', level: 'Expert' },
        { name: 'Draw-Call / LOD / Draco Pipeline', level: 'Expert' },
        { name: 'D3.js / Custom Topology Engine', level: 'Expert' },
      ],
    },
    {
      category: 'Global Technical SEO & Next.js Architecture',
      summary: ' Proven 80× organic growth architecture, multilingual pSEO & Core Web Vitals governance',
      items: [
        { name: 'Next.js App Router (SSR / SSG)', level: 'Expert' },
        { name: 'Multilingual Programmatic SEO', level: 'Expert' },
        { name: 'Schema.org JSON-LD & Crawl CI', level: 'Expert' },
        { name: 'React / TypeScript Design Systems', level: 'Expert' },
      ],
    },
    {
      category: 'Full-Stack Rails & Embedded Hardware-Web',
      summary: 'End-to-end product execution from C drivers & WebSerial to transactional ERP & SaaS backends',
      items: [
        { name: 'Embedded C Drivers / UART / IMU', level: 'Advanced' },
        { name: 'WebSerial / WebHID / WebBLE', level: 'Expert' },
        { name: 'Ruby on Rails (E-Commerce / ERP)', level: 'Advanced' },
        { name: 'Node.js / Koa / Docker / PostgreSQL', level: 'Expert' },
      ],
    },
  ],
  experiences: [
    {
      company: 'Manycore Tech (Kujiale / Coohom)',
      role: 'Senior Frontend & 3D/SEO Architect',
      period: '2021.04 — Present',
      location: 'Hangzhou',
      techStack: ['Next.js', 'TypeScript', 'Three.js', 'WebGL / GLSL', 'Koa', 'Node.js'],
      highlights: [
        'Spearheaded Coohom.com global SSR & multilingual SEO overhaul, driving an 80× increase in organic search traffic.',
        'Optimized cloud 3D design tool & panorama editor (+70% FPS to 55+, -40% draw calls), lifting global exports by +30%+.',
        'Led modular architecture evolution for the SaaS Merchant Console across orders, settlement & catalog (+30% engineering velocity).',
      ],
    },
    {
      company: 'Uyun Software',
      role: 'Senior Engineer & Visualization Lead',
      period: '2016.07 — 2021.03',
      location: 'Hangzhou',
      techStack: ['React', 'TypeScript', 'D3.js', 'Canvas / Topology Engine'],
      highlights: [
        'Co-architected core enterprise CMDB & ITSM SaaS platforms from 0 to 1.',
        'Created an in-house large-scale topology rendering engine that became an industry UX benchmark imitated by competitors.',
      ],
    },
    {
      company: 'Early Full-Stack & Embedded Engineering',
      role: 'Embedded C & Ruby on Rails Full-Stack Developer',
      period: '2012 — 2016',
      location: 'China',
      techStack: ['C', 'Embedded Drivers', 'Ruby on Rails', 'PostgreSQL', 'ERP / E-Commerce'],
      highlights: [
        'Developed low-level C embedded hardware drivers grounded in Electronic Information Engineering.',
        'Built full-stack commercial e-commerce storefronts and custom Automotive ERP software using Ruby on Rails.',
      ],
    },
  ],
  education: [
    {
      school: 'Taiyuan Institute of Technology',
      degree: 'B.Eng.',
      major: 'Electronic Information Engineering',
      period: '2008 — 2012',
    },
  ],
};

const ZH_CONFIG: PortfolioConfig = {
  locale: 'zh',
  siteUrl: SITE_URL,
  seo: {
    title: '谭羽斌 · 独立全栈与 3D 图形技术顾问 | WebGL · 海外 SEO 增长 · 软硬结合',
    description:
      '全栈与 Web 3D 图形工程师。主导 Coohom.com 海外官网 SSR/SEO 升级实现 80 倍自然流量增长，3D 复杂场景 FPS 提升 70%，专注海外 3D 选配器、技术 SEO 与 WebSerial 软硬结合工具研发。',
    keywords: [
      'Three.js 独立开发者',
      'WebGL GLSL 渲染优化',
      '3D 产品选配器定制',
      'Next.js 海外技术 SEO 顾问',
      '程序化 SEO 架构',
      'WebSerial 网页串口上位机',
      '软硬结合全栈工程师',
    ],
  },
  profile: {
    name: '谭羽斌',
    displayName: '谭羽斌 · Tan Yubin',
    englishName: 'TAN YUBIN',
    brandLabel: 'TAN YUBIN · 3D 与软硬协同实验室',
    handle: 'github.com/july-12',
    title: '独立全栈技术顾问 · 3D 图形 / 海外增长 SEO / 软硬结合',
    tagline:
      '打造 60 FPS WebGL/GLSL 交互产品、80 倍自然增长的多语言 SSR/SEO 引擎，以及 C 嵌入式直连浏览器的 WebSerial 硬件工具。',
    location: '杭州 · 面向全球远程合作',
    timezoneNote: 'UTC+8 · 异步高效交付 · 每日覆盖北美下午与欧洲工作时段',
    availability: '开放海外 3D 交互定制 · 技术 SEO 增长顾问 · 软硬结合工具合作',
    email: 'seventanyb@gmail.com',
    github: 'https://github.com/july-12',
    githubDisplay: 'github.com/july-12',
    bio: '12 年+ 跨界全栈工程师：从电子信息工程与 C 语言嵌入式驱动起步，用 Ruby on Rails 独立交付过电商商城与汽车 ERP，后在优云与酷家乐（群核科技）深耕大规模拓扑引擎、WebGL/Three.js 3D 设计工具及全球多语言 SEO 增长架构。',
    keyAchievements: [
      {
        metric: '80×',
        label: '海外自然流量增长',
        detail: '主导 coohom.com Next.js SSR 与多语言程序化 SEO 改造，推动全球自然搜索流量 80 倍跃升。',
      },
      {
        metric: '+70%',
        label: '3D 复杂场景帧率',
        detail: 'Draw Call 降低 40%、稳定 55+ FPS，自定义 GLSL PBR 着色器助力国际方案导出量 +30%+。',
      },
      {
        metric: 'C → Web3D',
        label: '软硬全栈闭环',
        detail: '横跨 C 嵌入式通信、WebSerial 浏览器上位机、Rails 商业 ERP 与 3D 图形渲染的稀缺闭环能力。',
      },
    ],
    philosophy: [
      {
        title: '电影级烘焙光影与 60FPS 工程化',
        detail: '结合 Blender Cycles 光照烘焙、几何合批、LOD 与自定义 GLSL，兼顾物理质感与中低端设备流畅度。',
      },
      {
        title: '自带流量分发基因的技术架构',
        detail: '拒绝自嗨式编码——用海外多语言 SSR、结构化 Schema 与核心 Web Vitals 直接撬动自然获客与转化。',
      },
      {
        title: '从芯片串口到商业 SaaS 单兵闭环',
        detail: '打通嵌入式 C 固件协议、WebSerial 实时 3D 姿态调试与全栈订单商业逻辑。',
      },
    ],
  },
  chapters: [
    {
      id: 'overview',
      index: '01',
      label: '极客书桌',
      shortLabel: 'Studio',
      propHint: '点击桌面 ESP32 开发板（WebSerial 姿态仪）、带鱼屏（GLB 检视器）、材质球或黑胶互动',
    },
    {
      id: 'projects',
      index: '02',
      label: '代表案例',
      shortLabel: '案例',
      propHint: '曲面带鱼屏实时同步 4 大增长、图形与全栈实战案例',
    },
    {
      id: 'architecture',
      index: '03',
      label: '全栈壁垒',
      shortLabel: '技术栈',
      propHint: 'WebGL/GLSL · 海外 80× SEO · C 嵌入式 & WebSerial · Rails ERP',
    },
    {
      id: 'experience',
      index: '04',
      label: '履历沉淀',
      shortLabel: '履历',
      propHint: '酷家乐（群核科技）· 优云软件 · 早期 C 嵌入式与 Rails 全栈历程',
    },
    {
      id: 'contact',
      index: '05',
      label: '服务与合作',
      shortLabel: '合作',
      propHint: '3 类标准化技术服务包与异步邮件合作询盘',
    },
  ],
  services: [
    {
      id: '3d-configurator',
      badge: '标准化定制 · 2–4 周交付',
      title: '海外独立站 3D 产品选配器（3D Configurator）',
      turnaround: '2–4 周交付',
      summary: '面向跨境 DTC 品牌、汽车改装件、定制家居与工业品的 Three.js 实时材质配件选配与自动报价（CPQ）组件。',
      deliverables: [
        'Blender Cycles 烘焙光影 + PBR 实时材质切换与动态 SKU 报价映射',
        'Draco 压缩与分级 LOD 管线，保障桌面与移动端稳定 55–60 FPS',
        '即插即用的 Shopify / Next.js 嵌入 SDK 与性能监控',
      ],
      accentColor: '#F59E0B',
    },
    {
      id: 'technical-seo',
      badge: '增长架构改造 · 2 周冲刺',
      title: '出海 SaaS Next.js SSR 与程序化 SEO 架构升级',
      turnaround: '2 周专项冲刺',
      summary: '复用 coohom.com 80 倍自然流量增长实战经验，解决出海站点收录停滞、多语言权重分散与加载性能瓶颈。',
      deliverables: [
        'SSR/SSG 渲染架构改造、Core Web Vitals 核心指标治理与爬虫预算优化',
        '全球多语言 hreflang 矩阵与高转化程序化落地页（pSEO）模板生成体系',
        'Schema.org JSON-LD 结构化图谱与自动化收录健康巡检',
      ],
      accentColor: '#38BDF8',
    },
    {
      id: 'hardware-webserial',
      badge: '软硬结合 · 2–4 周交付',
      title: 'WebSerial / WebBluetooth 3D 硬件可视化上位机',
      turnaround: '2–4 周交付',
      summary: '为出海智能硬件、传感器、客制化外设打造「免安装、插线即用」的浏览器 3D 数字孪生配置台与示波器。',
      deliverables: [
        '基于原生 WebSerial / WebHID / WebBLE 的高可靠二进制与 JSON 帧通信层',
        '60 FPS Three.js 实时 3D 姿态数字孪生联动 + 高性能多通道波形绘制',
        '配套嵌入式 C（ESP32 / STM32）轻量级串口协议封装头文件',
      ],
      accentColor: '#34D399',
    },
  ],
  labTools: [
    {
      id: 'hardware',
      slug: 'webserial-imu',
      badge: '软硬结合在线工具',
      name: 'WebSerial 3D 姿态仪与串口波形调试台',
      shortName: 'ESP32 姿态实验室',
      summary: '免安装连接 ESP32 / STM32 / Arduino，浏览器实时渲染 60 FPS 6 轴 IMU 3D 姿态与多通道示波器波形。',
      href: '/zh/tools/webserial-imu',
    },
    {
      id: 'glb-inspector',
      slug: 'glb-inspector',
      badge: 'WebGL 性能在线工具',
      name: '3D GLB Draw-Call 与 PBR 性能体检器',
      shortName: 'GLB 性能体检',
      summary: '100% 浏览器本地运行的 glTF/GLB 模型性能审计工具：秒测 Draw Call、面数预算、材质拓扑与优化评分。',
      href: '/zh/tools/glb-inspector',
    },
  ],
  projects: [
    {
      id: 'coohom-seo',
      title: '酷家乐海外官网（coohom.com）SSR 与 80 倍 SEO 增长架构',
      subtitle: 'Koa + Next.js SSR 架构升级 · 全球多语言程序化落地页与自动化巡检',
      period: '2024.07 — 至今',
      role: '前端与 SEO 技术负责人',
      impactMetrics: ['自然流量 80 倍增长', 'Koa + Next.js SSR', '全球多语言矩阵'],
      situation: 'coohom.com 是面向全球市场的 3D 设计 SaaS 核心入口，原架构爬虫可读性弱，海外收录与自然流量长期停滞。',
      task: '主导全栈 SSR 与国际化 SEO 基础设施重构，系统性打通全球搜索引擎自然获客飞轮。',
      highlights: [
        '主导完成 Koa + Next.js SSR 架构改造，构建动态多语言路由、Canonical 与结构化 JSON-LD 元数据体系。',
        '搭建全球多区域本地化站点投放系统，支撑高意图长尾词矩阵扩展。',
        '自研 SEO 自动化监控与 CI 巡检平台，持续追踪索引健康度、TTFB 与核心排名。',
      ],
      results: [
        '搜索引擎收录页面规模大幅跃升，推动全球自然搜索流量实现 80 倍增长。',
        '海外日活访客与高意向潜客转化率显著提升，成为全球化低成本获客核心引擎。',
      ],
      techStack: ['Next.js SSR', 'Koa', 'TypeScript', 'Programmatic SEO', 'Core Web Vitals', 'i18n'],
      accentColor: '#38BDF8',
      screenUrl: 'www.coohom.com/global-ssr-seo',
      screenCodeSnippet: [
        '// Global Localized SSR & Schema Pipeline',
        'export async function resolveLocalizedRoute(req) {',
        '  const { locale, canonical, jsonLd } = await seoRouter.match(req);',
        '  return renderSSRWithMetadata({ locale, canonical, jsonLd });',
        '}',
        '// Organic Traffic: 80x Growth · SSR TTFB: 118ms',
      ],
      screenTelemetry: [
        { label: 'ORGANIC', value: '80×' },
        { label: 'SSR TTFB', value: '118 ms' },
        { label: 'INDEXING', value: 'AUTO CI' },
      ],
      liveUrl: 'https://www.coohom.com',
      repoUrl: 'https://github.com/july-12',
    },
    {
      id: 'kujiale-3d-engine',
      title: '云端 3D 可视化设计工具与 WebGL 渲染管线优化',
      subtitle: '几何合批与分级 LOD · 自定义 GLSL PBR 着色器 · Draw Call 降低 40%',
      period: '2022.07 — 2024.06',
      role: '3D 前端核心开发',
      impactMetrics: ['复杂场景 FPS +70%', 'Draw Call -40%', '方案导出量 +30%+'],
      situation: '全球用户在浏览器内编辑大规模 3D 室内场景时，中低端笔记本普遍面临掉帧卡顿与画质妥协。',
      task: '深度治理 WebGL / Three.js 渲染管线，兼顾 PBR 真实光影表现与低配设备流畅交互。',
      highlights: [
        '落地静态几何体合批、多级 LOD 与模型按需流式懒加载，核心场景 Draw Call 减少 40%。',
        '编写自定义 GLSL PBR 着色器实现实时光照预览与材质秒切，并提供低配自适应渲染降级。',
        '构建线上 FPS、显存与交互延迟（<100ms）监控闭环，沉淀内部《3D 渲染优化最佳实践》。',
      ],
      results: [
        '复杂场景平均帧率提升 70% 稳定至 55+ FPS，拖拽交互延迟控制在 100ms 内。',
        '国际市场用户留存率提升 25%，方案导出转化量提升 30%+。',
      ],
      techStack: ['WebGL', 'Three.js', 'GLSL Shaders', 'PBR Lighting', 'LOD / Batching', 'TypeScript'],
      accentColor: '#F59E0B',
      screenUrl: 'studio.coohom.com/webgl-pbr-pipeline',
      screenCodeSnippet: [
        '// Custom GLSL PBR + Static Geometry Batching + LOD',
        'const batch = mergeStaticGeometries(sceneNodes, { maxTris: 65536 });',
        'lodController.bind(batch, { lowSpecShaderFallback: true });',
        'perfTelemetry.assert({ fps: "55+", drawCalls: "-40%" });',
        '// Retention +25% · Global Exports +30%+',
      ],
      screenTelemetry: [
        { label: 'AVG FPS', value: '55+ (+70%)' },
        { label: 'DRAW CALL', value: '-40%' },
        { label: 'EXPORTS', value: '+30%+' },
      ],
      repoUrl: 'https://github.com/july-12',
    },
    {
      id: 'uyun-topology-viz',
      title: '自研大规模拓扑可视化引擎与图形编排工具链',
      subtitle: '高性能图渲染引擎 · CMDB / ITSM 行业标杆交互体验',
      period: '2017.01 — 2021.03',
      role: '可视化负责人 & 核心开发',
      impactMetrics: ['自研拓扑渲染引擎', 'CMDB / ITSM 0 到 1', '行业标杆被竞品模仿'],
      situation: '传统企业级运维软件界面晦涩、大规模资产依赖关系难以直观排查，导致客户上手成本高。',
      task: '从 0 自研大规模资产拓扑渲染引擎与流程编排组件库，重塑产品核心竞争力。',
      highlights: [
        '自研支持视口裁剪与力导向聚类的拓扑渲染引擎，实现海量节点流畅缩放与故障链路追踪。',
        '将图形交互能力封装为标准化可视化 SDK，赋能多条企业级 SaaS 产品线复用。',
        '重构 ITSM 工单图形化流转编排器，大幅缩短日常故障排查路径。',
      ],
      results: [
        '图形化交互跃升为销售签约的核心差异化卖点，显著降低客户流失率。',
        '交互范式被多家同行竞品模仿，确立细分领域技术标杆地位。',
      ],
      techStack: ['自研拓扑引擎', 'D3.js', 'Canvas / SVG', 'React', '视口裁剪', '企业级 SaaS'],
      accentColor: '#A78BFA',
      screenUrl: 'lab.tanyubin.dev/topology-engine',
      screenCodeSnippet: [
        '// Large-Scale CMDB Force-Clustered Topology Engine',
        'const graph = new TopologyEngine(viewport, {',
        '  layout: "force-clustered",',
        '  frustumCulling: true,',
        '  interaction: ["drilldown", "impact-trace"],',
        '}); // Industry benchmark adopted across product lines',
      ],
      screenTelemetry: [
        { label: 'ENGINE', value: 'IN-HOUSE' },
        { label: 'CULLING', value: '60 FPS' },
        { label: 'STATUS', value: 'BENCHMARK' },
      ],
      repoUrl: 'https://github.com/july-12',
    },
    {
      id: 'fullstack-erp-hardware',
      title: '全栈商业系统（Rails 商城/汽车 ERP）与 C 嵌入式软硬协同',
      subtitle: '高并发商家后台（研效 +30%）· Ruby on Rails 汽车 ERP · C 驱动与 WebSerial',
      period: '全栈技术跨度沉淀',
      role: '全栈与嵌入式系统工程师',
      impactMetrics: ['SaaS 研效 +30%+', 'Rails 商城与汽车 ERP', 'C 驱动 → WebSerial'],
      situation: '独立交付高价值商业软件与智能硬件工具，需要打通底层硬件协议、复杂资金库存后端与现代 3D 前端的全链路能力。',
      task: '构建高并发 B2B 商家系统、汽车行业 ERP 业务闭环，以及浏览器直连硬件的实时 3D 调试工具。',
      highlights: [
        '主导酷家乐 SaaS 商家后台模块化 UI 库与工程化改造（覆盖订单、结算、商品），团队交付效率提升 30%+。',
        '使用 Ruby on Rails 全栈独立开发电商商城与汽车 ERP 软件，沉淀深厚的进销存、BOM 报价与财务结算建模经验。',
        '具备电子信息与 C 嵌入式驱动开发功底，实现微控制器串口协议与 Chrome WebSerial 3D 姿态界面的零安装直连。',
      ],
      results: [
        '稳定支撑数千 SaaS 商家高并发在线协同（99.95% 可用性）。',
        '形成「芯片 C 固件 → 全栈业务后端 → WebGL 3D 交互 → 海外 SEO 获客」的一人成军交付闭环。',
      ],
      techStack: ['Ruby on Rails', 'Embedded C', 'WebSerial API', 'React / TypeScript', 'Node.js', 'PostgreSQL'],
      accentColor: '#34D399',
      screenUrl: 'lab.tanyubin.dev/webserial-fullstack',
      screenCodeSnippet: [
        '// Embedded C UART Frame -> Browser WebSerial 3D Rig',
        'for await (const packet of webSerialImuStream(port, 115200)) {',
        '  devBoardPivot.rotation.set(packet.pitchRad, packet.yawRad, packet.rollRad);',
        '  oscilloscope.pushSample(packet);',
        '}',
        '// Silicon -> Rails/Next.js -> 60 FPS WebGL',
      ],
      screenTelemetry: [
        { label: 'VELOCITY', value: '+30%+' },
        { label: 'SERIAL', value: '115200 BD' },
        { label: 'STACK', value: 'C → WEB3D' },
      ],
      repoUrl: 'https://github.com/july-12',
    },
  ],
  skillGroups: [
    {
      category: '3D 图形渲染与大规模可视化',
      summary: 'WebGL 渲染管线优化、Blender 光影烘焙、自定义 GLSL 与自研拓扑图引擎',
      items: [
        { name: 'Three.js / React Three Fiber', level: 'Expert' },
        { name: 'GLSL 着色器 / PBR / Cycles 烘焙', level: 'Expert' },
        { name: 'Draw-Call 合批 / LOD / Draco', level: 'Expert' },
        { name: 'D3.js / 自研拓扑可视化引擎', level: 'Expert' },
      ],
    },
    {
      category: '海外技术 SEO 与 Next.js 全栈架构',
      summary: '80 倍海外自然流量实战、多语言程序化 SEO (pSEO) 与 Core Web Vitals 治理',
      items: [
        { name: 'Next.js App Router (SSR / SSG)', level: 'Expert' },
        { name: '多语言程序化 SEO (pSEO)', level: 'Expert' },
        { name: 'Schema.org JSON-LD 与索引监控', level: 'Expert' },
        { name: 'React / TypeScript 组件体系', level: 'Expert' },
      ],
    },
    {
      category: '商业全栈（Rails）与软硬结合（C / WebSerial）',
      summary: '从微控制器 C 驱动与串口协议，到电商/汽车 ERP 复杂业务建模的单兵闭环',
      items: [
        { name: 'C 语言嵌入式驱动 / UART / IMU', level: 'Advanced' },
        { name: 'WebSerial / WebHID / WebBLE', level: 'Expert' },
        { name: 'Ruby on Rails（电商商城 / 汽车 ERP）', level: 'Advanced' },
        { name: 'Node.js / Koa / Docker / PostgreSQL', level: 'Expert' },
      ],
    },
  ],
  experiences: [
    {
      company: '酷家乐（群核科技 / Coohom）',
      role: '资深前端工程师 & SEO / 3D 核心架构',
      period: '2021.04 — 至今',
      location: '杭州',
      techStack: ['Next.js', 'TypeScript', 'Three.js', 'WebGL / GLSL', 'Koa', 'Node.js'],
      highlights: [
        '主导海外官网 coohom.com SSR 与多语言 SEO 架构升级，推动全球自然搜索流量实现 80 倍增长。',
        '负责云端 3D 设计工具与全景编辑器渲染优化（Draw Call 降 40%、FPS +70% 至 55+），国际方案导出量提升 30%+。',
        '推动 SaaS 商家后台模块化与内部 UI 库演进，核心业务（订单/结算/商品）研发效率提升 30%+。',
      ],
    },
    {
      company: '杭州优云软件',
      role: '资深前端工程师 & 可视化负责人',
      period: '2016.07 — 2021.03',
      location: '杭州',
      techStack: ['React', 'TypeScript', 'D3.js', '自研拓扑渲染引擎'],
      highlights: [
        '核心参与企业级运维产品线（CMDB、ITSM）从 0 到 1 的架构设计与研发。',
        '主导自研大规模拓扑关系可视化引擎与组件工具链，成为核心销售竞争力并被多家行业竞品模仿。',
      ],
    },
    {
      company: '早期全栈与嵌入式研发经历',
      role: 'C 嵌入式驱动 & Ruby on Rails 全栈工程师',
      period: '2012 — 2016',
      location: '中国',
      techStack: ['C 语言', '嵌入式硬件驱动', 'Ruby on Rails', 'PostgreSQL', '汽车 ERP / 电商'],
      highlights: [
        '结合电子信息工程科班背景，从事 C 语言嵌入式底层硬件驱动与串口通信开发。',
        '使用 Ruby on Rails 全栈独立研发在线商城系统与汽车行业 ERP 管理软件。',
      ],
    },
  ],
  education: [
    {
      school: '太原工业学院',
      degree: '工学学士',
      major: '电子信息工程',
      period: '2008 — 2012',
    },
  ],
};

export function getPortfolioConfig(locale: Locale): PortfolioConfig {
  return locale === 'zh' ? ZH_CONFIG : EN_CONFIG;
}
