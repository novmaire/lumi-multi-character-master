import {
  type ExternalHairConfig,
  DEFAULT_EXTERNAL_HAIR_CONFIG,
  sanitizeExternalHairConfig,
} from './gltfHairLoader';

export interface StoredGlbHairRecord {
  id: string;
  name: string;
  fileName: string;
  mimeType: string;
  buffer: ArrayBuffer;
  config: ExternalHairConfig;
  thumbnail: string;
  createdAt: number;
  updatedAt: number;
  isBundled?: boolean;
  ownerPresetId?: string;
}

export const HAIR_DB_NAME = 'roblox-studio-hair-db';
export const HAIR_DB_VERSION = 3;
export const GLB_STORE_NAME = 'glb_hairs';
export const SESSION_STORE_NAME = 'studio_session';
export const ASSETS_STORE_NAME = 'studio_assets_v1';
export const GLB_LOCAL_FALLBACK_KEY = 'lumi_studio_glb_collection_fallback_v1';
const MAX_LOCAL_FALLBACK_CHARS = 2_200_000;

let cachedDb: IDBDatabase | null = null;
let openingPromise: Promise<IDBDatabase> | null = null;

function ensureStores(db: IDBDatabase) {
  if (!db.objectStoreNames.contains(GLB_STORE_NAME)) {
    db.createObjectStore(GLB_STORE_NAME, { keyPath: 'id' });
  }
  if (!db.objectStoreNames.contains(SESSION_STORE_NAME)) {
    db.createObjectStore(SESSION_STORE_NAME, { keyPath: 'id' });
  }
  if (!db.objectStoreNames.contains(ASSETS_STORE_NAME)) {
    db.createObjectStore(ASSETS_STORE_NAME, { keyPath: 'id' });
  }
}

function hasRequiredStores(db: IDBDatabase): boolean {
  return (
    db.objectStoreNames.contains(GLB_STORE_NAME) &&
    db.objectStoreNames.contains(SESSION_STORE_NAME) &&
    db.objectStoreNames.contains(ASSETS_STORE_NAME)
  );
}

export function resetSharedHairDbCache() {
  if (cachedDb) {
    try {
      cachedDb.close();
    } catch {
      // ignore close errors
    }
  }
  cachedDb = null;
  openingPromise = null;
}

function attachDbLifecycle(db: IDBDatabase) {
  db.onversionchange = () => {
    db.close();
    if (cachedDb === db) cachedDb = null;
    openingPromise = null;
  };
  db.onclose = () => {
    if (cachedDb === db) cachedDb = null;
    openingPromise = null;
  };
}

function upgradeMissingStores(
  db: IDBDatabase,
  resolve: (db: IDBDatabase) => void,
  reject: (reason?: unknown) => void
) {
  const nextVer = db.version + 1;
  db.close();
  const upgradeReq = window.indexedDB.open(HAIR_DB_NAME, nextVer);
  upgradeReq.onupgradeneeded = () => ensureStores(upgradeReq.result);
  upgradeReq.onsuccess = () => {
    const upgraded = upgradeReq.result;
    attachDbLifecycle(upgraded);
    cachedDb = upgraded;
    openingPromise = null;
    resolve(upgraded);
  };
  upgradeReq.onblocked = () => {
    openingPromise = null;
    reject(new Error('Database IndexedDB sedang diblokir oleh tab lain.'));
  };
  upgradeReq.onerror = () => {
    openingPromise = null;
    reject(upgradeReq.error ?? new Error('Gagal memperbarui skema IndexedDB.'));
  };
}

/**
 * Returns a persistent shared IDBDatabase connection so transactions can be
 * started synchronously during pagehide/beforeunload/visibilitychange without
 * waiting on an async indexedDB.open() handshake.
 */
