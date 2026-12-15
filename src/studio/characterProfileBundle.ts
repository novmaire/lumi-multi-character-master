import {
  type ExternalHairConfig,
  type LoadedExternalHairAsset,
  DEFAULT_EXTERNAL_HAIR_CONFIG,
  loadExternalHairFromBuffer,
  sanitizeExternalHairConfig,
} from './gltfHairLoader';
import { type StoredGlbHairRecord, cleanGlbDisplayName } from './externalHairStorage';
import {
  type StudioSessionSnapshot,
  createDefaultStudioSession,
  sanitizeSessionSnapshot,
} from './sessionStorage';
import {
  type BundledGlbHairManifest,
  LEGACY_BUNDLED_HAIR_ID,
  STANDARD_MAIN_PRESET_ID,
  STANDARD_MAIN_PRESET_NAME,
  STANDARD_PRESET_SCHEMA_VERSION,
} from './permanentCharacter';
import {
  type BodyConfig,
  type CharacterDemographics,
  type FaceLibraryPreset,
  type OutfitConfig,
  type OutfitPreset,
  type StudioCharacterProfile,
  type StudioEpisode,
  LUMI_DEFAULT_OUTFIT_CONFIG,
  NEUTRAL_STARTER_OUTFIT_CONFIG,
  cloneCharacterProfileDeep,
  sanitizeBodyConfig,
  sanitizeEpisodeRecord,
  sanitizeOutfitConfig,
} from './characterTypes';
import type { StoredStudioAssetRecord, StudioBinaryAssetKind } from './assetStorage';
import { sanitizeEyeCustomConfig } from './faceEngine';

export interface SerializedGlbBundleAsset {
  id: string;
  name: string;
  fileName: string;
  mimeType: string;
  thumbnail: string;
  config: ExternalHairConfig;
  bufferBase64: string;
}

export interface SerializedBinaryBundleAsset {
  id: string;
  kind: StudioBinaryAssetKind;
  name: string;
  fileName: string;
  mimeType: string;
  width?: number;
  height?: number;
  sha256Like?: string;
  bufferBase64: string;
}

export interface CharacterProfileBundleV1 {
  format: 'lumi-character-profile';
  version: 1;
  exportedAt: number;
  profileName: string;
  characterId?: string;
  character: {
    head: StudioSessionSnapshot['head'];
    accessories: StudioSessionSnapshot['accessories'];
    faceStyle: StudioSessionSnapshot['faceStyle'];
    eyeConfig: StudioSessionSnapshot['eyeConfig'];
    gaze: StudioSessionSnapshot['gaze'];
    autoBlink: StudioSessionSnapshot['autoBlink'];
    expression: StudioSessionSnapshot['expression'];
    externalConfig: StudioSessionSnapshot['externalConfig'];
    skinColor: StudioSessionSnapshot['skinColor'];
    outfitStyle: StudioSessionSnapshot['outfitStyle'];
    bodyScale: StudioSessionSnapshot['bodyScale'];
    camera: StudioSessionSnapshot['camera'];
    demographics?: CharacterDemographics;
    bodyConfig?: BodyConfig;
    outfitConfig?: OutfitConfig;
    savedOutfits?: OutfitPreset[];
  };
  glbAsset: SerializedGlbBundleAsset | null;
  binaryAssets?: SerializedBinaryBundleAsset[];
}

export function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

