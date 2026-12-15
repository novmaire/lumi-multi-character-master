import type { MotionTestMode } from './engine';
import {
  type HeadConfig,
  type HeadShapeId,
  HEAD_SHAPE_PRESETS,
  sanitizeHeadConfig,
} from './headEngine';
import {
  type AccessoryConfig,
  EMPTY_ACCESSORY_CONFIG,
  sanitizeAccessoryConfig,
} from './accessoriesEngine';
import {
  type ExternalHairConfig,
  DEFAULT_EXTERNAL_HAIR_CONFIG,
  sanitizeExternalHairConfig,
} from './gltfHairLoader';
import {
  type ExpressionKey,
  type EyeCustomConfig,
  type FaceStyleId,
  BUILT_IN_FACE_PRESETS,
  DEFAULT_EYE_CUSTOM_CONFIG,
  DEFAULT_FACE_STYLE,
  EXPRESSION_PRESETS,
  sanitizeEyeCustomConfig,
  sanitizeFaceStyle,
} from './faceEngine';
import type { StoredGlbHairRecord } from './externalHairStorage';
import type { StudioViewKey } from './sessionStorage';

export type CharacterGender = 'female' | 'male' | 'neutral';
export type CharacterAgeGroup = 'child' | 'teen' | 'adult' | 'elder';
export type BodyArchetype =
  | 'standard'
  | 'slim'
  | 'athletic'
  | 'sturdy'
  | 'child_petite'
  | 'elder_classic';

export interface CharacterDemographics {
  gender: CharacterGender;
  ageGroup: CharacterAgeGroup;
  bodyArchetype: BodyArchetype;
}

export interface BodyConfig {
  heightCm: number;       // 110 .. 200 (Lumi baseline = 156)
  shoulderWidth: number;  // 0.78 .. 1.32
  torsoScale: number;     // 0.78 .. 1.32
  armThickness: number;   // 0.75 .. 1.32
  legLength: number;      // 0.80 .. 1.24
  bodyScale: { x: number; y: number; z: number };
  skinColor: string;
}

export type TopStyle = 'none' | 'tshirt' | 'shirt' | 'hoodie' | 'jacket' | 'blouse';
export type BottomStyle = 'none' | 'pants_long' | 'shorts' | 'skirt_pleated' | 'skirt_straight';
export type OuterwearStyle = 'none' | 'hoodie_open' | 'jacket_zip' | 'cardigan';
export type FullSetStyle = 'none' | 'lumi_pastel_default' | 'dress_casual' | 'uniform_school' | 'pajamas';
export type ShoeStyle = 'sneakers' | 'boots' | 'loafers' | 'sandals';
export type OutfitPattern = 'solid' | 'stripe' | 'plaid' | 'polka' | 'gradient';
export type OutfitCategory = 'kasual' | 'sekolah' | 'formal' | 'tidur' | 'kostum_cerita';

export interface CustomOutfitTextureConfig {
  assetId: string;
  fileName: string;
  target: 'top' | 'bottom' | 'full';
  offsetX: number;
  offsetY: number;
  scale: number;
  rotationDeg: number;
}

export interface CustomOutfitGlbConfig {
  assetId: string;
  fileName: string;
  attachBone: 'torso' | 'hips' | 'head';
  posX: number;
  posY: number;
  posZ: number;
  rotXDeg: number;
  rotYDeg: number;
  rotZDeg: number;
  scale: number;
  scaleX: number;
  scaleY: number;
  scaleZ: number;
  lockAspectRatio: boolean;
}

export interface OutfitConfig {
  presetId: string | null;
  topStyle: TopStyle;
  bottomStyle: BottomStyle;
  outerwearStyle: OuterwearStyle;
  fullSetStyle: FullSetStyle;
  shoeStyle: ShoeStyle;
  topColor: string;
  bottomColor: string;
  outerwearColor: string;
  shoeColor: string;
  accentColor: string;
  pattern: OutfitPattern;
  roughness: number;
  customTexture: CustomOutfitTextureConfig | null;
  customGlb: CustomOutfitGlbConfig | null;
}

export interface OutfitPreset {
  outfitId: string;
  name: string;
  category: OutfitCategory;
  thumbnail: string;
  config: OutfitConfig;
  compatibleRig: 'R15';
  isBuiltIn?: boolean;
  ownerCharacterId?: string;
  createdAt: number;
  updatedAt: number;
}

export interface FaceLibraryPreset {
  id: string;
  name: string;
  group?: string;
  thumbnail: string;
  faceStyle: FaceStyleId;
  eyeConfig: EyeCustomConfig;
  headShapeHint?: HeadShapeId;
  isBuiltIn?: boolean;
  ownerCharacterId?: string;
  createdAt: number;
}