export function getSharedHairDb(): Promise<IDBDatabase> {
  if (cachedDb && hasRequiredStores(cachedDb)) {
    return Promise.resolve(cachedDb);
  }
  if (cachedDb && !hasRequiredStores(cachedDb)) {
    resetSharedHairDbCache();
  }
  if (openingPromise) {
    return openingPromise;
  }

  openingPromise = new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      openingPromise = null;
      reject(new Error('IndexedDB tidak tersedia di browser ini.'));
      return;
    }

    const req = window.indexedDB.open(HAIR_DB_NAME, HAIR_DB_VERSION);
    req.onupgradeneeded = () => {
      ensureStores(req.result);
    };
    req.onblocked = () => {
      openingPromise = null;
      reject(new Error('Database IndexedDB sedang diblokir oleh tab lain.'));
    };
    req.onsuccess = () => {
      const db = req.result;
      if (!hasRequiredStores(db)) {
        upgradeMissingStores(db, resolve, reject);
        return;
      }
      attachDbLifecycle(db);
      cachedDb = db;
      resolve(db);
    };
    req.onerror = () => {
      const err = req.error;
      if (err && err.name === 'VersionError') {
        const fallbackReq = window.indexedDB.open(HAIR_DB_NAME);
        fallbackReq.onsuccess = () => {
          const db = fallbackReq.result;
          if (!hasRequiredStores(db)) {
            upgradeMissingStores(db, resolve, reject);
            return;
          }
          attachDbLifecycle(db);
          cachedDb = db;
          resolve(db);
        };
        fallbackReq.onerror = () => {
          openingPromise = null;
          reject(fallbackReq.error ?? err);
        };
        return;
      }
      openingPromise = null;
      reject(err ?? new Error('Gagal membuka database IndexedDB.'));
    };
  });

  return openingPromise;
}

export function getCachedHairDbSync(): IDBDatabase | null {
  if (cachedDb && !hasRequiredStores(cachedDb)) {
    resetSharedHairDbCache();
    return null;
  }
  return cachedDb;
}

export function openHairDb(): Promise<IDBDatabase> {
  return getSharedHairDb();
}

function normalizeBuffer(raw: unknown): ArrayBuffer | null {
  if (raw instanceof ArrayBuffer) return raw;
  if (ArrayBuffer.isView(raw)) {
    const view = new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength);
    return view.slice().buffer;
  }
  return null;
}

function bufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

function base64ToBuffer(b64: string): ArrayBuffer | null {
  try {
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
  } catch {
    return null;
  }
}

interface SerializedGlbFallback {
  id: string;
  name: string;
  fileName: string;
  mimeType: string;
  bufferB64: string;
  config: ExternalHairConfig;
  thumbnail: string;
  createdAt: number;
  updatedAt: number;
  isBundled?: boolean;
  ownerPresetId?: string;
}

function readLocalGlbFallbackRecords(): StoredGlbHairRecord[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(GLB_LOCAL_FALLBACK_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const out: StoredGlbHairRecord[] = [];
    for (const item of parsed as SerializedGlbFallback[]) {
      if (!item || typeof item.id !== 'string' || typeof item.bufferB64 !== 'string') continue;
      const buf = base64ToBuffer(item.bufferB64);
      if (!buf || buf.byteLength === 0) continue;
      out.push({
        id: item.id,
        name: String(item.name || cleanGlbDisplayName(item.fileName || '')),
        fileName: String(item.fileName || 'hair.glb'),
        mimeType: String(item.mimeType || 'model/gltf-binary'),
        buffer: buf,
        config: sanitizeExternalHairConfig({
          ...DEFAULT_EXTERNAL_HAIR_CONFIG,
          ...item.config,
          activeId: item.id,
          fileName: item.fileName,
        }),
        thumbnail: typeof item.thumbnail === 'string' ? item.thumbnail : '',
        createdAt: typeof item.createdAt === 'number' ? item.createdAt : 0,
        updatedAt: typeof item.updatedAt === 'number' ? item.updatedAt : 0,
        ...(item.isBundled ? { isBundled: true } : {}),
        ...(typeof item.ownerPresetId === 'string' && item.ownerPresetId
          ? { ownerPresetId: item.ownerPresetId }
          : {}),
      });
    }
    out.sort((a, b) => a.createdAt - b.createdAt);
    return out;
  } catch {
    return [];
  }
}