export function base64ToArrayBuffer(b64: string): ArrayBuffer {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

export function buildCharacterProfileBundle(
  snapshot: StudioSessionSnapshot,
  glbRecord: StoredGlbHairRecord | null,
  profileName = 'Lumi Permanent Character',
  extra?: {
    characterId?: string;
    demographics?: CharacterDemographics;
    bodyConfig?: BodyConfig;
    outfitConfig?: OutfitConfig;
    savedOutfits?: OutfitPreset[];
    binaryAssets?: StoredStudioAssetRecord[];
  }
): CharacterProfileBundleV1 {
  const cleanSnap = sanitizeSessionSnapshot(snapshot);
  let glbAsset: SerializedGlbBundleAsset | null = null;

  if (cleanSnap.externalConfig.enabled && glbRecord && glbRecord.buffer.byteLength > 0) {
    glbAsset = {
      id: glbRecord.id,
      name: glbRecord.name,
      fileName: glbRecord.fileName,
      mimeType: glbRecord.mimeType || 'model/gltf-binary',
      thumbnail: glbRecord.thumbnail || '',
      config: sanitizeExternalHairConfig({
        ...cleanSnap.externalConfig,
        enabled: true,
        activeId: glbRecord.id,
        fileName: glbRecord.fileName,
      }),
      bufferBase64: arrayBufferToBase64(glbRecord.buffer),
    };
  }

  const serializedBinaries: SerializedBinaryBundleAsset[] | undefined =
    extra?.binaryAssets && extra.binaryAssets.length > 0
      ? extra.binaryAssets.map((a) => ({
          id: a.id,
          kind: a.kind,
          name: a.name,
          fileName: a.fileName,
          mimeType: a.mimeType,
          ...(typeof a.width === 'number' ? { width: a.width } : {}),
          ...(typeof a.height === 'number' ? { height: a.height } : {}),
          ...(a.sha256Like ? { sha256Like: a.sha256Like } : {}),
          bufferBase64: arrayBufferToBase64(a.buffer),
        }))
      : undefined;

  return {
    format: 'lumi-character-profile',
    version: 1,
    exportedAt: Date.now(),
    profileName: profileName.trim() || 'Lumi Character Profile',
    ...(extra?.characterId ? { characterId: extra.characterId } : {}),
    character: {
      head: cleanSnap.head,
      accessories: cleanSnap.accessories,
      faceStyle: cleanSnap.faceStyle,
      eyeConfig: cleanSnap.eyeConfig,
      gaze: cleanSnap.gaze,
      autoBlink: cleanSnap.autoBlink,
      expression: cleanSnap.expression,
      externalConfig: cleanSnap.externalConfig,
      skinColor: extra?.bodyConfig?.skinColor ?? cleanSnap.skinColor,
      outfitStyle: cleanSnap.outfitStyle,
      bodyScale: extra?.bodyConfig?.bodyScale ?? cleanSnap.bodyScale,
      camera: cleanSnap.camera,
      ...(extra?.demographics ? { demographics: extra.demographics } : {}),
      ...(extra?.bodyConfig ? { bodyConfig: extra.bodyConfig } : {}),
      ...(extra?.outfitConfig ? { outfitConfig: extra.outfitConfig } : {}),
      ...(extra?.savedOutfits ? { savedOutfits: extra.savedOutfits } : {}),
    },
    glbAsset,
    ...(serializedBinaries ? { binaryAssets: serializedBinaries } : {}),
  };
}

export interface ParsedCharacterProfileBundle {
  snapshot: StudioSessionSnapshot;
  glbRecord: StoredGlbHairRecord | null;
  loadedAsset: LoadedExternalHairAsset | null;
  profileName: string;
  sourceCharacterId: string | null;
  demographics?: CharacterDemographics;
  bodyConfig?: BodyConfig;
  outfitConfig?: OutfitConfig;
  savedOutfits?: OutfitPreset[];
  binaryAssets: StoredStudioAssetRecord[];
}

export async function parseAndValidateCharacterProfileBundle(
  rawText: string
): Promise<ParsedCharacterProfileBundle> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('File profil karakter bukan format JSON yang valid.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Struktur file profil karakter tidak valid.');
  }

  const bundle = parsed as Partial<CharacterProfileBundleV1>;
  if (bundle.format !== 'lumi-character-profile' || !bundle.character) {
    throw new Error('File bukan paket Character Profile Studio yang valid.');
  }

  const base = createDefaultStudioSession();
  const sanitized = sanitizeSessionSnapshot({
    ...base,
    ...bundle.character,
    version: 3,
    updatedAt: Date.now(),
  });

  const binaryAssets: StoredStudioAssetRecord[] = [];
  if (Array.isArray(bundle.binaryAssets)) {
    for (const rawBin of bundle.binaryAssets) {
      if (!rawBin || typeof rawBin.id !== 'string' || typeof rawBin.bufferBase64 !== 'string') {
        throw new Error('Aset biner PNG/GLB pada file profil rusak atau tidak lengkap.');
      }
      const buf = base64ToArrayBuffer(rawBin.bufferBase64);
      if (buf.byteLength === 0) {
        throw new Error(`Aset "${rawBin.fileName ?? rawBin.id}" kosong.`);
      }
      binaryAssets.push({
        id: rawBin.id,
        kind:
          rawBin.kind === 'outfit_png' || rawBin.kind === 'outfit_glb' ? rawBin.kind : 'face_png',
        ownerCharacterId: '',
        name: rawBin.name || rawBin.fileName || rawBin.id,
        fileName: rawBin.fileName || `${rawBin.id}.bin`,
        mimeType: rawBin.mimeType || 'application/octet-stream',
        buffer: buf,
        ...(typeof rawBin.width === 'number' ? { width: rawBin.width } : {}),
        ...(typeof rawBin.height === 'number' ? { height: rawBin.height } : {}),
        ...(rawBin.sha256Like ? { sha256Like: rawBin.sha256Like } : {}),
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
    }
  }

  // Validate asset references required by eyeConfig / outfitConfig before commit
  const binIds = new Set(binaryAssets.map((a) => a.id));
  if (sanitized.eyeConfig.customFacePng?.assetId && !binIds.has(sanitized.eyeConfig.customFacePng.assetId)) {
    throw new Error(
      `Referensi PNG wajah "${sanitized.eyeConfig.customFacePng.fileName}" tidak ditemukan dalam file JSON.`
    );
  }
  const outfitCfg = bundle.character.outfitConfig
    ? sanitizeOutfitConfig(bundle.character.outfitConfig, NEUTRAL_STARTER_OUTFIT_CONFIG)
    : undefined;
  if (outfitCfg?.customTexture?.assetId && !binIds.has(outfitCfg.customTexture.assetId)) {
    throw new Error(
      `Referensi tekstur pakaian "${outfitCfg.customTexture.fileName}" tidak ditemukan dalam file JSON.`
    );
  }
  if (outfitCfg?.customGlb?.assetId && !binIds.has(outfitCfg.customGlb.assetId)) {
    throw new Error(
      `Referensi model 3D pakaian "${outfitCfg.customGlb.fileName}" tidak ditemukan dalam file JSON.`
    );
  }

  let glbRecord: StoredGlbHairRecord | null = null;
  let loadedAsset: LoadedExternalHairAsset | null = null;

  if (bundle.glbAsset && typeof bundle.glbAsset === 'object') {
    const rawGlb = bundle.glbAsset;
    if (typeof rawGlb.bufferBase64 !== 'string' || rawGlb.bufferBase64.length === 0) {
      throw new Error('Data biner GLB di dalam profil karakter kosong.');
    }

    let buffer: ArrayBuffer;
    try {
      buffer = base64ToArrayBuffer(rawGlb.bufferBase64);
    } catch {
      throw new Error('Gagal mendekode aset rambut GLB dari file profil.');
    }
    if (buffer.byteLength === 0) {
      throw new Error('Buffer file GLB tidak valid.');
    }

    const fileName =
      typeof rawGlb.fileName === 'string' && rawGlb.fileName.trim()
        ? rawGlb.fileName.trim()
        : 'imported-profile-hair.glb';

    loadedAsset = await loadExternalHairFromBuffer(buffer.slice(0), fileName);

    const assignedId =
      typeof rawGlb.id === 'string' && rawGlb.id.trim()
        ? rawGlb.id.trim()
        : `glb-profile-${Date.now()}`;

    const mergedExtCfg = sanitizeExternalHairConfig({
      ...DEFAULT_EXTERNAL_HAIR_CONFIG,
      ...sanitized.externalConfig,
      ...rawGlb.config,
      enabled: true,
      activeId: assignedId,
      fileName,
    });

    const now = Date.now();
    glbRecord = {
      id: assignedId,
      name:
        typeof rawGlb.name === 'string' && rawGlb.name.trim()
          ? rawGlb.name.trim()
          : cleanGlbDisplayName(fileName),
      fileName,
      mimeType:
        typeof rawGlb.mimeType === 'string' && rawGlb.mimeType
          ? rawGlb.mimeType
          : 'model/gltf-binary',
      buffer,
      config: mergedExtCfg,
      thumbnail: typeof rawGlb.thumbnail === 'string' ? rawGlb.thumbnail : '',
      createdAt: now,
      updatedAt: now,
    };

    sanitized.externalConfig = mergedExtCfg;
  } else {
    sanitized.externalConfig = {
      ...DEFAULT_EXTERNAL_HAIR_CONFIG,
      enabled: false,
      activeId: null,
      fileName: null,
    };
  }

  return {
    snapshot: sanitized,
    glbRecord,
    loadedAsset,
    profileName:
      typeof bundle.profileName === 'string' && bundle.profileName.trim()
        ? bundle.profileName.trim()
        : 'Profil Karakter Impor',
    sourceCharacterId:
      typeof bundle.characterId === 'string' && bundle.characterId.trim()
        ? bundle.characterId.trim()
        : null,
    ...(bundle.character.demographics ? { demographics: bundle.character.demographics } : {}),
    ...(bundle.character.bodyConfig
      ? { bodyConfig: sanitizeBodyConfig(bundle.character.bodyConfig, sanitized.skinColor) }
      : {}),
    ...(outfitCfg ? { outfitConfig: outfitCfg } : {}),
    ...(Array.isArray(bundle.character.savedOutfits)
      ? { savedOutfits: bundle.character.savedOutfits }
      : {}),
    binaryAssets,
  };
}

export function triggerFileDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export interface ZipArchiveEntry {
  path: string;
  data: Uint8Array;
}

export function createZipBytes(entries: ZipArchiveEntry[]): Uint8Array {
  const encoder = new TextEncoder();
  const now = new Date();
  const dosTime =
    ((now.getHours() & 0x1f) << 11) |
    ((now.getMinutes() & 0x3f) << 5) |
    ((now.getSeconds() >> 1) & 0x1f);
  const dosDate =
    (((Math.max(1980, now.getFullYear()) - 1980) & 0x7f) << 9) |
    (((now.getMonth() + 1) & 0x0f) << 5) |
    (now.getDate() & 0x1f);

  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.path.replace(/^\/+/, ''));
    const data = entry.data;
    const checksum = crc32(data);

    // Local file header (30 bytes + filename)
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true); // signature
    lv.setUint16(4, 20, true); // version needed
    lv.setUint16(6, 0x0800, true); // UTF-8 flag
    lv.setUint16(8, 0, true); // compression method: 0 (STORE)
    lv.setUint16(10, dosTime, true);
    lv.setUint16(12, dosDate, true);
    lv.setUint32(14, checksum, true);
    lv.setUint32(18, data.length, true); // compressed size
    lv.setUint32(22, data.length, true); // uncompressed size
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true); // extra length
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, data);

    // Central directory header (46 bytes + filename)
    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true); // signature
    cv.setUint16(4, 20, true); // version made by
    cv.setUint16(6, 20, true); // version needed
    cv.setUint16(8, 0x0800, true); // UTF-8 flag
    cv.setUint16(10, 0, true); // method: STORE
    cv.setUint16(12, dosTime, true);
    cv.setUint16(14, dosDate, true);
    cv.setUint32(16, checksum, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true); // extra length
    cv.setUint16(32, 0, true); // comment length
    cv.setUint16(34, 0, true); // disk number
    cv.setUint16(36, 0, true); // internal attrs
    cv.setUint32(38, 0, true); // external attrs
    cv.setUint32(42, offset, true); // local header offset
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + data.length;
  }

  let centralSize = 0;
  for (const part of centralParts) centralSize += part.length;

  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true); // End of central directory signature
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalLen = offset + centralSize + eocd.length;
  const out = new Uint8Array(totalLen);
  let cursor = 0;
  for (const part of localParts) {
    out.set(part, cursor);
    cursor += part.length;
  }
  for (const part of centralParts) {
    out.set(part, cursor);
    cursor += part.length;
  }
  out.set(eocd, cursor);
  return out;
}

