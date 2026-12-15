import { type MotionTestMode } from './engine';
import { type HeadConfig, sanitizeHeadConfig } from './headEngine';
import {
  type AccessoryConfig,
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
  EXPRESSION_PRESETS,
  sanitizeEyeCustomConfig,
  sanitizeFaceStyle,
} from './faceEngine';
import {
  type StoredGlbHairRecord,
  SESSION_STORE_NAME,
  cleanGlbDisplayName,
  getCachedHairDbSync,
  getSharedHairDb,
  resetSharedHairDbCache,
} from './externalHairStorage';
import {
  BUNDLED_CAMERA_SESSION,
  BUNDLED_PERMANENT_CHARACTER,
  LEGACY_BUNDLED_HAIR_ID,
  STANDARD_MAIN_PRESET_ID,
  STANDARD_MAIN_PRESET_NAME,
  STANDARD_PRESET_SCHEMA_VERSION,
} from './permanentCharacter';
import type { CharacterPreset, CustomizerTab } from '../components/HairCustomizerPanel';

export type StudioViewKey =
  | 'depan'
  | 'samping_kiri'
  | 'belakang'
  | 'samping_kanan'
  | 'closeup_wajah'
  | 'closeup_outfit';

export interface CameraSessionState {
  pos: [number, number, number];
  target: [number, number, number];
  activeView: StudioViewKey | null;
}

export interface StudioSessionSnapshot {
  version: 3;
  sourceSchemaVersion?: number;
  updatedAt: number;
  head: HeadConfig;
  accessories: AccessoryConfig;
  faceStyle: FaceStyleId;
  eyeConfig: EyeCustomConfig;
  gaze: { x: number; y: number };
  autoBlink: boolean;
  expression: ExpressionKey;
  externalConfig: ExternalHairConfig;
  skinColor: string;
  outfitStyle: string;
  bodyScale: { x: number; y: number; z: number };
  motionMode: MotionTestMode;
  outlineOn: boolean;
  showReference: boolean;
  dockCollapsed: boolean;
  hairPanelOpen: boolean;
  customizerTab: CustomizerTab;
  editingImportedId: string | null;
  activePresetId: string | null;
  camera: CameraSessionState;
}

export const SESSION_LOCAL_STORAGE_KEY = 'lumi_studio_last_session_v3';
export const DEFAULT_EXTERNAL_LOCAL_KEY = 'lumi_studio_default_external_v1';
export const STANDARD_MAIN_PRESET_LOCAL_KEY = 'lumi_studio_standard_main_v1';
export const LEGACY_ACTIVE_STORAGE_KEY = 'lumi_character_active_v2';
const SESSION_RECORD_ID = 'last_session';
const PRESETS_RECORD_ID = 'custom_presets_v3';
const STANDARD_MAIN_PRESET_RECORD_ID = 'preset_lumi_standar_utama_v1';
const DEFAULT_EXTERNAL_RECORD_ID = 'default_external_character';

export interface DefaultExternalProfile {
  updatedAt: number;
  snapshot: StudioSessionSnapshot;
  glbRecord: StoredGlbHairRecord | null;
}