export interface StudioCharacterProfile {
  id: string;
  name: string;
  locked?: boolean;
  demographics: CharacterDemographics;
  bodyConfig: BodyConfig;
  head: HeadConfig;
  faceStyle: FaceStyleId;
  eyeConfig: EyeCustomConfig;
  gaze: { x: number; y: number };
  autoBlink: boolean;
  expression: ExpressionKey;
  accessories: AccessoryConfig;
  outfitConfig: OutfitConfig;
  activeOutfitId: string | null;
  savedOutfits: OutfitPreset[];
  hairAssetId: string | null;
  externalConfig: ExternalHairConfig;
  glbRecord?: StoredGlbHairRecord | null;
  motionMode: MotionTestMode;
  camera: {
    pos: [number, number, number];
    target: [number, number, number];
    activeView: StudioViewKey | null;
  };
  updatedAt: number;
}

export interface SceneActorInstance {
  actorId: string;
  characterId: string;
  outfitIdOverride: string | null;
  x: number;
  y: number;
  z: number;
  rotYDeg: number;
  motionMode: MotionTestMode;
  expression: ExpressionKey;
  gaze: { x: number; y: number };
  dialog: string;
  audioCue: string;
}

export interface EpisodeSceneShot {
  id: string;
  title: string;
  durationSec: number;
  cameraPose: {
    pos: [number, number, number];
    target: [number, number, number];
    activeView: StudioViewKey | null;
  };
  narration: string;
  actors: SceneActorInstance[];
}

export interface StudioEpisode {
  id: string;
  title: string;
  genre: string;
  synopsis: string;
  resolution: '1080x1920';
  fps: 30;
  language: string;
  cast: string[];
  scenes: EpisodeSceneShot[];
  updatedAt: number;
}

export const LUMI_BASE_HEIGHT_CM = 156;

export const DEFAULT_BODY_CONFIG: BodyConfig = {
  heightCm: LUMI_BASE_HEIGHT_CM,
  shoulderWidth: 1.0,
  torsoScale: 1.0,
  armThickness: 1.0,
  legLength: 1.0,
  bodyScale: { x: 1, y: 1, z: 1 },
  skinColor: '#f4cab1',
};

export const LUMI_DEFAULT_OUTFIT_CONFIG: OutfitConfig = {
  presetId: 'outfit-lumi-pastel-default',
  topStyle: 'blouse',
  bottomStyle: 'skirt_pleated',
  outerwearStyle: 'none',
  fullSetStyle: 'lumi_pastel_default',
  shoeStyle: 'sneakers',
  topColor: '#fcfafc',
  bottomColor: '#f5c1d6',
  outerwearColor: '#f2b2ca',
  shoeColor: '#f2b5cb',
  accentColor: '#f4b6cc',
  pattern: 'polka',
  roughness: 0.76,
  customTexture: null,
  customGlb: null,
};

export const NEUTRAL_STARTER_OUTFIT_CONFIG: OutfitConfig = {
  presetId: 'outfit-kasual-tshirt-celana',
  topStyle: 'tshirt',
  bottomStyle: 'pants_long',
  outerwearStyle: 'none',
  fullSetStyle: 'none',
  shoeStyle: 'sneakers',
  topColor: '#e2e8f0',
  bottomColor: '#334155',
  outerwearColor: '#475569',
  shoeColor: '#f8fafc',
  accentColor: '#94a3b8',
  pattern: 'solid',
  roughness: 0.78,
  customTexture: null,
  customGlb: null,
};

export const SKIN_TONE_SWATCHES: Array<{ label: string; value: string }> = [
  { label: 'Porcelain Terang', value: '#f8d9c8' },
  { label: 'Peach Lumi', value: '#f4cab1' },
  { label: 'Kuning Langsat', value: '#e8b996' },
  { label: 'Sawo Matang Hangat', value: '#ce9772' },
  { label: 'Cokelat Karamel', value: '#a8704e' },
  { label: 'Cokelat Gelap', value: '#784c35' },
];