function writeLocalGlbFallbackRecords(records: StoredGlbHairRecord[]): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    if (records.length === 0) {
      window.localStorage.removeItem(GLB_LOCAL_FALLBACK_KEY);
      return;
    }
    const serialized: SerializedGlbFallback[] = [];
    let approxChars = 2;
    // Prioritize most recently updated items so the active GLB always fits first
    const byRecency = [...records].sort((a, b) => b.updatedAt - a.updatedAt);
    for (const r of byRecency) {
      if (!r.buffer || r.buffer.byteLength === 0) continue;
      const estB64Len = Math.ceil((r.buffer.byteLength * 4) / 3) + 4;
      if (approxChars + estB64Len + r.thumbnail.length + 512 > MAX_LOCAL_FALLBACK_CHARS) {
        continue;
      }
      const bufferB64 = bufferToBase64(r.buffer);
      const entry: SerializedGlbFallback = {
        id: r.id,
        name: r.name,
        fileName: r.fileName,
        mimeType: r.mimeType,
        bufferB64,
        config: sanitizeExternalHairConfig(r.config),
        thumbnail: r.thumbnail,
        createdAt: r.createdAt,
        updatedAt: r.updatedAt,
        ...(r.isBundled ? { isBundled: true } : {}),
        ...(r.ownerPresetId ? { ownerPresetId: r.ownerPresetId } : {}),
      };
      const entryLen = JSON.stringify(entry).length + 1;
      if (approxChars + entryLen > MAX_LOCAL_FALLBACK_CHARS) {
        continue;
      }
      serialized.push(entry);
      approxChars += entryLen;
    }
    serialized.sort((a, b) => a.createdAt - b.createdAt);
    if (serialized.length > 0) {
      window.localStorage.setItem(GLB_LOCAL_FALLBACK_KEY, JSON.stringify(serialized));
    } else {
      window.localStorage.removeItem(GLB_LOCAL_FALLBACK_KEY);
    }
  } catch {
    // Quota error must never disrupt primary IndexedDB persistence or session localStorage key
  }
}

function upsertLocalGlbFallback(record: StoredGlbHairRecord): void {
  const current = readLocalGlbFallbackRecords().filter((r) => r.id !== record.id);
  current.push({
    ...record,
    config: sanitizeExternalHairConfig(record.config),
  });
  writeLocalGlbFallbackRecords(current);
}

function deleteLocalGlbFallback(id: string): void {
  const current = readLocalGlbFallbackRecords().filter((r) => r.id !== id);
  writeLocalGlbFallbackRecords(current);
}

function readAllGlbRowsFromDb(db: IDBDatabase): Promise<StoredGlbHairRecord[]> {
  return new Promise<StoredGlbHairRecord[]>((resolve, reject) => {
    const tx = db.transaction(GLB_STORE_NAME, 'readonly');
    const store = tx.objectStore(GLB_STORE_NAME);
    const req = store.getAll();
    req.onsuccess = () => {
      const rows = Array.isArray(req.result) ? (req.result as StoredGlbHairRecord[]) : [];
      const normalized: StoredGlbHairRecord[] = [];
      for (const r of rows) {
        if (!r || typeof r.id !== 'string') continue;
        const buf = normalizeBuffer(r.buffer);
        if (!buf || buf.byteLength === 0) continue;
        normalized.push({
          ...r,
          buffer: buf,
          config: sanitizeExternalHairConfig({
            ...DEFAULT_EXTERNAL_HAIR_CONFIG,
            ...r.config,
            activeId: r.id,
            fileName: r.fileName,
          }),
        });
      }
      normalized.sort((a, b) => a.createdAt - b.createdAt);
      resolve(normalized);
    };
    req.onerror = () => reject(req.error ?? new Error('Gagal membaca daftar rambut GLB.'));
    tx.onabort = () => reject(tx.error ?? new Error('Pembacaan daftar rambut GLB dibatalkan.'));
  });
}

