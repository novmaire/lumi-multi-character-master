import type { FaceAccent, FaceParams } from './engine';

export type EyeDesignId =
  | 'original_lumi'
  | 'doll_eyes'
  | 'kawaii_eyes'
  | 'sweet_anime'
  | 'dreamy_eyes';

// Keep FaceStyleId alias for compatibility with existing imports
export type FaceStyleId = EyeDesignId;

export type BrowShapeMode = 'default' | 'natural' | 'arched' | 'straight' | 'soft';

export type ExpressionKey =
  | 'netral'
  | 'senyum'
  | 'senang'
  | 'tertawa'
  | 'sedih'
  | 'menangis'
  | 'marah'
  | 'kesal'
  | 'terkejut'
  | 'takut'
  | 'bingung'
  | 'malu'
  | 'panik'
  | 'curiga'
  | 'bosan'
  | 'jutek'
  | 'berbicara';

export type EyeArchetype =
  | 'default'
  | 'male_friendly'
  | 'male_cool'
  | 'male_stern'
  | 'male_casual'
  | 'female_adult'
  | 'female_elegant'
  | 'child_innocent'
  | 'elder_warm';

export type NoseStyleMode = 'default' | 'subtle' | 'button' | 'straight' | 'broad';
export type MouthStyleMode = 'default' | 'soft' | 'thin' | 'full' | 'gentle_arc';
export type BeautyMolePlacement = 'none' | 'left_cheek' | 'right_cheek' | 'under_eye';
export type FacialHairStyle = 'none' | 'stubble' | 'mustache' | 'goatee' | 'full_beard';

export interface CustomFacePngConfig {
  assetId: string;
  fileName: string;
  offsetX: number;      // -0.45 .. 0.45
  offsetY: number;      // -0.45 .. 0.45
  scale: number;        // 0.4 .. 1.8
  rotationDeg: number;  // -45 .. 45
  mode: 'static' | 'overlay_eyes_mouth';
}

export interface EyeCustomConfig {
  size: number;               // 0.78 .. 1.26 (default 1.0)
  width: number;              // 0.78 .. 1.26 (default 1.0)
  height: number;             // 0.75 .. 1.28 (default 1.0)
  spacing: number;            // 0.82 .. 1.22 (default 1.0)
  offsetX: number;            // -16 .. 16 (base 512 px units, default 0)
  offsetY: number;            // -18 .. 18 (base 512 px units, default 0)
  tiltDeg: number;            // -16 .. 16 (default 0)
  irisColor: string;          // 'default' or '#hex'
  irisSize: number;           // 0.76 .. 1.24 (default 1.0)
  pupilSize: number;          // 0.65 .. 1.35 (default 1.0)
  lashLength: number;         // 0.65 .. 1.45 (default 1.0)
  lashThickness: number;      // 0.65 .. 1.45 (default 1.0)
  highlightIntensity: number; // 0.0 .. 1.4 (default 1.0)
  browShape: BrowShapeMode;   // default | natural | arched | straight | soft
  browThickness: number;      // 0.65 .. 1.45 (default 1.0)
  blushIntensity: number;     // 0.0 .. 1.4 (default 1.0)
  // Stage B extended manual & library controls (optional for 100% Lumi backward-compatibility)
  skinColor?: string;
  eyeArchetype?: EyeArchetype;
  lashesEnabled?: boolean;
  browLength?: number;
  browOffsetY?: number;
  browTiltDeg?: number;
  browColor?: string;
  noseStyle?: NoseStyleMode;
  noseSize?: number;
  noseOffsetY?: number;
  mouthStyle?: MouthStyleMode;
  mouthSize?: number;
  mouthOffsetY?: number;
  lipColor?: string;
  blushColor?: string;
  freckles?: boolean;
  beautyMole?: BeautyMolePlacement;
  wrinkles?: number;
  facialHair?: FacialHairStyle;
  facialHairColor?: string;
  customFacePng?: CustomFacePngConfig | null;
}

export const DEFAULT_EYE_CUSTOM_CONFIG: EyeCustomConfig = {
  size: 1.0,
  width: 1.0,
  height: 1.0,
  spacing: 1.0,
  offsetX: 0,
  offsetY: 0,
  tiltDeg: 0,
  irisColor: 'default',
  irisSize: 1.0,
  pupilSize: 1.0,
  lashLength: 1.0,
  lashThickness: 1.0,
  highlightIntensity: 1.0,
  browShape: 'default',
  browThickness: 1.0,
  blushIntensity: 1.0,
};

export interface EyeDesignOption {
  id: EyeDesignId;
  label: string;
  subtitle: string;
  defaultIrisHex: string;
}

export const EYE_DESIGN_OPTIONS: EyeDesignOption[] = [
  {
    id: 'original_lumi',
    label: 'Original Lumi',
    subtitle: 'Mata bulat manis asli Lumi',
    defaultIrisHex: '#281e22',
  },
  {
    id: 'doll_eyes',
    label: 'Doll Eyes',
    subtitle: 'Almond besar, bulu mata lentik & elegan',
    defaultIrisHex: '#100e12',
  },
  {
    id: 'kawaii_eyes',
    label: 'Kawaii Eyes',
    subtitle: 'Bulat besar, cokelat hangat & kilau hati',
    defaultIrisHex: '#2f1c18',
  },
  {
    id: 'sweet_anime',
    label: 'Sweet Anime Eyes',
    subtitle: 'Almond runcing, gradasi abu & kilau bintang',
    defaultIrisHex: '#18161d',
  },
  {
    id: 'dreamy_eyes',
    label: 'Dreamy Eyes',
    subtitle: 'Sayu pink sakura, pupil V & bulu mata runcing',
    defaultIrisHex: '#d48fb0',
  },
];

// Alias for existing UI imports
export const FACE_STYLE_OPTIONS = EYE_DESIGN_OPTIONS;

export const IRIS_COLOR_SWATCHES: Array<{ label: string; value: string; swatch: string }> = [
  { label: 'Bawaan', value: 'default', swatch: 'linear-gradient(135deg, #2d2226 50%, #d482b6 50%)' },
  { label: 'Hitam Obsidian', value: '#121015', swatch: '#121015' },
  { label: 'Cokelat Mocha', value: '#3b241d', swatch: '#3b241d' },
  { label: 'Pink Sakura', value: '#d47cb2', swatch: '#d47cb2' },
  { label: 'Ungu Lavender', value: '#8d6cc4', swatch: '#8d6cc4' },
  { label: 'Biru Langit', value: '#4e84c4', swatch: '#4e84c4' },
  { label: 'Hijau Mint', value: '#4a9880', swatch: '#4a9880' },
  { label: 'Amber Madu', value: '#b87634', swatch: '#b87634' },
];

export const BROW_SHAPE_OPTIONS: Array<{ id: BrowShapeMode; label: string }> = [
  { id: 'default', label: 'Bawaan' },
  { id: 'natural', label: 'Natural' },
  { id: 'arched', label: 'Melengkung' },
  { id: 'straight', label: 'Lurus' },
  { id: 'soft', label: 'Lembut' },
];

export const DEFAULT_FACE_STYLE: EyeDesignId = 'sweet_anime';

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export function sanitizeFaceStyle(style: unknown): EyeDesignId {
  if (typeof style !== 'string') return DEFAULT_FACE_STYLE;
  if (EYE_DESIGN_OPTIONS.some((f) => f.id === style)) {
    return style as EyeDesignId;
  }
  // Seamless upgrade from earlier style IDs
  const legacyMap: Record<string, EyeDesignId> = {
    lumi_classic: 'original_lumi',
    doe_lashes: 'doll_eyes',
    soft_uwu: 'kawaii_eyes',
    starlight_anime: 'sweet_anime',
    sakura_gaze: 'dreamy_eyes',
  };
  return legacyMap[style] ?? DEFAULT_FACE_STYLE;
}

const VALID_ARCHETYPES: EyeArchetype[] = [
  'default',
  'male_friendly',
  'male_cool',
  'male_stern',
  'male_casual',
  'female_adult',
  'female_elegant',
  'child_innocent',
  'elder_warm',
];
const VALID_NOSE: NoseStyleMode[] = ['default', 'subtle', 'button', 'straight', 'broad'];
const VALID_MOUTH: MouthStyleMode[] = ['default', 'soft', 'thin', 'full', 'gentle_arc'];
const VALID_MOLE: BeautyMolePlacement[] = ['none', 'left_cheek', 'right_cheek', 'under_eye'];
const VALID_FACIAL_HAIR: FacialHairStyle[] = ['none', 'stubble', 'mustache', 'goatee', 'full_beard'];

function sanitizeCustomPngConfig(raw: unknown): CustomFacePngConfig | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<CustomFacePngConfig>;
  if (typeof r.assetId !== 'string' || !r.assetId.trim()) return null;
  return {
    assetId: r.assetId.trim(),
    fileName: typeof r.fileName === 'string' && r.fileName.trim() ? r.fileName.trim() : 'wajah-kustom.png',
    offsetX: clamp(typeof r.offsetX === 'number' && Number.isFinite(r.offsetX) ? r.offsetX : 0, -0.45, 0.45),
    offsetY: clamp(typeof r.offsetY === 'number' && Number.isFinite(r.offsetY) ? r.offsetY : 0, -0.45, 0.45),
    scale: clamp(typeof r.scale === 'number' && Number.isFinite(r.scale) ? r.scale : 1, 0.4, 1.8),
    rotationDeg: clamp(typeof r.rotationDeg === 'number' && Number.isFinite(r.rotationDeg) ? r.rotationDeg : 0, -45, 45),
    mode: r.mode === 'overlay_eyes_mouth' ? 'overlay_eyes_mouth' : 'static',
  };
}

export function sanitizeEyeCustomConfig(raw: Partial<EyeCustomConfig> | undefined): EyeCustomConfig {
  const validBrow: BrowShapeMode[] = ['default', 'natural', 'arched', 'straight', 'soft'];
  const irisRaw = typeof raw?.irisColor === 'string' ? raw.irisColor.trim() : 'default';
  const irisColor =
    irisRaw === 'default' || /^#[0-9a-fA-F]{6}$/.test(irisRaw) ? irisRaw : 'default';

  const base: EyeCustomConfig = {
    size: clamp(raw?.size ?? DEFAULT_EYE_CUSTOM_CONFIG.size, 0.78, 1.26),
    width: clamp(raw?.width ?? DEFAULT_EYE_CUSTOM_CONFIG.width, 0.78, 1.26),
    height: clamp(raw?.height ?? DEFAULT_EYE_CUSTOM_CONFIG.height, 0.75, 1.28),
    spacing: clamp(raw?.spacing ?? DEFAULT_EYE_CUSTOM_CONFIG.spacing, 0.82, 1.22),
    offsetX: clamp(raw?.offsetX ?? DEFAULT_EYE_CUSTOM_CONFIG.offsetX, -16, 16),
    offsetY: clamp(raw?.offsetY ?? DEFAULT_EYE_CUSTOM_CONFIG.offsetY, -18, 18),
    tiltDeg: clamp(raw?.tiltDeg ?? DEFAULT_EYE_CUSTOM_CONFIG.tiltDeg, -16, 16),
    irisColor,
    irisSize: clamp(raw?.irisSize ?? DEFAULT_EYE_CUSTOM_CONFIG.irisSize, 0.76, 1.24),
    pupilSize: clamp(raw?.pupilSize ?? DEFAULT_EYE_CUSTOM_CONFIG.pupilSize, 0.65, 1.35),
    lashLength: clamp(raw?.lashLength ?? DEFAULT_EYE_CUSTOM_CONFIG.lashLength, 0.65, 1.45),
    lashThickness: clamp(raw?.lashThickness ?? DEFAULT_EYE_CUSTOM_CONFIG.lashThickness, 0.65, 1.45),
    highlightIntensity: clamp(
      raw?.highlightIntensity ?? DEFAULT_EYE_CUSTOM_CONFIG.highlightIntensity,
      0,
      1.4
    ),
    browShape:
      raw?.browShape && validBrow.includes(raw.browShape)
        ? raw.browShape
        : DEFAULT_EYE_CUSTOM_CONFIG.browShape,
    browThickness: clamp(raw?.browThickness ?? DEFAULT_EYE_CUSTOM_CONFIG.browThickness, 0.65, 1.45),
    blushIntensity: clamp(raw?.blushIntensity ?? DEFAULT_EYE_CUSTOM_CONFIG.blushIntensity, 0, 1.4),
  };

  if (typeof raw?.skinColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw.skinColor)) {
    base.skinColor = raw.skinColor;
  }
  if (raw?.eyeArchetype && VALID_ARCHETYPES.includes(raw.eyeArchetype) && raw.eyeArchetype !== 'default') {
    base.eyeArchetype = raw.eyeArchetype;
  }
  if (typeof raw?.lashesEnabled === 'boolean' && raw.lashesEnabled === false) {
    base.lashesEnabled = false;
  }
  if (typeof raw?.browLength === 'number' && Number.isFinite(raw.browLength) && raw.browLength !== 1) {
    base.browLength = clamp(raw.browLength, 0.65, 1.45);
  }
  if (typeof raw?.browOffsetY === 'number' && Number.isFinite(raw.browOffsetY) && raw.browOffsetY !== 0) {
    base.browOffsetY = clamp(raw.browOffsetY, -24, 24);
  }
  if (typeof raw?.browTiltDeg === 'number' && Number.isFinite(raw.browTiltDeg) && raw.browTiltDeg !== 0) {
    base.browTiltDeg = clamp(raw.browTiltDeg, -20, 20);
  }
  if (typeof raw?.browColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw.browColor)) {
    base.browColor = raw.browColor;
  }
  if (raw?.noseStyle && VALID_NOSE.includes(raw.noseStyle) && raw.noseStyle !== 'default') {
    base.noseStyle = raw.noseStyle;
  }
  if (typeof raw?.noseSize === 'number' && Number.isFinite(raw.noseSize) && raw.noseSize !== 1) {
    base.noseSize = clamp(raw.noseSize, 0.65, 1.45);
  }
  if (typeof raw?.noseOffsetY === 'number' && Number.isFinite(raw.noseOffsetY) && raw.noseOffsetY !== 0) {
    base.noseOffsetY = clamp(raw.noseOffsetY, -22, 22);
  }
  if (raw?.mouthStyle && VALID_MOUTH.includes(raw.mouthStyle) && raw.mouthStyle !== 'default') {
    base.mouthStyle = raw.mouthStyle;
  }
  if (typeof raw?.mouthSize === 'number' && Number.isFinite(raw.mouthSize) && raw.mouthSize !== 1) {
    base.mouthSize = clamp(raw.mouthSize, 0.7, 1.45);
  }
  if (typeof raw?.mouthOffsetY === 'number' && Number.isFinite(raw.mouthOffsetY) && raw.mouthOffsetY !== 0) {
    base.mouthOffsetY = clamp(raw.mouthOffsetY, -22, 22);
  }
  if (typeof raw?.lipColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw.lipColor)) {
    base.lipColor = raw.lipColor;
  }
  if (typeof raw?.blushColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw.blushColor)) {
    base.blushColor = raw.blushColor;
  }
  if (raw?.freckles) {
    base.freckles = true;
  }
  if (raw?.beautyMole && VALID_MOLE.includes(raw.beautyMole) && raw.beautyMole !== 'none') {
    base.beautyMole = raw.beautyMole;
  }
  if (typeof raw?.wrinkles === 'number' && Number.isFinite(raw.wrinkles) && raw.wrinkles > 0) {
    base.wrinkles = clamp(raw.wrinkles, 0, 1);
  }
  if (raw?.facialHair && VALID_FACIAL_HAIR.includes(raw.facialHair) && raw.facialHair !== 'none') {
    base.facialHair = raw.facialHair;
  }
  if (typeof raw?.facialHairColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw.facialHairColor)) {
    base.facialHairColor = raw.facialHairColor;
  }
  const pngCfg = sanitizeCustomPngConfig(raw?.customFacePng);
  if (pngCfg) {
    base.customFacePng = pngCfg;
  }

  return base;
}

const customFaceImageCache = new Map<string, HTMLImageElement | ImageBitmap>();

export function registerCustomFaceImage(assetId: string, image: HTMLImageElement | ImageBitmap) {
  customFaceImageCache.set(assetId, image);
}

export function unregisterCustomFaceImage(assetId: string) {
  customFaceImageCache.delete(assetId);
}

export function getRegisteredCustomFaceImage(assetId: string): HTMLImageElement | ImageBitmap | null {
  return customFaceImageCache.get(assetId) ?? null;
}

export async function decodeAndRegisterFacePng(
  assetId: string,
  buffer: ArrayBuffer
): Promise<{ width: number; height: number }> {
  const blob = new Blob([buffer], { type: 'image/png' });
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('File PNG wajah gagal didekode oleh browser.'));
      el.src = url;
    });
    if (img.naturalWidth < 32 || img.naturalHeight < 32) {
      throw new Error('Resolusi PNG terlalu kecil (minimal 32×32 px).');
    }
    if (img.naturalWidth > 4096 || img.naturalHeight > 4096) {
      throw new Error('Resolusi PNG terlalu besar (maksimal 4096×4096 px).');
    }
    registerCustomFaceImage(assetId, img);
    return { width: img.naturalWidth, height: img.naturalHeight };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export interface BuiltInFacePreset {
  id: string;
  label: string;
  group: 'Lumi' | 'Laki-laki' | 'Perempuan' | 'Anak' | 'Keluarga & Lansia';
  subtitle: string;
  suggestedHeadShape: 'rounded_top_boxy' | 'classic_boxy' | 'soft_boxy' | 'slim_boxy' | 'wide_boxy' | 'cute_chibi_box';
  suggestedSkinColor: string;
  faceStyle: EyeDesignId;
  eyeConfig: EyeCustomConfig;
}