export function generatePermanentCharacterConfigJson(
  snapshot: StudioSessionSnapshot,
  glbRecord: StoredGlbHairRecord | null
): string {
  const clean = sanitizeSessionSnapshot(snapshot);
  const hasGlb = Boolean(clean.externalConfig.enabled && glbRecord && glbRecord.buffer.byteLength > 0);
  const resolvedHairId =
    hasGlb && glbRecord
      ? glbRecord.id && glbRecord.id !== LEGACY_BUNDLED_HAIR_ID
        ? glbRecord.id
        : 'glb-lumi-permanent-hair'
      : null;
  const resolvedFileName =
    hasGlb && glbRecord ? glbRecord.fileName || 'permanent-hair.glb' : null;

  const payload = {
    id: STANDARD_MAIN_PRESET_ID,
    name: STANDARD_MAIN_PRESET_NAME,
    schemaVersion: STANDARD_PRESET_SCHEMA_VERSION + 1,
    head: clean.head,
    faceStyle: clean.faceStyle,
    eyeConfig: clean.eyeConfig,
    gaze: clean.gaze,
    autoBlink: clean.autoBlink,
    expression: clean.expression,
    skinColor: clean.skinColor,
    outfitStyle: clean.outfitStyle,
    bodyScale: clean.bodyScale,
    accessories: clean.accessories,
    externalConfig: hasGlb
      ? sanitizeExternalHairConfig({
          ...clean.externalConfig,
          enabled: true,
          activeId: resolvedHairId,
          fileName: resolvedFileName,
        })
      : { ...DEFAULT_EXTERNAL_HAIR_CONFIG },
    motionMode: clean.motionMode,
    outlineOn: clean.outlineOn,
    showReference: clean.showReference,
    camera: clean.camera,
  };
  return JSON.stringify(payload, null, 2);
}