export const BUILT_IN_OUTFIT_PRESETS: OutfitPreset[] = [
  {
    outfitId: 'outfit-kasual-tshirt-celana',
    name: 'Kasual: Kaus & Celana Panjang',
    category: 'kasual',
    thumbnail: '',
    compatibleRig: 'R15',
    isBuiltIn: true,
    createdAt: 1,
    updatedAt: 1,
    config: {
      ...NEUTRAL_STARTER_OUTFIT_CONFIG,
      presetId: 'outfit-kasual-tshirt-celana',
      topStyle: 'tshirt',
      bottomStyle: 'pants_long',
      outerwearStyle: 'none',
      fullSetStyle: 'none',
      shoeStyle: 'sneakers',
      topColor: '#e2e8f0',
      bottomColor: '#334155',
      shoeColor: '#f8fafc',
      accentColor: '#64748b',
      pattern: 'solid',
    },
  },
  {
    outfitId: 'outfit-kasual-hoodie-shorts',
    name: 'Kasual: Hoodie & Celana Pendek',
    category: 'kasual',
    thumbnail: '',
    compatibleRig: 'R15',
    isBuiltIn: true,
    createdAt: 2,
    updatedAt: 2,
    config: {
      ...NEUTRAL_STARTER_OUTFIT_CONFIG,
      presetId: 'outfit-kasual-hoodie-shorts',
      topStyle: 'hoodie',
      bottomStyle: 'shorts',
      outerwearStyle: 'none',
      fullSetStyle: 'none',
      shoeStyle: 'sneakers',
      topColor: '#475569',
      bottomColor: '#1e293b',
      shoeColor: '#e2e8f0',
      accentColor: '#f6c453',
      pattern: 'solid',
    },
  },
  {
    outfitId: 'outfit-kasual-jaket-jeans',
    name: 'Kasual: Jaket Terbuka & Celana Jeans',
    category: 'kasual',
    thumbnail: '',
    compatibleRig: 'R15',
    isBuiltIn: true,
    createdAt: 3,
    updatedAt: 3,
    config: {
      ...NEUTRAL_STARTER_OUTFIT_CONFIG,
      presetId: 'outfit-kasual-jaket-jeans',
      topStyle: 'tshirt',
      bottomStyle: 'pants_long',
      outerwearStyle: 'jacket_zip',
      fullSetStyle: 'none',
      shoeStyle: 'boots',
      topColor: '#f8fafc',
      outerwearColor: '#3b4f6b',
      bottomColor: '#253852',
      shoeColor: '#3d2c26',
      accentColor: '#cbd5e1',
      pattern: 'solid',
    },
  },
  {
    outfitId: 'outfit-kasual-gaun',
    name: 'Kasual: Gaun Santai & Sepatu Loafers',
    category: 'kasual',
    thumbnail: '',
    compatibleRig: 'R15',
    isBuiltIn: true,
    createdAt: 4,
    updatedAt: 4,
    config: {
      ...NEUTRAL_STARTER_OUTFIT_CONFIG,
      presetId: 'outfit-kasual-gaun',
      topStyle: 'blouse',
      bottomStyle: 'skirt_pleated',
      outerwearStyle: 'cardigan',
      fullSetStyle: 'dress_casual',
      shoeStyle: 'loafers',
      topColor: '#d9c6b0',
      outerwearColor: '#8d6e63',
      bottomColor: '#c5ad93',
      shoeColor: '#4e342e',
      accentColor: '#f5ece1',
      pattern: 'plaid',
    },
  },
  {
    outfitId: 'outfit-sekolah-seragam',
    name: 'Sekolah: Seragam Kemeja & Rok/Celana',
    category: 'sekolah',
    thumbnail: '',
    compatibleRig: 'R15',
    isBuiltIn: true,
    createdAt: 5,
    updatedAt: 5,
    config: {
      ...NEUTRAL_STARTER_OUTFIT_CONFIG,
      presetId: 'outfit-sekolah-seragam',
      topStyle: 'shirt',
      bottomStyle: 'skirt_pleated',
      outerwearStyle: 'none',
      fullSetStyle: 'uniform_school',
      shoeStyle: 'loafers',
      topColor: '#f8fafc',
      bottomColor: '#28385c',
      outerwearColor: '#1e2a45',
      shoeColor: '#26201f',
      accentColor: '#b91c1c',
      pattern: 'solid',
    },
  },
  {
    outfitId: 'outfit-formal-kemeja-jas',
    name: 'Formal: Kemeja, Jaket Blazer & Celana',
    category: 'formal',
    thumbnail: '',
    compatibleRig: 'R15',
    isBuiltIn: true,
    createdAt: 6,
    updatedAt: 6,
    config: {
      ...NEUTRAL_STARTER_OUTFIT_CONFIG,
      presetId: 'outfit-formal-kemeja-jas',
      topStyle: 'shirt',
      bottomStyle: 'pants_long',
      outerwearStyle: 'jacket_zip',
      fullSetStyle: 'none',
      shoeStyle: 'loafers',
      topColor: '#f1f5f9',
      outerwearColor: '#1e293b',
      bottomColor: '#0f172a',
      shoeColor: '#1c1917',
      accentColor: '#cbd5e1',
      pattern: 'stripe',
    },
  },
  {
    outfitId: 'outfit-tidur-piyama',
    name: 'Tidur: Setelan Piyama Garis Lembut',
    category: 'tidur',
    thumbnail: '',
    compatibleRig: 'R15',
    isBuiltIn: true,
    createdAt: 7,
    updatedAt: 7,
    config: {
      ...NEUTRAL_STARTER_OUTFIT_CONFIG,
      presetId: 'outfit-tidur-piyama',
      topStyle: 'shirt',
      bottomStyle: 'pants_long',
      outerwearStyle: 'none',
      fullSetStyle: 'pajamas',
      shoeStyle: 'sandals',
      topColor: '#a8c3d4',
      bottomColor: '#98b6c9',
      shoeColor: '#e2e8f0',
      accentColor: '#f8fafc',
      pattern: 'stripe',
    },
  },
  {
    outfitId: 'outfit-kostum-petualang',
    name: 'Kostum Cerita: Kardigan & Rok Lurus',
    category: 'kostum_cerita',
    thumbnail: '',
    compatibleRig: 'R15',
    isBuiltIn: true,
    createdAt: 8,
    updatedAt: 8,
    config: {
      ...NEUTRAL_STARTER_OUTFIT_CONFIG,
      presetId: 'outfit-kostum-petualang',
      topStyle: 'blouse',
      bottomStyle: 'skirt_straight',
      outerwearStyle: 'cardigan',
      fullSetStyle: 'none',
      shoeStyle: 'boots',
      topColor: '#f5efe6',
      outerwearColor: '#5c7a67',
      bottomColor: '#433831',
      shoeColor: '#3b2820',
      accentColor: '#d9b26f',
      pattern: 'solid',
    },
  },
];