const VALID_EXPRESSIONS = new Set<string>(EXPRESSION_PRESETS.map((e) => e.key));
const VALID_MOTION_MODES = new Set<MotionTestMode>([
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
const VALID_TABS = new Set<CustomizerTab>(['face', 'head', 'hair', 'accessories', 'presets']);
const VALID_VIEWS = new Set<StudioViewKey>([
  'depan',
  'samping_kiri',
  'belakang',
  'samping_kanan',
  'closeup_wajah',
  'closeup_outfit',
]);

export const DEFAULT_CAMERA_SESSION: CameraSessionState = {
  pos: [...BUNDLED_CAMERA_SESSION.pos],
  target: [...BUNDLED_CAMERA_SESSION.target],
  activeView: BUNDLED_CAMERA_SESSION.activeView,
};

export function createDefaultStudioSession(): StudioSessionSnapshot {
  return {
    version: 3,
    sourceSchemaVersion: STANDARD_PRESET_SCHEMA_VERSION,
    updatedAt: 0,
    head: { ...BUNDLED_PERMANENT_CHARACTER.head },
    accessories: { ...BUNDLED_PERMANENT_CHARACTER.accessories },
    faceStyle: BUNDLED_PERMANENT_CHARACTER.faceStyle,
    eyeConfig: { ...BUNDLED_PERMANENT_CHARACTER.eyeConfig },
    gaze: { ...BUNDLED_PERMANENT_CHARACTER.gaze },
    autoBlink: BUNDLED_PERMANENT_CHARACTER.autoBlink,
    expression: BUNDLED_PERMANENT_CHARACTER.expression,
    externalConfig: { ...BUNDLED_PERMANENT_CHARACTER.externalConfig },
    skinColor: BUNDLED_PERMANENT_CHARACTER.skinColor,
    outfitStyle: BUNDLED_PERMANENT_CHARACTER.outfitStyle,
    bodyScale: { ...BUNDLED_PERMANENT_CHARACTER.bodyScale },
    motionMode: BUNDLED_PERMANENT_CHARACTER.motionMode,
    outlineOn: BUNDLED_PERMANENT_CHARACTER.outlineOn,
    showReference: BUNDLED_PERMANENT_CHARACTER.showReference,
    dockCollapsed: false,
    hairPanelOpen: false,
    customizerTab: 'face',
    editingImportedId: null,
    activePresetId: STANDARD_MAIN_PRESET_ID,
    camera: {
      pos: [...BUNDLED_PERMANENT_CHARACTER.camera.pos],
      target: [...BUNDLED_PERMANENT_CHARACTER.camera.target],
      activeView: BUNDLED_PERMANENT_CHARACTER.camera.activeView,
    },
  };
}

function sanitizeVec3Tuple(
  val: unknown,
  fallback: [number, number, number]
): [number, number, number] {
  if (
    Array.isArray(val) &&
    val.length === 3 &&
    val.every((n) => typeof n === 'number' && Number.isFinite(n))
  ) {
    return [val[0], val[1], val[2]];
  }
  return [...fallback];
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export function sanitizeSessionSnapshot(raw: unknown): StudioSessionSnapshot {
  const def = createDefaultStudioSession();
  if (!raw || typeof raw !== 'object') return def;
  const r = raw as Partial<StudioSessionSnapshot> & {
    activeExternalHairId?: unknown;
  };

  const extRaw: Partial<ExternalHairConfig> =
    r.externalConfig && typeof r.externalConfig === 'object'
      ? { ...r.externalConfig }
      : {};
  if (
    !extRaw.activeId &&
    typeof r.activeExternalHairId === 'string' &&
    r.activeExternalHairId.length > 0
  ) {
    extRaw.activeId = r.activeExternalHairId;
    extRaw.enabled = true;
  }

  const camRaw: Partial<CameraSessionState> =
    r.camera && typeof r.camera === 'object' ? r.camera : {};

  const gazeRaw = r.gaze && typeof r.gaze === 'object' ? r.gaze : { x: 0, y: 0 };
  const bodyRaw =
    r.bodyScale && typeof r.bodyScale === 'object' ? r.bodyScale : { x: 1, y: 1, z: 1 };

  const activeViewRaw = camRaw.activeView;
  const activeView: StudioViewKey | null =
    activeViewRaw === null
      ? null
      : typeof activeViewRaw === 'string' && VALID_VIEWS.has(activeViewRaw as StudioViewKey)
      ? (activeViewRaw as StudioViewKey)
      : def.camera.activeView;

  return {
    version: 3,
    ...(typeof r.sourceSchemaVersion === 'number' && Number.isFinite(r.sourceSchemaVersion)
      ? { sourceSchemaVersion: r.sourceSchemaVersion }
      : {}),
    updatedAt: typeof r.updatedAt === 'number' && Number.isFinite(r.updatedAt) ? r.updatedAt : 0,
    head: sanitizeHeadConfig(r.head),
    accessories: sanitizeAccessoryConfig(r.accessories),
    faceStyle: sanitizeFaceStyle(r.faceStyle),
    eyeConfig: sanitizeEyeCustomConfig(r.eyeConfig),
    gaze: {
      x: clamp(typeof gazeRaw.x === 'number' && Number.isFinite(gazeRaw.x) ? gazeRaw.x : 0, -1, 1),
      y: clamp(typeof gazeRaw.y === 'number' && Number.isFinite(gazeRaw.y) ? gazeRaw.y : 0, -1, 1),
    },
    autoBlink: typeof r.autoBlink === 'boolean' ? r.autoBlink : true,
    expression:
      typeof r.expression === 'string' && VALID_EXPRESSIONS.has(r.expression)
        ? (r.expression as ExpressionKey)
        : 'netral',
    externalConfig: sanitizeExternalHairConfig(extRaw),
    skinColor:
      typeof r.skinColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(r.skinColor)
        ? r.skinColor
        : def.skinColor,
    outfitStyle:
      typeof r.outfitStyle === 'string' && r.outfitStyle.length > 0
        ? r.outfitStyle
        : def.outfitStyle,
    bodyScale: {
      x: clamp(typeof bodyRaw.x === 'number' && Number.isFinite(bodyRaw.x) ? bodyRaw.x : 1, 0.5, 2),
      y: clamp(typeof bodyRaw.y === 'number' && Number.isFinite(bodyRaw.y) ? bodyRaw.y : 1, 0.5, 2),
      z: clamp(typeof bodyRaw.z === 'number' && Number.isFinite(bodyRaw.z) ? bodyRaw.z : 1, 0.5, 2),
    },
    motionMode:
      typeof r.motionMode === 'string' && VALID_MOTION_MODES.has(r.motionMode as MotionTestMode)
        ? (r.motionMode as MotionTestMode)
        : 'idle',
    outlineOn: Boolean(r.outlineOn),
    showReference: Boolean(r.showReference),
    dockCollapsed: Boolean(r.dockCollapsed),
    hairPanelOpen: Boolean(r.hairPanelOpen),
    customizerTab:
      typeof r.customizerTab === 'string' && VALID_TABS.has(r.customizerTab as CustomizerTab)
        ? (r.customizerTab as CustomizerTab)
        : 'face',
    editingImportedId:
      typeof r.editingImportedId === 'string' && r.editingImportedId.length > 0
        ? r.editingImportedId
        : null,
    activePresetId:
      typeof r.activePresetId === 'string' && r.activePresetId.length > 0
        ? r.activePresetId
        : null,
    camera: {
      pos: sanitizeVec3Tuple(camRaw.pos, DEFAULT_CAMERA_SESSION.pos),
      target: sanitizeVec3Tuple(camRaw.target, DEFAULT_CAMERA_SESSION.target),
      activeView,
    },
  };
}

export function saveStudioSessionToLocalSync(snapshot: StudioSessionSnapshot): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    window.localStorage.setItem(SESSION_LOCAL_STORAGE_KEY, JSON.stringify(snapshot));
    return true;
  } catch {
    return false;
  }
}

function readLocalSessionCandidate(): StudioSessionSnapshot | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const rawV3 = window.localStorage.getItem(SESSION_LOCAL_STORAGE_KEY);
    if (rawV3) {
      return sanitizeSessionSnapshot(JSON.parse(rawV3));
    }
    const rawLegacy = window.localStorage.getItem(LEGACY_ACTIVE_STORAGE_KEY);
    if (rawLegacy) {
      return sanitizeSessionSnapshot(JSON.parse(rawLegacy));
    }
    return null;
  } catch {
    return null;
  }
}

