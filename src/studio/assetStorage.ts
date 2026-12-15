import {
  ASSETS_STORE_NAME,
  SESSION_STORE_NAME,
  getSharedHairDb,
  resetSharedHairDbCache,
} from './externalHairStorage';

export type StudioBinaryAssetKind = 'face_png' | 'outfit_png' | 'outfit_glb';

export interface StoredStudioAssetRecord {
  id: string;
  kind: StudioBinaryAssetKind;
  ownerCharacterId: string;
  name: string;
  fileName: string;
  mimeType: string;
  buffer: ArrayBuffer;
  width?: number;
  height?: number;
  sha256Like?: string;
  createdAt: number;
  updatedAt: number;
}

const CHARACTER_LIBRARY_RECORD_ID = 'v41_character_library';
const FACE_LIBRARY_RECORD_ID = 'v41_face_library';
const OUTFIT_LIBRARY_RECORD_ID = 'v41_outfit_library';
const EPISODE_LIBRARY_RECORD_ID = 'v41_episode_library';

export const CHARACTER_LIBRARY_LOCAL_KEY = 'lumi_v41_character_library_v1';
export const FACE_LIBRARY_LOCAL_KEY = 'lumi_v41_face_library_v1';
export const OUTFIT_LIBRARY_LOCAL_KEY = 'lumi_v41_outfit_library_v1';
export const EPISODE_LIBRARY_LOCAL_KEY = 'lumi_v41_episodes_v1';

function normalizeArrayBuffer(raw: unknown): ArrayBuffer | null {
  if (raw instanceof ArrayBuffer) return raw;
  if (ArrayBuffer.isView(raw)) {
    return new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength).slice().buffer;
  }
  return null;
}

export async function computeShortContentHash(buffer: ArrayBuffer): Promise<string> {
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const digest = await crypto.subtle.digest('SHA-256', buffer);
      const bytes = new Uint8Array(digest);
      return Array.from(bytes.slice(0, 12))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // fallback non-crypto hash below
  }
  const bytes = new Uint8Array(buffer);
  let h1 = 2166136261;
  for (let i = 0; i < bytes.length; i += Math.max(1, Math.floor(bytes.length / 1024))) {
    h1 ^= bytes[i];
    h1 = Math.imul(h1, 16777619);
  }
  return `${(h1 >>> 0).toString(16)}-${bytes.length}`;
}

async function withDbRetry<T>(fn: (db: IDBDatabase) => Promise<T>): Promise<T> {
  try {
    const db = await getSharedHairDb();
    return await fn(db);
  } catch {
    resetSharedHairDbCache();
    const db = await getSharedHairDb();
    return await fn(db);
  }
}

export async function saveStudioAsset(record: StoredStudioAssetRecord): Promise<void> {
  const payload: StoredStudioAssetRecord = {
    ...record,
    buffer: record.buffer.slice(0),
    updatedAt: record.updatedAt || Date.now(),
  };
  await withDbRetry(
    (db) =>
      new Promise<void>((resolve, reject) => {
        const tx = db.transaction(ASSETS_STORE_NAME, 'readwrite');
        tx.objectStore(ASSETS_STORE_NAME).put(payload);
        tx.oncomplete = () => resolve();
        tx.onerror = () =>
          reject(tx.error ?? new Error('Gagal menyimpan aset ke IndexedDB browser.'));
        tx.onabort = () =>
          reject(tx.error ?? new Error('Transaksi penyimpanan aset dibatalkan.'));
      })
  );
}