export interface CharacterBaseTemplate {
  id: string;
  label: string;
  subtitle: string;
  defaultName: string;
  demographics: CharacterDemographics;
  bodyConfig: BodyConfig;
  headShape: HeadShapeId;
  facePresetId: string;
  outfitPresetId: string;
}

export const CHARACTER_BASE_TEMPLATES: CharacterBaseTemplate[] = [
  {
    id: 'tpl-male-adult',
    label: 'Laki-laki Dewasa',
    subtitle: 'Bahu lebih bidang, rahang boxy & kemeja-celana netral',
    defaultName: 'Raka',
    demographics: { gender: 'male', ageGroup: 'adult', bodyArchetype: 'athletic' },
    bodyConfig: {
      heightCm: 174,
      shoulderWidth: 1.14,
      torsoScale: 1.05,
      armThickness: 1.04,
      legLength: 1.04,
      bodyScale: { x: 1.03, y: 1.0, z: 1.02 },
      skinColor: '#eab896',
    },
    headShape: 'classic_boxy',
    facePresetId: 'face-builtin-male-friendly',
    outfitPresetId: 'outfit-kasual-jaket-jeans',
  },
  {
    id: 'tpl-female-adult',
    label: 'Perempuan Dewasa',
    subtitle: 'Proporsi dewasa elegan, wajah matang & setelan netral',
    defaultName: 'Nadia',
    demographics: { gender: 'female', ageGroup: 'adult', bodyArchetype: 'slim' },
    bodyConfig: {
      heightCm: 164,
      shoulderWidth: 0.96,
      torsoScale: 0.96,
      armThickness: 0.94,
      legLength: 1.04,
      bodyScale: { x: 0.97, y: 1.0, z: 0.97 },
      skinColor: '#efc2a6',
    },
    headShape: 'slim_boxy',
    facePresetId: 'face-builtin-female-adult',
    outfitPresetId: 'outfit-kostum-petualang',
  },
  {
    id: 'tpl-child',
    label: 'Anak',
    subtitle: 'Tinggi mungil 124 cm, kepala chibi & kaus kasual ceria',
    defaultName: 'Bimo',
    demographics: { gender: 'neutral', ageGroup: 'child', bodyArchetype: 'child_petite' },
    bodyConfig: {
      heightCm: 124,
      shoulderWidth: 0.92,
      torsoScale: 0.95,
      armThickness: 0.92,
      legLength: 0.88,
      bodyScale: { x: 0.98, y: 0.96, z: 0.98 },
      skinColor: '#f2c8aa',
    },
    headShape: 'cute_chibi_box',
    facePresetId: 'face-builtin-child-cheerful',
    outfitPresetId: 'outfit-kasual-hoodie-shorts',
  },
  {
    id: 'tpl-adult-neutral',
    label: 'Dewasa Netral',
    subtitle: 'Proporsi standar serbaguna, kaus & celana panjang polos',
    defaultName: 'Karakter Baru',
    demographics: { gender: 'neutral', ageGroup: 'adult', bodyArchetype: 'standard' },
    bodyConfig: {
      heightCm: 166,
      shoulderWidth: 1.02,
      torsoScale: 1.0,
      armThickness: 1.0,
      legLength: 1.0,
      bodyScale: { x: 1, y: 1, z: 1 },
      skinColor: '#e8b996',
    },
    headShape: 'rounded_top_boxy',
    facePresetId: 'face-builtin-male-casual',
    outfitPresetId: 'outfit-kasual-tshirt-celana',
  },
  {
    id: 'tpl-elder',
    label: 'Lansia',
    subtitle: 'Wajah hangat berkerut halus, kardigan & warna tenang',
    defaultName: 'Eyang',
    demographics: { gender: 'neutral', ageGroup: 'elder', bodyArchetype: 'elder_classic' },
    bodyConfig: {
      heightCm: 160,
      shoulderWidth: 1.0,
      torsoScale: 1.04,
      armThickness: 0.96,
      legLength: 0.96,
      bodyScale: { x: 1.02, y: 0.98, z: 1.02 },
      skinColor: '#e5b89b',
    },
    headShape: 'soft_boxy',
    facePresetId: 'face-builtin-grandmother',
    outfitPresetId: 'outfit-kostum-petualang',
  },
];

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export function sanitizeHexColor(raw: unknown, fallback: string): string {
  return typeof raw === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw.trim())
    ? raw.trim()
    : fallback;
}

