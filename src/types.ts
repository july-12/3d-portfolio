export type Locale = 'en' | 'zh';

export type WorldMode = 'studio' | 'gallery';

export type SectionId = 'overview' | 'projects' | 'architecture' | 'experience' | 'contact';

export type LightingMode = 'sunset' | 'night' | 'day';

export type ViewMode = '3d' | 'dossier';

export type CameraMode = 'guided' | 'orbit';

export type MascotMood = 'idle' | 'happy' | 'coding' | 'wink';

export type ShaderPresetId = 'hologram' | 'topology' | 'liquid' | 'gold';

export type ActiveLabTool = null | 'hardware' | 'glb-inspector';

export type LightmapDebugMode = 0 | 1 | 2 | 3 | 4 | 5;

export interface RgbGiMixState {
  windowIntensity: number;
  windowColor: string;
  lampIntensity: number;
  lampColor: string;
  stripIntensity: number;
  stripColor: string;
  debugMode: LightmapDebugMode;
}

export interface ImuTelemetry {
  pitch: number;
  roll: number;
  yaw: number;
  hz: number;
  source: 'simulated' | 'webserial' | 'manual';
  connected: boolean;
  packets: number;
}

export interface SceneMetrics {
  fps: number;
  drawCalls: number;
  triangles: number;
  geometries: number;
  cameraPos: [number, number, number];
}