function putGlbRowOnDb(db: IDBDatabase, record: StoredGlbHairRecord): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(GLB_STORE_NAME, 'readwrite');
    const store = tx.objectStore(GLB_STORE_NAME);
    store.put({
      ...record,
      config: sanitizeExternalHairConfig(record.config),
    });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Gagal menyimpan rambut GLB ke IndexedDB.'));
    tx.onabort = () => reject(tx.error ?? new Error('Penyimpanan rambut GLB dibatalkan.'));
  });
}

function deleteGlbRowOnDb(db: IDBDatabase, id: string): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(GLB_STORE_NAME, 'readwrite');
    const store = tx.objectStore(GLB_STORE_NAME);
    store.delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Gagal menghapus rambut GLB dari IndexedDB.'));
    tx.onabort = () => reject(tx.error ?? new Error('Penghapusan rambut GLB dibatalkan.'));
  });
}

export async function listStoredGlbHairs(): Promise<StoredGlbHairRecord[]> {
  const localFallback = readLocalGlbFallbackRecords();
  try {
    let db = await getSharedHairDb();
    let rows: StoredGlbHairRecord[];
    try {
      rows = await readAllGlbRowsFromDb(db);
    } catch {
      resetSharedHairDbCache();
      db = await getSharedHairDb();
      rows = await readAllGlbRowsFromDb(db);
    }

    if (rows.length === 0 && localFallback.length > 0) {
      // Recover collection into IndexedDB if IndexedDB store was cleared while fallback persisted
      for (const rec of localFallback) {
        try {
          await putGlbRowOnDb(db, rec);
        } catch {
          // ignore re-seed error
        }
      }
      return localFallback;
    }

    if (rows.length > 0) {
      // Merge any record present only in fallback or newer in fallback
      const byId = new Map<string, StoredGlbHairRecord>();
      for (const r of rows) byId.set(r.id, r);
      for (const f of localFallback) {
        const existing = byId.get(f.id);
        if (!existing || f.updatedAt > existing.updatedAt) {
          byId.set(f.id, f);
          try {
            await putGlbRowOnDb(db, f);
          } catch {
            // ignore sync error
          }
        }
      }
      const merged = Array.from(byId.values()).sort((a, b) => a.createdAt - b.createdAt);
      writeLocalGlbFallbackRecords(merged);
      return merged;
    }

    return rows;
  } catch {
    return localFallback;
  }
}

export async function saveStoredGlbHair(record: StoredGlbHairRecord): Promise<void> {
  const payload: StoredGlbHairRecord = {
    ...record,
    config: sanitizeExternalHairConfig(record.config),
  };
  upsertLocalGlbFallback(payload);

  try {
    const db = await getSharedHairDb();
    await putGlbRowOnDb(db, payload);
  } catch {
    resetSharedHairDbCache();
    const db = await getSharedHairDb();
    await putGlbRowOnDb(db, payload);
  }
}

export function flushStoredGlbHairSync(record: StoredGlbHairRecord): Promise<void> {
  const payload: StoredGlbHairRecord = {
    ...record,
    config: sanitizeExternalHairConfig(record.config),
  };
  upsertLocalGlbFallback(payload);

  const db = getCachedHairDbSync();
  if (db) {
    try {
      return putGlbRowOnDb(db, payload).catch(() => saveStoredGlbHair(payload));
    } catch {
      resetSharedHairDbCache();
    }
  }
  return saveStoredGlbHair(payload);
}

export async function deleteStoredGlbHair(id: string): Promise<void> {
  deleteLocalGlbFallback(id);
  try {
    const db = await getSharedHairDb();
    await deleteGlbRowOnDb(db, id);
  } catch {
    resetSharedHairDbCache();
    const db = await getSharedHairDb();
    await deleteGlbRowOnDb(db, id);
  }
}

export function cleanGlbDisplayName(fileName: string): string {
  const base = fileName.replace(/\.(glb|gltf)$/i, '').replace(/[_-]+/g, ' ').trim();
  return base || 'Rambut Impor';
}