export const BUILT_IN_FACE_PRESETS: BuiltInFacePreset[] = [
  {
    id: 'face-builtin-lumi-original',
    label: 'Lumi Asli',
    group: 'Lumi',
    subtitle: 'Wajah Sweet Anime & proporsi khas Lumi (terlindungi)',
    suggestedHeadShape: 'soft_boxy',
    suggestedSkinColor: '#f4cab1',
    faceStyle: 'sweet_anime',
    eyeConfig: { ...DEFAULT_EYE_CUSTOM_CONFIG },
  },
  {
    id: 'face-builtin-male-friendly',
    label: 'Laki-laki Ramah',
    group: 'Laki-laki',
    subtitle: 'Mata hangat natural, alis ramah & senyum bersahabat',
    suggestedHeadShape: 'classic_boxy',
    suggestedSkinColor: '#eab896',
    faceStyle: 'original_lumi',
    eyeConfig: {
      ...DEFAULT_EYE_CUSTOM_CONFIG,
      eyeArchetype: 'male_friendly',
      lashesEnabled: false,
      size: 0.92,
      width: 0.98,
      height: 0.84,
      irisColor: '#2c1e19',
      highlightIntensity: 0.65,
      browShape: 'natural',
      browThickness: 1.25,
      browLength: 1.08,
      browColor: '#2a1d17',
      blushIntensity: 0.16,
      noseStyle: 'straight',
      noseSize: 1.05,
      mouthStyle: 'soft',
      lipColor: '#8e4f46',
    },
  },
  {
    id: 'face-builtin-male-cool',
    label: 'Laki-laki Cool',
    group: 'Laki-laki',
    subtitle: 'Mata tajam sedikit menyipit, alis lurus & tatapan tenang',
    suggestedHeadShape: 'slim_boxy',
    suggestedSkinColor: '#f0c4a8',
    faceStyle: 'sweet_anime',
    eyeConfig: {
      ...DEFAULT_EYE_CUSTOM_CONFIG,
      eyeArchetype: 'male_cool',
      lashesEnabled: false,
      size: 0.9,
      width: 1.06,
      height: 0.78,
      tiltDeg: 5,
      irisColor: '#1b2738',
      irisSize: 0.86,
      highlightIntensity: 0.48,
      browShape: 'straight',
      browThickness: 1.18,
      browLength: 1.12,
      browColor: '#1a181f',
      blushIntensity: 0.05,
      noseStyle: 'straight',
      noseSize: 1.08,
      mouthStyle: 'thin',
      lipColor: '#7a453f',
    },
  },
  {
    id: 'face-builtin-male-stern',
    label: 'Laki-laki Tegas',
    group: 'Laki-laki',
    subtitle: 'Alis tebal menukik, rahang boxy & ekspresi berwibawa',
    suggestedHeadShape: 'classic_boxy',
    suggestedSkinColor: '#d9a482',
    faceStyle: 'original_lumi',
    eyeConfig: {
      ...DEFAULT_EYE_CUSTOM_CONFIG,
      eyeArchetype: 'male_stern',
      lashesEnabled: false,
      size: 0.88,
      width: 1.02,
      height: 0.78,
      tiltDeg: 7,
      irisColor: '#1d1917',
      irisSize: 0.82,
      highlightIntensity: 0.35,
      browShape: 'straight',
      browThickness: 1.4,
      browLength: 1.18,
      browOffsetY: 6,
      browTiltDeg: 8,
      browColor: '#1c1512',
      blushIntensity: 0,
      noseStyle: 'broad',
      noseSize: 1.16,
      mouthStyle: 'thin',
      lipColor: '#6d3e38',
      facialHair: 'stubble',
      facialHairColor: '#2d231f',
    },
  },
  {
    id: 'face-builtin-male-casual',
    label: 'Laki-laki Cuek',
    group: 'Laki-laki',
    subtitle: 'Kelopak rileks setengah tertutup & gaya santai',
    suggestedHeadShape: 'rounded_top_boxy',
    suggestedSkinColor: '#e8b693',
    faceStyle: 'original_lumi',
    eyeConfig: {
      ...DEFAULT_EYE_CUSTOM_CONFIG,
      eyeArchetype: 'male_casual',
      lashesEnabled: false,
      size: 0.9,
      width: 1.0,
      height: 0.76,
      tiltDeg: -3,
      irisColor: '#362721',
      irisSize: 0.88,
      highlightIntensity: 0.42,
      browShape: 'soft',
      browThickness: 1.1,
      browOffsetY: -6,
      browColor: '#2b201b',
      blushIntensity: 0.08,
      noseStyle: 'subtle',
      mouthStyle: 'thin',
      lipColor: '#814a44',
    },
  },
  {
    id: 'face-builtin-female-sweet',
    label: 'Perempuan Manis',
    group: 'Perempuan',
    subtitle: 'Mata hangat berbinar, pipi merona & senyum ceria',
    suggestedHeadShape: 'rounded_top_boxy',
    suggestedSkinColor: '#f6d0b8',
    faceStyle: 'kawaii_eyes',
    eyeConfig: {
      ...DEFAULT_EYE_CUSTOM_CONFIG,
      size: 0.96,
      irisColor: '#4c2c24',
      browShape: 'soft',
      browColor: '#4e2f28',
      blushIntensity: 0.72,
      noseStyle: 'button',
      mouthStyle: 'soft',
      lipColor: '#c86a76',
    },
  },
  {
    id: 'face-builtin-female-adult',
    label: 'Perempuan Dewasa',
    group: 'Perempuan',
    subtitle: 'Mata almond proporsional, bibir rapi & riasan natural',
    suggestedHeadShape: 'slim_boxy',
    suggestedSkinColor: '#efc2a6',
    faceStyle: 'doll_eyes',
    eyeConfig: {
      ...DEFAULT_EYE_CUSTOM_CONFIG,
      eyeArchetype: 'female_adult',
      size: 0.9,
      width: 1.02,
      height: 0.86,
      tiltDeg: 3,
      irisColor: '#2a1d1b',
      highlightIntensity: 0.68,
      browShape: 'arched',
      browThickness: 0.9,
      browLength: 1.06,
      browColor: '#2f1e1a',
      blushIntensity: 0.34,
      noseStyle: 'straight',
      mouthStyle: 'full',
      lipColor: '#b45460',
    },
  },
  {
    id: 'face-builtin-female-stern',
    label: 'Perempuan Tegas',
    group: 'Perempuan',
    subtitle: 'Alis tajam terangkat, tatapan fokus & berkarakter kuat',
    suggestedHeadShape: 'slim_boxy',
    suggestedSkinColor: '#e7b99b',
    faceStyle: 'sweet_anime',
    eyeConfig: {
      ...DEFAULT_EYE_CUSTOM_CONFIG,
      eyeArchetype: 'female_adult',
      size: 0.88,
      width: 1.04,
      height: 0.8,
      tiltDeg: 8,
      irisColor: '#241b21',
      irisSize: 0.88,
      highlightIntensity: 0.55,
      browShape: 'arched',
      browThickness: 1.05,
      browTiltDeg: 7,
      browColor: '#221717',
      blushIntensity: 0.12,
      noseStyle: 'straight',
      mouthStyle: 'thin',
      lipColor: '#9c3f4c',
    },
  },
  {
    id: 'face-builtin-female-elegant',
    label: 'Perempuan Elegan',
    group: 'Perempuan',
    subtitle: 'Tatapan anggun, tahi lalat halus & bibir mawar',
    suggestedHeadShape: 'slim_boxy',
    suggestedSkinColor: '#f5ceb6',
    faceStyle: 'doll_eyes',
    eyeConfig: {
      ...DEFAULT_EYE_CUSTOM_CONFIG,
      eyeArchetype: 'female_elegant',
      size: 0.92,
      width: 1.04,
      height: 0.84,
      tiltDeg: 4,
      irisColor: '#48344c',
      highlightIntensity: 0.72,
      browShape: 'arched',
      browThickness: 0.84,
      browLength: 1.12,
      browColor: '#36262a',
      blushIntensity: 0.38,
      noseStyle: 'straight',
      mouthStyle: 'full',
      lipColor: '#b94e64',
      beautyMole: 'under_eye',
    },
  },
  {
    id: 'face-builtin-child-innocent',
    label: 'Anak Polos',
    group: 'Anak',
    subtitle: 'Mata besar lembut di posisi rendah & pipi mungil',
    suggestedHeadShape: 'cute_chibi_box',
    suggestedSkinColor: '#f6d2bc',
    faceStyle: 'original_lumi',
    eyeConfig: {
      ...DEFAULT_EYE_CUSTOM_CONFIG,
      eyeArchetype: 'child_innocent',
      lashesEnabled: false,
      size: 1.06,
      spacing: 1.05,
      offsetY: 8,
      irisColor: '#33221c',
      irisSize: 1.06,
      highlightIntensity: 0.92,
      browShape: 'soft',
      browThickness: 0.85,
      browOffsetY: -6,
      blushIntensity: 0.65,
      noseStyle: 'button',
      noseSize: 0.82,
      mouthStyle: 'gentle_arc',
      mouthSize: 0.86,
    },
  },
  {
    id: 'face-builtin-child-cheerful',
    label: 'Anak Ceria',
    group: 'Anak',
    subtitle: 'Mata cerah berbinar dengan bintik freckles ceria',
    suggestedHeadShape: 'cute_chibi_box',
    suggestedSkinColor: '#f0c2a2',
    faceStyle: 'kawaii_eyes',
    eyeConfig: {
      ...DEFAULT_EYE_CUSTOM_CONFIG,
      eyeArchetype: 'child_innocent',
      size: 1.04,
      spacing: 1.04,
      offsetY: 6,
      irisColor: '#5c3621',
      highlightIntensity: 1.05,
      browShape: 'natural',
      browThickness: 0.92,
      blushIntensity: 0.78,
      freckles: true,
      noseStyle: 'button',
      mouthStyle: 'soft',
      mouthSize: 0.95,
    },
  },
  {
    id: 'face-builtin-mother',
    label: 'Ibu',
    group: 'Keluarga & Lansia',
    subtitle: 'Wajah keibuan lembut, hangat & penuh kasih',
    suggestedHeadShape: 'rounded_top_boxy',
    suggestedSkinColor: '#eec0a2',
    faceStyle: 'doll_eyes',
    eyeConfig: {
      ...DEFAULT_EYE_CUSTOM_CONFIG,
      eyeArchetype: 'female_adult',
      size: 0.9,
      width: 0.98,
      height: 0.88,
      irisColor: '#3a241c',
      highlightIntensity: 0.65,
      browShape: 'soft',
      browThickness: 0.95,
      browColor: '#38241d',
      blushIntensity: 0.36,
      noseStyle: 'subtle',
      mouthStyle: 'full',
      lipColor: '#b2595e',
      beautyMole: 'left_cheek',
    },
  },
  {
    id: 'face-builtin-father',
    label: 'Ayah',
    group: 'Keluarga & Lansia',
    subtitle: 'Alis tegas, kumis rapi & wajah dewasa berwibawa',
    suggestedHeadShape: 'classic_boxy',
    suggestedSkinColor: '#dfa987',
    faceStyle: 'original_lumi',
    eyeConfig: {
      ...DEFAULT_EYE_CUSTOM_CONFIG,
      eyeArchetype: 'male_friendly',
      lashesEnabled: false,
      size: 0.88,
      width: 1.0,
      height: 0.8,
      irisColor: '#2b1e18',
      highlightIntensity: 0.45,
      browShape: 'straight',
      browThickness: 1.28,
      browLength: 1.12,
      browColor: '#251a14',
      blushIntensity: 0.08,
      noseStyle: 'broad',
      noseSize: 1.12,
      mouthStyle: 'thin',
      lipColor: '#76463f',
      wrinkles: 0.3,
      facialHair: 'mustache',
      facialHairColor: '#2b1f1a',
    },
  },
  {
    id: 'face-builtin-grandma',
    label: 'Nenek',
    group: 'Keluarga & Lansia',
    subtitle: 'Senyum hangat penuh kerutan senyum & alis perak lembut',
    suggestedHeadShape: 'soft_boxy',
    suggestedSkinColor: '#e8bea4',
    faceStyle: 'original_lumi',
    eyeConfig: {
      ...DEFAULT_EYE_CUSTOM_CONFIG,
      eyeArchetype: 'elder_warm',
      lashesEnabled: false,
      size: 0.86,
      width: 0.96,
      height: 0.8,
      irisColor: '#483b36',
      highlightIntensity: 0.52,
      browShape: 'soft',
      browThickness: 0.9,
      browColor: '#8d8b92',
      blushIntensity: 0.34,
      noseStyle: 'subtle',
      mouthStyle: 'gentle_arc',
      lipColor: '#a8676d',
      wrinkles: 0.85,
    },
  },
  {
    id: 'face-builtin-grandpa',
    label: 'Kakek',
    group: 'Keluarga & Lansia',
    subtitle: 'Kumis & janggut perak, alis tebal & guratan usia ramah',
    suggestedHeadShape: 'wide_boxy',
    suggestedSkinColor: '#dfaf90',
    faceStyle: 'original_lumi',
    eyeConfig: {
      ...DEFAULT_EYE_CUSTOM_CONFIG,
      eyeArchetype: 'elder_warm',
      lashesEnabled: false,
      size: 0.84,
      width: 0.98,
      height: 0.76,
      irisColor: '#3d3430',
      highlightIntensity: 0.4,
      browShape: 'straight',
      browThickness: 1.32,
      browLength: 1.14,
      browColor: '#98979e',
      blushIntensity: 0.14,
      noseStyle: 'broad',
      noseSize: 1.14,
      mouthStyle: 'thin',
      lipColor: '#83544e',
      wrinkles: 0.95,
      facialHair: 'full_beard',
      facialHairColor: '#a2a1a8',
    },
  },
];

/**
 * Continuous parametric expression state — smoothly interpolated over time so every
 * expression, blink, gaze movement, and lip-sync frame transitions organically without snapping.
 */
export interface FaceAnimState {
  lidOpen: number;       // 0 (closed) .. 1 (normal) .. 1.22 (wide)
  closedCurve: number;   // 0 (blink/relaxed downward close) .. 1 (cheerful laugh ^ arc)
  upperDroop: number;    // -1 (sad droop) .. 0 (neutral) .. +1 (angry slant)
  lowerSquint: number;   // 0 .. 1 (cheek push / squint bottom lid)
  irisScale: number;     // 0.60 .. 1.08
  pupilScale: number;    // 0.55 .. 1.25
  tearAmount: number;    // 0 .. 1 (0.45 glassy sedih, 1.0 menangis stream)
  browHeight: number;    // -0.8 .. +1.0
  browTilt: number;      // -1 (sad/worried) .. +1 (angry)
  browAsym: number;      // 0 .. 1 (one brow up for bingung/curiga/jutek)
  blushLevel: number;    // 0.2 .. 0.9
  blushLines: number;    // 0 .. 1
  mouthSmile: number;    // -1 (frown) .. 0 (neutral) .. +1 (smile)
  mouthOpen: number;     // 0 .. 1
  mouthO: number;        // 0 .. 1
  mouthWavy: number;     // 0 .. 1
  mouthFlat: number;     // 0 .. 1
  gazeX: number;         // -1 .. +1
  gazeY: number;         // -1 .. +1
}

export interface ExpressionPresetDef {
  key: ExpressionKey;
  label: string;
  accent: FaceAccent;
  speaking?: boolean;
  target: FaceAnimState;
}