export async function getStudioAsset(id: string): Promise<StoredStudioAssetRecord | null> {
  return withDbRetry(
    (db) =>
      new Promise<StoredStudioAssetRecord | null>((resolve, reject) => {
        const tx = db.transaction(ASSETS_STORE_NAME, 'readonly');
        const req = tx.objectStore(ASSETS_STORE_NAME).get(id);
        req.onsuccess = () => {
          const r = req.result as Partial<StoredStudioAssetRecord> | undefined;
          if (!r || typeof r.id !== 'string') {
            resolve(null);
            return;
          }
          const buf = normalizeArrayBuffer(r.buffer);
          if (!buf || buf.byteLength === 0) {
            resolve(null);
            return;
          }
          resolve({
            id: r.id,
            kind:
              r.kind === 'face_png' || r.kind === 'outfit_png' || r.kind === 'outfit_glb'
                ? r.kind
                : 'face_png',
            ownerCharacterId: typeof r.ownerCharacterId === 'string' ? r.ownerCharacterId : '',
            name: typeof r.name === 'string' ? r.name : r.fileName || r.id,
            fileName: typeof r.fileName === 'string' ? r.fileName : `${r.id}.bin`,
            mimeType: typeof r.mimeType === 'string' ? r.mimeType : 'application/octet-stream',
            buffer: buf,
            ...(typeof r.width === 'number' ? { width: r.width } : {}),
            ...(typeof r.height === 'number' ? { height: r.height } : {}),
            ...(typeof r.sha256Like === 'string' ? { sha256Like: r.sha256Like } : {}),
            createdAt: typeof r.createdAt === 'number' ? r.createdAt : 0,
            updatedAt: typeof r.updatedAt === 'number' ? r.updatedAt : 0,
          });
        };
        req.onerror = () => reject(req.error ?? new Error('Gagal membaca aset dari IndexedDB.'));
        tx.onabort = () => reject(tx.error ?? new Error('Pembacaan aset dibatalkan.'));
      })
  );
}

export async function listStudioAssets(): Promise<StoredStudioAssetRecord[]> {
  return withDbRetry(
    (db) =>
      new Promise<StoredStudioAssetRecord[]>((resolve, reject) => {
        const tx = db.transaction(ASSETS_STORE_NAME, 'readonly');
        const req = tx.objectStore(ASSETS_STORE_NAME).getAll();
        req.onsuccess = () => {
          const rows = Array.isArray(req.result) ? req.result : [];
          const out: StoredStudioAssetRecord[] = [];
          for (const raw of rows) {
            const r = raw as Partial<StoredStudioAssetRecord> | undefined;
            if (!r || typeof r.id !== 'string') continue;
            const buf = normalizeArrayBuffer(r.buffer);
            if (!buf || buf.byteLength === 0) continue;
            out.push({
              id: r.id,
              kind:
                r.kind === 'face_png' || r.kind === 'outfit_png' || r.kind === 'outfit_glb'
                  ? r.kind
                  : 'face_png',
              ownerCharacterId: typeof r.ownerCharacterId === 'string' ? r.ownerCharacterId : '',
              name: typeof r.name === 'string' ? r.name : r.fileName || r.id,
              fileName: typeof r.fileName === 'string' ? r.fileName : `${r.id}.bin`,
              mimeType: typeof r.mimeType === 'string' ? r.mimeType : 'application/octet-stream',
              buffer: buf,
              ...(typeof r.width === 'number' ? { width: r.width } : {}),
              ...(typeof r.height === 'number' ? { height: r.height } : {}),
              ...(typeof r.sha256Like === 'string' ? { sha256Like: r.sha256Like } : {}),
              createdAt: typeof r.createdAt === 'number' ? r.createdAt : 0,
              updatedAt: typeof r.updatedAt === 'number' ? r.updatedAt : 0,
            });
          }
          out.sort((a, b) => a.createdAt - b.createdAt);
          resolve(out);
        };
        req.onerror = () => reject(req.error ?? new Error('Gagal membaca daftar aset studio.'));
        tx.onabort = () => reject(tx.error ?? new Error('Pembacaan daftar aset dibatalkan.'));
      })
  );
}

export async function deleteStudioAsset(id: string): Promise<void> {
  await withDbRetry(
    (db) =>
      new Promise<void>((resolve, reject) => {
        const tx = db.transaction(ASSETS_STORE_NAME, 'readwrite');
        tx.objectStore(ASSETS_STORE_NAME).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error ?? new Error('Gagal menghapus aset dari IndexedDB.'));
        tx.onabort = () => reject(tx.error ?? new Error('Penghapusan aset dibatalkan.'));
      })
  );
}