export function generateBundledHairManifestJson(
  snapshot: StudioSessionSnapshot,
  glbRecord: StoredGlbHairRecord | null
): string {
  const clean = sanitizeSessionSnapshot(snapshot);
  const hasGlb = Boolean(clean.externalConfig.enabled && glbRecord && glbRecord.buffer.byteLength > 0);
  const resolvedHairId =
    hasGlb && glbRecord
      ? glbRecord.id && glbRecord.id !== LEGACY_BUNDLED_HAIR_ID
        ? glbRecord.id
        : 'glb-lumi-permanent-hair'
      : null;
  const resolvedFileName =
    hasGlb && glbRecord ? glbRecord.fileName || 'permanent-hair.glb' : 'permanent-hair.glb';

  const manifest: BundledGlbHairManifest =
    hasGlb && glbRecord && resolvedHairId
      ? {
          defaultHairId: resolvedHairId,
          hairs: [
            {
              id: resolvedHairId,
              name: glbRecord.name,
              fileName: resolvedFileName,
              assetUrl: '/assets/hair/permanent-hair.glb',
              mimeType: glbRecord.mimeType || 'model/gltf-binary',
              thumbnail: glbRecord.thumbnail || '',
              config: sanitizeExternalHairConfig({
                ...clean.externalConfig,
                enabled: true,
                activeId: resolvedHairId,
                fileName: resolvedFileName,
              }),
            },
          ],
        }
      : {
          defaultHairId: null,
          hairs: [],
        };

  return JSON.stringify(manifest, null, 2);
}

export interface EpisodeBackupSummary {
  id: string;
  title: string;
  sourceStatus: string;
  resolution: string;
  fps: number;
  sceneCount: number;
  language: string;
  exportedAt: number;
}

export function buildPermanentCharacterSourceZip(
  snapshot: StudioSessionSnapshot,
  glbRecord: StoredGlbHairRecord | null,
  episodeSummary?: EpisodeBackupSummary
): Blob {
  const encoder = new TextEncoder();
  const clean = sanitizeSessionSnapshot(snapshot);
  const hasGlb = Boolean(clean.externalConfig.enabled && glbRecord && glbRecord.buffer.byteLength > 0);

  const configJson = generatePermanentCharacterConfigJson(clean, glbRecord);
  const manifestJson = generateBundledHairManifestJson(clean, glbRecord);
  const profileBundle = buildCharacterProfileBundle(
    clean,
    glbRecord,
    glbRecord ? `Lumi - ${glbRecord.name}` : 'Lumi Permanent Character'
  );
  const episodePayload: EpisodeBackupSummary = episodeSummary ?? {
    id: 'template-kosong',
    title: 'Template Kosong',
    sourceStatus:
      'Episode "Harta dari Mimpi" tidak ditemukan pada repositori sumber roblox-animation-master-v3-final.',
    resolution: '1080x1920',
    fps: 30,
    sceneCount: 0,
    language: 'id',
    exportedAt: Date.now(),
  };

  const readmeText = [
    'LUMI ANIMATION MASTER - PERMANENT CHARACTER & BACKUP PACKAGE',
    '============================================================',
    '',
    'Isi arsip ZIP:',
    '1. src/studio/permanentCharacterConfig.json (konfigurasi karakter Lumi)',
    '2. public/assets/hair/manifest.json (manifest rambut GLB permanen)',
    '3. public/assets/hair/lumi-character-profile.json (profil lengkap Lumi)',
    hasGlb
      ? '4. public/assets/hair/permanent-hair.glb (aset rambut GLB permanen)'
      : '4. (Tidak ada file GLB aktif - mode tanpa rambut)',
    '5. episode-data.json (data episode aktif: Template Kosong)',
  ].join('\n');

  const entries: ZipArchiveEntry[] = [
    {
      path: 'src/studio/permanentCharacterConfig.json',
      data: encoder.encode(configJson + '\n'),
    },
    {
      path: 'public/assets/hair/manifest.json',
      data: encoder.encode(manifestJson + '\n'),
    },
    {
      path: 'public/assets/hair/lumi-character-profile.json',
      data: encoder.encode(JSON.stringify(profileBundle, null, 2) + '\n'),
    },
    {
      path: 'episode-data.json',
      data: encoder.encode(JSON.stringify(episodePayload, null, 2) + '\n'),
    },
    {
      path: 'README-PERMANENT-CHARACTER.txt',
      data: encoder.encode(readmeText + '\n'),
    },
  ];

  if (hasGlb && glbRecord) {
    entries.push({
      path: 'public/assets/hair/permanent-hair.glb',
      data: new Uint8Array(glbRecord.buffer),
    });
  }

  const zipBytes = createZipBytes(entries);
  const copy = new Uint8Array(zipBytes.byteLength);
  copy.set(zipBytes);
  return new Blob([copy.buffer], { type: 'application/zip' });
}

export interface CommitPermanentSourceResult {
  ok: boolean;
  persistedToSource: boolean;
  schemaVersion?: number;
  error?: string;
}