export const EXPRESSION_PRESETS: ExpressionPresetDef[] = [
  {
    key: 'netral',
    label: 'Netral',
    accent: 'none',
    target: {
      lidOpen: 1.0, closedCurve: 0, upperDroop: 0, lowerSquint: 0,
      irisScale: 1.0, pupilScale: 1.0, tearAmount: 0,
      browHeight: 0, browTilt: 0, browAsym: 0,
      blushLevel: 0.44, blushLines: 0,
      mouthSmile: 0.42, mouthOpen: 0, mouthO: 0, mouthWavy: 0, mouthFlat: 0,
      gazeX: 0, gazeY: 0,
    },
  },
  {
    key: 'senyum',
    label: 'Senyum',
    accent: 'none',
    target: {
      lidOpen: 0.94, closedCurve: 0.35, upperDroop: 0, lowerSquint: 0.30,
      irisScale: 1.03, pupilScale: 1.05, tearAmount: 0,
      browHeight: 0.25, browTilt: 0, browAsym: 0,
      blushLevel: 0.54, blushLines: 0,
      mouthSmile: 0.86, mouthOpen: 0, mouthO: 0, mouthWavy: 0, mouthFlat: 0,
      gazeX: 0, gazeY: 0,
    },
  },
  {
    key: 'senang',
    label: 'Senang',
    accent: 'none',
    target: {
      lidOpen: 1.12, closedCurve: 0.25, upperDroop: 0, lowerSquint: 0.16,
      irisScale: 1.06, pupilScale: 1.12, tearAmount: 0,
      browHeight: 0.68, browTilt: 0, browAsym: 0,
      blushLevel: 0.62, blushLines: 0,
      mouthSmile: 1.0, mouthOpen: 0.72, mouthO: 0, mouthWavy: 0, mouthFlat: 0,
      gazeX: 0, gazeY: -0.06,
    },
  },
  {
    key: 'tertawa',
    label: 'Tertawa',
    accent: 'none',
    target: {
      lidOpen: 0.0, closedCurve: 1.0, upperDroop: 0, lowerSquint: 0.5,
      irisScale: 1.0, pupilScale: 1.0, tearAmount: 0,
      browHeight: 0.65, browTilt: 0, browAsym: 0,
      blushLevel: 0.68, blushLines: 0,
      mouthSmile: 1.0, mouthOpen: 0.92, mouthO: 0, mouthWavy: 0, mouthFlat: 0,
      gazeX: 0, gazeY: 0,
    },
  },
  {
    key: 'sedih',
    label: 'Sedih',
    accent: 'none',
    target: {
      lidOpen: 0.88, closedCurve: 0, upperDroop: -0.75, lowerSquint: 0.14,
      irisScale: 0.96, pupilScale: 1.05, tearAmount: 0.45,
      browHeight: 0.10, browTilt: -0.82, browAsym: 0,
      blushLevel: 0.36, blushLines: 0,
      mouthSmile: -0.76, mouthOpen: 0, mouthO: 0, mouthWavy: 0, mouthFlat: 0,
      gazeX: 0, gazeY: 0.20,
    },
  },
  {
    key: 'menangis',
    label: 'Menangis',
    accent: 'none',
    target: {
      lidOpen: 0.56, closedCurve: 0, upperDroop: -0.95, lowerSquint: 0.48,
      irisScale: 0.92, pupilScale: 1.10, tearAmount: 1.0,
      browHeight: 0.25, browTilt: -1.0, browAsym: 0,
      blushLevel: 0.58, blushLines: 0,
      mouthSmile: -0.85, mouthOpen: 0.52, mouthO: 0, mouthWavy: 0.4, mouthFlat: 0,
      gazeX: 0, gazeY: 0.16,
    },
  },
  {
    key: 'marah',
    label: 'Marah',
    accent: 'anger',
    target: {
      lidOpen: 0.86, closedCurve: 0, upperDroop: 0.95, lowerSquint: 0.20,
      irisScale: 0.92, pupilScale: 0.82, tearAmount: 0,
      browHeight: -0.35, browTilt: 1.0, browAsym: 0,
      blushLevel: 0.46, blushLines: 0,
      mouthSmile: -0.82, mouthOpen: 0.16, mouthO: 0, mouthWavy: 0, mouthFlat: 0,
      gazeX: 0, gazeY: 0,
    },
  },
  {
    key: 'kesal',
    label: 'Kesal',
    accent: 'none',
    target: {
      lidOpen: 0.72, closedCurve: 0, upperDroop: 0.65, lowerSquint: 0.28,
      irisScale: 0.94, pupilScale: 0.88, tearAmount: 0,
      browHeight: -0.25, browTilt: 0.72, browAsym: 0,
      blushLevel: 0.40, blushLines: 0,
      mouthSmile: -0.58, mouthOpen: 0, mouthO: 0, mouthWavy: 0, mouthFlat: 0.25,
      gazeX: -0.24, gazeY: -0.08,
    },
  },
  {
    key: 'terkejut',
    label: 'Terkejut',
    accent: 'shock',
    target: {
      lidOpen: 1.20, closedCurve: 0, upperDroop: 0, lowerSquint: 0,
      irisScale: 0.84, pupilScale: 0.78, tearAmount: 0,
      browHeight: 0.92, browTilt: 0, browAsym: 0,
      blushLevel: 0.44, blushLines: 0,
      mouthSmile: 0, mouthOpen: 0, mouthO: 1.0, mouthWavy: 0, mouthFlat: 0,
      gazeX: 0, gazeY: 0,
    },
  },
  {
    key: 'takut',
    label: 'Takut',
    accent: 'sweat',
    target: {
      lidOpen: 1.15, closedCurve: 0, upperDroop: -0.62, lowerSquint: 0.10,
      irisScale: 0.68, pupilScale: 0.60, tearAmount: 0.35,
      browHeight: 0.55, browTilt: -0.88, browAsym: 0,
      blushLevel: 0.26, blushLines: 0,
      mouthSmile: -0.32, mouthOpen: 0.20, mouthO: 0, mouthWavy: 0.9, mouthFlat: 0,
      gazeX: 0, gazeY: 0.08,
    },
  },
  {
    key: 'bingung',
    label: 'Bingung',
    accent: 'question',
    target: {
      lidOpen: 0.96, closedCurve: 0, upperDroop: 0, lowerSquint: 0,
      irisScale: 0.98, pupilScale: 0.95, tearAmount: 0,
      browHeight: 0.18, browTilt: -0.20, browAsym: 0.95,
      blushLevel: 0.40, blushLines: 0,
      mouthSmile: 0, mouthOpen: 0, mouthO: 0, mouthWavy: 0.2, mouthFlat: 0.88,
      gazeX: 0.36, gazeY: -0.18,
    },
  },
  {
    key: 'malu',
    label: 'Malu',
    accent: 'none',
    target: {
      lidOpen: 0.74, closedCurve: 0.32, upperDroop: -0.38, lowerSquint: 0.38,
      irisScale: 1.02, pupilScale: 1.08, tearAmount: 0.18,
      browHeight: 0.12, browTilt: -0.58, browAsym: 0,
      blushLevel: 0.84, blushLines: 1.0,
      mouthSmile: 0.15, mouthOpen: 0, mouthO: 0, mouthWavy: 0.95, mouthFlat: 0,
      gazeX: -0.32, gazeY: 0.16,
    },
  },
  {
    key: 'panik',
    label: 'Panik',
    accent: 'sweat',
    target: {
      lidOpen: 1.18, closedCurve: 0, upperDroop: -0.52, lowerSquint: 0.06,
      irisScale: 0.64, pupilScale: 0.56, tearAmount: 0.30,
      browHeight: 0.62, browTilt: -0.95, browAsym: 0,
      blushLevel: 0.52, blushLines: 0,
      mouthSmile: -0.4, mouthOpen: 0.45, mouthO: 0.28, mouthWavy: 0.85, mouthFlat: 0,
      gazeX: 0.22, gazeY: -0.05,
    },
  },
  {
    key: 'curiga',
    label: 'Curiga',
    accent: 'none',
    target: {
      lidOpen: 0.58, closedCurve: 0, upperDroop: 0.22, lowerSquint: 0.56,
      irisScale: 0.90, pupilScale: 0.85, tearAmount: 0,
      browHeight: -0.16, browTilt: 0.35, browAsym: 0.85,
      blushLevel: 0.32, blushLines: 0,
      mouthSmile: 0, mouthOpen: 0, mouthO: 0, mouthWavy: 0, mouthFlat: 0.95,
      gazeX: -0.52, gazeY: 0,
    },
  },
  {
    key: 'bosan',
    label: 'Bosan',
    accent: 'none',
    target: {
      lidOpen: 0.54, closedCurve: 0, upperDroop: 0, lowerSquint: 0.14,
      irisScale: 0.96, pupilScale: 0.92, tearAmount: 0,
      browHeight: -0.18, browTilt: 0, browAsym: 0,
      blushLevel: 0.30, blushLines: 0,
      mouthSmile: -0.06, mouthOpen: 0, mouthO: 0, mouthWavy: 0, mouthFlat: 1.0,
      gazeX: 0.12, gazeY: 0.14,
    },
  },
  {
    key: 'jutek',
    label: 'Jutek',
    accent: 'none',
    target: {
      lidOpen: 0.64, closedCurve: 0, upperDroop: 0.58, lowerSquint: 0.38,
      irisScale: 0.92, pupilScale: 0.84, tearAmount: 0,
      browHeight: -0.12, browTilt: 0.62, browAsym: 0.72,
      blushLevel: 0.28, blushLines: 0,
      mouthSmile: -0.35, mouthOpen: 0, mouthO: 0, mouthWavy: 0, mouthFlat: 0.55,
      gazeX: 0.50, gazeY: -0.10,
    },
  },
  {
    key: 'berbicara',
    label: 'Berbicara',
    accent: 'none',
    speaking: true,
    target: {
      lidOpen: 0.98, closedCurve: 0.18, upperDroop: 0, lowerSquint: 0.14,
      irisScale: 1.0, pupilScale: 1.0, tearAmount: 0,
      browHeight: 0.22, browTilt: 0, browAsym: 0,
      blushLevel: 0.48, blushLines: 0,
      mouthSmile: 0.45, mouthOpen: 0.45, mouthO: 0.15, mouthWavy: 0, mouthFlat: 0,
      gazeX: 0, gazeY: 0,
    },
  },
];

export function getExpressionPreset(key: ExpressionKey): ExpressionPresetDef {
  return EXPRESSION_PRESETS.find((e) => e.key === key) ?? EXPRESSION_PRESETS[0];
}

export function cloneAnimState(s: FaceAnimState): FaceAnimState {
  return { ...s };
}

/**
 * Converts legacy FaceParams (still supported by rig.face()) into a FaceAnimState.
 */
export function faceParamsToAnimState(opts: FaceParams = {}): FaceAnimState {
  const base = cloneAnimState(EXPRESSION_PRESETS[0].target);
  const eye = opts.eyes ?? 'normal';
  const mouth = opts.mouth ?? 'pout';
  const brow = opts.brow ?? 'neutral';

  if (eye === 'closed') {
    base.lidOpen = 0;
    base.closedCurve = 1.0;
  } else if (eye === 'wide') {
    base.lidOpen = 1.15;
    base.lowerSquint = 0.08;
  } else if (eye === 'panic') {
    base.lidOpen = 1.18;
    base.irisScale = 0.68;
    base.pupilScale = 0.60;
    base.upperDroop = -0.45;
  } else if (eye === 'half') {
    base.lidOpen = 0.58;
    base.lowerSquint = 0.25;
  } else if (eye === 'shy') {
    base.lidOpen = 0.74;
    base.closedCurve = 0.3;
    base.upperDroop = -0.35;
    base.lowerSquint = 0.35;
  } else if (eye === 'sad') {
    base.lidOpen = 0.88;
    base.upperDroop = -0.75;
    base.tearAmount = 0.45;
  } else if (eye === 'angry') {
    base.lidOpen = 0.86;
    base.upperDroop = 0.95;
  }

  if (brow === 'up') base.browHeight = 0.72;
  else if (brow === 'sad') base.browTilt = -0.82;
  else if (brow === 'worried') {
    base.browHeight = 0.45;
    base.browTilt = -0.92;
  } else if (brow === 'angry') {
    base.browHeight = -0.3;
    base.browTilt = 1.0;
  } else if (brow === 'confused') {
    base.browAsym = 0.95;
  }

  if (mouth === 'smile') {
    base.mouthSmile = 0.86;
    base.mouthOpen = 0;
  } else if (mouth === 'grin') {
    base.mouthSmile = 1.0;
    base.mouthOpen = 0.72;
  } else if (mouth === 'open') {
    base.mouthSmile = 1.0;
    base.mouthOpen = 0.92;
  } else if (mouth === 'o') {
    base.mouthO = 1.0;
  } else if (mouth === 'frown') {
    base.mouthSmile = -0.78;
  } else if (mouth === 'wavy') {
    base.mouthWavy = 0.92;
  } else if (mouth === 'flat') {
    base.mouthFlat = 0.95;
  } else if (mouth === 'talk') {
    base.mouthOpen = 0.45;
  }

  if (typeof opts.blush === 'number') base.blushLevel = opts.blush;
  if (opts.blushLines) base.blushLines = 1.0;
  if (typeof opts.lx === 'number') base.gazeX = opts.lx;
  if (typeof opts.ly === 'number') base.gazeY = opts.ly;

  return base;
}

const SKIN_HEX = '#f4cab1';

// Color helper for iris gradient creation
function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [40, 30, 34];
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mixHex(hex: string, target: [number, number, number], t: number): string {
  const [r, g, b] = parseHexRgb(hex);
  const nr = Math.round(r + (target[0] - r) * t);
  const ng = Math.round(g + (target[1] - g) * t);
  const nb = Math.round(b + (target[2] - b) * t);
  return `rgb(${nr}, ${ng}, ${nb})`;
}

function drawFourPointStar(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  alpha = 1
) {
  if (alpha <= 0.01) return;
  g.save();
  g.globalAlpha *= clamp(alpha, 0, 1);
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.moveTo(x, y - ry);
  g.quadraticCurveTo(x + rx * 0.22, y - ry * 0.22, x + rx, y);
  g.quadraticCurveTo(x + rx * 0.22, y + ry * 0.22, x, y + ry);
  g.quadraticCurveTo(x - rx * 0.22, y + ry * 0.22, x - rx, y);
  g.quadraticCurveTo(x - rx * 0.22, y - ry * 0.22, x, y - ry);
  g.closePath();
  g.fill();
  g.restore();
}

function drawHeartHighlight(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  alpha = 1
) {
  if (alpha <= 0.01) return;
  g.save();
  g.globalAlpha *= clamp(alpha, 0, 1);
  g.translate(x, y);
  g.fillStyle = '#fff9fb';
  g.beginPath();
  g.moveTo(0, size * 0.65);
  g.bezierCurveTo(-size * 1.15, -size * 0.05, -size * 0.72, -size * 0.98, 0, -size * 0.34);
  g.bezierCurveTo(size * 0.72, -size * 0.98, size * 1.15, -size * 0.05, 0, size * 0.65);
  g.closePath();
  g.fill();
  g.restore();
}