async function saveSessionCollectionRecord<T>(
  recordId: string,
  localKey: string,
  data: T
): Promise<void> {
  let localOk = false;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(localKey, JSON.stringify(data));
      localOk = true;
    }
  } catch {
    localOk = false;
  }

  try {
    await withDbRetry(
      (db) =>
        new Promise<void>((resolve, reject) => {
          const tx = db.transaction(SESSION_STORE_NAME, 'readwrite');
          tx.objectStore(SESSION_STORE_NAME).put({ id: recordId, data });
          tx.oncomplete = () => resolve();
          tx.onerror = () =>
            reject(tx.error ?? new Error('Gagal menulis data ke IndexedDB browser.'));
          tx.onabort = () =>
            reject(tx.error ?? new Error('Transaksi penyimpanan ke IndexedDB dibatalkan.'));
        })
    );
  } catch (err) {
    if (!localOk) {
      throw err instanceof Error
        ? err
        : new Error('Penyimpanan IndexedDB dan localStorage keduanya gagal.');
    }
    throw err;
  }
}

async function loadSessionCollectionRecord<T>(
  recordId: string,
  localKey: string
): Promise<T | null> {
  let localData: T | null = null;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(localKey);
      if (raw) localData = JSON.parse(raw) as T;
    }
  } catch {
    localData = null;
  }

  try {
    const idbData = await withDbRetry(
      (db) =>
        new Promise<T | null>((resolve) => {
          const tx = db.transaction(SESSION_STORE_NAME, 'readonly');
          const req = tx.objectStore(SESSION_STORE_NAME).get(recordId);
          req.onsuccess = () => {
            const res = req.result as { id: string; data?: T } | undefined;
            resolve(res?.data ?? null);
          };
          req.onerror = () => resolve(null);
          tx.onabort = () => resolve(null);
        })
    );
    return idbData ?? localData;
  } catch {
    return localData;
  }
}

export function saveCharacterLibraryData<T>(payload: T): Promise<void> {
  return saveSessionCollectionRecord(CHARACTER_LIBRARY_RECORD_ID, CHARACTER_LIBRARY_LOCAL_KEY, payload);
}

export function loadCharacterLibraryData<T>(): Promise<T | null> {
  return loadSessionCollectionRecord<T>(CHARACTER_LIBRARY_RECORD_ID, CHARACTER_LIBRARY_LOCAL_KEY);
}

export function saveFaceLibraryData<T>(payload: T): Promise<void> {
  return saveSessionCollectionRecord(FACE_LIBRARY_RECORD_ID, FACE_LIBRARY_LOCAL_KEY, payload);
}

export function loadFaceLibraryData<T>(): Promise<T | null> {
  return loadSessionCollectionRecord<T>(FACE_LIBRARY_RECORD_ID, FACE_LIBRARY_LOCAL_KEY);
}

export function saveOutfitLibraryData<T>(payload: T): Promise<void> {
  return saveSessionCollectionRecord(OUTFIT_LIBRARY_RECORD_ID, OUTFIT_LIBRARY_LOCAL_KEY, payload);
}

export function loadOutfitLibraryData<T>(): Promise<T | null> {
  return loadSessionCollectionRecord<T>(OUTFIT_LIBRARY_RECORD_ID, OUTFIT_LIBRARY_LOCAL_KEY);
}

export function saveEpisodeLibraryData<T>(payload: T): Promise<void> {
  return saveSessionCollectionRecord(EPISODE_LIBRARY_RECORD_ID, EPISODE_LIBRARY_LOCAL_KEY, payload);
}

export function loadEpisodeLibraryData<T>(): Promise<T | null> {
  return loadSessionCollectionRecord<T>(EPISODE_LIBRARY_RECORD_ID, EPISODE_LIBRARY_LOCAL_KEY);
}