export function sanitizeBodyConfig(raw: unknown, fallbackSkin = '#f4cab1'): BodyConfig {
  const r = raw && typeof raw === 'object' ? (raw as Partial<BodyConfig>) : {};
  const bs = r.bodyScale && typeof r.bodyScale === 'object' ? r.bodyScale : { x: 1, y: 1, z: 1 };
  return {
    heightCm: clamp(
      typeof r.heightCm === 'number' && Number.isFinite(r.heightCm) ? r.heightCm : LUMI_BASE_HEIGHT_CM,
      110,
      200
    ),
    shoulderWidth: clamp(
      typeof r.shoulderWidth === 'number' && Number.isFinite(r.shoulderWidth) ? r.shoulderWidth : 1,
      0.78,
      1.32
    ),
    torsoScale: clamp(
      typeof r.torsoScale === 'number' && Number.isFinite(r.torsoScale) ? r.torsoScale : 1,
      0.78,
      1.32
    ),
    armThickness: clamp(
      typeof r.armThickness === 'number' && Number.isFinite(r.armThickness) ? r.armThickness : 1,
      0.75,
      1.32
    ),
    legLength: clamp(
      typeof r.legLength === 'number' && Number.isFinite(r.legLength) ? r.legLength : 1,
      0.8,
      1.24
    ),
    bodyScale: {
      x: clamp(typeof bs.x === 'number' && Number.isFinite(bs.x) ? bs.x : 1, 0.7, 1.5),
      y: clamp(typeof bs.y === 'number' && Number.isFinite(bs.y) ? bs.y : 1, 0.7, 1.5),
      z: clamp(typeof bs.z === 'number' && Number.isFinite(bs.z) ? bs.z : 1, 0.7, 1.5),
    },
    skinColor: sanitizeHexColor(r.skinColor, fallbackSkin),
  };
}

const VALID_TOP: TopStyle[] = ['none', 'tshirt', 'shirt', 'hoodie', 'jacket', 'blouse'];
const VALID_BOTTOM: BottomStyle[] = ['none', 'pants_long', 'shorts', 'skirt_pleated', 'skirt_straight'];
const VALID_OUTER: OuterwearStyle[] = ['none', 'hoodie_open', 'jacket_zip', 'cardigan'];
const VALID_FULLSET: FullSetStyle[] = ['none', 'lumi_pastel_default', 'dress_casual', 'uniform_school', 'pajamas'];
const VALID_SHOES: ShoeStyle[] = ['sneakers', 'boots', 'loafers', 'sandals'];
const VALID_PATTERN: OutfitPattern[] = ['solid', 'stripe', 'plaid', 'polka', 'gradient'];

