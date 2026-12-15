import { type HeadConfig, sanitizeHeadConfig } from './headEngine';
import { type AccessoryConfig, sanitizeAccessoryConfig } from './accessoriesEngine';
import { type MotionTestMode } from './engine';
import {
  type ExternalHairConfig,
  type LoadedExternalHairAsset,
  DEFAULT_EXTERNAL_HAIR_CONFIG,
  loadExternalHairFromBuffer,
  sanitizeExternalHairConfig,
} from './gltfHairLoader';
import {
  type ExpressionKey,
  type EyeCustomConfig,
  type FaceStyleId,
  EXPRESSION_PRESETS,
  sanitizeEyeCustomConfig,
  sanitizeFaceStyle,
} from './faceEngine';
import { type StoredGlbHairRecord, cleanGlbDisplayName } from './externalHairStorage';
import permanentCharacterConfigRaw from './permanentCharacterConfig.json';

export interface PermanentCharacterBaseConfig {
  id: string;
  name: string;
  schemaVersion: number;
  head: HeadConfig;
  faceStyle: FaceStyleId;
  eyeConfig: EyeCustomConfig;
  gaze: { x: number; y: number };
  autoBlink: boolean;
  expression: ExpressionKey;
  skinColor: string;
  outfitStyle: string;
  bodyScale: { x: number; y: number; z: number };
  accessories: AccessoryConfig;
  externalConfig: ExternalHairConfig;
  motionMode: MotionTestMode;
  outlineOn: boolean;
  showReference: boolean;
  camera: {
    pos: [number, number, number];
    target: [number, number, number];
    activeView: 'depan' | 'samping_kiri' | 'belakang' | 'samping_kanan' | 'closeup_wajah' | 'closeup_outfit' | null;
  };
}

export interface BundledGlbHairEntry {
  id: string;
  name?: string;
  fileName: string;
  assetUrl: string;
  mimeType?: string;
  thumbnail?: string;
  config?: Partial<ExternalHairConfig>;
}

export interface BundledGlbHairManifest {
  defaultHairId: string | null;
  hairs: BundledGlbHairEntry[];
}

export const BUNDLED_HAIR_MANIFEST_URL = '/assets/hair/manifest.json';
export const BUNDLED_CHARACTER_PROFILE_URL = '/assets/hair/lumi-character-profile.json';
export const STANDARD_MAIN_PRESET_ID =
  permanentCharacterConfigRaw.id || 'builtin-lumi-standar-utama';
export const STANDARD_MAIN_PRESET_NAME =
  permanentCharacterConfigRaw.name || 'Lumi - Standar Utama';
export const STANDARD_PRESET_SCHEMA_VERSION =
  typeof permanentCharacterConfigRaw.schemaVersion === 'number'
    ? permanentCharacterConfigRaw.schemaVersion
    : 5;
export const LEGACY_BUNDLED_HAIR_ID = 'bundled-permanent-hair';

const rawCam = permanentCharacterConfigRaw.camera;
export const BUNDLED_CAMERA_SESSION = {
  pos: (Array.isArray(rawCam?.pos) && rawCam.pos.length === 3
    ? [Number(rawCam.pos[0]), Number(rawCam.pos[1]), Number(rawCam.pos[2])]
    : [0, 1.64, 5.85]) as [number, number, number],
  target: (Array.isArray(rawCam?.target) && rawCam.target.length === 3
    ? [Number(rawCam.target[0]), Number(rawCam.target[1]), Number(rawCam.target[2])]
    : [0, 1.56, 0]) as [number, number, number],
  activeView: (rawCam && 'activeView' in rawCam ? rawCam.activeView : 'depan') as PermanentCharacterBaseConfig['camera']['activeView'],
};

const validExpressions = new Set<string>(EXPRESSION_PRESETS.map((e) => e.key));
const validMotions = new Set<MotionTestMode>([
  'idle',
  'turn_head',
  'nod',
  'walk',
  'run',
  'jump',
  'sit',
  'sleep',
  'wake',
]);