function getSessionOnDb(db: IDBDatabase): Promise<StudioSessionSnapshot | null> {
  return new Promise<StudioSessionSnapshot | null>((resolve, reject) => {
    const tx = db.transaction(SESSION_STORE_NAME, 'readonly');
    const store = tx.objectStore(SESSION_STORE_NAME);
    const req = store.get(SESSION_RECORD_ID);
    req.onsuccess = () => {
      const res = req.result as { id: string; data?: unknown } | undefined;
      resolve(res?.data ? sanitizeSessionSnapshot(res.data) : null);
    };
    req.onerror = () => reject(req.error ?? new Error('Gagal membaca sesi dari IndexedDB.'));
    tx.onabort = () => reject(tx.error ?? new Error('Pembacaan sesi dibatalkan.'));
  });
}

async function readIdbSessionCandidate(): Promise<StudioSessionSnapshot | null> {
  try {
    const db = await getSharedHairDb();
    return await getSessionOnDb(db);
  } catch {
    try {
      resetSharedHairDbCache();
      const db = await getSharedHairDb();
      return await getSessionOnDb(db);
    } catch {
      return null;
    }
  }
}

function putSessionOnDb(db: IDBDatabase, snapshot: StudioSessionSnapshot): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(SESSION_STORE_NAME, 'readwrite');
    const store = tx.objectStore(SESSION_STORE_NAME);
    store.put({ id: SESSION_RECORD_ID, data: snapshot });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Gagal menyimpan sesi ke IndexedDB.'));
    tx.onabort = () => reject(tx.error ?? new Error('Transaksi penyimpanan sesi dibatalkan.'));
  });
}