export async function commitPermanentCharacterToSource(
  snapshot: StudioSessionSnapshot,
  glbRecord: StoredGlbHairRecord | null
): Promise<CommitPermanentSourceResult> {
  const clean = sanitizeSessionSnapshot(snapshot);
  const hasGlb = Boolean(
    clean.externalConfig.enabled && glbRecord && glbRecord.buffer.byteLength > 0
  );
  const configJson = generatePermanentCharacterConfigJson(clean, glbRecord);
  const manifestJson = generateBundledHairManifestJson(clean, glbRecord);
  const glbBase64 =
    hasGlb && glbRecord ? arrayBufferToBase64(glbRecord.buffer) : null;

  try {
    const res = await fetch('/api/permanent-character/commit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        configJson,
        manifestJson,
        glbBase64,
        hasGlb,
      }),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      return {
        ok: false,
        persistedToSource: false,
        error: errText || `HTTP ${res.status}`,
      };
    }
    const data = (await res.json()) as Partial<CommitPermanentSourceResult>;
    return {
      ok: Boolean(data.ok),
      persistedToSource: Boolean(data.persistedToSource),
      ...(typeof data.schemaVersion === 'number' ? { schemaVersion: data.schemaVersion } : {}),
    };
  } catch (err) {
    return {
      ok: false,
      persistedToSource: false,
      error: err instanceof Error ? err.message : 'Gagal menghubungi server.',
    };
  }
}