export const BUNDLED_PERMANENT_CHARACTER: PermanentCharacterBaseConfig = {
  id: STANDARD_MAIN_PRESET_ID,
  name: STANDARD_MAIN_PRESET_NAME,
  schemaVersion: STANDARD_PRESET_SCHEMA_VERSION,
  head: sanitizeHeadConfig(permanentCharacterConfigRaw.head as Partial<HeadConfig>),
  faceStyle: sanitizeFaceStyle(permanentCharacterConfigRaw.faceStyle),
  eyeConfig: sanitizeEyeCustomConfig(permanentCharacterConfigRaw.eyeConfig as Partial<EyeCustomConfig>),
  gaze: {
    x: typeof permanentCharacterConfigRaw.gaze?.x === 'number' ? permanentCharacterConfigRaw.gaze.x : 0,
    y: typeof permanentCharacterConfigRaw.gaze?.y === 'number' ? permanentCharacterConfigRaw.gaze.y : 0,
  },
  autoBlink:
    typeof permanentCharacterConfigRaw.autoBlink === 'boolean'
      ? permanentCharacterConfigRaw.autoBlink
      : true,
  expression: validExpressions.has(permanentCharacterConfigRaw.expression)
    ? (permanentCharacterConfigRaw.expression as ExpressionKey)
    : 'netral',
  skinColor:
    typeof permanentCharacterConfigRaw.skinColor === 'string' &&
    /^#[0-9a-fA-F]{6}$/.test(permanentCharacterConfigRaw.skinColor)
      ? permanentCharacterConfigRaw.skinColor
      : '#f4cab1',
  outfitStyle: permanentCharacterConfigRaw.outfitStyle || 'lumi_pastel_default',
  bodyScale: {
    x: typeof permanentCharacterConfigRaw.bodyScale?.x === 'number' ? permanentCharacterConfigRaw.bodyScale.x : 1,
    y: typeof permanentCharacterConfigRaw.bodyScale?.y === 'number' ? permanentCharacterConfigRaw.bodyScale.y : 1,
    z: typeof permanentCharacterConfigRaw.bodyScale?.z === 'number' ? permanentCharacterConfigRaw.bodyScale.z : 1,
  },
  accessories: sanitizeAccessoryConfig(
    permanentCharacterConfigRaw.accessories as Partial<AccessoryConfig>
  ),
  externalConfig: sanitizeExternalHairConfig(
    permanentCharacterConfigRaw.externalConfig as Partial<ExternalHairConfig>
  ),
  motionMode: validMotions.has(permanentCharacterConfigRaw.motionMode as MotionTestMode)
    ? (permanentCharacterConfigRaw.motionMode as MotionTestMode)
    : 'idle',
  outlineOn: Boolean(permanentCharacterConfigRaw.outlineOn),
  showReference: Boolean(permanentCharacterConfigRaw.showReference),
  camera: {
    pos: [...BUNDLED_CAMERA_SESSION.pos],
    target: [...BUNDLED_CAMERA_SESSION.target],
    activeView: BUNDLED_CAMERA_SESSION.activeView,
  },
};

export async function loadBundledGlbHairManifest(): Promise<BundledGlbHairManifest> {
  try {
    const res = await fetch(BUNDLED_HAIR_MANIFEST_URL, { cache: 'no-cache' });
    if (!res.ok) return { defaultHairId: null, hairs: [] };
    const raw = (await res.json()) as Partial<BundledGlbHairManifest> | null;
    if (!raw || typeof raw !== 'object') return { defaultHairId: null, hairs: [] };
    const hairs = Array.isArray(raw.hairs)
      ? raw.hairs.filter(
          (item): item is BundledGlbHairEntry =>
            Boolean(
              item &&
                typeof item === 'object' &&
                typeof item.id === 'string' &&
                item.id.length > 0 &&
                typeof item.assetUrl === 'string' &&
                item.assetUrl.length > 0
            )
        )
      : [];
    const defaultHairId =
      typeof raw.defaultHairId === 'string' && hairs.some((h) => h.id === raw.defaultHairId)
        ? raw.defaultHairId
        : null;
    return { defaultHairId, hairs };
  } catch {
    return { defaultHairId: null, hairs: [] };
  }
}