let lastWrittenTimestamp = 0;

export async function saveStudioSessionToIdb(snapshot: StudioSessionSnapshot): Promise<void> {
  const safeSnap: StudioSessionSnapshot = {
    ...snapshot,
    updatedAt: Math.max(snapshot.updatedAt, lastWrittenTimestamp + 1),
  };
  lastWrittenTimestamp = safeSnap.updatedAt;
  try {
    const db = await getSharedHairDb();
    await putSessionOnDb(db, safeSnap);
  } catch {
    resetSharedHairDbCache();
    const db = await getSharedHairDb();
    await putSessionOnDb(db, safeSnap);
  }
}

/**
 * Synchronously queues an IndexedDB write using the cached DB connection so
 * pagehide/beforeunload/visibilitychange flushes commit reliably before teardown.
 */
export function flushStudioSessionToIdbSync(snapshot: StudioSessionSnapshot): Promise<void> {
  const safeSnap: StudioSessionSnapshot = {
    ...snapshot,
    updatedAt: Math.max(snapshot.updatedAt, lastWrittenTimestamp + 1),
  };
  lastWrittenTimestamp = safeSnap.updatedAt;

  const db = getCachedHairDbSync();
  if (db) {
    try {
      return putSessionOnDb(db, safeSnap).catch(() => saveStudioSessionToIdb(safeSnap));
    } catch {
      resetSharedHairDbCache();
    }
  }
  return saveStudioSessionToIdb(safeSnap);
}