// Shared skin + design-aware blush
function drawSkinAndBlush(
  g: CanvasRenderingContext2D,
  design: EyeDesignId,
  anim: FaceAnimState,
  cfg: EyeCustomConfig
) {
  const w = 1024;
  const h = 1024;
  g.clearRect(0, 0, w, h);

  const skinBaseHex = cfg.skinColor && /^#[0-9a-fA-F]{6}$/.test(cfg.skinColor) ? cfg.skinColor : SKIN_HEX;
  const skinGrad = g.createLinearGradient(0, 0, 0, h);
  skinGrad.addColorStop(0, mixHex(skinBaseHex, [24, 14, 10], 0.14));
  skinGrad.addColorStop(0.28, mixHex(skinBaseHex, [16, 8, 6], 0.06));
  skinGrad.addColorStop(0.55, skinBaseHex);
  skinGrad.addColorStop(1, skinBaseHex);
  g.fillStyle = skinGrad;
  g.fillRect(0, 0, w, h);

  const blushAlpha = clamp(anim.blushLevel * cfg.blushIntensity, 0, 0.92);
  if (blushAlpha > 0.01) {
    const blushY = (design === 'original_lumi' ? 696 : design === 'dreamy_eyes' ? 688 : 680) + cfg.offsetY * 1.1;
    const blushX = (design === 'original_lumi' ? 232 : 236) * cfg.spacing;
    const blushR = design === 'dreamy_eyes' ? 148 : 134;
    let blushRgb =
      design === 'dreamy_eyes'
        ? '234, 134, 168'
        : design === 'doll_eyes'
        ? '242, 128, 146'
        : '238, 118, 132';
    if (cfg.blushColor && /^#[0-9a-fA-F]{6}$/.test(cfg.blushColor)) {
      const n = parseInt(cfg.blushColor.slice(1), 16);
      blushRgb = `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
    }

    for (const s of [-1, 1] as const) {
      const cx = 512 + cfg.offsetX * 2 + s * blushX;
      const bGrad = g.createRadialGradient(cx, blushY, 16, cx, blushY, blushR);
      bGrad.addColorStop(0, `rgba(${blushRgb}, ${blushAlpha})`);
      bGrad.addColorStop(0.60, `rgba(${blushRgb}, ${blushAlpha * 0.42})`);
      bGrad.addColorStop(1, `rgba(${blushRgb}, 0)`);
      g.fillStyle = bGrad;
      g.beginPath();
      g.ellipse(cx, blushY, blushR, 82, 0, 0, Math.PI * 2);
      g.fill();

      // Kawaii Eyes signature cute white // blush strokes
      if (design === 'kawaii_eyes' && cfg.blushIntensity > 0.15) {
        g.save();
        g.strokeStyle = `rgba(255, 250, 252, ${clamp(0.76 * cfg.blushIntensity, 0, 0.95)})`;
        g.lineWidth = 6.2;
        g.lineCap = 'round';
        for (const ox of [-18, 6]) {
          g.beginPath();
          g.moveTo(cx + ox - 8, blushY + 12);
          g.lineTo(cx + ox + 10, blushY - 12);
          g.stroke();
        }
        g.restore();
      }

      // Shy/Malu diagonal crimson blush lines
      if (anim.blushLines > 0.05) {
        g.save();
        g.strokeStyle = `rgba(222, 82, 98, ${0.85 * anim.blushLines})`;
        g.lineWidth = 8.5;
        g.lineCap = 'round';
        for (const ox of [-44, 0, 44]) {
          g.beginPath();
          g.moveTo(cx + ox - 12, blushY + 20);
          g.lineTo(cx + ox + 16, blushY - 20);
          g.stroke();
        }
        g.restore();
      }
    }
  }
}

/**
 * Preserves Lumi's authentic minimal nose & cute mouth across all expressions & lip-sync!
 * When Stage B custom noseStyle / mouthStyle / lipColor are selected, renders distinct geometry.
 */
function drawLumiNoseAndMouth(
  g: CanvasRenderingContext2D,
  anim: FaceAnimState,
  cfg: EyeCustomConfig = DEFAULT_EYE_CUSTOM_CONFIG
) {
  const noseStyle = cfg.noseStyle ?? 'default';
  const noseScale = cfg.noseSize ?? 1.0;
  const noseY = 672 + (cfg.noseOffsetY ?? 0) * 2;
  const skinBase = cfg.skinColor && /^#[0-9a-fA-F]{6}$/.test(cfg.skinColor) ? cfg.skinColor : SKIN_HEX;
  const shadowTone = mixHex(skinBase, [96, 46, 38], 0.42);

  if (noseStyle === 'default') {
    g.fillStyle = 'rgba(192, 122, 108, 0.28)';
    g.beginPath();
    g.ellipse(512, noseY, 14 * noseScale, 9 * noseScale, 0, 0, Math.PI * 2);
    g.fill();
  } else if (noseStyle === 'button') {
    g.fillStyle = shadowTone;
    g.globalAlpha = 0.42;
    g.beginPath();
    g.ellipse(512, noseY + 4, 15 * noseScale, 11 * noseScale, 0, 0, Math.PI * 2);
    g.fill();
    g.globalAlpha = 1;
    g.fillStyle = 'rgba(255, 245, 240, 0.35)';
    g.beginPath();
    g.ellipse(508, noseY - 2, 7 * noseScale, 4 * noseScale, -0.2, 0, Math.PI * 2);
    g.fill();
  } else if (noseStyle === 'straight') {
    g.save();
    g.strokeStyle = shadowTone;
    g.globalAlpha = 0.56;
    g.lineWidth = 7 * noseScale;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(512, noseY - 46 * noseScale);
    g.lineTo(506, noseY + 14 * noseScale);
    g.lineTo(522, noseY + 16 * noseScale);
    g.stroke();
    g.restore();
  } else if (noseStyle === 'broad') {
    g.save();
    g.fillStyle = shadowTone;
    g.globalAlpha = 0.38;
    g.beginPath();
    g.ellipse(512, noseY + 8, 28 * noseScale, 13 * noseScale, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = shadowTone;
    g.globalAlpha = 0.62;
    g.lineWidth = 6.5 * noseScale;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(512, noseY - 42 * noseScale);
    g.lineTo(512, noseY + 4 * noseScale);
    g.stroke();
    g.restore();
  } else {
    // subtle
    g.fillStyle = shadowTone;
    g.globalAlpha = 0.25;
    g.beginPath();
    g.ellipse(512, noseY, 10 * noseScale, 6 * noseScale, 0, 0, Math.PI * 2);
    g.fill();
    g.globalAlpha = 1;
  }

  const mScale = cfg.mouthSize ?? 1.0;
  const my = 768 + (cfg.mouthOffsetY ?? 0) * 2;
  const mStyle = cfg.mouthStyle ?? 'default';
  const strokeCol = cfg.lipColor && /^#[0-9a-fA-F]{6}$/.test(cfg.lipColor) ? mixHex(cfg.lipColor, [35, 18, 18], 0.55) : '#3d2320';
  const lipTint = cfg.lipColor && /^#[0-9a-fA-F]{6}$/.test(cfg.lipColor) ? cfg.lipColor : '#b85a64';

  g.save();
  g.strokeStyle = strokeCol;
  g.fillStyle = '#682a2e';
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.lineWidth = (mStyle === 'thin' ? 9.5 : mStyle === 'full' ? 11 : 12) * Math.min(1.2, mScale);

  if (anim.mouthO > 0.45) {
    const rx = 24 * (0.7 + anim.mouthO * 0.35) * mScale;
    const ry = 30 * (0.7 + anim.mouthO * 0.35) * mScale;
    g.beginPath();
    g.ellipse(512, my + 4, rx, ry, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.fillStyle = '#eb8490';
    g.beginPath();
    g.ellipse(512, my + 18, rx * 0.54, ry * 0.32, 0, 0, Math.PI * 2);
    g.fill();
  } else if (anim.mouthWavy > 0.45 && anim.mouthOpen < 0.25) {
    const amp = 14 * anim.mouthWavy * mScale;
    g.beginPath();
    g.moveTo(512 - 44 * mScale, my + 4);
    g.quadraticCurveTo(512 - 22 * mScale, my + 4 + amp, 512, my + 2);
    g.quadraticCurveTo(512 + 22 * mScale, my + 4 + amp, 512 + 44 * mScale, my + 4);
    g.stroke();
  } else if (anim.mouthOpen > 0.12) {
    const halfW = (36 + anim.mouthOpen * 22 + Math.max(0, anim.mouthSmile) * 6) * mScale;
    const depth = (16 + anim.mouthOpen * 36) * mScale;
    const cornerY = my - 4 - anim.mouthSmile * 10;
    const topMidY = my - 10 + (anim.mouthSmile < 0 ? 18 : 0);

    g.beginPath();
    g.moveTo(512 - halfW, cornerY);
    g.quadraticCurveTo(512, topMidY, 512 + halfW, cornerY);
    g.quadraticCurveTo(512 + halfW * 0.82, my + depth, 512, my + depth);
    g.quadraticCurveTo(512 - halfW * 0.82, my + depth, 512 - halfW, cornerY);
    g.closePath();
    g.fill();
    g.stroke();

    if (anim.mouthSmile > 0.25 && anim.mouthOpen > 0.35) {
      g.fillStyle = '#ffffff';
      g.fillRect(512 - halfW * 0.65, topMidY + 3, halfW * 1.3, 12);
    }
    if (depth > 26) {
      g.fillStyle = '#ee8692';
      g.beginPath();
      g.ellipse(512, my + depth - 11, halfW * 0.46, 10, 0, 0, Math.PI * 2);
      g.fill();
    }
  } else if (anim.mouthFlat > 0.45) {
    const curve = anim.mouthSmile * 10;
    g.beginPath();
    g.moveTo(512 - 32 * mScale, my + 8);
    g.quadraticCurveTo(512, my + 4 - curve, 512 + 32 * mScale, my + 8);
    g.stroke();
  } else {
    const widthBias = mStyle === 'thin' ? 1.15 : mStyle === 'gentle_arc' ? 0.92 : 1.0;
    const span = (32 + Math.max(0, anim.mouthSmile) * 16) * mScale * widthBias;
    const dip = anim.mouthSmile * (mStyle === 'thin' ? 12 : 22) * mScale;

    if (mStyle === 'full') {
      g.fillStyle = lipTint;
      g.globalAlpha = 0.72;
      g.beginPath();
      g.ellipse(512, my + 6, span * 0.88, 17 * mScale, 0, 0, Math.PI * 2);
      g.fill();
      g.globalAlpha = 1;
    }

    g.beginPath();
    g.moveTo(512 - span, my - dip * 0.35);
    g.quadraticCurveTo(512, my + dip, 512 + span, my - dip * 0.35);
    g.stroke();
  }
  g.restore();
}

/**
 * Draws Stage B facial details: freckles, beauty mole, age wrinkles, and mustache/beard.
 */
function drawStageBFaceDetails(
  g: CanvasRenderingContext2D,
  cfg: EyeCustomConfig,
  anim: FaceAnimState
) {
  const skinBase = cfg.skinColor && /^#[0-9a-fA-F]{6}$/.test(cfg.skinColor) ? cfg.skinColor : SKIN_HEX;
  const lineTone = mixHex(skinBase, [75, 42, 34], 0.48);

  // Freckles
  if (cfg.freckles) {
    g.save();
    g.fillStyle = mixHex(skinBase, [120, 62, 42], 0.56);
    g.globalAlpha = 0.52;
    const spots = [
      [-236, 654, 4.2], [-208, 666, 3.6], [-254, 672, 3.4], [-222, 682, 4.0], [-186, 660, 3.0],
      [236, 654, 4.2], [208, 666, 3.6], [254, 672, 3.4], [222, 682, 4.0], [186, 660, 3.0],
    ];
    for (const [ox, oy, r] of spots) {
      g.beginPath();
      g.arc(512 + ox, oy + cfg.offsetY, r, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  }

  // Beauty mole
  if (cfg.beautyMole && cfg.beautyMole !== 'none') {
    g.save();
    g.fillStyle = '#33201b';
    const [mx, my] =
      cfg.beautyMole === 'under_eye'
        ? [512 + 188, 646 + cfg.offsetY * 2]
        : cfg.beautyMole === 'left_cheek'
        ? [512 - 220, 720 + cfg.offsetY]
        : [512 + 220, 720 + cfg.offsetY];
    g.beginPath();
    g.arc(mx, my, 6.2, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  // Wrinkles (smile lines, crow's feet, subtle forehead lines)
  const wAmt = cfg.wrinkles ?? 0;
  if (wAmt > 0.02) {
    g.save();
    g.strokeStyle = lineTone;
    g.globalAlpha = clamp(wAmt * 0.58, 0.08, 0.65);
    g.lineCap = 'round';
    g.lineWidth = 4.2;

    // Forehead creases
    for (const fy of [318, 344]) {
      g.beginPath();
      g.moveTo(418, fy);
      g.quadraticCurveTo(512, fy - 6, 606, fy);
      g.stroke();
    }
    // Smile lines (nasolabial folds)
    for (const s of [-1, 1] as const) {
      g.beginPath();
      g.moveTo(512 + s * 64, 692);
      g.quadraticCurveTo(512 + s * 98, 742, 512 + s * 84, 804);
      g.stroke();

      // Crow's feet beside outer eye corners
      g.lineWidth = 3.2;
      for (const a of [-0.25, 0.08]) {
        g.beginPath();
        g.moveTo(512 + s * 332, 586 + cfg.offsetY * 2 + a * 34);
        g.lineTo(512 + s * 366, 586 + cfg.offsetY * 2 + a * 68);
        g.stroke();
      }
      g.lineWidth = 4.2;
    }
    g.restore();
  }

  // Facial hair (stubble, mustache, goatee, full beard)
  const fh = cfg.facialHair ?? 'none';
  if (fh !== 'none') {
    const fhColor = cfg.facialHairColor && /^#[0-9a-fA-F]{6}$/.test(cfg.facialHairColor)
      ? cfg.facialHairColor
      : '#2c201b';
    const my = 768 + (cfg.mouthOffsetY ?? 0) * 2;
    g.save();
    g.fillStyle = fhColor;
    g.strokeStyle = fhColor;
    g.lineCap = 'round';
    g.lineJoin = 'round';

    if (fh === 'stubble') {
      g.globalAlpha = 0.28;
      g.beginPath();
      g.ellipse(512, my + 78, 178, 96, 0, 0, Math.PI);
      g.fill();
      g.globalAlpha = 0.55;
      for (let i = -9; i <= 9; i++) {
        g.beginPath();
        g.arc(512 + i * 16, my + 56 + (Math.abs(i) % 3) * 14, 2.5, 0, Math.PI * 2);
        g.fill();
      }
    }
    if (fh === 'mustache' || fh === 'goatee' || fh === 'full_beard') {
      // Classic clean mustache above lip
      g.beginPath();
      g.moveTo(512, my - 26);
      g.quadraticCurveTo(512 - 38, my - 40, 512 - 66, my - 10);
      g.quadraticCurveTo(512 - 28, my - 12, 512, my - 18);
      g.quadraticCurveTo(512 + 28, my - 12, 512 + 66, my - 10);
      g.quadraticCurveTo(512 + 38, my - 40, 512, my - 26);
      g.closePath();
      g.fill();
    }
    if (fh === 'goatee') {
      g.beginPath();
      g.moveTo(466, my + 42);
      g.quadraticCurveTo(512, my + 122 + anim.mouthOpen * 12, 558, my + 42);
      g.quadraticCurveTo(512, my + 54, 466, my + 42);
      g.closePath();
      g.fill();
    }
    if (fh === 'full_beard') {
      g.beginPath();
      g.moveTo(318, 690);
      g.quadraticCurveTo(338, 886, 512, 916);
      g.quadraticCurveTo(686, 886, 706, 690);
      g.quadraticCurveTo(646, 780, 580, 762);
      g.quadraticCurveTo(512, 742, 444, 762);
      g.quadraticCurveTo(378, 780, 318, 690);
      g.closePath();
      g.fill();
    }
    g.restore();
  }
}

/**
 * Draws brows tailored to each Eye Design's aesthetic + user's BrowShapeMode + expression motion.
 */
function drawDesignBrows(
  g: CanvasRenderingContext2D,
  design: EyeDesignId,
  anim: FaceAnimState,
  cfg: EyeCustomConfig,
  ex: number,
  baseEyeY: number
) {
  const defaultBrowColor =
    design === 'original_lumi'
      ? '#604236'
      : design === 'dreamy_eyes'
      ? '#3d3036'
      : design === 'kawaii_eyes'
      ? '#4b2d26'
      : design === 'doll_eyes'
      ? '#482d26'
      : '#3b2420';
  const browColor = cfg.browColor && /^#[0-9a-fA-F]{6}$/.test(cfg.browColor)
    ? cfg.browColor
    : defaultBrowColor;

  const baseThickness =
    design === 'original_lumi'
      ? 12.5
      : design === 'doll_eyes'
      ? 9.2
      : design === 'kawaii_eyes'
      ? 9.8
      : design === 'sweet_anime'
      ? 8.8
      : 4.3;
  const lineW = baseThickness * cfg.browThickness;

  const baseSpan =
    (design === 'original_lumi'
      ? 56
      : design === 'doll_eyes'
      ? 78
      : design === 'kawaii_eyes'
      ? 70
      : design === 'sweet_anime'
      ? 74
      : 46) * (cfg.browLength ?? 1.0);

  const browYOffset =
    (design === 'original_lumi'
      ? -154
      : design === 'kawaii_eyes'
      ? -162
      : design === 'dreamy_eyes'
      ? -174
      : -156) + (cfg.browOffsetY ?? 0);

  g.save();
  g.lineCap = 'round';
  g.lineJoin = 'round';

  for (const side of [-1, 1] as const) {
    const bx = 512 + cfg.offsetX * 2 + side * (ex - (design === 'dreamy_eyes' ? 12 : 0));
    const asymBoost = side === -1 ? anim.browAsym * 26 : -anim.browAsym * 10;
    const by =
      baseEyeY +
      browYOffset * cfg.size * cfg.height -
      anim.browHeight * 24 -
      asymBoost;

    // Shape curvature based on user BrowShapeMode + design baseline
    const effectiveShape: BrowShapeMode =
      cfg.browShape === 'default'
        ? design === 'original_lumi' || design === 'dreamy_eyes'
          ? 'soft'
          : design === 'sweet_anime' || design === 'kawaii_eyes'
          ? 'arched'
          : 'natural'
        : cfg.browShape;

    const archAmt =
      effectiveShape === 'straight'
        ? 4
        : effectiveShape === 'soft'
        ? design === 'dreamy_eyes' && cfg.browShape === 'default'
          ? 5
          : 14
        : effectiveShape === 'natural'
        ? 22
        : 30;

    // Expression tilt + manual browTiltDeg
    const manualTilt = ((cfg.browTiltDeg ?? 0) / 16) * 20;
    const innerY = by + (anim.browTilt * 20 + manualTilt);
    const outerY = by + (effectiveShape === 'straight' ? 2 : design === 'dreamy_eyes' ? 4 : 10) - (anim.browTilt * 14 + manualTilt * 0.7);
    const midY = (innerY + outerY) * 0.5 - archAmt - Math.max(0, anim.browHeight) * 10;

    const innerX = bx - side * baseSpan * 0.92;
    const outerX = bx + side * baseSpan * 1.05;
    const midX = bx + side * 4;

    if ((design === 'original_lumi' || design === 'dreamy_eyes') && cfg.browShape === 'default' && !cfg.browLength) {
      g.strokeStyle = browColor;
      g.lineWidth = lineW;
      g.beginPath();
      g.moveTo(innerX, innerY);
      g.quadraticCurveTo(midX, midY, outerX, outerY);
      g.stroke();
    } else {
      // Tapered high-res hair-stroke brow silhouette
      g.fillStyle = browColor;
      g.beginPath();
      g.moveTo(innerX, innerY);
      g.quadraticCurveTo(midX, midY - lineW * 0.62, outerX, outerY);
      g.quadraticCurveTo(midX, midY + lineW * 0.42, innerX, innerY + lineW * 0.48);
      g.closePath();
      g.fill();

      // Soft feathered brow wisps at inner edge for realism (Refs 1-3)
      g.strokeStyle = browColor;
      g.lineWidth = Math.max(2, lineW * 0.24);
      g.globalAlpha = 0.55;
      for (let k = 0; k < 3; k++) {
        const fx = innerX + side * (k * 7);
        const fy = innerY + lineW * 0.25;
        g.beginPath();
        g.moveTo(fx, fy);
        g.lineTo(fx + side * 9, fy - lineW * 0.55);
        g.stroke();
      }
      g.globalAlpha = 1;
    }
  }
  g.restore();
}

/**
 * Draws closed eyes (for Tertawa & Blinking) uniquely tailored to each of the 5 Eye Designs!
 */
function drawDesignClosedEye(
  g: CanvasRenderingContext2D,
  design: EyeDesignId,
  cx: number,
  ey: number,
  side: -1 | 1,
  rx: number,
  ry: number,
  anim: FaceAnimState,
  cfg: EyeCustomConfig
) {
  g.save();
  const lashLen = cfg.lashLength;
  const lashTh = cfg.lashThickness;
  const laugh = anim.closedCurve; // 1 = happy ^ laugh arc, 0 = soft downward blink

  if (design === 'original_lumi') {
    g.strokeStyle = '#25181a';
    g.lineWidth = 26 * lashTh;
    g.lineCap = 'round';
    const arcY = laugh > 0.4 ? ey + 40 : ey + 18;
    const rad = rx * 0.85;
    g.beginPath();
    if (laugh > 0.4) {
      g.arc(cx, arcY, rad, Math.PI * 1.14, Math.PI * 1.86);
    } else {
      g.arc(cx, arcY - 26, rad, Math.PI * 0.16, Math.PI * 0.84);
    }
    g.stroke();
    g.lineWidth = 15 * lashTh;
    g.beginPath();
    g.moveTo(cx + side * (rx * 0.77), ey + (laugh > 0.4 ? 8 : 16));
    g.lineTo(
      cx + side * (rx * 0.77 + 34 * lashLen),
      ey + (laugh > 0.4 ? -16 : 6)
    );
    g.stroke();
    g.restore();
    return;
  }

  // Soft dusty sakura eyeshadow for Dreamy Eyes even when closed
  if (design === 'dreamy_eyes') {
    const shGrad = g.createRadialGradient(cx, ey - 6, 20, cx, ey - 6, rx * 1.25);
    shGrad.addColorStop(0, 'rgba(224, 148, 178, 0.48)');
    shGrad.addColorStop(0.68, 'rgba(224, 148, 178, 0.20)');
    shGrad.addColorStop(1, 'rgba(224, 148, 178, 0)');
    g.fillStyle = shGrad;
    g.beginPath();
    g.ellipse(cx, ey - 6, rx * 1.24, ry * 1.25, 0, 0, Math.PI * 2);
    g.fill();
  }

  // Curve direction: cheerful upward arch for Tertawa vs graceful downward lid for natural blink
  const innerX = cx - side * (rx * 0.90);
  const outerX = cx + side * (rx * 0.96);
  const endY = ey + (laugh > 0.35 ? 12 : 16);
  const archOffset =
    design === 'kawaii_eyes'
      ? -ry * (laugh > 0.35 ? 0.78 : -0.45)
      : design === 'dreamy_eyes'
      ? -ry * (laugh > 0.35 ? 0.44 : -0.42)
      : -ry * (laugh > 0.35 ? 0.58 : -0.42);
  const midY = ey + archOffset;

  // Double-eyelid crease above closed curve (Doll, Kawaii, Sweet Anime, Dreamy)
  g.strokeStyle =
    design === 'dreamy_eyes' ? 'rgba(168, 112, 134, 0.50)' : 'rgba(138, 92, 92, 0.52)';
  g.lineWidth = 4.0;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(innerX + side * 8, endY - 18);
  g.quadraticCurveTo(cx, midY - 22, outerX - side * 8, endY - 20);
  g.stroke();

  // Signature lash band per design
  const lashColor =
    design === 'kawaii_eyes'
      ? '#261412'
      : design === 'dreamy_eyes'
      ? '#24141e'
      : '#0d0b0e';
  g.strokeStyle = lashColor;
  g.fillStyle = lashColor;
  g.lineWidth =
    (design === 'doll_eyes'
      ? 15
      : design === 'kawaii_eyes'
      ? 17
      : design === 'sweet_anime'
      ? 14
      : 12.5) * lashTh;

  g.beginPath();
  g.moveTo(innerX, endY);
  g.quadraticCurveTo(cx, midY, outerX, endY - (design === 'sweet_anime' || design === 'dreamy_eyes' ? 12 : 4));
  g.stroke();

  // Design-specific outer lashes preserved on closed eye!
  const evalClosedPt = (t: number) => {
    const it = 1 - t;
    const ey2 = endY - (design === 'sweet_anime' || design === 'dreamy_eyes' ? 12 : 4);
    return {
      x: it * it * innerX + 2 * it * t * cx + t * t * outerX,
      y: it * it * endY + 2 * it * t * midY + t * t * ey2,
    };
  };

  if (design === 'doll_eyes') {
    // Lush, long feminine curled lashes sweeping along the closed lid (Ref 1)
    for (const [t, len, dx] of [
      [0.42, 24, 10],
      [0.58, 30, 20],
      [0.74, 34, 32],
      [0.88, 38, 44],
      [0.98, 34, 52],
    ]) {
      const p = evalClosedPt(t);
      g.beginPath();
      g.moveTo(p.x - side * 4.5, p.y);
      g.quadraticCurveTo(
        p.x + side * dx * 0.4 * lashLen,
        p.y - len * 0.35 * lashLen,
        p.x + side * dx * lashLen,
        p.y - len * 0.68 * lashLen
      );
      g.quadraticCurveTo(
        p.x + side * dx * 0.35 * lashLen + side * 4,
        p.y - len * 0.15 * lashLen,
        p.x + side * 4.5,
        p.y
      );
      g.closePath();
      g.fill();
    }
    // Fine lower lash wisps underneath
    g.lineWidth = 3.2 * lashTh;
    for (const t of [0.3, 0.5, 0.72]) {
      const p = evalClosedPt(t);
      g.beginPath();
      g.moveTo(p.x, p.y + 4);
      g.lineTo(p.x + side * (t - 0.3) * 14, p.y + 18 * lashLen);
      g.stroke();
    }
  } else if (design === 'kawaii_eyes') {
    // Cute thick curly outer Kawaii lashes (Ref 2)
    for (const [t, len, dx] of [
      [0.64, 22, 18],
      [0.80, 28, 32],
      [0.94, 32, 46],
    ]) {
      const p = evalClosedPt(t);
      g.beginPath();
      g.moveTo(p.x - side * 5, p.y - 2);
      g.quadraticCurveTo(
        p.x + side * dx * 0.55 * lashLen,
        p.y - len * 0.18 * lashLen,
        p.x + side * dx * lashLen,
        p.y - len * 0.75 * lashLen
      );
      g.quadraticCurveTo(
        p.x + side * dx * 0.42 * lashLen,
        p.y + 4,
        p.x + side * 5,
        p.y + 4
      );
      g.closePath();
      g.fill();
    }
  } else if (design === 'sweet_anime') {
    // Bold sharp layered wing + crisp upward lash spikes (Ref 3)
    const pOuter = evalClosedPt(0.98);
    g.beginPath();
    g.moveTo(pOuter.x - side * 18, pOuter.y + 5);
    g.lineTo(pOuter.x + side * 56 * lashLen, pOuter.y - 24 * lashLen);
    g.lineTo(pOuter.x + side * 18 * lashLen, pOuter.y + 8);
    g.closePath();
    g.fill();
    for (const [t, len, dx] of [
      [0.44, 30, 14],
      [0.72, 34, 34],
      [0.90, 28, 48],
    ]) {
      const p = evalClosedPt(t);
      g.beginPath();
      g.moveTo(p.x - 5.5, p.y);
      g.lineTo(p.x + side * dx * lashLen, p.y - len * lashLen);
      g.lineTo(p.x + 5.5, p.y);
      g.closePath();
      g.fill();
    }
  } else if (design === 'dreamy_eyes') {
    // Sleek forked sakura wing + tall curved upper spike + twin vertical beauty dots underneath
    const pOuter = evalClosedPt(0.98);
    g.beginPath();
    g.moveTo(pOuter.x - side * 18, pOuter.y + 4);
    g.lineTo(pOuter.x + side * 66 * lashLen, pOuter.y - 22 * lashLen);
    g.lineTo(pOuter.x + side * 42 * lashLen, pOuter.y - 8 * lashLen);
    g.lineTo(pOuter.x + side * 56 * lashLen, pOuter.y - 2 * lashLen);
    g.lineTo(pOuter.x + side * 16 * lashLen, pOuter.y + 10);
    g.closePath();
    g.fill();

    // Signature curved upper-outer spike + small secondary spike
    for (const [t, dx, len, halfB] of [
      [0.54, 34, 38, 6.2],
      [0.84, 24, 18, 4.2],
    ]) {
      const p = evalClosedPt(t);
      g.beginPath();
      g.moveTo(p.x - side * halfB * lashTh, p.y);
      g.quadraticCurveTo(
        p.x + side * dx * 0.45 * lashLen,
        p.y - len * 0.42 * lashLen,
        p.x + side * dx * lashLen,
        p.y - len * lashLen
      );
      g.quadraticCurveTo(
        p.x + side * dx * 0.40 * lashLen + side * 3,
        p.y - len * 0.25 * lashLen,
        p.x + side * halfB * lashTh,
        p.y
      );
      g.closePath();
      g.fill();
    }

    // Signature twin vertical beauty dots beneath center
    const dotX = cx - side * (rx * 0.06);
    const dotY = ey + (laugh > 0.35 ? 38 : 44);
    g.beginPath();
    g.arc(dotX, dotY, 3.0, 0, Math.PI * 2);
    g.arc(dotX, dotY + 10, 3.2, 0, Math.PI * 2);
    g.fill();
  }

  g.restore();
}

/**
 * Draws Original Lumi eyes identically to her signature aesthetic, while supporting
 * live parametric blink/lid/gaze/tears/sliders without altering her look!
 */
function drawOriginalLumiEye(
  g: CanvasRenderingContext2D,
  cx: number,
  ey: number,
  side: -1 | 1,
  rx: number,
  ry: number,
  anim: FaceAnimState,
  cfg: EyeCustomConfig
) {
  if (anim.lidOpen <= 0.10) {
    drawDesignClosedEye(g, 'original_lumi', cx, ey, side, rx, ry, anim, cfg);
    return;
  }

  g.save();
  const lidScale = clamp(anim.lidOpen, 0.25, 1.24);
  const effRy = ry * (lidScale > 1 ? 1 + (lidScale - 1) * 0.65 : lidScale);

  // Sclera contour
  g.fillStyle = '#fcfafc';
  g.beginPath();
  g.ellipse(cx, ey, rx, effRy, 0, 0, Math.PI * 2);
  g.fill();

  g.save();
  g.beginPath();
  g.ellipse(cx, ey, rx, effRy, 0, 0, Math.PI * 2);
  g.clip();

  // Top lid shadow
  g.fillStyle = 'rgba(162, 146, 158, 0.34)';
  g.fillRect(cx - rx - 8, ey - effRy - 8, rx * 2 + 16, effRy * 0.42);

  // Safe clamped gaze inside eye boundary
  const irX = rx * 0.82 * cfg.irisSize * anim.irisScale;
  const irY = ry * 0.88 * cfg.irisSize * anim.irisScale;
  const maxGx = Math.max(4, rx - irX * 0.42);
  const maxGy = Math.max(4, effRy - irY * 0.36);
  const ix = cx + clamp(anim.gazeX * 18, -maxGx, maxGx);
  const iy = ey + 8 + clamp(anim.gazeY * 18, -maxGy, maxGy);

  const irisBase = cfg.irisColor === 'default' ? '#281e22' : cfg.irisColor;
  const irisGrad = g.createLinearGradient(ix, iy - irY, ix, iy + irY);
  irisGrad.addColorStop(0, mixHex(irisBase, [12, 8, 12], 0.45));
  irisGrad.addColorStop(0.55, irisBase);
  irisGrad.addColorStop(0.84, mixHex(irisBase, [130, 110, 120], 0.35));
  irisGrad.addColorStop(1, mixHex(irisBase, [185, 165, 175], 0.55));
  g.fillStyle = irisGrad;
  g.beginPath();
  g.ellipse(ix, iy, irX, irY, 0, 0, Math.PI * 2);
  g.fill();

  g.strokeStyle = '#181115';
  g.lineWidth = 7;
  g.stroke();

  const pScale = 0.46 * cfg.pupilSize * anim.pupilScale;
  g.fillStyle = '#140e12';
  g.beginPath();
  g.ellipse(ix, iy - 2, irX * pScale, irY * pScale, 0, 0, Math.PI * 2);
  g.fill();

  g.fillStyle = anim.tearAmount > 0.2 ? 'rgba(224, 238, 252, 0.58)' : 'rgba(232, 212, 224, 0.38)';
  g.beginPath();
  g.ellipse(ix, iy + irY * 0.56, irX * 0.56, irY * 0.23, 0, 0, Math.PI * 2);
  g.fill();

  // Original Lumi specular catchlights
  const hi = clamp(cfg.highlightIntensity, 0, 1.4);
  if (hi > 0.02) {
    g.save();
    g.globalAlpha *= Math.min(1, hi);
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.ellipse(ix - 30, iy - 38, 25 * Math.min(1.25, hi), 22 * Math.min(1.25, hi), -0.2, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.arc(ix + 34, iy + 30, 12.4, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(255, 255, 255, 0.78)';
    g.beginPath();
    g.arc(ix + 32, iy - 34, 8.4, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  // Angry / Sad upper lid skin occlusion if tilted
  if (anim.upperDroop > 0.25) {
    g.fillStyle = SKIN_HEX;
    g.beginPath();
    g.moveTo(cx - side * (rx + 18), ey - effRy - 18);
    g.lineTo(cx + side * (rx + 18), ey - effRy - 18);
    g.lineTo(cx + side * (rx + 18), ey - effRy * 0.22);
    g.lineTo(cx - side * (rx + 18), ey - effRy * (0.55 - anim.upperDroop * 0.2));
    g.closePath();
    g.fill();
  }

  g.restore(); // end sclera clip

  // Lower squint mask (when squinting/smiling strongly)
  if (anim.lowerSquint > 0.35) {
    g.fillStyle = SKIN_HEX;
    g.beginPath();
    g.ellipse(cx, ey + effRy * (1.28 - anim.lowerSquint * 0.36), rx * 1.15, effRy * 0.42, 0, 0, Math.PI * 2);
    g.fill();
  }

  // Tears for Sedih / Menangis
  drawTearsOverlay(g, cx, ey, side, rx, effRy, anim.tearAmount);

  // Upper lash rim & cute flicks
  g.strokeStyle = '#25181a';
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.lineWidth = 25 * cfg.lashThickness;
  const droopShift = anim.upperDroop * 18;
  g.beginPath();
  g.moveTo(cx - side * (rx - 8), ey - 16 + droopShift * 0.7);
  g.quadraticCurveTo(cx, ey - effRy - 28 + Math.abs(anim.upperDroop) * 14, cx + side * (rx + 4), ey - 12 - droopShift * 0.5);
  g.stroke();

  g.lineWidth = 14.5 * cfg.lashThickness;
  g.beginPath();
  g.moveTo(cx + side * (rx - 4), ey - 16 - droopShift * 0.4);
  g.quadraticCurveTo(
    cx + side * (rx + 30 * cfg.lashLength),
    ey - 30 * cfg.lashLength,
    cx + side * (rx + 42 * cfg.lashLength),
    ey - 46 * cfg.lashLength
  );
  g.stroke();

  g.lineWidth = 10 * cfg.lashThickness;
  g.beginPath();
  g.moveTo(cx + side * (rx + 4), ey + 4);
  g.lineTo(cx + side * (rx + 34 * cfg.lashLength), ey - 4);
  g.stroke();

  g.strokeStyle = 'rgba(42, 28, 30, 0.72)';
  g.lineWidth = 8;
  g.beginPath();
  g.arc(cx, ey + 4, rx * 0.85, Math.PI * 0.25, Math.PI * 0.75);
  g.stroke();
  g.restore();
}

/**
 * Shared tear shimmer & streams for Sedih & Menangis across all 5 eye designs
 */
function drawTearsOverlay(
  g: CanvasRenderingContext2D,
  cx: number,
  ey: number,
  side: -1 | 1,
  rx: number,
  ry: number,
  tearAmount: number
) {
  if (tearAmount <= 0.12) return;
  g.save();
  // Pooling glossy tear along lower eyelid corner
  g.fillStyle = `rgba(214, 240, 255, ${clamp(0.45 + tearAmount * 0.48, 0, 0.94)})`;
  g.beginPath();
  g.ellipse(cx + side * (rx * 0.50), ey + ry * 0.78, 22, 12, side * -0.18, 0, Math.PI * 2);
  g.fill();

  g.fillStyle = `rgba(255, 255, 255, ${clamp(tearAmount * 0.88, 0, 0.92)})`;
  g.beginPath();
  g.arc(cx + side * (rx * 0.45), ey + ry * 0.74, 5.5, 0, Math.PI * 2);
  g.fill();

  // Flowing teardrops when Menangis (> 0.65)
  if (tearAmount > 0.65) {
    const streamAlpha = clamp((tearAmount - 0.65) / 0.35, 0, 1);
    const sx = cx + side * (rx * 0.46);
    const sy = ey + ry * 0.82;
    const tGrad = g.createLinearGradient(sx, sy, sx + side * 8, sy + 115);
    tGrad.addColorStop(0, `rgba(202, 236, 255, ${0.86 * streamAlpha})`);
    tGrad.addColorStop(0.7, `rgba(184, 224, 252, ${0.62 * streamAlpha})`);
    tGrad.addColorStop(1, `rgba(184, 224, 252, 0)`);
    g.fillStyle = tGrad;
    g.beginPath();
    g.moveTo(sx - 9, sy);
    g.quadraticCurveTo(sx - 13, sy + 64, sx + side * 4, sy + 108);
    g.quadraticCurveTo(sx + 16, sy + 64, sx + 10, sy);
    g.closePath();
    g.fill();

    // Small tear droplet at cheek
    g.fillStyle = `rgba(224, 245, 255, ${0.9 * streamAlpha})`;
    g.beginPath();
    g.ellipse(sx + side * 4, sy + 82, 8, 12, 0, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
}

/**
 * 2. DOLL EYES (Ref 1: 2E42F54D)
 * Large almond black iris, lush curved long upper lashes, fine lower lashes, star + oval highlights.
 */
function drawDollEye(
  g: CanvasRenderingContext2D,
  cx: number,
  ey: number,
  side: -1 | 1,
  rx: number,
  ry: number,
  anim: FaceAnimState,
  cfg: EyeCustomConfig
) {
  if (anim.lidOpen <= 0.10) {
    drawDesignClosedEye(g, 'doll_eyes', cx, ey, side, rx, ry, anim, cfg);
    return;
  }

  g.save();
  const lidScale = clamp(anim.lidOpen, 0.25, 1.24);
  const effRy = ry * (lidScale > 1 ? 1 + (lidScale - 1) * 0.65 : lidScale);
  const droop = anim.upperDroop * 18;

  const traceAlmond = () => {
    g.beginPath();
    g.moveTo(cx - side * (rx * 0.96), ey + 14 + droop * 0.3);
    g.bezierCurveTo(
      cx - side * (rx * 0.45),
      ey - effRy * 1.10 + droop * 0.6,
      cx + side * (rx * 0.48),
      ey - effRy * 1.15 - droop * 0.4,
      cx + side * (rx * 1.04),
      ey - 6 - droop * 0.2
    );
    g.bezierCurveTo(
      cx + side * (rx * 0.64),
      ey + effRy * (0.98 - anim.lowerSquint * 0.35),
      cx - side * (rx * 0.48),
      ey + effRy * (1.06 - anim.lowerSquint * 0.30),
      cx - side * (rx * 0.96),
      ey + 14 + droop * 0.3
    );
    g.closePath();
  };

  // Delicate pink tear duct accent at inner corner
  g.fillStyle = 'rgba(228, 146, 152, 0.52)';
  g.beginPath();
  g.ellipse(cx - side * (rx * 0.90), ey + 14, 15, 8, side * 0.25, 0, Math.PI * 2);
  g.fill();

  g.save();
  traceAlmond();
  const scleraGrad = g.createLinearGradient(cx, ey - effRy, cx, ey + effRy);
  scleraGrad.addColorStop(0, '#c6bec4');
  scleraGrad.addColorStop(0.26, '#ebe7ea');
  scleraGrad.addColorStop(0.70, '#fcfbfc');
  scleraGrad.addColorStop(1, '#ffffff');
  g.fillStyle = scleraGrad;
  g.fill();
  g.clip();

  // Safe clamped iris position
  const irR = Math.min(rx, ry) * 0.78 * cfg.irisSize * anim.irisScale;
  const maxGx = Math.max(6, rx - irR * 0.56);
  const maxGy = Math.max(4, effRy - irR * 0.45);
  const ix = cx + clamp(anim.gazeX * 20, -maxGx, maxGx);
  const iy = ey + 2 + clamp(anim.gazeY * 18, -maxGy, maxGy);

  // Glossy black Doll iris with soft charcoal-silver bottom crescent
  const irisBase = cfg.irisColor === 'default' ? '#0c0a0d' : cfg.irisColor;
  const irisGrad = g.createRadialGradient(ix, iy + irR * 0.25, irR * 0.15, ix, iy, irR);
  irisGrad.addColorStop(0, mixHex(irisBase, [4, 3, 6], 0.55));
  irisGrad.addColorStop(0.68, irisBase);
  irisGrad.addColorStop(0.92, mixHex(irisBase, [96, 90, 98], 0.46));
  irisGrad.addColorStop(1, mixHex(irisBase, [156, 148, 158], 0.58));
  g.fillStyle = irisGrad;
  g.beginPath();
  g.arc(ix, iy, irR, 0, Math.PI * 2);
  g.fill();

  // Bottom translucent crescent sheen
  g.fillStyle = 'rgba(205, 198, 210, 0.28)';
  g.beginPath();
  g.ellipse(ix, iy + irR * 0.64, irR * 0.56, irR * 0.20, 0, 0, Math.PI * 2);
  g.fill();

  // Subtle darker pupil inside iris (scaled by pupilSize)
  const pupR = irR * 0.46 * cfg.pupilSize * anim.pupilScale;
  g.fillStyle = 'rgba(4, 3, 5, 0.88)';
  g.beginPath();
  g.arc(ix, iy, pupR, 0, Math.PI * 2);
  g.fill();

  // Signature Doll Eyes highlights (Ref 1): bright tilted top oval + pinpoint + 4-pt star at bottom-outer
  const hi = clamp(cfg.highlightIntensity, 0, 1.4);
  if (hi > 0.02) {
    g.save();
    g.globalAlpha *= Math.min(1, hi);
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.ellipse(ix - side * (irR * 0.22), iy - irR * 0.44, 15, 10, side * -0.25, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.arc(ix + side * (irR * 0.08), iy - irR * 0.18, 4.5, 0, Math.PI * 2);
    g.fill();
    g.restore();

    drawFourPointStar(
      g,
      ix + side * (irR * 0.66),
      iy + irR * 0.28,
      20 * Math.min(1.25, hi),
      22 * Math.min(1.25, hi),
      Math.min(1, hi)
    );
  }

  g.restore(); // end sclera clip

  // Soft double-eyelid crease line above eye
  g.strokeStyle = 'rgba(148, 100, 98, 0.62)';
  g.lineWidth = 4.2;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(cx - side * (rx * 0.88), ey - effRy * 0.44 + droop * 0.4);
  g.quadraticCurveTo(cx, ey - effRy * 1.42, cx + side * (rx * 0.90), ey - effRy * 0.56 - droop * 0.3);
  g.stroke();

  // Bold lush curled upper lash base
  g.fillStyle = '#0c090d';
  g.strokeStyle = '#0c090d';
  const th = cfg.lashThickness;
  const ln = cfg.lashLength;

  g.beginPath();
  g.moveTo(cx - side * (rx * 0.96), ey + 12 + droop * 0.3);
  g.bezierCurveTo(
    cx - side * (rx * 0.42),
    ey - effRy * 1.15 + droop * 0.6,
    cx + side * (rx * 0.46),
    ey - effRy * 1.22 - droop * 0.4,
    cx + side * (rx * 1.06),
    ey - 8 - droop * 0.2
  );
  // Sweeping lush outer lash wing
  g.quadraticCurveTo(
    cx + side * (rx + 46 * ln),
    ey - 20 * ln - droop * 0.2,
    cx + side * (rx + 66 * ln),
    ey - 44 * ln - droop * 0.2
  );
  g.quadraticCurveTo(
    cx + side * (rx + 28 * ln),
    ey + 2,
    cx + side * (rx * 0.98),
    ey + 2
  );
  g.bezierCurveTo(
    cx + side * (rx * 0.45),
    ey - effRy * 0.88 - droop * 0.3,
    cx - side * (rx * 0.42),
    ey - effRy * 0.88 + droop * 0.5,
    cx - side * (rx * 0.92),
    ey + 16
  );
  g.closePath();
  g.fill();

  // Feathered curled individual upper lashes along the entire upper lid (Ref 1)
  const upperLashes: Array<[number, number, number]> = [
    [-0.65, 22, -16],
    [-0.42, 26, -12],
    [-0.18, 30, -4],
    [0.08, 32, 6],
    [0.32, 36, 18],
    [0.54, 42, 30],
    [0.72, 46, 42],
    [0.88, 48, 52],
    [1.00, 44, 58],
  ];
  for (const [t, len, bend] of upperLashes) {
    const ax = cx + side * rx * (t * 0.94);
    const ay = ey - effRy * Math.max(0.18, 1 - t * t * 0.86) - 6;
    g.beginPath();
    g.moveTo(ax - 5.2 * th, ay + 4);
    g.quadraticCurveTo(
      ax + side * bend * 0.45 * ln,
      ay - len * 0.55 * ln,
      ax + side * bend * ln,
      ay - len * ln
    );
    g.quadraticCurveTo(
      ax + side * bend * 0.42 * ln + 4.2 * th,
      ay - len * 0.40 * ln,
      ax + 5.2 * th,
      ay + 4
    );
    g.closePath();
    g.fill();
  }

  // Fine lower lash rim + delicate curled lower eyelashes
  g.lineWidth = 4.6 * th;
  g.beginPath();
  g.moveTo(cx - side * (rx * 0.78), ey + effRy * 0.52);
  g.quadraticCurveTo(cx, ey + effRy * (1.06 - anim.lowerSquint * 0.32), cx + side * (rx * 0.88), ey + 10);
  g.stroke();

  for (const [t, len, dx] of [
    [-0.48, 18, -10],
    [-0.22, 21, -4],
    [0.05, 22, 4],
    [0.32, 22, 12],
    [0.58, 21, 20],
    [0.80, 19, 28],
  ]) {
    const lxBase = cx + side * rx * t;
    const lyBase = ey + effRy * (1 - t * t * 0.55) * (0.98 - anim.lowerSquint * 0.3);
    g.beginPath();
    g.moveTo(lxBase - 3.6 * th, lyBase - 2);
    g.quadraticCurveTo(
      lxBase + side * dx * 0.5 * ln,
      lyBase + len * 0.55 * ln,
      lxBase + side * dx * ln,
      lyBase + len * ln
    );
    g.quadraticCurveTo(
      lxBase + side * dx * 0.4 * ln + 3.2 * th,
      lyBase + len * 0.42 * ln,
      lxBase + 3.6 * th,
      lyBase - 2
    );
    g.closePath();
    g.fill();
  }

  drawTearsOverlay(g, cx, ey, side, rx, effRy, anim.tearAmount);
  g.restore();
}

/**
 * 3. KAWAII EYES (Ref 2: F420BAED)
 * Tall big rounded eyes, rich warm brown gradient iris, HEART + big oval + pinpoint highlights.
 */
function drawKawaiiEye(
  g: CanvasRenderingContext2D,
  cx: number,
  ey: number,
  side: -1 | 1,
  rx: number,
  ry: number,
  anim: FaceAnimState,
  cfg: EyeCustomConfig
) {
  if (anim.lidOpen <= 0.10) {
    drawDesignClosedEye(g, 'kawaii_eyes', cx, ey, side, rx, ry, anim, cfg);
    return;
  }

  g.save();
  const lidScale = clamp(anim.lidOpen, 0.25, 1.24);
  const effRy = ry * (lidScale > 1 ? 1 + (lidScale - 1) * 0.65 : lidScale);
  const droop = anim.upperDroop * 16;

  // Tall cute rounded-top, flat-soft bottom anime silhouette
  const traceKawaii = () => {
    g.beginPath();
    g.moveTo(cx - side * (rx * 0.92), ey + effRy * 0.42 + droop * 0.25);
    g.bezierCurveTo(
      cx - side * (rx * 0.92),
      ey - effRy * 1.15 + droop * 0.55,
      cx + side * (rx * 0.92),
      ey - effRy * 1.15 - droop * 0.35,
      cx + side * (rx * 0.98),
      ey + effRy * 0.24 - droop * 0.15
    );
    g.bezierCurveTo(
      cx + side * (rx * 0.80),
      ey + effRy * (0.98 - anim.lowerSquint * 0.34),
      cx - side * (rx * 0.72),
      ey + effRy * (0.98 - anim.lowerSquint * 0.34),
      cx - side * (rx * 0.92),
      ey + effRy * 0.42 + droop * 0.25
    );
    g.closePath();
  };

  g.save();
  traceKawaii();
  const scleraGrad = g.createLinearGradient(cx, ey - effRy, cx, ey + effRy);
  scleraGrad.addColorStop(0, '#cfc2c4');
  scleraGrad.addColorStop(0.28, '#f0e9eb');
  scleraGrad.addColorStop(1, '#fcfafb');
  g.fillStyle = scleraGrad;
  g.fill();
  g.clip();

  // Safe clamped iris inside Kawaii cavity
  const irX = rx * 0.78 * cfg.irisSize * anim.irisScale;
  const irY = ry * 0.88 * cfg.irisSize * anim.irisScale;
  const maxGx = Math.max(6, rx - irX * 0.5);
  const maxGy = Math.max(4, effRy - irY * 0.4);
  const ix = cx + clamp(anim.gazeX * 18, -maxGx, maxGx);
  const iy = ey + 6 + clamp(anim.gazeY * 18, -maxGy, maxGy);

  // Rich warm dark-brown iris with mocha/cream gradient at bottom (Ref 2)
  const irisBase = cfg.irisColor === 'default' ? '#2f1c18' : cfg.irisColor;
  const irisGrad = g.createLinearGradient(ix, iy - irY, ix, iy + irY);
  irisGrad.addColorStop(0, mixHex(irisBase, [16, 8, 8], 0.55));
  irisGrad.addColorStop(0.54, irisBase);
  irisGrad.addColorStop(0.84, mixHex(irisBase, [145, 108, 98], 0.48));
  irisGrad.addColorStop(1, mixHex(irisBase, [198, 168, 162], 0.64));
  g.fillStyle = irisGrad;
  g.beginPath();
  g.ellipse(ix, iy, irX, irY, 0, 0, Math.PI * 2);
  g.fill();

  // Deep centered dark pupil
  const pupScale = 0.44 * cfg.pupilSize * anim.pupilScale;
  g.fillStyle = mixHex(irisBase, [12, 6, 6], 0.82);
  g.beginPath();
  g.ellipse(ix, iy - 4, irX * pupScale, irY * pupScale, 0, 0, Math.PI * 2);
  g.fill();

  // Signature Kawaii highlights (Ref 2): big top-inner oval + small outer dot + cute HEART bottom-outer + small bottom dot
  const hi = clamp(cfg.highlightIntensity, 0, 1.4);
  if (hi > 0.02) {
    g.save();
    g.globalAlpha *= Math.min(1, hi);
    g.fillStyle = '#ffffff';
    // Big oval highlight
    g.beginPath();
    g.ellipse(ix - side * (irX * 0.24), iy - irY * 0.46, 22, 14, side * -0.22, 0, Math.PI * 2);
    g.fill();
    // Tiny dot next to oval & outer upper
    g.beginPath();
    g.arc(ix - side * (irX * 0.04), iy - irY * 0.26, 4.5, 0, Math.PI * 2);
    g.arc(ix + side * (irX * 0.46), iy - irY * 0.20, 5.2, 0, Math.PI * 2);
    g.arc(ix - side * (irX * 0.40), iy + irY * 0.46, 5.4, 0, Math.PI * 2);
    g.fill();
    g.restore();

    // Cute glowing white heart highlight
    drawHeartHighlight(
      g,
      ix + side * (irX * 0.46),
      iy + irY * 0.34,
      14 * Math.min(1.25, hi),
      Math.min(1, hi)
    );
  }

  g.restore(); // end sclera clip

  // Soft double-eyelid line above Kawaii eye
  g.strokeStyle = 'rgba(148, 102, 98, 0.56)';
  g.lineWidth = 4.4;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(cx - side * (rx * 0.86), ey - effRy * 0.48 + droop * 0.4);
  g.quadraticCurveTo(cx, ey - effRy * 1.42, cx + side * (rx * 0.86), ey - effRy * 0.52 - droop * 0.3);
  g.stroke();

  // Thick, plush curled brown-black upper lash band + 4 curly outer lashes
  const th = cfg.lashThickness;
  const ln = cfg.lashLength;
  g.fillStyle = '#241412';
  g.strokeStyle = '#241412';
  g.lineWidth = 18 * th;
  g.beginPath();
  g.moveTo(cx - side * (rx * 0.94), ey + effRy * 0.24 + droop * 0.3);
  g.bezierCurveTo(
    cx - side * (rx * 0.78),
    ey - effRy * 1.12 + droop * 0.55,
    cx + side * (rx * 0.78),
    ey - effRy * 1.12 - droop * 0.35,
    cx + side * (rx * 0.98),
    ey + effRy * 0.14 - droop * 0.15
  );
  g.stroke();

  // Curly upward outer Kawaii lashes (Ref 2)
  for (const [t, len, bend] of [
    [-0.55, 24, -18],
    [0.45, 28, 22],
    [0.72, 34, 34],
    [0.92, 36, 46],
    [1.04, 34, 52],
  ]) {
    const ax = cx + side * rx * (t * 0.92);
    const ay = ey - effRy * Math.max(0.08, 0.92 - t * t * 0.75);
    g.beginPath();
    g.moveTo(ax - 5.2 * th, ay);
    g.quadraticCurveTo(
      ax + side * bend * 0.5 * ln,
      ay - len * 0.32 * ln,
      ax + side * bend * ln,
      ay - len * 0.88 * ln
    );
    g.quadraticCurveTo(
      ax + side * bend * 0.42 * ln + 4.4 * th,
      ay - len * 0.14 * ln,
      ax + 5.2 * th,
      ay + 4
    );
    g.closePath();
    g.fill();
  }

  // Soft thin bottom rim + tiny outer lower lashes
  g.strokeStyle = '#4a312d';
  g.lineWidth = 4.6 * th;
  g.beginPath();
  g.moveTo(cx - side * (rx * 0.65), ey + effRy * (0.90 - anim.lowerSquint * 0.34));
  g.quadraticCurveTo(
    cx,
    ey + effRy * (0.98 - anim.lowerSquint * 0.34),
    cx + side * (rx * 0.76),
    ey + effRy * (0.86 - anim.lowerSquint * 0.34)
  );
  g.stroke();

  g.fillStyle = '#4a312d';
  for (const [t, dx, len] of [
    [0.54, 10, 14],
    [0.72, 16, 16],
    [0.88, 22, 15],
  ]) {
    const lxBase = cx + side * rx * t;
    const lyBase = ey + effRy * (0.88 - anim.lowerSquint * 0.32);
    g.beginPath();
    g.moveTo(lxBase - 3.2 * th, lyBase);
    g.lineTo(lxBase + side * dx * ln, lyBase + len * ln);
    g.lineTo(lxBase + 3.2 * th, lyBase);
    g.closePath();
    g.fill();
  }

  drawTearsOverlay(g, cx, ey, side, rx, effRy, anim.tearAmount);
  g.restore();
}

/**
 * 4. SWEET ANIME EYES (Ref 3: 07E53087)
 * Wide sharp almond eyes with tapered inner/outer corners, charcoal-gray gradient iris,
 * crisp 4-point star & diamond highlights, bold layered spiky lashes.
 */
function drawSweetAnimeEye(
  g: CanvasRenderingContext2D,
  cx: number,
  ey: number,
  side: -1 | 1,
  rx: number,
  ry: number,
  anim: FaceAnimState,
  cfg: EyeCustomConfig
) {
  if (anim.lidOpen <= 0.10) {
    drawDesignClosedEye(g, 'sweet_anime', cx, ey, side, rx, ry, anim, cfg);
    return;
  }

  g.save();
  const lidScale = clamp(anim.lidOpen, 0.25, 1.24);
  const effRy = ry * (lidScale > 1 ? 1 + (lidScale - 1) * 0.65 : lidScale);
  const droop = anim.upperDroop * 18;

  // Wide sharp almond contour with delicate downward inner corner
  const traceSweetAlmond = () => {
    g.beginPath();
    g.moveTo(cx - side * (rx * 1.02), ey + 24 + droop * 0.25);
    g.bezierCurveTo(
      cx - side * (rx * 0.56),
      ey - effRy * 1.10 + droop * 0.6,
      cx + side * (rx * 0.44),
      ey - effRy * 1.15 - droop * 0.4,
      cx + side * (rx * 1.08),
      ey - 10 - droop * 0.2
    );
    g.bezierCurveTo(
      cx + side * (rx * 0.68),
      ey + effRy * (0.98 - anim.lowerSquint * 0.34),
      cx - side * (rx * 0.42),
      ey + effRy * (1.06 - anim.lowerSquint * 0.32),
      cx - side * (rx * 1.02),
      ey + 24 + droop * 0.25
    );
    g.closePath();
  };

  g.save();
  traceSweetAlmond();
  const scleraGrad = g.createLinearGradient(cx, ey - effRy, cx, ey + effRy);
  scleraGrad.addColorStop(0, '#c0b8c0');
  scleraGrad.addColorStop(0.28, '#e8e4e8');
  scleraGrad.addColorStop(1, '#fcfbfc');
  g.fillStyle = scleraGrad;
  g.fill();
  g.clip();

  // Safe clamped iris inside Sweet Anime contour
  const irX = rx * 0.72 * cfg.irisSize * anim.irisScale;
  const irY = ry * 0.86 * cfg.irisSize * anim.irisScale;
  const maxGx = Math.max(6, rx - irX * 0.54);
  const maxGy = Math.max(4, effRy - irY * 0.42);
  const ix = cx + clamp(anim.gazeX * 19, -maxGx, maxGx);
  const iy = ey + 2 + clamp(anim.gazeY * 17, -maxGy, maxGy);

  // Signature black -> dark slate-gray gradient iris (Ref 3)
  const irisBase = cfg.irisColor === 'default' ? '#141218' : cfg.irisColor;
  const irisGrad = g.createLinearGradient(ix, iy - irY, ix, iy + irY);
  irisGrad.addColorStop(0, mixHex(irisBase, [6, 5, 8], 0.58));
  irisGrad.addColorStop(0.55, irisBase);
  irisGrad.addColorStop(0.84, mixHex(irisBase, [104, 100, 114], 0.55));
  irisGrad.addColorStop(1, mixHex(irisBase, [156, 152, 166], 0.68));
  g.fillStyle = irisGrad;
  g.beginPath();
  g.ellipse(ix, iy, irX, irY, 0, 0, Math.PI * 2);
  g.fill();

  // Subtle curved bottom reflection arc
  g.fillStyle = 'rgba(225, 222, 236, 0.28)';
  g.beginPath();
  g.ellipse(ix, iy + irY * 0.66, irX * 0.58, irY * 0.20, 0, 0, Math.PI * 2);
  g.fill();

  // Sharp dark pupil
  const pupScale = 0.44 * cfg.pupilSize * anim.pupilScale;
  g.fillStyle = '#08070a';
  g.beginPath();
  g.ellipse(ix, iy - 4, irX * pupScale, irY * pupScale, 0, 0, Math.PI * 2);
  g.fill();

  // Signature Sweet Anime star & diamond sparkle highlights (Ref 3)
  const hi = clamp(cfg.highlightIntensity, 0, 1.4);
  if (hi > 0.02) {
    drawFourPointStar(
      g,
      ix - side * (irX * 0.22),
      iy - irY * 0.44,
      20 * Math.min(1.25, hi),
      23 * Math.min(1.25, hi),
      Math.min(1, hi)
    );
    drawFourPointStar(
      g,
      ix + side * (irX * 0.42),
      iy + irY * 0.38,
      13 * Math.min(1.25, hi),
      15 * Math.min(1.25, hi),
      Math.min(1, hi)
    );
    g.save();
    g.globalAlpha *= Math.min(1, hi);
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(ix + side * (irX * 0.06), iy - irY * 0.30, 5.2, 0, Math.PI * 2);
    g.arc(ix - side * (irX * 0.14), iy - irY * 0.08, 3.0, 0, Math.PI * 2);
    g.arc(ix - side * (irX * 0.28), iy + irY * 0.18, 3.2, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  g.restore(); // end sclera clip

  // Double-lid crease above eye
  g.strokeStyle = 'rgba(138, 92, 90, 0.62)';
  g.lineWidth = 4.2;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(cx - side * (rx * 0.90), ey - effRy * 0.42 + droop * 0.4);
  g.quadraticCurveTo(cx, ey - effRy * 1.40, cx + side * (rx * 0.88), ey - effRy * 0.58 - droop * 0.3);
  g.stroke();

  // Bold, sharp layered upper lashes + dramatic winged outer points (Ref 3)
  const th = cfg.lashThickness;
  const ln = cfg.lashLength;
  g.fillStyle = '#0d0b0f';
  g.strokeStyle = '#0d0b0f';

  g.beginPath();
  g.moveTo(cx - side * (rx * 1.04), ey + 24 + droop * 0.25);
  g.bezierCurveTo(
    cx - side * (rx * 0.54),
    ey - effRy * 1.15 + droop * 0.6,
    cx + side * (rx * 0.48),
    ey - effRy * 1.24 - droop * 0.4,
    cx + side * (rx * 1.10),
    ey - 16 - droop * 0.2
  );
  // Crisp sharp upper wing sweep
  g.lineTo(cx + side * (rx + 68 * ln), ey - 42 * ln - droop * 0.2);
  g.lineTo(cx + side * (rx + 28 * ln), ey - 10);
  g.lineTo(cx + side * (rx + 56 * ln), ey - 14 * ln);
  g.quadraticCurveTo(cx + side * (rx + 18 * ln), ey + 4, cx + side * (rx * 0.98), ey + 4);
  g.bezierCurveTo(
    cx + side * (rx * 0.45),
    ey - effRy * 0.86 - droop * 0.3,
    cx - side * (rx * 0.50),
    ey - effRy * 0.84 + droop * 0.5,
    cx - side * (rx * 0.98),
    ey + 24
  );
  g.closePath();
  g.fill();

  // Sharp curved layered lash spikes on upper lid (Ref 3)
  for (const [axOff, ayOff, txOff, tyOff, halfB] of [
    [-0.18, 0.96, -0.34, 1.44, 11],
    [0.06, 0.98, -0.02, 1.38, 10],
    [0.34, 0.90, 0.48, 1.32, 11],
    [0.58, 0.72, 0.84, 1.16, 12],
    [0.78, 0.52, 1.14, 0.92, 11],
  ]) {
    const ax = cx + side * rx * axOff;
    const ay = ey - effRy * ayOff;
    const tx = cx + side * rx * (axOff + (txOff - axOff) * ln);
    const ty = ey - effRy * (ayOff + (tyOff - ayOff) * ln);
    g.beginPath();
    g.moveTo(ax - halfB * th, ay + 6);
    g.quadraticCurveTo(ax + side * 6, (ay + ty) * 0.55, tx, ty);
    g.quadraticCurveTo(ax + side * 8, (ay + ty) * 0.55, ax + halfB * th, ay + 6);
    g.closePath();
    g.fill();
  }

  // Lower lash rim + sharp curved downward lashes (Ref 3)
  g.lineWidth = 5.4 * th;
  g.beginPath();
  g.moveTo(cx - side * (rx * 0.82), ey + 22);
  g.quadraticCurveTo(cx, ey + effRy * (1.06 - anim.lowerSquint * 0.32), cx + side * (rx * 0.92), ey + 10);
  g.stroke();

  for (const [t, dx, len] of [
    [-0.45, -12, 16],
    [-0.12, -2, 19],
    [0.24, 14, 21],
    [0.56, 26, 23],
    [0.82, 34, 20],
  ]) {
    const lxBase = cx + side * rx * t;
    const lyBase = ey + effRy * (1 - t * t * 0.52) * (0.98 - anim.lowerSquint * 0.32);
    g.beginPath();
    g.moveTo(lxBase - 4.0 * th, lyBase - 2);
    g.lineTo(lxBase + side * dx * ln, lyBase + len * ln);
    g.lineTo(lxBase + 4.0 * th, lyBase - 2);
    g.closePath();
    g.fill();
  }

  drawTearsOverlay(g, cx, ey, side, rx, effRy, anim.tearAmount);
  g.restore();
}

/**
 * 5. DREAMY EYES (Exact Reference Match: Unknown_3_d65783ad)
 * Sleek flat-lidded cat-eye aperture with diagonal outer corner cut, domed dusty-sakura
 * upper & lower eyeshadow, pastel pink iris with mauve side arcs and V-shaped cat pupil,
 * thick sleek plum-black winged upper lash with tall curved outer spike & forked wing,
 * flat lower rim with prominent center downward spike & twin vertical beauty dots.
 */
function drawDreamyEye(
  g: CanvasRenderingContext2D,
  cx: number,
  ey: number,
  side: -1 | 1,
  rx: number,
  ry: number,
  anim: FaceAnimState,
  cfg: EyeCustomConfig
) {
  if (anim.lidOpen <= 0.10) {
    drawDesignClosedEye(g, 'dreamy_eyes', cx, ey, side, rx, ry, anim, cfg);
    return;
  }

  g.save();
  const lidScale = clamp(anim.lidOpen, 0.24, 1.32);
  const effRy = ry * (lidScale > 1 ? 1 + (lidScale - 1) * 0.72 : lidScale);
  const droop = anim.upperDroop * 12;
  const ln = cfg.lashLength;
  const th = cfg.lashThickness;

  // 1. Domed dusty sakura-pink upper eyeshadow + sharp outer wing wash (per reference)
  const upperShGrad = g.createLinearGradient(cx, ey - effRy * 1.75, cx, ey - effRy * 0.2);
  upperShGrad.addColorStop(0, 'rgba(208, 138, 168, 0.56)');
  upperShGrad.addColorStop(0.55, 'rgba(222, 162, 186, 0.44)');
  upperShGrad.addColorStop(1, 'rgba(232, 188, 206, 0.18)');
  g.fillStyle = upperShGrad;
  g.beginPath();
  g.moveTo(cx - side * (rx * 0.84), ey + effRy * 0.10);
  g.quadraticCurveTo(
    cx - side * (rx * 0.05),
    ey - effRy * 1.98,
    cx + side * (rx * 0.96),
    ey - effRy * 0.92
  );
  g.lineTo(cx + side * (rx * (1.28 + 0.22 * ln)), ey - effRy * 0.78);
  g.lineTo(cx + side * (rx * 0.96), ey - effRy * 0.35);
  g.lineTo(cx - side * (rx * 0.65), ey + effRy * 0.25);
  g.closePath();
  g.fill();

  // Soft curved crease shading along top edge of domed upper eyeshadow
  g.strokeStyle = 'rgba(182, 114, 144, 0.42)';
  g.lineWidth = 7.5;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(cx - side * (rx * 0.68), ey - effRy * 0.58 + droop * 0.2);
  g.quadraticCurveTo(
    cx - side * (rx * 0.04),
    ey - effRy * 1.66,
    cx + side * (rx * 0.80),
    ey - effRy * 0.94 - droop * 0.12
  );
  g.stroke();

  // Outer wing triangle pink shadow between wing & outer corner
  g.fillStyle = 'rgba(214, 152, 178, 0.38)';
  g.beginPath();
  g.moveTo(cx + side * (rx * 0.92), ey - effRy * 0.44);
  g.lineTo(cx + side * (rx * (1.24 + 0.18 * ln)), ey - effRy * 0.48);
  g.lineTo(cx + side * (rx * 0.72), ey + effRy * 0.74);
  g.closePath();
  g.fill();

  // Soft dusty-sakura under-eye shadow strip hugging lower lashes
  const lowerShGrad = g.createRadialGradient(
    cx + side * (rx * 0.02),
    ey + effRy * 0.96,
    10,
    cx + side * (rx * 0.02),
    ey + effRy * 0.96,
    rx * 0.92
  );
  lowerShGrad.addColorStop(0, 'rgba(214, 138, 170, 0.48)');
  lowerShGrad.addColorStop(0.62, 'rgba(218, 150, 178, 0.24)');
  lowerShGrad.addColorStop(1, 'rgba(218, 150, 178, 0)');
  g.fillStyle = lowerShGrad;
  g.beginPath();
  g.ellipse(cx + side * (rx * 0.02), ey + effRy * 1.02, rx * 0.88, effRy * 0.58, 0, 0, Math.PI * 2);
  g.fill();

  // 2. Crisp flat-lidded cat-eye sclera aperture with diagonal outer corner cut
  const lowerY = ey + effRy * (0.74 - anim.lowerSquint * 0.26);
  const traceSakuraAperture = () => {
    g.beginPath();
    g.moveTo(cx - side * (rx * 0.88), ey + effRy * 0.52 + droop * 0.22);
    g.quadraticCurveTo(
      cx - side * (rx * 0.54),
      ey - effRy * 0.34 + droop * 0.35,
      cx + side * (rx * 0.12),
      ey - effRy * 0.48 + droop * 0.24
    );
    g.quadraticCurveTo(
      cx + side * (rx * 0.65),
      ey - effRy * 0.52,
      cx + side * (rx * 1.04),
      ey - effRy * 0.40 - droop * 0.14
    );
    // Sharp diagonal cut down-inward to outer corner of flat lower lid
    g.lineTo(cx + side * (rx * 0.68), lowerY);
    g.quadraticCurveTo(cx, lowerY + effRy * 0.06, cx - side * (rx * 0.64), lowerY + effRy * 0.02);
    g.closePath();
  };

  g.save();
  traceSakuraAperture();
  const scleraGrad = g.createLinearGradient(cx, ey - effRy * 0.55, cx, lowerY);
  scleraGrad.addColorStop(0, '#afa0aa');
  scleraGrad.addColorStop(0.32, '#ece7eb');
  scleraGrad.addColorStop(1, '#faf8fa');
  g.fillStyle = scleraGrad;
  g.fill();
  g.clip();

  // 3. Large pastel sakura-pink iris (shifted slightly inward for crisp outer white sclera triangle)
  const irX = rx * 0.46 * cfg.irisSize * anim.irisScale;
  const irY = Math.max(ry * 1.18, effRy * 1.04) * cfg.irisSize * anim.irisScale;
  const baseIrisX = cx - side * (rx * 0.06);
  const maxGx = Math.max(6, rx - irX * 0.55);
  const maxGy = Math.max(3, effRy * 0.40);
  const ix = baseIrisX + clamp(anim.gazeX * 18, -maxGx, maxGx);
  const iy = ey + effRy * 0.12 + clamp(anim.gazeY * 10, -maxGy, maxGy);

  const irisBase = cfg.irisColor === 'default' ? '#d49cb4' : cfg.irisColor;
  const irisGrad = g.createLinearGradient(ix, ey - effRy * 0.52, ix, lowerY);
  irisGrad.addColorStop(0, mixHex(irisBase, [156, 102, 126], 0.36));
  irisGrad.addColorStop(0.24, mixHex(irisBase, [238, 206, 222], 0.34));
  irisGrad.addColorStop(0.62, irisBase);
  irisGrad.addColorStop(1, mixHex(irisBase, [236, 198, 216], 0.45));
  g.fillStyle = irisGrad;
  g.beginPath();
  g.ellipse(ix, iy, irX, irY, 0, 0, Math.PI * 2);
  g.fill();

  // Crisp thick berry-mauve vertical side borders on iris (signature reference trait)
  g.strokeStyle = mixHex(irisBase, [128, 56, 92], 0.46);
  g.lineWidth = 10.2;
  g.stroke();

  // 4. Dark plum-black V-shaped cat pupil descending from upper lid
  const pW = irX * 0.44 * cfg.pupilSize * anim.pupilScale;
  const pTop = ey - effRy * 0.56;
  const pTip = ey + effRy * (0.24 + 0.22 * clamp(cfg.pupilSize * anim.pupilScale, 0.65, 1.35));

  // Soft outer plum haze around V-pupil
  g.fillStyle = 'rgba(44, 24, 38, 0.30)';
  g.beginPath();
  g.moveTo(ix - pW * 1.24, pTop);
  g.quadraticCurveTo(ix - pW * 0.32, ey - effRy * 0.04, ix, pTip + 5);
  g.quadraticCurveTo(ix + pW * 0.32, ey - effRy * 0.04, ix + pW * 1.24, pTop);
  g.closePath();
  g.fill();

  const pupGrad = g.createLinearGradient(ix, pTop, ix, pTip);
  pupGrad.addColorStop(0, '#1e111b');
  pupGrad.addColorStop(0.7, '#2a1826');
  pupGrad.addColorStop(1, '#3b2434');
  g.fillStyle = pupGrad;
  g.beginPath();
  g.moveTo(ix - pW, pTop);
  g.quadraticCurveTo(ix - pW * 0.24, ey - effRy * 0.05, ix, pTip);
  g.quadraticCurveTo(ix + pW * 0.24, ey - effRy * 0.05, ix + pW, pTop);
  g.closePath();
  g.fill();

  // Subtle soft pastel bounce reflection (zero white star clutter at default)
  const hi = clamp(cfg.highlightIntensity, 0, 1.4);
  if (hi > 0.05) {
    g.fillStyle = `rgba(255, 238, 246, ${clamp(0.24 * hi, 0, 0.55)})`;
    g.beginPath();
    g.ellipse(ix, lowerY - effRy * 0.22, irX * 0.52, effRy * 0.20, 0, 0, Math.PI * 2);
    g.fill();
  }

  g.restore(); // end sclera clip

  // 5. Sleek thick plum-black upper lash band + forked outer wing + curved upper-outer spike
  g.fillStyle = '#24141f';
  g.strokeStyle = '#24141f';
  g.lineJoin = 'round';
  g.lineCap = 'round';

  g.beginPath();
  // Inner tapered whisker tip pointing inward-down
  g.moveTo(cx - side * (rx * 1.12), ey + effRy * 0.68 + droop * 0.22);
  // Climb smoothly along upper lash outer edge
  g.quadraticCurveTo(
    cx - side * (rx * 0.62),
    ey - effRy * 0.36 + droop * 0.32,
    cx + side * (rx * 0.08),
    ey - effRy * (0.76 + 0.08 * th) + droop * 0.24
  );
  g.quadraticCurveTo(
    cx + side * (rx * 0.68),
    ey - effRy * (0.78 + 0.08 * th),
    cx + side * (rx * 1.10),
    ey - effRy * 0.68 - droop * 0.14
  );
  // Forked double-tip outer wing (per reference!)
  g.lineTo(cx + side * (rx * (1.10 + 0.42 * ln)), ey - effRy * (0.66 + 0.10 * ln) - droop * 0.14);
  g.lineTo(cx + side * (rx * (1.10 + 0.20 * ln)), ey - effRy * 0.48);
  g.lineTo(cx + side * (rx * (1.10 + 0.34 * ln)), ey - effRy * 0.36);
  // Return along outer rim & underside of upper lash
  g.lineTo(cx + side * (rx * 1.04), ey - effRy * 0.34 - droop * 0.12);
  g.quadraticCurveTo(
    cx + side * (rx * 0.65),
    ey - effRy * 0.48,
    cx + side * (rx * 0.12),
    ey - effRy * 0.44 + droop * 0.24
  );
  g.quadraticCurveTo(
    cx - side * (rx * 0.54),
    ey - effRy * 0.30 + droop * 0.32,
    cx - side * (rx * 0.86),
    ey + effRy * 0.46 + droop * 0.22
  );
  g.closePath();
  g.fill();

  // Subtle lighter plum inner highlight stroke inside upper lash body (dimensional finish from ref)
  g.strokeStyle = 'rgba(72, 42, 62, 0.68)';
  g.lineWidth = 4.2 * th;
  g.beginPath();
  g.moveTo(cx - side * (rx * 0.58), ey - effRy * 0.20 + droop * 0.25);
  g.quadraticCurveTo(cx + side * (rx * 0.16), ey - effRy * 0.58, cx + side * (rx * 1.24), ey - effRy * 0.56);
  g.stroke();

  // Signature upper lash spikes (1 tall curved spike above center-outer iris + 1 outer-mid flick + 2 tiny inner wisps)
  g.fillStyle = '#24141f';
  // Tall curved main upper spike
  const s1x = cx - side * (rx * 0.02);
  const s1y = ey - effRy * 0.72 + droop * 0.2;
  g.beginPath();
  g.moveTo(s1x - side * 9 * th, s1y + 4);
  g.quadraticCurveTo(
    s1x + side * (rx * 0.22 * ln),
    s1y - effRy * (0.42 * ln),
    s1x + side * (rx * 0.36 * ln),
    s1y - effRy * (1.06 * ln)
  );
  g.quadraticCurveTo(
    s1x + side * (rx * 0.24 * ln),
    s1y - effRy * (0.28 * ln),
    s1x + side * 9 * th,
    s1y + 5
  );
  g.closePath();
  g.fill();

  // Secondary smaller sharp spike before outer wing
  const s2x = cx + side * (rx * 0.64);
  const s2y = ey - effRy * 0.72;
  g.beginPath();
  g.moveTo(s2x - side * 5.5 * th, s2y + 3);
  g.lineTo(s2x + side * (rx * 0.18 * ln), s2y - effRy * (0.44 * ln));
  g.lineTo(s2x + side * 6.5 * th, s2y + 4);
  g.closePath();
  g.fill();

  // Delicate inner-corner upward tuft & tiny inner slope wisp
  const s3x = cx - side * (rx * 0.54);
  const s3y = ey - effRy * 0.30 + droop * 0.25;
  g.beginPath();
  g.moveTo(s3x - side * 3.8 * th, s3y + 2);
  g.lineTo(s3x - side * (rx * 0.14 * ln), s3y - effRy * (0.34 * ln));
  g.lineTo(s3x + side * 4.2 * th, s3y + 1);
  g.closePath();
  g.fill();

  const s4x = cx - side * (rx * 0.78);
  const s4y = ey + effRy * 0.06 + droop * 0.24;
  g.beginPath();
  g.moveTo(s4x - side * 2.5 * th, s4y + 1);
  g.lineTo(s4x - side * (rx * 0.15 * ln), s4y + effRy * (0.04 * ln));
  g.lineTo(s4x + side * 2.5 * th, s4y - 2);
  g.closePath();
  g.fill();

  // 6. Bold diagonal outer-corner rim + flat horizontal lower lash line
  g.strokeStyle = '#24141f';
  g.lineWidth = 8.4 * th;
  g.beginPath();
  g.moveTo(cx + side * (rx * 1.14), ey - effRy * 0.36 - droop * 0.12);
  g.lineTo(cx + side * (rx * 0.68), lowerY);
  g.stroke();

  g.lineWidth = 6.8 * th;
  g.beginPath();
  g.moveTo(cx - side * (rx * 0.72), lowerY + effRy * 0.02);
  g.quadraticCurveTo(cx, lowerY + effRy * 0.06, cx + side * (rx * 0.68), lowerY);
  g.stroke();

  // Tiny sharp inner corner flick on lower rim
  g.beginPath();
  g.moveTo(cx - side * (rx * 0.68), lowerY - 2);
  g.lineTo(cx - side * (rx * 0.84), lowerY + 6);
  g.lineTo(cx - side * (rx * 0.64), lowerY + 3);
  g.closePath();
  g.fill();

  // 7. Lower lashes: inner downward-inward spike, prominent center spike, outer downward-outward spike + wisps
  for (const [u, dx, len, halfB] of [
    [-0.54, -22, 23, 4.4],
    [-0.30, -7, 13, 2.6],
    [-0.06, 0, 35, 6.2],
    [0.26, 9, 14, 2.6],
    [0.56, 26, 24, 4.4],
  ]) {
    const lxBase = cx + side * rx * u;
    const lyBase = lowerY + effRy * 0.03 * (1 - u * u);
    g.beginPath();
    g.moveTo(lxBase - halfB * th, lyBase - 2);
    g.lineTo(lxBase + side * dx * ln, lyBase + len * ln);
    g.lineTo(lxBase + halfB * th, lyBase - 2);
    g.closePath();
    g.fill();
  }

  // Tiny outer corner horizontal flick right above lower corner bend
  g.beginPath();
  g.moveTo(cx + side * (rx * 0.76), lowerY - effRy * 0.18);
  g.lineTo(cx + side * (rx * (0.78 + 0.18 * ln)), lowerY - effRy * 0.14);
  g.lineTo(cx + side * (rx * 0.73), lowerY - effRy * 0.08);
  g.closePath();
  g.fill();

  // 8. Signature twin vertical beauty dots directly beneath the prominent center downward spike
  const dotX = cx - side * (rx * 0.06);
  const dotBaseY = lowerY + effRy * 0.03 + 36 * ln;
  g.beginPath();
  g.arc(dotX, dotBaseY + 15, 2.9, 0, Math.PI * 2);
  g.arc(dotX, dotBaseY + 25, 3.1, 0, Math.PI * 2);
  g.fill();

  drawTearsOverlay(g, cx, ey, side, rx, effRy, anim.tearAmount);
  g.restore();
}

/**
 * Draws the complete 1024x1024 high-res Lumi face canvas from EyeDesignId + FaceAnimState + EyeCustomConfig.
 */
export function drawLumiFaceFromState(
  g: CanvasRenderingContext2D,
  design: EyeDesignId,
  anim: FaceAnimState,
  customCfg: EyeCustomConfig = DEFAULT_EYE_CUSTOM_CONFIG
) {
  const safeDesign = sanitizeFaceStyle(design);
  const cfg = sanitizeEyeCustomConfig(customCfg);

  const archetype = cfg.eyeArchetype ?? 'default';
  const lashesOff = cfg.lashesEnabled === false;

  // Draw distinct male/child/elder/adult eye silhouettes when requested, preserving Lumi's 5 designs untouched when default
  const drawCharacterArchetypeEye = (
    cx: number,
    ey: number,
    side: -1 | 1,
    rx: number,
    ry: number
  ) => {
    if (anim.lidOpen <= 0.1) {
      drawDesignClosedEye(g, 'original_lumi', cx, ey, side, rx, ry, anim, {
        ...cfg,
        lashLength: lashesOff ? 0.1 : cfg.lashLength,
        lashThickness: lashesOff ? 0.45 : cfg.lashThickness,
      });
      return;
    }

    g.save();
    const lidScale = clamp(anim.lidOpen, 0.25, 1.24);
    const heightRatio =
      archetype === 'male_cool' || archetype === 'male_casual'
        ? 0.62
        : archetype === 'male_stern'
        ? 0.58
        : archetype === 'male_friendly' || archetype === 'elder_warm'
        ? 0.72
        : 0.84;
    const effRy = ry * heightRatio * (lidScale > 1 ? 1 + (lidScale - 1) * 0.55 : lidScale);

    // Sclera aperture
    g.save();
    g.beginPath();
    if (archetype === 'male_cool' || archetype === 'male_stern' || archetype === 'female_elegant') {
      const slant = archetype === 'male_stern' ? 14 : 8;
      g.moveTo(cx - side * (rx * 0.96), ey + slant);
      g.quadraticCurveTo(cx, ey - effRy * 0.96, cx + side * (rx * 1.02), ey - slant);
      g.quadraticCurveTo(cx, ey + effRy * (0.94 - anim.lowerSquint * 0.35), cx - side * (rx * 0.96), ey + slant);
    } else {
      g.ellipse(cx, ey, rx * 0.94, effRy, 0, 0, Math.PI * 2);
    }
    g.closePath();
    g.fillStyle = '#faf9fb';
    g.fill();
    g.clip();

    // Subtle upper lid shadow
    g.fillStyle = 'rgba(130, 122, 134, 0.28)';
    g.fillRect(cx - rx - 8, ey - effRy - 8, rx * 2 + 16, effRy * 0.48);

    // Iris + pupil
    const irX = rx * 0.56 * cfg.irisSize * anim.irisScale;
    const irY = Math.max(effRy * 0.92, ry * 0.64) * cfg.irisSize * anim.irisScale;
    const ix = cx + clamp(anim.gazeX * 16, -rx * 0.42, rx * 0.42);
    const iy = ey + (archetype === 'male_casual' ? 10 : 2) + clamp(anim.gazeY * 14, -effRy * 0.35, effRy * 0.35);

    const irisBase = cfg.irisColor === 'default' ? '#2c1e1a' : cfg.irisColor;
    const ig = g.createLinearGradient(ix, iy - irY, ix, iy + irY);
    ig.addColorStop(0, mixHex(irisBase, [10, 8, 12], 0.48));
    ig.addColorStop(0.55, irisBase);
    ig.addColorStop(1, mixHex(irisBase, [145, 130, 140], 0.42));
    g.fillStyle = ig;
    g.beginPath();
    g.ellipse(ix, iy, irX, irY, 0, 0, Math.PI * 2);
    g.fill();

    const pScale = 0.44 * cfg.pupilSize * anim.pupilScale;
    g.fillStyle = '#0f0c10';
    g.beginPath();
    g.ellipse(ix, iy, irX * pScale, irY * pScale, 0, 0, Math.PI * 2);
    g.fill();

    const hi = clamp(cfg.highlightIntensity, 0, 1.4);
    if (hi > 0.05) {
      g.fillStyle = `rgba(255,255,255,${Math.min(0.95, 0.78 * hi)})`;
      g.beginPath();
      g.arc(ix - irX * 0.28, iy - irY * 0.28, 13 * Math.min(1.2, hi), 0, Math.PI * 2);
      g.fill();
    }

    if (archetype === 'male_casual') {
      const skinBase = cfg.skinColor && /^#[0-9a-fA-F]{6}$/.test(cfg.skinColor) ? cfg.skinColor : SKIN_HEX;
      g.fillStyle = skinBase;
      g.fillRect(cx - rx - 8, ey - effRy - 12, rx * 2 + 16, effRy * 0.56);
    }

    g.restore(); // end clip

    // Crisp upper lid line (with or without feminine wing/lashes)
    g.strokeStyle = '#1f171a';
    g.lineCap = 'round';
    g.lineWidth = (lashesOff ? 12 : 16) * cfg.lashThickness;
    const slant = archetype === 'male_stern' ? 14 : archetype === 'male_cool' ? 8 : 0;
    g.beginPath();
    g.moveTo(cx - side * (rx * 0.94), ey + slant - 2);
    g.quadraticCurveTo(cx, ey - effRy * 1.04, cx + side * (rx * 1.02), ey - slant);
    g.stroke();

    if (!lashesOff) {
      g.lineWidth = 10 * cfg.lashThickness;
      g.beginPath();
      g.moveTo(cx + side * (rx * 0.92), ey - slant);
      g.lineTo(cx + side * (rx + 28 * cfg.lashLength), ey - slant - 18 * cfg.lashLength);
      g.stroke();
    }

    if (archetype === 'elder_warm') {
      g.strokeStyle = 'rgba(130, 86, 72, 0.35)';
      g.lineWidth = 4.2;
      g.beginPath();
      g.arc(cx, ey + 6, rx * 0.78, Math.PI * 0.22, Math.PI * 0.78);
      g.stroke();
    }

    drawTearsOverlay(g, cx, ey, side, rx, effRy, anim.tearAmount);
    g.restore();
  };

  drawSkinAndBlush(g, safeDesign, anim, cfg);

  // Check if a custom uploaded PNG face texture is bound to this character
  const customPng = cfg.customFacePng;
  const customImg = customPng?.assetId ? getRegisteredCustomFaceImage(customPng.assetId) : null;
  if (customPng && customImg) {
    g.save();
    g.translate(512 + customPng.offsetX * 1024, 512 + customPng.offsetY * 1024);
    g.rotate((customPng.rotationDeg * Math.PI) / 180);
    g.scale(customPng.scale, customPng.scale);
    g.drawImage(customImg, -512, -512, 1024, 1024);
    g.restore();

    if (customPng.mode === 'static') {
      // Honest static PNG mode: opaque skin background + transparent PNG face only (no fake phoneme claim)
      drawStageBFaceDetails(g, cfg, anim);
      return;
    }

    // Layered overlay_eyes_mouth mode: softly mask eye & mouth slots with opaque skin base before drawing animated eyes/mouth
    const skinHex = cfg.skinColor && /^#[0-9a-fA-F]{6}$/.test(cfg.skinColor) ? cfg.skinColor : SKIN_HEX;
    g.save();
    g.fillStyle = skinHex;
    g.beginPath();
    g.ellipse(512 - 214 * cfg.spacing, 574 + cfg.offsetY * 2, 132 * cfg.size, 118 * cfg.size, 0, 0, Math.PI * 2);
    g.ellipse(512 + 214 * cfg.spacing, 574 + cfg.offsetY * 2, 132 * cfg.size, 118 * cfg.size, 0, 0, Math.PI * 2);
    g.ellipse(512, 768 + (cfg.mouthOffsetY ?? 0) * 2, 92, 68, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  const baseEx = (safeDesign === 'original_lumi' ? 208 : safeDesign === 'dreamy_eyes' ? 218 : 216) * cfg.spacing;
  const baseEy =
    (safeDesign === 'original_lumi'
      ? 588
      : safeDesign === 'kawaii_eyes'
      ? 572
      : safeDesign === 'dreamy_eyes'
      ? 584
      : 574) +
    cfg.offsetY * 2;

  const baseRx =
    (safeDesign === 'original_lumi'
      ? 104
      : safeDesign === 'doll_eyes'
      ? 114
      : safeDesign === 'kawaii_eyes'
      ? 108
      : safeDesign === 'sweet_anime'
      ? 116
      : 126) *
    cfg.size *
    cfg.width;

  const baseRy =
    (safeDesign === 'original_lumi'
      ? 104
      : safeDesign === 'doll_eyes'
      ? 86
      : safeDesign === 'kawaii_eyes'
      ? 106
      : safeDesign === 'sweet_anime'
      ? 82
      : 54) *
    cfg.size *
    cfg.height;

  const tiltRad = (cfg.tiltDeg * Math.PI) / 180;
  const effectiveCfg = lashesOff
    ? { ...cfg, lashLength: 0.05, lashThickness: 0.52 }
    : cfg;

  for (const side of [-1, 1] as const) {
    const cx = 512 + cfg.offsetX * 2 + side * baseEx;
    g.save();
    if (Math.abs(tiltRad) > 0.001) {
      g.translate(cx, baseEy);
      g.rotate(side * -tiltRad);
      g.translate(-cx, -baseEy);
    }

    if (archetype !== 'default') {
      drawCharacterArchetypeEye(cx, baseEy, side, baseRx, baseRy);
    } else if (safeDesign === 'doll_eyes') {
      drawDollEye(g, cx, baseEy, side, baseRx, baseRy, anim, effectiveCfg);
    } else if (safeDesign === 'kawaii_eyes') {
      drawKawaiiEye(g, cx, baseEy, side, baseRx, baseRy, anim, effectiveCfg);
    } else if (safeDesign === 'sweet_anime') {
      drawSweetAnimeEye(g, cx, baseEy, side, baseRx, baseRy, anim, effectiveCfg);
    } else if (safeDesign === 'dreamy_eyes') {
      drawDreamyEye(g, cx, baseEy, side, baseRx, baseRy, anim, effectiveCfg);
    } else {
      drawOriginalLumiEye(g, cx, baseEy, side, baseRx, baseRy, anim, effectiveCfg);
    }
    g.restore();
  }

  drawDesignBrows(g, safeDesign, anim, cfg, baseEx, baseEy);
  drawLumiNoseAndMouth(g, anim, cfg);
  drawStageBFaceDetails(g, cfg, anim);
}

/**
 * Convenience entry point compatible with both static snapshots/thumbnails and FaceParams calls.
 */
export function drawLumiFace(
  g: CanvasRenderingContext2D,
  opts: FaceParams = {},
  faceStyle: EyeDesignId = DEFAULT_FACE_STYLE,
  eyeCustom: EyeCustomConfig = DEFAULT_EYE_CUSTOM_CONFIG
) {
  const anim = faceParamsToAnimState(opts);
  drawLumiFaceFromState(g, faceStyle, anim, eyeCustom);
}

/**
 * Draws cute comic expression cue sprite beside upper-right head (Terkejut, Bingung, Marah, Panik, Takut).
 */
export function drawExpressionAccent(g: CanvasRenderingContext2D, accent: FaceAccent) {
  g.clearRect(0, 0, 128, 128);
  if (accent === 'shock') {
    g.strokeStyle = '#df4f5c';
    g.lineWidth = 10;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(28, 92);
    g.lineTo(54, 42);
    g.moveTo(46, 98);
    g.lineTo(94, 62);
    g.moveTo(54, 108);
    g.lineTo(104, 96);
    g.stroke();
  } else if (accent === 'question') {
    g.fillStyle = '#db4856';
    g.font = 'bold 88px "Plus Jakarta Sans", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.save();
    g.translate(64, 68);
    g.rotate(0.18);
    g.fillText('?', 0, 0);
    g.restore();
  } else if (accent === 'anger') {
    g.strokeStyle = '#df3f4e';
    g.lineWidth = 9;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    for (const [ox, oy, rot] of [
      [-12, -12, 0],
      [14, -10, Math.PI * 0.5],
      [12, 14, Math.PI],
      [-14, 12, -Math.PI * 0.5],
    ]) {
      g.save();
      g.translate(64 + ox, 64 + oy);
      g.rotate(rot);
      g.beginPath();
      g.moveTo(-14, -4);
      g.quadraticCurveTo(-2, -2, -2, -16);
      g.stroke();
      g.restore();
    }
  } else if (accent === 'sweat') {
    const drawDrop = (dx: number, dy: number, s: number) => {
      g.save();
      g.translate(dx, dy);
      g.scale(s, s);
      g.fillStyle = '#79c6f7';
      g.strokeStyle = '#4f9cd4';
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(0, -24);
      g.bezierCurveTo(18, 2, 18, 24, 0, 24);
      g.bezierCurveTo(-18, 24, -18, 2, 0, -24);
      g.fill();
      g.stroke();
      g.fillStyle = '#e7f7ff';
      g.beginPath();
      g.ellipse(-5, 8, 3.5, 6, 0.2, 0, Math.PI * 2);
      g.fill();
      g.restore();
    };
    drawDrop(44, 54, 1.0);
    drawDrop(84, 82, 0.78);
  }
}