export async function loadBundledGlbHairRecords(): Promise<{
  defaultHairId: string | null;
  records: StoredGlbHairRecord[];
}> {
  const manifest = await loadBundledGlbHairManifest();
  if (manifest.hairs.length === 0) {
    return { defaultHairId: null, records: [] };
  }

  const settled = await Promise.all(
    manifest.hairs.map(async (entry, idx): Promise<StoredGlbHairRecord | null> => {
      try {
        const res = await fetch(entry.assetUrl, { cache: 'no-cache' });
        if (!res.ok) return null;
        const buffer = await res.arrayBuffer();
        if (buffer.byteLength === 0) return null;
        const fileName = entry.fileName || `${entry.id}.glb`;
        return {
          id: entry.id,
          name: entry.name?.trim() || cleanGlbDisplayName(fileName),
          fileName,
          mimeType: entry.mimeType || 'model/gltf-binary',
          buffer,
          config: sanitizeExternalHairConfig({
            ...DEFAULT_EXTERNAL_HAIR_CONFIG,
            ...entry.config,
            enabled: true,
            activeId: entry.id,
            fileName,
          }),
          thumbnail: typeof entry.thumbnail === 'string' ? entry.thumbnail : '',
          createdAt: idx + 1,
          updatedAt: idx + 1,
          isBundled: true,
        };
      } catch {
        return null;
      }
    })
  );

  const records = settled.filter((r): r is StoredGlbHairRecord => r !== null);
  const validDefaultId =
    manifest.defaultHairId && records.some((r) => r.id === manifest.defaultHairId)
      ? manifest.defaultHairId
      : null;

  return { defaultHairId: validDefaultId, records };
}

export interface ValidatedPermanentAssetsResult {
  manifest: BundledGlbHairManifest;
  profileName: string;
  defaultHairId: string;
  defaultAssetUrl: string;
  defaultRecord: StoredGlbHairRecord;
  defaultAsset: LoadedExternalHairAsset;
  records: StoredGlbHairRecord[];
  profileConfig: PermanentCharacterBaseConfig;
}

/**
 * Single authoritative loader & validator for project physical permanent assets:
 * - /assets/hair/manifest.json
 * - /assets/hair/lumi-character-profile.json
 * - /assets/hair/permanent-hair.glb (resolved via manifest assetUrl)
 * Ensures schema, defaultHairId, activeId, assetUrl, and parsed GLB mesh are valid
 * before displaying Lumi (never falls back to bald character on failure).
 */