function sanitizePresetRecord(raw: unknown, forceLockedStandard = false): CharacterPreset | null {
  if (!raw || typeof raw !== 'object') return null;
  const p = raw as Partial<CharacterPreset>;
  if (!forceLockedStandard && (typeof p.id !== 'string' || !p.id || p.locked)) return null;

  const gazeRaw = p.gaze && typeof p.gaze === 'object' ? p.gaze : null;
  const bodyRaw = p.bodyScale && typeof p.bodyScale === 'object' ? p.bodyScale : null;
  const extCfg = p.externalConfig ? sanitizeExternalHairConfig(p.externalConfig) : undefined;
  const glbRec = normalizeDefaultGlbRecord(p.glbRecord);
  const camRaw = p.camera && typeof p.camera === 'object' ? p.camera : null;

  const activeViewRaw = camRaw?.activeView;
  const sanitizedView: StudioViewKey | null =
    activeViewRaw === null
      ? null
      : typeof activeViewRaw === 'string' && VALID_VIEWS.has(activeViewRaw as StudioViewKey)
      ? (activeViewRaw as StudioViewKey)
      : DEFAULT_CAMERA_SESSION.activeView;

  return {
    id: forceLockedStandard ? STANDARD_MAIN_PRESET_ID : String(p.id),
    name: forceLockedStandard ? STANDARD_MAIN_PRESET_NAME : String(p.name || 'Preset Karakter'),
    ...(forceLockedStandard ? { locked: true } : {}),
    ...(typeof p.schemaVersion === 'number' ? { schemaVersion: p.schemaVersion } : {}),
    updatedAt: typeof p.updatedAt === 'number' && Number.isFinite(p.updatedAt) ? p.updatedAt : Date.now(),
    head: sanitizeHeadConfig(p.head),
    accessories: sanitizeAccessoryConfig(p.accessories),
    faceStyle: sanitizeFaceStyle(p.faceStyle),
    eyeConfig: sanitizeEyeCustomConfig(p.eyeConfig),
    ...(gazeRaw
      ? {
          gaze: {
            x: clamp(typeof gazeRaw.x === 'number' && Number.isFinite(gazeRaw.x) ? gazeRaw.x : 0, -1, 1),
            y: clamp(typeof gazeRaw.y === 'number' && Number.isFinite(gazeRaw.y) ? gazeRaw.y : 0, -1, 1),
          },
        }
      : {}),
    ...(typeof p.autoBlink === 'boolean' ? { autoBlink: p.autoBlink } : {}),
    ...(typeof p.expression === 'string' && VALID_EXPRESSIONS.has(p.expression)
      ? { expression: p.expression as ExpressionKey }
      : {}),
    ...(typeof p.skinColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(p.skinColor)
      ? { skinColor: p.skinColor }
      : {}),
    ...(typeof p.outfitStyle === 'string' && p.outfitStyle.length > 0
      ? { outfitStyle: p.outfitStyle }
      : {}),
    ...(bodyRaw
      ? {
          bodyScale: {
            x: clamp(typeof bodyRaw.x === 'number' && Number.isFinite(bodyRaw.x) ? bodyRaw.x : 1, 0.5, 2),
            y: clamp(typeof bodyRaw.y === 'number' && Number.isFinite(bodyRaw.y) ? bodyRaw.y : 1, 0.5, 2),
            z: clamp(typeof bodyRaw.z === 'number' && Number.isFinite(bodyRaw.z) ? bodyRaw.z : 1, 0.5, 2),
          },
        }
      : {}),
    ...(extCfg ? { externalConfig: extCfg } : {}),
    ...(glbRec ? { glbRecord: glbRec } : {}),
    ...(typeof p.motionMode === 'string' && VALID_MOTION_MODES.has(p.motionMode as MotionTestMode)
      ? { motionMode: p.motionMode as MotionTestMode }
      : {}),
    ...(typeof p.outlineOn === 'boolean' ? { outlineOn: p.outlineOn } : {}),
    ...(typeof p.showReference === 'boolean' ? { showReference: p.showReference } : {}),
    ...(camRaw
      ? {
          camera: {
            pos: sanitizeVec3Tuple(camRaw.pos, DEFAULT_CAMERA_SESSION.pos),
            target: sanitizeVec3Tuple(camRaw.target, DEFAULT_CAMERA_SESSION.target),
            activeView: sanitizedView,
          },
        }
      : {}),
  };
}

function sanitizeCustomPresetsList(raw: unknown): CharacterPreset[] {
  if (!Array.isArray(raw)) return [];
  const out: CharacterPreset[] = [];
  for (const item of raw) {
    const clean = sanitizePresetRecord(item, false);
    if (clean) out.push(clean);
  }
  return out;
}

export async function loadStandardMainPresetFromStorage(): Promise<CharacterPreset | null> {
  let localCandidate: CharacterPreset | null = null;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(STANDARD_MAIN_PRESET_LOCAL_KEY);
      if (raw) {
        localCandidate = sanitizePresetRecord(JSON.parse(raw), true);
      }
    }
  } catch {
    localCandidate = null;
  }

  const readFromDb = (db: IDBDatabase) =>
    new Promise<CharacterPreset | null>((resolve) => {
      const tx = db.transaction(SESSION_STORE_NAME, 'readonly');
      const req = tx.objectStore(SESSION_STORE_NAME).get(STANDARD_MAIN_PRESET_RECORD_ID);
      req.onsuccess = () => {
        const res = req.result as { id: string; data?: unknown } | undefined;
        resolve(res?.data ? sanitizePresetRecord(res.data, true) : null);
      };
      req.onerror = () => resolve(null);
      tx.onabort = () => resolve(null);
    });

  try {
    const db = await getSharedHairDb();
    const idbRes = await readFromDb(db);
    return idbRes ?? localCandidate;
  } catch {
    try {
      resetSharedHairDbCache();
      const db = await getSharedHairDb();
      const idbRes = await readFromDb(db);
      return idbRes ?? localCandidate;
    } catch {
      return localCandidate;
    }
  }
}