export function sanitizeOutfitConfig(
  raw: unknown,
  fallback: OutfitConfig = NEUTRAL_STARTER_OUTFIT_CONFIG
): OutfitConfig {
  const r = raw && typeof raw === 'object' ? (raw as Partial<OutfitConfig>) : {};
  const texRaw = r.customTexture && typeof r.customTexture === 'object' ? r.customTexture : null;
  const glbRaw = r.customGlb && typeof r.customGlb === 'object' ? r.customGlb : null;

  return {
    presetId: typeof r.presetId === 'string' && r.presetId.trim() ? r.presetId.trim() : null,
    topStyle: r.topStyle && VALID_TOP.includes(r.topStyle) ? r.topStyle : fallback.topStyle,
    bottomStyle:
      r.bottomStyle && VALID_BOTTOM.includes(r.bottomStyle) ? r.bottomStyle : fallback.bottomStyle,
    outerwearStyle:
      r.outerwearStyle && VALID_OUTER.includes(r.outerwearStyle)
        ? r.outerwearStyle
        : fallback.outerwearStyle,
    fullSetStyle:
      r.fullSetStyle && VALID_FULLSET.includes(r.fullSetStyle)
        ? r.fullSetStyle
        : fallback.fullSetStyle,
    shoeStyle:
      r.shoeStyle && VALID_SHOES.includes(r.shoeStyle) ? r.shoeStyle : fallback.shoeStyle,
    topColor: sanitizeHexColor(r.topColor, fallback.topColor),
    bottomColor: sanitizeHexColor(r.bottomColor, fallback.bottomColor),
    outerwearColor: sanitizeHexColor(r.outerwearColor, fallback.outerwearColor),
    shoeColor: sanitizeHexColor(r.shoeColor, fallback.shoeColor),
    accentColor: sanitizeHexColor(r.accentColor, fallback.accentColor),
    pattern: r.pattern && VALID_PATTERN.includes(r.pattern) ? r.pattern : fallback.pattern,
    roughness: clamp(
      typeof r.roughness === 'number' && Number.isFinite(r.roughness)
        ? r.roughness
        : fallback.roughness,
      0.2,
      1
    ),
    customTexture:
      texRaw && typeof texRaw.assetId === 'string' && texRaw.assetId.trim()
        ? {
            assetId: texRaw.assetId.trim(),
            fileName:
              typeof texRaw.fileName === 'string' && texRaw.fileName.trim()
                ? texRaw.fileName.trim()
                : 'tekstur-pakaian.png',
            target:
              texRaw.target === 'bottom' || texRaw.target === 'full' ? texRaw.target : 'top',
            offsetX: clamp(
              typeof texRaw.offsetX === 'number' && Number.isFinite(texRaw.offsetX)
                ? texRaw.offsetX
                : 0,
              -0.5,
              0.5
            ),
            offsetY: clamp(
              typeof texRaw.offsetY === 'number' && Number.isFinite(texRaw.offsetY)
                ? texRaw.offsetY
                : 0,
              -0.5,
              0.5
            ),
            scale: clamp(
              typeof texRaw.scale === 'number' && Number.isFinite(texRaw.scale) ? texRaw.scale : 1,
              0.3,
              2.5
            ),
            rotationDeg: clamp(
              typeof texRaw.rotationDeg === 'number' && Number.isFinite(texRaw.rotationDeg)
                ? texRaw.rotationDeg
                : 0,
              -180,
              180
            ),
          }
        : null,
    customGlb:
      glbRaw && typeof glbRaw.assetId === 'string' && glbRaw.assetId.trim()
        ? {
            assetId: glbRaw.assetId.trim(),
            fileName:
              typeof glbRaw.fileName === 'string' && glbRaw.fileName.trim()
                ? glbRaw.fileName.trim()
                : 'outfit-3d.glb',
            attachBone:
              glbRaw.attachBone === 'hips' || glbRaw.attachBone === 'head'
                ? glbRaw.attachBone
                : 'torso',
            posX: clamp(typeof glbRaw.posX === 'number' ? glbRaw.posX : 0, -0.8, 0.8),
            posY: clamp(typeof glbRaw.posY === 'number' ? glbRaw.posY : 0, -0.8, 0.8),
            posZ: clamp(typeof glbRaw.posZ === 'number' ? glbRaw.posZ : 0, -0.8, 0.8),
            rotXDeg: clamp(typeof glbRaw.rotXDeg === 'number' ? glbRaw.rotXDeg : 0, -180, 180),
            rotYDeg: clamp(typeof glbRaw.rotYDeg === 'number' ? glbRaw.rotYDeg : 0, -180, 180),
            rotZDeg: clamp(typeof glbRaw.rotZDeg === 'number' ? glbRaw.rotZDeg : 0, -180, 180),
            scale: clamp(typeof glbRaw.scale === 'number' ? glbRaw.scale : 1, 0.2, 3),
            scaleX: clamp(typeof glbRaw.scaleX === 'number' ? glbRaw.scaleX : 1, 0.25, 2.5),
            scaleY: clamp(typeof glbRaw.scaleY === 'number' ? glbRaw.scaleY : 1, 0.25, 2.5),
            scaleZ: clamp(typeof glbRaw.scaleZ === 'number' ? glbRaw.scaleZ : 1, 0.25, 2.5),
            lockAspectRatio:
              typeof glbRaw.lockAspectRatio === 'boolean' ? glbRaw.lockAspectRatio : true,
          }
        : null,
  };
}