export async function parseZipEntries(bytes: Uint8Array): Promise<ZipArchiveEntry[]> {
  if (bytes.byteLength < 22) {
    throw new Error('File ZIP tidak valid atau terlalu kecil.');
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let eocdOffset = -1;
  const minOffset = Math.max(0, bytes.byteLength - 65557);
  for (let i = bytes.byteLength - 22; i >= minOffset; i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) {
    throw new Error('Header End-of-Central-Directory ZIP tidak ditemukan.');
  }

  const totalEntries = view.getUint16(eocdOffset + 10, true);
  const centralOffset = view.getUint32(eocdOffset + 16, true);
  const decoder = new TextDecoder();
  const out: ZipArchiveEntry[] = [];

  let ptr = centralOffset;
  for (let idx = 0; idx < totalEntries; idx++) {
    if (ptr + 46 > bytes.byteLength || view.getUint32(ptr, true) !== 0x02014b50) {
      throw new Error('Struktur Central Directory ZIP rusak.');
    }
    const method = view.getUint16(ptr + 10, true);
    const expectedCrc = view.getUint32(ptr + 16, true);
    const compSize = view.getUint32(ptr + 20, true);
    const nameLen = view.getUint16(ptr + 28, true);
    const extraLen = view.getUint16(ptr + 30, true);
    const commentLen = view.getUint16(ptr + 32, true);
    const localHeaderOffset = view.getUint32(ptr + 42, true);

    const entryPath = decoder.decode(bytes.subarray(ptr + 46, ptr + 46 + nameLen));
    ptr += 46 + nameLen + extraLen + commentLen;

    if (entryPath.endsWith('/')) continue;
    if (localHeaderOffset + 30 > bytes.byteLength || view.getUint32(localHeaderOffset, true) !== 0x04034b50) {
      throw new Error(`Header lokal ZIP untuk "${entryPath}" rusak.`);
    }
    const localNameLen = view.getUint16(localHeaderOffset + 26, true);
    const localExtraLen = view.getUint16(localHeaderOffset + 28, true);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    if (dataStart + compSize > bytes.byteLength) {
      throw new Error(`Ukuran data ZIP untuk "${entryPath}" terpotong.`);
    }

    const compressed = bytes.subarray(dataStart, dataStart + compSize);
    let data: Uint8Array;
    if (method === 0) {
      data = compressed.slice();
    } else if (method === 8) {
      if (typeof DecompressionStream === 'undefined') {
        throw new Error(`Browser tidak mendukung dekompresi DEFLATE untuk "${entryPath}".`);
      }
      const ds = new DecompressionStream('deflate-raw');
      const copy = new Uint8Array(compressed.byteLength);
      copy.set(compressed);
      const stream = new Blob([copy.buffer]).stream().pipeThrough(ds);
      const ab = await new Response(stream).arrayBuffer();
      data = new Uint8Array(ab);
    } else {
      throw new Error(`Metode kompresi ZIP (${method}) pada "${entryPath}" tidak didukung.`);
    }

    if (data.length > 0 && crc32(data) !== expectedCrc) {
      throw new Error(`Checksum CRC32 file "${entryPath}" tidak cocok (arsip rusak).`);
    }

    out.push({ path: entryPath, data });
  }
  return out;
}

export interface FullStudioBackupManifest {
  format: 'lumi-studio-full-backup';
  version: 2;
  exportedAt: number;
  characterCount: number;
  facePresetCount: number;
  outfitPresetCount: number;
  episodeCount: number;
  hairAssetCount: number;
  binaryAssetCount: number;
}

export interface FullStudioBackupInput {
  characters: StudioCharacterProfile[];
  faceLibrary: FaceLibraryPreset[];
  outfitLibrary: OutfitPreset[];
  episodes: StudioEpisode[];
  glbHairs: StoredGlbHairRecord[];
  binaryAssets: StoredStudioAssetRecord[];
  lumiSnapshot: StudioSessionSnapshot;
  lumiGlb: StoredGlbHairRecord | null;
}

export function buildFullStudioBackupZip(input: FullStudioBackupInput): Blob {
  const encoder = new TextEncoder();
  const entries: ZipArchiveEntry[] = [];

  const cleanCharacters = input.characters.map((c) => {
    const cloned = cloneCharacterProfileDeep(c);
    // Keep JSON metadata compact; binary buffers go into hairs/ and assets/
    const { glbRecord: _omitGlbBuf, ...rest } = cloned;
    return rest;
  });

  const hairIndex = input.glbHairs.map((h) => ({
    id: h.id,
    name: h.name,
    fileName: h.fileName,
    mimeType: h.mimeType,
    thumbnail: h.thumbnail,
    config: sanitizeExternalHairConfig(h.config),
    isBundled: Boolean(h.isBundled),
    ownerPresetId: h.ownerPresetId,
    createdAt: h.createdAt,
    updatedAt: h.updatedAt,
    zipPath: `hairs/${h.id}.bin`,
  }));

  const assetIndex = input.binaryAssets.map((a) => ({
    id: a.id,
    kind: a.kind,
    ownerCharacterId: a.ownerCharacterId,
    name: a.name,
    fileName: a.fileName,
    mimeType: a.mimeType,
    width: a.width,
    height: a.height,
    sha256Like: a.sha256Like,
    createdAt: a.createdAt,
    updatedAt: a.updatedAt,
    zipPath: `assets/${a.id}.bin`,
  }));

  const manifest: FullStudioBackupManifest = {
    format: 'lumi-studio-full-backup',
    version: 2,
    exportedAt: Date.now(),
    characterCount: cleanCharacters.length,
    facePresetCount: input.faceLibrary.length,
    outfitPresetCount: input.outfitLibrary.length,
    episodeCount: input.episodes.length,
    hairAssetCount: hairIndex.length,
    binaryAssetCount: assetIndex.length,
  };

  entries.push(
    { path: 'backup-manifest.json', data: encoder.encode(JSON.stringify(manifest, null, 2) + '\n') },
    { path: 'characters.json', data: encoder.encode(JSON.stringify(cleanCharacters, null, 2) + '\n') },
    { path: 'face-library.json', data: encoder.encode(JSON.stringify(input.faceLibrary, null, 2) + '\n') },
    { path: 'outfit-library.json', data: encoder.encode(JSON.stringify(input.outfitLibrary, null, 2) + '\n') },
    { path: 'episodes.json', data: encoder.encode(JSON.stringify(input.episodes, null, 2) + '\n') },
    { path: 'hairs-index.json', data: encoder.encode(JSON.stringify(hairIndex, null, 2) + '\n') },
    { path: 'assets-index.json', data: encoder.encode(JSON.stringify(assetIndex, null, 2) + '\n') }
  );

  for (const h of input.glbHairs) {
    if (h.buffer.byteLength > 0) {
      entries.push({ path: `hairs/${h.id}.bin`, data: new Uint8Array(h.buffer) });
    }
  }
  for (const a of input.binaryAssets) {
    if (a.buffer.byteLength > 0) {
      entries.push({ path: `assets/${a.id}.bin`, data: new Uint8Array(a.buffer) });
    }
  }

  // Also embed GitHub source-compatible Lumi files
  const cleanLumi = sanitizeSessionSnapshot(input.lumiSnapshot);
  const lumiConfigJson = generatePermanentCharacterConfigJson(cleanLumi, input.lumiGlb);
  const lumiManifestJson = generateBundledHairManifestJson(cleanLumi, input.lumiGlb);
  const lumiBundle = buildCharacterProfileBundle(cleanLumi, input.lumiGlb, STANDARD_MAIN_PRESET_NAME, {
    characterId: STANDARD_MAIN_PRESET_ID,
    outfitConfig: LUMI_DEFAULT_OUTFIT_CONFIG,
  });

  entries.push(
    { path: 'src/studio/permanentCharacterConfig.json', data: encoder.encode(lumiConfigJson + '\n') },
    { path: 'public/assets/hair/manifest.json', data: encoder.encode(lumiManifestJson + '\n') },
    { path: 'public/assets/hair/lumi-character-profile.json', data: encoder.encode(JSON.stringify(lumiBundle, null, 2) + '\n') }
  );
  if (input.lumiGlb && input.lumiGlb.buffer.byteLength > 0) {
    entries.push({ path: 'public/assets/hair/permanent-hair.glb', data: new Uint8Array(input.lumiGlb.buffer) });
  }

  const zipBytes = createZipBytes(entries);
  const copy = new Uint8Array(zipBytes.byteLength);
  copy.set(zipBytes);
  return new Blob([copy.buffer], { type: 'application/zip' });
}

export interface ParsedFullBackupResult {
  characters: StudioCharacterProfile[];
  faceLibrary: FaceLibraryPreset[];
  outfitLibrary: OutfitPreset[];
  episodes: StudioEpisode[];
  glbHairs: StoredGlbHairRecord[];
  binaryAssets: StoredStudioAssetRecord[];
  missingAssets: string[];
  conflictsResolved: string[];
}

export async function parseAndValidateFullBackupZip(
  buffer: ArrayBuffer,
  existingCharacterIds: string[],
  existingGlbIds: string[]
): Promise<ParsedFullBackupResult> {
  if (buffer.byteLength === 0) {
    throw new Error('File ZIP backup kosong.');
  }
  const entries = await parseZipEntries(new Uint8Array(buffer));
  const entryMap = new Map<string, Uint8Array>();
  for (const e of entries) {
    entryMap.set(e.path, e.data);
  }

  const decoder = new TextDecoder();
  const missingAssets: string[] = [];
  const conflictsResolved: string[] = [];

  // Full V4.1 backup format
  const manifestBytes = entryMap.get('backup-manifest.json');
  if (manifestBytes) {
    let manifest: Partial<FullStudioBackupManifest>;
    try {
      manifest = JSON.parse(decoder.decode(manifestBytes)) as Partial<FullStudioBackupManifest>;
    } catch {
      throw new Error('File backup-manifest.json pada arsip ZIP tidak valid.');
    }
    if (manifest.format !== 'lumi-studio-full-backup') {
      throw new Error('Format manifest arsip ZIP bukan Lumi Studio Backup.');
    }

    const parseJsonList = <T,>(path: string): T[] => {
      const data = entryMap.get(path);
      if (!data) return [];
      const parsed = JSON.parse(decoder.decode(data));
      return Array.isArray(parsed) ? (parsed as T[]) : [];
    };

    const rawChars = parseJsonList<Partial<StudioCharacterProfile>>('characters.json');
    const rawFaces = parseJsonList<FaceLibraryPreset>('face-library.json');
    const rawOutfits = parseJsonList<OutfitPreset>('outfit-library.json');
    const rawEpisodes = parseJsonList<unknown>('episodes.json');
    const hairIndex = parseJsonList<StoredGlbHairRecord & { zipPath?: string }>('hairs-index.json');
    const assetIndex = parseJsonList<StoredStudioAssetRecord & { zipPath?: string }>('assets-index.json');

    const glbIdMap = new Map<string, string>();
    const usedGlbIds = new Set<string>(existingGlbIds);
    const glbHairs: StoredGlbHairRecord[] = [];

    for (const h of hairIndex) {
      if (!h || typeof h.id !== 'string') continue;
      if (h.isBundled || h.id === LEGACY_BUNDLED_HAIR_ID) {
        // Never overwrite Lumi's bundled project hair
        glbIdMap.set(h.id, h.id);
        continue;
      }
      const bin = entryMap.get(h.zipPath || `hairs/${h.id}.bin`);
      if (!bin || bin.byteLength === 0) {
        missingAssets.push(`Rambut GLB: ${h.fileName || h.id}`);
        continue;
      }
      let nextId = h.id;
      if (usedGlbIds.has(nextId)) {
        nextId = `glb-restore-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        conflictsResolved.push(`ID rambut "${h.id}" diubah menjadi "${nextId}"`);
      }
      usedGlbIds.add(nextId);
      glbIdMap.set(h.id, nextId);
      const ab = new Uint8Array(bin.byteLength);
      ab.set(bin);
      glbHairs.push({
        id: nextId,
        name: h.name || cleanGlbDisplayName(h.fileName || 'hair.glb'),
        fileName: h.fileName || 'hair.glb',
        mimeType: h.mimeType || 'model/gltf-binary',
        buffer: ab.buffer,
        config: sanitizeExternalHairConfig({
          ...h.config,
          activeId: nextId,
          fileName: h.fileName || 'hair.glb',
        }),
        thumbnail: typeof h.thumbnail === 'string' ? h.thumbnail : '',
        isBundled: false,
        ownerPresetId: h.ownerPresetId,
        createdAt: h.createdAt || Date.now(),
        updatedAt: Date.now(),
      });
    }

    const binaryAssets: StoredStudioAssetRecord[] = [];
    const availableAssetIds = new Set<string>();
    for (const a of assetIndex) {
      if (!a || typeof a.id !== 'string') continue;
      const bin = entryMap.get(a.zipPath || `assets/${a.id}.bin`);
      if (!bin || bin.byteLength === 0) {
        missingAssets.push(`Aset ${a.kind}: ${a.fileName || a.id}`);
        continue;
      }
      const ab = new Uint8Array(bin.byteLength);
      ab.set(bin);
      binaryAssets.push({
        id: a.id,
        kind: a.kind === 'outfit_png' || a.kind === 'outfit_glb' ? a.kind : 'face_png',
        ownerCharacterId: a.ownerCharacterId || '',
        name: a.name || a.fileName || a.id,
        fileName: a.fileName || `${a.id}.bin`,
        mimeType: a.mimeType || 'application/octet-stream',
        buffer: ab.buffer,
        width: a.width,
        height: a.height,
        sha256Like: a.sha256Like,
        createdAt: a.createdAt || Date.now(),
        updatedAt: Date.now(),
      });
      availableAssetIds.add(a.id);
    }

    const usedCharIds = new Set<string>(existingCharacterIds);
    const charIdMap = new Map<string, string>();
    const characters: StudioCharacterProfile[] = [];

    for (const rawC of rawChars) {
      if (!rawC || typeof rawC.id !== 'string') continue;
      if (rawC.id === STANDARD_MAIN_PRESET_ID || rawC.locked) {
        // Protect locked Lumi permanent profile from overwrite
        charIdMap.set(rawC.id, STANDARD_MAIN_PRESET_ID);
        conflictsResolved.push('Lumi terkunci dilindungi dan tidak ditimpa dari ZIP.');
        continue;
      }

      let safeCharId = rawC.id;
      if (usedCharIds.has(safeCharId)) {
        safeCharId = `char-restore-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        conflictsResolved.push(`Karakter "${rawC.name ?? rawC.id}" diberi ID baru "${safeCharId}"`);
      }
      usedCharIds.add(safeCharId);
      charIdMap.set(rawC.id, safeCharId);

      const remappedHairId =
        rawC.hairAssetId && glbIdMap.has(rawC.hairAssetId)
          ? glbIdMap.get(rawC.hairAssetId)!
          : rawC.hairAssetId ?? null;
      const extCfg = sanitizeExternalHairConfig({
        ...rawC.externalConfig,
        ...(remappedHairId ? { activeId: remappedHairId } : {}),
      });

      const outfitCfg = sanitizeOutfitConfig(rawC.outfitConfig, NEUTRAL_STARTER_OUTFIT_CONFIG);
      if (outfitCfg.customTexture?.assetId && !availableAssetIds.has(outfitCfg.customTexture.assetId)) {
        missingAssets.push(`Tekstur pakaian ${rawC.name ?? safeCharId}: ${outfitCfg.customTexture.fileName}`);
      }
      if (outfitCfg.customGlb?.assetId && !availableAssetIds.has(outfitCfg.customGlb.assetId)) {
        missingAssets.push(`Model GLB pakaian ${rawC.name ?? safeCharId}: ${outfitCfg.customGlb.fileName}`);
      }

      const eyeCfg = sanitizeEyeCustomConfig(rawC.eyeConfig);
      if (eyeCfg.customFacePng?.assetId && !availableAssetIds.has(eyeCfg.customFacePng.assetId)) {
        missingAssets.push(`PNG wajah ${rawC.name ?? safeCharId}: ${eyeCfg.customFacePng.fileName}`);
      }

      const skin = sanitizeHexColor(rawC.bodyConfig?.skinColor, '#e8b996');
      const cloned = cloneCharacterProfileDeep(
        {
          id: safeCharId,
          name: typeof rawC.name === 'string' && rawC.name.trim() ? rawC.name.trim() : 'Karakter Pulihan',
          locked: false,
          demographics: rawC.demographics ?? { gender: 'neutral', ageGroup: 'adult', bodyArchetype: 'standard' },
          bodyConfig: sanitizeBodyConfig(rawC.bodyConfig, skin),
          head: rawC.head ?? {
            shape: 'rounded_top_boxy',
            width: 0.78,
            height: 0.68,
            depth: 0.72,
            topCurve: 0.45,
            cornerRadius: 0.08,
          },
          faceStyle: rawC.faceStyle ?? 'original_lumi',
          eyeConfig: eyeCfg,
          gaze: rawC.gaze ?? { x: 0, y: 0 },
          autoBlink: typeof rawC.autoBlink === 'boolean' ? rawC.autoBlink : true,
          expression: rawC.expression ?? 'netral',
          accessories: rawC.accessories ?? {
            clips: false,
            bows: false,
            flowers: false,
            headband: false,
            bonnet: false,
            hat: false,
            headphones: false,
          },
          outfitConfig: outfitCfg,
          activeOutfitId: rawC.activeOutfitId ?? null,
          savedOutfits: Array.isArray(rawC.savedOutfits) ? rawC.savedOutfits : [],
          hairAssetId: extCfg.enabled ? remappedHairId : null,
          externalConfig: extCfg,
          motionMode: rawC.motionMode ?? 'idle',
          camera: rawC.camera ?? {
            pos: [0, 1.64, 5.85],
            target: [0, 1.56, 0],
            activeView: 'depan',
          },
          updatedAt: Date.now(),
        },
        { unlock: true }
      );
      characters.push(cloned);
    }

    const episodes: StudioEpisode[] = [];
    for (const rawEp of rawEpisodes) {
      const ep = sanitizeEpisodeRecord(rawEp);
      if (!ep) continue;
      episodes.push({
        ...ep,
        cast: ep.cast.map((cid) => charIdMap.get(cid) ?? cid),
        scenes: ep.scenes.map((sc) => ({
          ...sc,
          actors: sc.actors.map((act) => ({
            ...act,
            characterId: charIdMap.get(act.characterId) ?? act.characterId,
          })),
        })),
      });
    }

    const faceLibrary = rawFaces.filter((f) => f && typeof f.id === 'string' && !f.isBuiltIn);
    const outfitLibrary = rawOutfits.filter((o) => o && typeof o.outfitId === 'string' && !o.isBuiltIn);

    return {
      characters,
      faceLibrary,
      outfitLibrary,
      episodes,
      glbHairs,
      binaryAssets,
      missingAssets,
      conflictsResolved,
    };
  }

  // Fallback support: legacy V3 permanent ZIP containing lumi-character-profile.json
  const legacyProfileBytes = entryMap.get('public/assets/hair/lumi-character-profile.json');
  if (legacyProfileBytes) {
    const imported = await parseAndValidateCharacterProfileBundle(decoder.decode(legacyProfileBytes));
    const newCharId = `char-zip-${Date.now()}`;
    const clonedChar: StudioCharacterProfile = {
      id: newCharId,
      name: `${imported.profileName} (Pulihan ZIP)`,
      locked: false,
      demographics: imported.demographics ?? { gender: 'neutral', ageGroup: 'adult', bodyArchetype: 'standard' },
      bodyConfig: imported.bodyConfig ?? sanitizeBodyConfig(undefined, imported.snapshot.skinColor),
      head: imported.snapshot.head,
      faceStyle: imported.snapshot.faceStyle,
      eyeConfig: imported.snapshot.eyeConfig,
      gaze: imported.snapshot.gaze,
      autoBlink: imported.snapshot.autoBlink,
      expression: imported.snapshot.expression,
      accessories: imported.snapshot.accessories,
      outfitConfig: imported.outfitConfig ?? NEUTRAL_STARTER_OUTFIT_CONFIG,
      activeOutfitId: null,
      savedOutfits: imported.savedOutfits ?? [],
      hairAssetId: imported.glbRecord?.id ?? null,
      externalConfig: imported.snapshot.externalConfig,
      glbRecord: imported.glbRecord,
      motionMode: imported.snapshot.motionMode,
      camera: imported.snapshot.camera,
      updatedAt: Date.now(),
    };
    conflictsResolved.push(
      'Arsip ZIP versi V3 dimuat sebagai karakter baru independen tanpa menimpa Lumi permanen.'
    );
    return {
      characters: [clonedChar],
      faceLibrary: [],
      outfitLibrary: [],
      episodes: [],
      glbHairs: imported.glbRecord ? [imported.glbRecord] : [],
      binaryAssets: imported.binaryAssets,
      missingAssets: [],
      conflictsResolved,
    };
  }

  throw new Error('Arsip ZIP tidak memiliki backup-manifest.json atau profil Lumi yang valid.');
}

function sanitizeHexColor(raw: unknown, fallback: string): string {
  return typeof raw === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw.trim()) ? raw.trim() : fallback;
}