export async function saveStandardMainPresetToStorage(preset: CharacterPreset): Promise<void> {
  const clean = sanitizePresetRecord(preset, true);
  if (!clean) return;
  const payload: CharacterPreset = {
    ...clean,
    glbRecord: preset.glbRecord
      ? {
          ...preset.glbRecord,
          buffer: preset.glbRecord.buffer.slice(0),
          config: sanitizeExternalHairConfig({
            ...preset.glbRecord.config,
            enabled: true,
            activeId: preset.glbRecord.id,
            fileName: preset.glbRecord.fileName,
          }),
        }
      : null,
  };

  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const { glbRecord: _omitBinary, ...metaOnly } = payload;
      window.localStorage.setItem(STANDARD_MAIN_PRESET_LOCAL_KEY, JSON.stringify(metaOnly));
    }
  } catch {
    // ignore localStorage quota errors
  }

  const writeToDb = (db: IDBDatabase) =>
    new Promise<void>((resolve, reject) => {
      const tx = db.transaction(SESSION_STORE_NAME, 'readwrite');
      tx.objectStore(SESSION_STORE_NAME).put({
        id: STANDARD_MAIN_PRESET_RECORD_ID,
        data: payload,
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(tx.error ?? new Error('Gagal menyimpan Preset Lumi - Standar Utama.'));
      tx.onabort = () =>
        reject(tx.error ?? new Error('Penyimpanan Preset Lumi - Standar Utama dibatalkan.'));
    });

  try {
    const db = await getSharedHairDb();
    await writeToDb(db);
  } catch {
    resetSharedHairDbCache();
    const db = await getSharedHairDb();
    await writeToDb(db);
  }
}

export async function loadCustomPresetsFromIdb(): Promise<CharacterPreset[]> {
  try {
    const db = await getSharedHairDb();
    return await new Promise<CharacterPreset[]>((resolve) => {
      const tx = db.transaction(SESSION_STORE_NAME, 'readonly');
      const store = tx.objectStore(SESSION_STORE_NAME);
      const req = store.get(PRESETS_RECORD_ID);
      req.onsuccess = () => {
        const res = req.result as { id: string; data?: unknown } | undefined;
        resolve(res?.data ? sanitizeCustomPresetsList(res.data) : []);
      };
      req.onerror = () => resolve([]);
      tx.onabort = () => resolve([]);
    });
  } catch {
    return [];
  }
}

export async function saveCustomPresetsToIdb(customPresets: CharacterPreset[]): Promise<void> {
  const clean = sanitizeCustomPresetsList(customPresets);
  const putPresets = (db: IDBDatabase) =>
    new Promise<void>((resolve, reject) => {
      const tx = db.transaction(SESSION_STORE_NAME, 'readwrite');
      tx.objectStore(SESSION_STORE_NAME).put({ id: PRESETS_RECORD_ID, data: clean });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Gagal menyimpan preset ke IndexedDB.'));
      tx.onabort = () => reject(tx.error ?? new Error('Penyimpanan preset dibatalkan.'));
    });

  try {
    const db = await getSharedHairDb();
    await putPresets(db);
  } catch {
    resetSharedHairDbCache();
    const db = await getSharedHairDb();
    await putPresets(db);
  }
}

function purgeLegacyBundledHairFromSnapshot(snap: StudioSessionSnapshot): StudioSessionSnapshot {
  if (
    snap.externalConfig.activeId === LEGACY_BUNDLED_HAIR_ID ||
    snap.editingImportedId === LEGACY_BUNDLED_HAIR_ID
  ) {
    return {
      ...snap,
      externalConfig:
        snap.externalConfig.activeId === LEGACY_BUNDLED_HAIR_ID
          ? { ...DEFAULT_EXTERNAL_HAIR_CONFIG }
          : snap.externalConfig,
      editingImportedId:
        snap.editingImportedId === LEGACY_BUNDLED_HAIR_ID ? null : snap.editingImportedId,
      accessories:
        snap.externalConfig.activeId === LEGACY_BUNDLED_HAIR_ID
          ? BUNDLED_PERMANENT_CHARACTER.accessories
          : snap.accessories,
    };
  }
  return snap;
}

/**
 * Loads the most recent persisted studio session across IndexedDB and localStorage
 * before the 3D scene mounts so default values never overwrite user progress.
 */
export async function loadLastStudioSession(): Promise<{
  snapshot: StudioSessionSnapshot;
  hasPersistedSession: boolean;
}> {
  const [idbSnap, localSnap] = await Promise.all([
    readIdbSessionCandidate(),
    Promise.resolve(readLocalSessionCandidate()),
  ]);

  if (idbSnap && localSnap) {
    const chosen = purgeLegacyBundledHairFromSnapshot(
      idbSnap.updatedAt >= localSnap.updatedAt ? idbSnap : localSnap
    );
    lastWrittenTimestamp = Math.max(lastWrittenTimestamp, chosen.updatedAt);
    return {
      snapshot: chosen,
      hasPersistedSession: true,
    };
  }
  if (idbSnap) {
    const chosen = purgeLegacyBundledHairFromSnapshot(idbSnap);
    lastWrittenTimestamp = Math.max(lastWrittenTimestamp, chosen.updatedAt);
    return { snapshot: chosen, hasPersistedSession: true };
  }
  if (localSnap) {
    const chosen = purgeLegacyBundledHairFromSnapshot(localSnap);
    lastWrittenTimestamp = Math.max(lastWrittenTimestamp, chosen.updatedAt);
    return { snapshot: chosen, hasPersistedSession: true };
  }
  return { snapshot: createDefaultStudioSession(), hasPersistedSession: false };
}

function normalizeDefaultGlbRecord(raw: unknown): StoredGlbHairRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<StoredGlbHairRecord>;
  if (typeof r.id !== 'string' || !r.id) return null;
  let buf: ArrayBuffer | null = null;
  const rawBuf: unknown = r.buffer;
  if (rawBuf instanceof ArrayBuffer) {
    buf = rawBuf;
  } else if (ArrayBuffer.isView(rawBuf)) {
    const v = new Uint8Array(rawBuf.buffer, rawBuf.byteOffset, rawBuf.byteLength);
    buf = v.slice().buffer;
  }
  if (!buf || buf.byteLength === 0) return null;
  const fileName = typeof r.fileName === 'string' && r.fileName ? r.fileName : 'hair.glb';
  return {
    id: r.id,
    name: typeof r.name === 'string' && r.name ? r.name : cleanGlbDisplayName(fileName),
    fileName,
    mimeType: typeof r.mimeType === 'string' && r.mimeType ? r.mimeType : 'model/gltf-binary',
    buffer: buf,
    config: sanitizeExternalHairConfig({
      ...DEFAULT_EXTERNAL_HAIR_CONFIG,
      ...r.config,
      activeId: r.id,
      fileName,
    }),
    thumbnail: typeof r.thumbnail === 'string' ? r.thumbnail : '',
    createdAt: typeof r.createdAt === 'number' && Number.isFinite(r.createdAt) ? r.createdAt : 0,
    updatedAt: typeof r.updatedAt === 'number' && Number.isFinite(r.updatedAt) ? r.updatedAt : 0,
    ...(r.isBundled ? { isBundled: true } : {}),
    ...(typeof r.ownerPresetId === 'string' && r.ownerPresetId
      ? { ownerPresetId: r.ownerPresetId }
      : {}),
  };
}