export async function loadAndValidatePermanentAssets(): Promise<ValidatedPermanentAssetsResult> {
  const [manifestRes, profileRes] = await Promise.all([
    fetch(BUNDLED_HAIR_MANIFEST_URL, { cache: 'no-store' }),
    fetch(BUNDLED_CHARACTER_PROFILE_URL, { cache: 'no-store' }),
  ]);

  if (!manifestRes.ok) {
    throw new Error(`Manifest rambut permanen gagal dimuat (HTTP ${manifestRes.status}).`);
  }
  if (!profileRes.ok) {
    throw new Error(`Profil permanen Lumi gagal dimuat (HTTP ${profileRes.status}).`);
  }

  let manifestRaw: Partial<BundledGlbHairManifest> | null = null;
  try {
    manifestRaw = (await manifestRes.json()) as Partial<BundledGlbHairManifest> | null;
  } catch {
    throw new Error('Schema public/assets/hair/manifest.json tidak valid.');
  }
  if (!manifestRaw || typeof manifestRaw !== 'object' || !Array.isArray(manifestRaw.hairs)) {
    throw new Error('Schema manifest.json harus memiliki daftar hairs.');
  }
  const hairs = manifestRaw.hairs.filter(
    (item): item is BundledGlbHairEntry =>
      Boolean(
        item &&
          typeof item === 'object' &&
          typeof item.id === 'string' &&
          item.id.length > 0 &&
          typeof item.assetUrl === 'string' &&
          item.assetUrl.length > 0
      )
  );
  if (hairs.length === 0 || typeof manifestRaw.defaultHairId !== 'string') {
    throw new Error('Manifest tidak memiliki defaultHairId atau entri rambut GLB yang valid.');
  }
  const defaultEntry = hairs.find((h) => h.id === manifestRaw.defaultHairId);
  if (!defaultEntry) {
    throw new Error(
      `defaultHairId (${manifestRaw.defaultHairId}) tidak ditemukan di daftar hairs manifest.`
    );
  }
  const entryActiveId = defaultEntry.config?.activeId ?? defaultEntry.id;
  if (entryActiveId !== defaultEntry.id) {
    throw new Error(
      `Ketidakcocokan activeId (${entryActiveId}) dengan id manifest (${defaultEntry.id}).`
    );
  }

  let profileRaw: Record<string, unknown> | null = null;
  try {
    profileRaw = (await profileRes.json()) as Record<string, unknown> | null;
  } catch {
    throw new Error('Schema public/assets/hair/lumi-character-profile.json tidak valid.');
  }
  if (
    !profileRaw ||
    profileRaw.format !== 'lumi-character-profile' ||
    !profileRaw.character ||
    typeof profileRaw.character !== 'object'
  ) {
    throw new Error('Schema lumi-character-profile.json tidak sesuai format.');
  }

  const profileChar = profileRaw.character as Record<string, unknown>;
  const profileExt = (profileChar.externalConfig ?? {}) as Partial<ExternalHairConfig>;
  if (!profileExt.enabled || profileExt.activeId !== manifestRaw.defaultHairId) {
    throw new Error(
      `Profil Lumi (activeId=${String(profileExt.activeId)}) tidak cocok dengan defaultHairId (${manifestRaw.defaultHairId}).`
    );
  }

  const glbRes = await fetch(defaultEntry.assetUrl, { cache: 'no-store' });
  if (!glbRes.ok) {
    throw new Error(
      `File rambut GLB (${defaultEntry.assetUrl}) gagal dimuat (HTTP ${glbRes.status}).`
    );
  }
  const glbBuffer = await glbRes.arrayBuffer();
  if (glbBuffer.byteLength === 0) {
    throw new Error(`File rambut GLB (${defaultEntry.assetUrl}) kosong.`);
  }

  const fileName = defaultEntry.fileName || 'permanent-hair.glb';
  const defaultAsset = await loadExternalHairFromBuffer(glbBuffer.slice(0), fileName);

  const defaultConfig = sanitizeExternalHairConfig({
    ...DEFAULT_EXTERNAL_HAIR_CONFIG,
    ...profileExt,
    ...defaultEntry.config,
    enabled: true,
    activeId: defaultEntry.id,
    fileName,
  });

  const defaultRecord: StoredGlbHairRecord = {
    id: defaultEntry.id,
    name: defaultEntry.name?.trim() || cleanGlbDisplayName(fileName),
    fileName,
    mimeType: defaultEntry.mimeType || 'model/gltf-binary',
    buffer: glbBuffer,
    config: defaultConfig,
    thumbnail: typeof defaultEntry.thumbnail === 'string' ? defaultEntry.thumbnail : '',
    createdAt: 1,
    updatedAt: 1,
    isBundled: true,
  };

  const extraSettled = await Promise.all(
    hairs
      .filter((h) => h.id !== defaultEntry.id)
      .map(async (entry, idx): Promise<StoredGlbHairRecord | null> => {
        try {
          const r = await fetch(entry.assetUrl, { cache: 'no-store' });
          if (!r.ok) return null;
          const buf = await r.arrayBuffer();
          if (buf.byteLength === 0) return null;
          const fn = entry.fileName || `${entry.id}.glb`;
          return {
            id: entry.id,
            name: entry.name?.trim() || cleanGlbDisplayName(fn),
            fileName: fn,
            mimeType: entry.mimeType || 'model/gltf-binary',
            buffer: buf,
            config: sanitizeExternalHairConfig({
              ...DEFAULT_EXTERNAL_HAIR_CONFIG,
              ...entry.config,
              enabled: true,
              activeId: entry.id,
              fileName: fn,
            }),
            thumbnail: typeof entry.thumbnail === 'string' ? entry.thumbnail : '',
            createdAt: idx + 2,
            updatedAt: idx + 2,
            isBundled: true,
          };
        } catch {
          return null;
        }
      })
  );

  const records = [
    defaultRecord,
    ...extraSettled.filter((r): r is StoredGlbHairRecord => r !== null),
  ];

  const profileConfig: PermanentCharacterBaseConfig = {
    ...BUNDLED_PERMANENT_CHARACTER,
    head: sanitizeHeadConfig((profileChar.head as Partial<HeadConfig>) ?? BUNDLED_PERMANENT_CHARACTER.head),
    faceStyle: sanitizeFaceStyle(profileChar.faceStyle ?? BUNDLED_PERMANENT_CHARACTER.faceStyle),
    eyeConfig: sanitizeEyeCustomConfig(
      (profileChar.eyeConfig as Partial<EyeCustomConfig>) ?? BUNDLED_PERMANENT_CHARACTER.eyeConfig
    ),
    gaze:
      profileChar.gaze && typeof profileChar.gaze === 'object'
        ? {
            x: Number((profileChar.gaze as { x?: number }).x) || 0,
            y: Number((profileChar.gaze as { y?: number }).y) || 0,
          }
        : { ...BUNDLED_PERMANENT_CHARACTER.gaze },
    autoBlink:
      typeof profileChar.autoBlink === 'boolean'
        ? profileChar.autoBlink
        : BUNDLED_PERMANENT_CHARACTER.autoBlink,
    expression: validExpressions.has(String(profileChar.expression))
      ? (profileChar.expression as ExpressionKey)
      : BUNDLED_PERMANENT_CHARACTER.expression,
    skinColor:
      typeof profileChar.skinColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(profileChar.skinColor)
        ? profileChar.skinColor
        : BUNDLED_PERMANENT_CHARACTER.skinColor,
    outfitStyle:
      typeof profileChar.outfitStyle === 'string' && profileChar.outfitStyle.length > 0
        ? profileChar.outfitStyle
        : BUNDLED_PERMANENT_CHARACTER.outfitStyle,
    bodyScale:
      profileChar.bodyScale && typeof profileChar.bodyScale === 'object'
        ? {
            x: Number((profileChar.bodyScale as { x?: number }).x) || 1,
            y: Number((profileChar.bodyScale as { y?: number }).y) || 1,
            z: Number((profileChar.bodyScale as { z?: number }).z) || 1,
          }
        : { ...BUNDLED_PERMANENT_CHARACTER.bodyScale },
    accessories: sanitizeAccessoryConfig(
      (profileChar.accessories as Partial<AccessoryConfig>) ??
        BUNDLED_PERMANENT_CHARACTER.accessories
    ),
    externalConfig: defaultConfig,
  };

  return {
    manifest: { defaultHairId: manifestRaw.defaultHairId, hairs },
    profileName:
      typeof profileRaw.profileName === 'string' && profileRaw.profileName.trim()
        ? profileRaw.profileName.trim()
        : STANDARD_MAIN_PRESET_NAME,
    defaultHairId: defaultEntry.id,
    defaultAssetUrl: defaultEntry.assetUrl,
    defaultRecord,
    defaultAsset,
    records,
    profileConfig,
  };
}