export function createIndependentCharacterFromTemplate(
  templateId: string,
  customName?: string,
  forcedId?: string
): StudioCharacterProfile {
  const tpl =
    CHARACTER_BASE_TEMPLATES.find((t) => t.id === templateId) ?? CHARACTER_BASE_TEMPLATES[3];
  const headPreset = HEAD_SHAPE_PRESETS.find((h) => h.id === tpl.headShape) ?? HEAD_SHAPE_PRESETS[0];
  const facePreset =
    BUILT_IN_FACE_PRESETS.find((f) => f.id === tpl.facePresetId) ?? BUILT_IN_FACE_PRESETS[1];
  const outfitPreset =
    BUILT_IN_OUTFIT_PRESETS.find((o) => o.outfitId === tpl.outfitPresetId) ??
    BUILT_IN_OUTFIT_PRESETS[0];

  const charId =
    forcedId ?? `char-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const now = Date.now();
  const eyeCfg = sanitizeEyeCustomConfig({
    ...facePreset.eyeConfig,
    skinColor: tpl.bodyConfig.skinColor,
  });

  const starterOutfit: OutfitPreset = {
    ...outfitPreset,
    outfitId: `outfit-${charId}-starter`,
    isBuiltIn: false,
    ownerCharacterId: charId,
    config: sanitizeOutfitConfig({
      ...outfitPreset.config,
      presetId: `outfit-${charId}-starter`,
    }),
    createdAt: now,
    updatedAt: now,
  };

  return {
    id: charId,
    name: customName?.trim() || tpl.defaultName,
    locked: false,
    demographics: { ...tpl.demographics },
    bodyConfig: sanitizeBodyConfig(tpl.bodyConfig),
    head: sanitizeHeadConfig(headPreset.config),
    faceStyle: sanitizeFaceStyle(facePreset.faceStyle),
    eyeConfig: eyeCfg,
    gaze: { x: 0, y: 0 },
    autoBlink: true,
    expression: 'netral',
    accessories: { ...EMPTY_ACCESSORY_CONFIG },
    outfitConfig: sanitizeOutfitConfig(starterOutfit.config),
    activeOutfitId: starterOutfit.outfitId,
    savedOutfits: [starterOutfit],
    hairAssetId: null,
    externalConfig: { ...DEFAULT_EXTERNAL_HAIR_CONFIG },
    glbRecord: null,
    motionMode: 'idle',
    camera: {
      pos: [0, 1.64, 5.85],
      target: [0, 1.56, 0],
      activeView: 'depan',
    },
    updatedAt: now,
  };
}

export function cloneCharacterProfileDeep(
  src: StudioCharacterProfile,
  options?: { newId?: string; newName?: string; unlock?: boolean }
): StudioCharacterProfile {
  const nextId = options?.newId ?? src.id;
  const isLocked = options?.unlock ? false : Boolean(src.locked);
  return {
    ...src,
    id: nextId,
    name: options?.newName?.trim() || src.name,
    locked: isLocked,
    demographics: { ...src.demographics },
    bodyConfig: sanitizeBodyConfig({
      ...src.bodyConfig,
      bodyScale: { ...src.bodyConfig.bodyScale },
    }),
    head: sanitizeHeadConfig({ ...src.head }),
    faceStyle: sanitizeFaceStyle(src.faceStyle),
    eyeConfig: sanitizeEyeCustomConfig({
      ...src.eyeConfig,
      customFacePng: src.eyeConfig.customFacePng ? { ...src.eyeConfig.customFacePng } : null,
    }),
    gaze: { ...src.gaze },
    accessories: sanitizeAccessoryConfig({ ...src.accessories }),
    outfitConfig: sanitizeOutfitConfig({
      ...src.outfitConfig,
      customTexture: src.outfitConfig.customTexture
        ? { ...src.outfitConfig.customTexture }
        : null,
      customGlb: src.outfitConfig.customGlb ? { ...src.outfitConfig.customGlb } : null,
    }),
    savedOutfits: (src.savedOutfits ?? []).map((o) => ({
      ...o,
      config: sanitizeOutfitConfig(o.config),
      ownerCharacterId: nextId,
    })),
    externalConfig: sanitizeExternalHairConfig({ ...src.externalConfig }),
    glbRecord: src.glbRecord
      ? {
          ...src.glbRecord,
          buffer: src.glbRecord.buffer.slice(0),
          config: sanitizeExternalHairConfig({ ...src.glbRecord.config }),
        }
      : null,
    camera: {
      pos: [...src.camera.pos],
      target: [...src.camera.target],
      activeView: src.camera.activeView,
    },
    updatedAt: Date.now(),
  };
}

export function createEmptyEpisode(title = 'Template Kosong'): StudioEpisode {
  return {
    id: 'template-kosong',
    title,
    genre: 'Belum ditentukan',
    synopsis: 'Episode studio multi-karakter Lumi V4.1.',
    resolution: '1080x1920',
    fps: 30,
    language: 'Indonesia',
    cast: [],
    scenes: [],
    updatedAt: Date.now(),
  };
}

const VALID_EXP = new Set<string>(EXPRESSION_PRESETS.map((e) => e.key));

export function sanitizeEpisodeRecord(raw: unknown): StudioEpisode | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<StudioEpisode>;
  if (typeof r.id !== 'string' || !r.id.trim()) return null;
  const scenes: EpisodeSceneShot[] = Array.isArray(r.scenes)
    ? r.scenes
        .filter((s): s is EpisodeSceneShot => Boolean(s && typeof s === 'object' && typeof s.id === 'string'))
        .map((s) => ({
          id: s.id,
          title: typeof s.title === 'string' && s.title.trim() ? s.title : 'Shot Baru',
          durationSec: clamp(typeof s.durationSec === 'number' ? s.durationSec : 4, 1, 30),
          cameraPose: {
            pos:
              Array.isArray(s.cameraPose?.pos) && s.cameraPose.pos.length === 3
                ? [Number(s.cameraPose.pos[0]) || 0, Number(s.cameraPose.pos[1]) || 1.64, Number(s.cameraPose.pos[2]) || 5.85]
                : [0, 1.64, 5.85],
            target:
              Array.isArray(s.cameraPose?.target) && s.cameraPose.target.length === 3
                ? [Number(s.cameraPose.target[0]) || 0, Number(s.cameraPose.target[1]) || 1.56, Number(s.cameraPose.target[2]) || 0]
                : [0, 1.56, 0],
            activeView: s.cameraPose?.activeView ?? null,
          },
          narration: typeof s.narration === 'string' ? s.narration : '',
          actors: Array.isArray(s.actors)
            ? s.actors
                .filter((a): a is SceneActorInstance => Boolean(a && typeof a === 'object' && typeof a.actorId === 'string'))
                .map((a) => ({
                  actorId: a.actorId,
                  characterId: typeof a.characterId === 'string' ? a.characterId : '',
                  outfitIdOverride: typeof a.outfitIdOverride === 'string' && a.outfitIdOverride ? a.outfitIdOverride : null,
                  x: clamp(typeof a.x === 'number' ? a.x : 0, -4, 4),
                  y: clamp(typeof a.y === 'number' ? a.y : 0, 0, 2),
                  z: clamp(typeof a.z === 'number' ? a.z : 0, -4, 4),
                  rotYDeg: clamp(typeof a.rotYDeg === 'number' ? a.rotYDeg : 0, -180, 180),
                  motionMode: a.motionMode ?? 'idle',
                  expression: typeof a.expression === 'string' && VALID_EXP.has(a.expression) ? a.expression : 'netral',
                  gaze: {
                    x: clamp(typeof a.gaze?.x === 'number' ? a.gaze.x : 0, -1, 1),
                    y: clamp(typeof a.gaze?.y === 'number' ? a.gaze.y : 0, -1, 1),
                  },
                  dialog: typeof a.dialog === 'string' ? a.dialog : '',
                  audioCue: typeof a.audioCue === 'string' ? a.audioCue : '',
                }))
            : [],
        }))
    : [];

  return {
    id: r.id.trim(),
    title: typeof r.title === 'string' && r.title.trim() ? r.title.trim() : 'Episode Baru',
    genre: typeof r.genre === 'string' ? r.genre : 'Animasi Pendek',
    synopsis: typeof r.synopsis === 'string' ? r.synopsis : '',
    resolution: '1080x1920',
    fps: 30,
    language: typeof r.language === 'string' && r.language ? r.language : 'Indonesia',
    cast: Array.isArray(r.cast) ? r.cast.filter((c): c is string => typeof c === 'string' && c.length > 0) : [],
    scenes,
    updatedAt: typeof r.updatedAt === 'number' ? r.updatedAt : Date.now(),
  };
}