export async function saveDefaultExternalProfile(profile: DefaultExternalProfile): Promise<void> {
  const cleanSnapshot = sanitizeSessionSnapshot({
    ...profile.snapshot,
    updatedAt: profile.updatedAt,
  });
  const cleanGlb = profile.glbRecord
    ? {
        ...profile.glbRecord,
        buffer: profile.glbRecord.buffer.slice(0),
        config: sanitizeExternalHairConfig({
          ...profile.glbRecord.config,
          enabled: true,
          activeId: profile.glbRecord.id,
          fileName: profile.glbRecord.fileName,
        }),
      }
    : null;

  const idbPayload: DefaultExternalProfile = {
    updatedAt: profile.updatedAt,
    snapshot: cleanSnapshot,
    glbRecord: cleanGlb,
  };

  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(
        DEFAULT_EXTERNAL_LOCAL_KEY,
        JSON.stringify({
          updatedAt: profile.updatedAt,
          snapshot: cleanSnapshot,
        })
      );
    }
  } catch {
    // ignore localStorage quota error
  }

  const writeToDb = (db: IDBDatabase) =>
    new Promise<void>((resolve, reject) => {
      const tx = db.transaction(SESSION_STORE_NAME, 'readwrite');
      tx.objectStore(SESSION_STORE_NAME).put({
        id: DEFAULT_EXTERNAL_RECORD_ID,
        data: idbPayload,
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(tx.error ?? new Error('Gagal menyimpan Default Eksternal ke IndexedDB.'));
      tx.onabort = () =>
        reject(tx.error ?? new Error('Penyimpanan Default Eksternal dibatalkan.'));
    });

  try {
    const db = await getSharedHairDb();
    await writeToDb(db);
  } catch {
    resetSharedHairDbCache();
    const db = await getSharedHairDb();
    await writeToDb(db);
  }
}

export async function loadDefaultExternalProfile(): Promise<DefaultExternalProfile | null> {
  let localCandidate: { updatedAt: number; snapshot: StudioSessionSnapshot } | null = null;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(DEFAULT_EXTERNAL_LOCAL_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { updatedAt?: number; snapshot?: unknown };
        if (parsed?.snapshot) {
          localCandidate = {
            updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : 0,
            snapshot: sanitizeSessionSnapshot(parsed.snapshot),
          };
        }
      }
    }
  } catch {
    localCandidate = null;
  }

  let idbCandidate: DefaultExternalProfile | null = null;
  const readFromDb = (db: IDBDatabase) =>
    new Promise<DefaultExternalProfile | null>((resolve, reject) => {
      const tx = db.transaction(SESSION_STORE_NAME, 'readonly');
      const req = tx.objectStore(SESSION_STORE_NAME).get(DEFAULT_EXTERNAL_RECORD_ID);
      req.onsuccess = () => {
        const res = req.result as { id: string; data?: unknown } | undefined;
        const d = res?.data as Partial<DefaultExternalProfile> | undefined;
        if (!d?.snapshot) {
          resolve(null);
          return;
        }
        resolve({
          updatedAt: typeof d.updatedAt === 'number' ? d.updatedAt : 0,
          snapshot: sanitizeSessionSnapshot(d.snapshot),
          glbRecord: normalizeDefaultGlbRecord(d.glbRecord),
        });
      };
      req.onerror = () => reject(req.error ?? new Error('Gagal membaca Default Eksternal.'));
      tx.onabort = () => reject(tx.error ?? new Error('Pembacaan Default Eksternal dibatalkan.'));
    });

  try {
    const db = await getSharedHairDb();
    idbCandidate = await readFromDb(db);
  } catch {
    try {
      resetSharedHairDbCache();
      const db = await getSharedHairDb();
      idbCandidate = await readFromDb(db);
    } catch {
      idbCandidate = null;
    }
  }

  if (idbCandidate && localCandidate) {
    return idbCandidate.updatedAt >= localCandidate.updatedAt
      ? idbCandidate
      : {
          updatedAt: localCandidate.updatedAt,
          snapshot: localCandidate.snapshot,
          glbRecord: idbCandidate.glbRecord,
        };
  }
  if (idbCandidate) return idbCandidate;
  if (localCandidate) {
    return {
      updatedAt: localCandidate.updatedAt,
      snapshot: localCandidate.snapshot,
      glbRecord: null,
    };
  }
  return null;
}

export async function deleteDefaultExternalProfile(): Promise<void> {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(DEFAULT_EXTERNAL_LOCAL_KEY);
    }
  } catch {
    // ignore
  }

  const removeFromDb = (db: IDBDatabase) =>
    new Promise<void>((resolve, reject) => {
      const tx = db.transaction(SESSION_STORE_NAME, 'readwrite');
      tx.objectStore(SESSION_STORE_NAME).delete(DEFAULT_EXTERNAL_RECORD_ID);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Gagal menghapus Default Eksternal.'));
      tx.onabort = () => reject(tx.error ?? new Error('Penghapusan Default Eksternal dibatalkan.'));
    });

  try {
    const db = await getSharedHairDb();
    await removeFromDb(db);
  } catch {
    resetSharedHairDbCache();
    const db = await getSharedHairDb();
    await removeFromDb(db);
  }
}
