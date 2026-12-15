import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Film,
  FolderOpen,
  Image as ImageIcon,
  Loader2,
  Maximize2,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Save,
  SkipBack,
  SkipForward,
  Trash2,
  UserPlus,
  Users,
  Video,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  LumiViewport,
  type LumiViewportHandle,
  type PresetViewOptions,
  type ViewportActorSpec,
} from './studio/LumiViewport';
import type { MotionTestMode } from './studio/engine';
import {
  type HeadConfig,
  type HeadShapeId,
  HEAD_SHAPE_PRESETS,
  sanitizeHeadConfig,
} from './studio/headEngine';
import {
  type AccessoryConfig,
  EMPTY_ACCESSORY_CONFIG,
  sanitizeAccessoryConfig,
} from './studio/accessoriesEngine';
import {
  type ExternalHairConfig,
  type LoadedExternalHairAsset,
  DEFAULT_EXTERNAL_HAIR_CONFIG,
  createAutoFittedExternalConfig,
  loadExternalHairFromBuffer,
  sanitizeExternalHairConfig,
  validateExternalHairFit,
} from './studio/gltfHairLoader';
import {
  type StoredGlbHairRecord,
  cleanGlbDisplayName,
  deleteStoredGlbHair,
  flushStoredGlbHairSync,
  listStoredGlbHairs,
  saveStoredGlbHair,
} from './studio/externalHairStorage';
import {
  type StoredStudioAssetRecord,
  computeShortContentHash,
  deleteStudioAsset,
  listStudioAssets,
  loadCharacterLibraryData,
  loadEpisodeLibraryData,
  loadFaceLibraryData,
  loadOutfitLibraryData,
  saveCharacterLibraryData,
  saveEpisodeLibraryData,
  saveFaceLibraryData,
  saveOutfitLibraryData,
  saveStudioAsset,
} from './studio/assetStorage';
import {
  getExternalHairThumbnail,
  getFaceThumbnail,
  getOutfitThumbnail,
} from './studio/thumbnailRenderer';
import {
  BUNDLED_PERMANENT_CHARACTER,
  LEGACY_BUNDLED_HAIR_ID,
  STANDARD_MAIN_PRESET_ID,
  STANDARD_MAIN_PRESET_NAME,
  STANDARD_PRESET_SCHEMA_VERSION,
  loadAndValidatePermanentAssets,
  loadBundledGlbHairRecords,
} from './studio/permanentCharacter';
import {
  type ParsedCharacterProfileBundle,
  buildCharacterProfileBundle,
  buildFullStudioBackupZip,
  commitPermanentCharacterToSource,
  parseAndValidateCharacterProfileBundle,
  parseAndValidateFullBackupZip,
  triggerFileDownload,
} from './studio/characterProfileBundle';
import {
  type StudioSessionSnapshot,
  type StudioViewKey,
  DEFAULT_CAMERA_SESSION,
  createDefaultStudioSession,
  flushStudioSessionToIdbSync,
  loadCustomPresetsFromIdb,
  loadLastStudioSession,
  saveCustomPresetsToIdb,
  saveStandardMainPresetToStorage,
  saveStudioSessionToIdb,
  saveStudioSessionToLocalSync,
} from './studio/sessionStorage';
import {
  type BuiltInFacePreset,
  type ExpressionKey,
  type EyeCustomConfig,
  type FaceStyleId,
  DEFAULT_EYE_CUSTOM_CONFIG,
  DEFAULT_FACE_STYLE,
  EXPRESSION_PRESETS,
  decodeAndRegisterFacePng,
  sanitizeEyeCustomConfig,
  sanitizeFaceStyle,
} from './studio/faceEngine';
import {
  type LoadedCustomOutfitGlb,
  decodeAndRegisterClothingPng,
  validateAndLoadOutfitGlb,
} from './studio/clothingEngine';
import {
  type BodyConfig,
  type EpisodeSceneShot,
  type FaceLibraryPreset,
  type OutfitCategory,
  type OutfitConfig,
  type OutfitPreset,
  type SceneActorInstance,
  type StudioCharacterProfile,
  type StudioEpisode,
  BUILT_IN_OUTFIT_PRESETS,
  DEFAULT_BODY_CONFIG,
  LUMI_DEFAULT_OUTFIT_CONFIG,
  NEUTRAL_STARTER_OUTFIT_CONFIG,
  cloneCharacterProfileDeep,
  createEmptyEpisode,
  createIndependentCharacterFromTemplate,
  sanitizeBodyConfig,
  sanitizeOutfitConfig,
} from './studio/characterTypes';
import {
  HairCustomizerPanel,
  type CharacterPreset,
  type CustomizerTab,
  type ImportedGlbHairItem,
} from './components/HairCustomizerPanel';

const PRESETS_STORAGE_KEY = 'lumi_character_presets_v3';
const LEGACY_PRESETS_STORAGE_KEY = 'lumi_character_presets_v2';
const ACTIVE_CHARACTER_LOCAL_KEY = 'lumi_v41_active_char_id_v1';

type StudioMainTab = 'preview' | 'storyboard' | 'karakter' | 'sampul' | 'ekspor';
type SocialPlatform = 'TikTok' | 'Facebook Reels' | 'Instagram Reels' | 'YouTube Shorts';
type ViewKey = StudioViewKey;
type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

const STUDIO_NAV_ITEMS: Array<{ key: StudioMainTab; label: string; subtitle: string }> = [
  { key: 'preview', label: 'Preview', subtitle: 'Video 9:16, Episode & Multi-Cast' },
  { key: 'storyboard', label: 'Storyboard', subtitle: 'Episode, Adegan & Blocking Multi-Cast' },
  { key: 'karakter', label: 'Karakter', subtitle: 'Multi-Karakter, Wajah, Pakaian & Rambut GLB' },
  { key: 'sampul', label: 'Sampul', subtitle: 'Sampul 9:16 & Template Caption' },
  { key: 'ekspor', label: 'Ekspor', subtitle: 'Video WebM, ZIP Backup & Profil JSON' },
];

const CAMERA_VIEWS: Array<{
  key: ViewKey;
  label: string;
  azimuth: number;
  options?: PresetViewOptions;
}> = [
  { key: 'depan', label: 'Depan', azimuth: 0 },
  { key: 'samping_kiri', label: 'Samping Kiri', azimuth: Math.PI * 0.5 },
  { key: 'belakang', label: 'Belakang', azimuth: Math.PI },
  { key: 'samping_kanan', label: 'Samping Kanan', azimuth: -Math.PI * 0.5 },
  {
    key: 'closeup_wajah',
    label: 'Wajah & Rambut',
    azimuth: 0.06,
    options: { polarRad: Math.PI * 0.475, distance: 1.95, target: [0, 2.66, 0.05] },
  },
  {
    key: 'closeup_outfit',
    label: 'Detail Outfit',
    azimuth: 0.22,
    options: { polarRad: Math.PI * 0.475, distance: 2.65, target: [0, 1.28, 0.06] },
  },
];

const MOTION_MODES: Array<{ key: MotionTestMode; label: string }> = [
  { key: 'idle', label: 'Diam (Idle)' },
  { key: 'turn_head', label: 'Menoleh' },
  { key: 'nod', label: 'Menunduk' },
  { key: 'walk', label: 'Berjalan' },
  { key: 'run', label: 'Berlari' },
  { key: 'jump', label: 'Melompat' },
  { key: 'sit', label: 'Duduk' },
  { key: 'sleep', label: 'Tidur' },
  { key: 'wake', label: 'Bangun' },
];

const SOCIAL_PLATFORMS: SocialPlatform[] = [
  'TikTok',
  'Facebook Reels',
  'Instagram Reels',
  'YouTube Shorts',
];

const DEFAULT_STANDARD_PRESET: CharacterPreset = {
  id: STANDARD_MAIN_PRESET_ID,
  name: STANDARD_MAIN_PRESET_NAME,
  locked: true,
  schemaVersion: STANDARD_PRESET_SCHEMA_VERSION,
  updatedAt: 0,
  head: { ...BUNDLED_PERMANENT_CHARACTER.head },
  accessories: { ...BUNDLED_PERMANENT_CHARACTER.accessories },
  faceStyle: BUNDLED_PERMANENT_CHARACTER.faceStyle,
  eyeConfig: { ...BUNDLED_PERMANENT_CHARACTER.eyeConfig },
  gaze: { ...BUNDLED_PERMANENT_CHARACTER.gaze },
  autoBlink: BUNDLED_PERMANENT_CHARACTER.autoBlink,
  expression: BUNDLED_PERMANENT_CHARACTER.expression,
  skinColor: BUNDLED_PERMANENT_CHARACTER.skinColor,
  outfitStyle: BUNDLED_PERMANENT_CHARACTER.outfitStyle,
  bodyScale: { ...BUNDLED_PERMANENT_CHARACTER.bodyScale },
  externalConfig: { ...BUNDLED_PERMANENT_CHARACTER.externalConfig },
  glbRecord: null,
  motionMode: BUNDLED_PERMANENT_CHARACTER.motionMode,
  outlineOn: BUNDLED_PERMANENT_CHARACTER.outlineOn,
  showReference: BUNDLED_PERMANENT_CHARACTER.showReference,
  camera: {
    pos: [...DEFAULT_CAMERA_SESSION.pos],
    target: [...DEFAULT_CAMERA_SESSION.target],
    activeView: DEFAULT_CAMERA_SESSION.activeView,
  },
};

function buildAuthoritativeLumiCharacter(
  snap: StudioSessionSnapshot,
  defaultGlb: StoredGlbHairRecord | null
): StudioCharacterProfile {
  return {
    id: STANDARD_MAIN_PRESET_ID,
    name: STANDARD_MAIN_PRESET_NAME,
    locked: true,
    demographics: {
      gender: 'female',
      ageGroup: 'teen',
      bodyArchetype: 'standard',
    },
    bodyConfig: sanitizeBodyConfig(
      {
        ...DEFAULT_BODY_CONFIG,
        bodyScale: { ...snap.bodyScale },
        skinColor: snap.skinColor,
      },
      snap.skinColor
    ),
    head: sanitizeHeadConfig({ ...snap.head }),
    faceStyle: sanitizeFaceStyle(snap.faceStyle),
    eyeConfig: sanitizeEyeCustomConfig({ ...snap.eyeConfig }),
    gaze: { ...snap.gaze },
    autoBlink: snap.autoBlink,
    expression: snap.expression,
    accessories: sanitizeAccessoryConfig({ ...snap.accessories }),
    outfitConfig: sanitizeOutfitConfig(LUMI_DEFAULT_OUTFIT_CONFIG, LUMI_DEFAULT_OUTFIT_CONFIG),
    activeOutfitId: LUMI_DEFAULT_OUTFIT_CONFIG.presetId,
    savedOutfits: [],
    hairAssetId: defaultGlb?.id ?? snap.externalConfig.activeId ?? null,
    externalConfig: sanitizeExternalHairConfig({
      ...snap.externalConfig,
      ...(defaultGlb
        ? {
            enabled: true,
            activeId: defaultGlb.id,
            fileName: defaultGlb.fileName,
          }
        : {}),
    }),
    glbRecord: defaultGlb,
    motionMode: snap.motionMode,
    camera: {
      pos: [...snap.camera.pos],
      target: [...snap.camera.target],
      activeView: snap.camera.activeView,
    },
    updatedAt: snap.updatedAt || 1,
  };
}

function buildPresetFromSnapshot(
  id: string,
  name: string,
  locked: boolean,
  snap: StudioSessionSnapshot,
  glbSource: StoredGlbHairRecord | null
): CharacterPreset {
  const hasGlb = Boolean(snap.externalConfig.enabled && snap.externalConfig.activeId);
  const clonedGlb: StoredGlbHairRecord | null =
    hasGlb && glbSource && glbSource.buffer.byteLength > 0
      ? {
          ...glbSource,
          buffer: glbSource.buffer.slice(0),
          config: sanitizeExternalHairConfig({
            ...snap.externalConfig,
            enabled: true,
            activeId: glbSource.id,
            fileName: glbSource.fileName,
          }),
        }
      : null;

  return {
    id,
    name,
    ...(locked ? { locked: true } : {}),
    schemaVersion: STANDARD_PRESET_SCHEMA_VERSION,
    updatedAt: Date.now(),
    head: sanitizeHeadConfig({ ...snap.head }),
    accessories: sanitizeAccessoryConfig({ ...snap.accessories }),
    faceStyle: sanitizeFaceStyle(snap.faceStyle),
    eyeConfig: sanitizeEyeCustomConfig({ ...snap.eyeConfig }),
    gaze: { ...snap.gaze },
    autoBlink: snap.autoBlink,
    expression: snap.expression,
    skinColor: snap.skinColor,
    outfitStyle: snap.outfitStyle,
    bodyScale: { ...snap.bodyScale },
    externalConfig: clonedGlb
      ? sanitizeExternalHairConfig({
          ...snap.externalConfig,
          enabled: true,
          activeId: clonedGlb.id,
          fileName: clonedGlb.fileName,
        })
      : { ...DEFAULT_EXTERNAL_HAIR_CONFIG },
    glbRecord: clonedGlb,
    motionMode: snap.motionMode,
    outlineOn: snap.outlineOn,
    showReference: snap.showReference,
    camera: {
      pos: [...snap.camera.pos],
      target: [...snap.camera.target],
      activeView: snap.camera.activeView,
    },
  };
}

function clonePresetData(p: CharacterPreset): {
  head: HeadConfig;
  accessories: AccessoryConfig;
  faceStyle: FaceStyleId;
  eyeConfig: EyeCustomConfig;
  gaze: { x: number; y: number };
  autoBlink: boolean;
  expression: ExpressionKey;
  skinColor: string;
  outfitStyle: string;
  bodyScale: { x: number; y: number; z: number };
  externalConfig?: ExternalHairConfig;
  glbRecord: StoredGlbHairRecord | null;
  motionMode: MotionTestMode;
  outlineOn: boolean;
  showReference: boolean;
  camera: {
    pos: [number, number, number];
    target: [number, number, number];
    activeView: ViewKey | null;
  };
} {
  return {
    head: sanitizeHeadConfig({ ...p.head }),
    accessories: sanitizeAccessoryConfig({ ...p.accessories }),
    faceStyle: sanitizeFaceStyle(p.faceStyle),
    eyeConfig: sanitizeEyeCustomConfig(p.eyeConfig),
    gaze: p.gaze ? { ...p.gaze } : { x: 0, y: 0 },
    autoBlink: typeof p.autoBlink === 'boolean' ? p.autoBlink : true,
    expression: p.expression ?? 'netral',
    skinColor: p.skinColor ?? '#f4cab1',
    outfitStyle: p.outfitStyle ?? 'lumi_pastel_default',
    bodyScale: p.bodyScale ? { ...p.bodyScale } : { x: 1, y: 1, z: 1 },
    ...(p.externalConfig
      ? { externalConfig: sanitizeExternalHairConfig({ ...p.externalConfig }) }
      : {}),
    glbRecord: p.glbRecord
      ? {
          ...p.glbRecord,
          buffer: p.glbRecord.buffer.slice(0),
          config: sanitizeExternalHairConfig({ ...p.glbRecord.config }),
        }
      : null,
    motionMode: p.motionMode ?? 'idle',
    outlineOn: Boolean(p.outlineOn),
    showReference: Boolean(p.showReference),
    camera: p.camera
      ? {
          pos: [...p.camera.pos],
          target: [...p.camera.target],
          activeView: p.camera.activeView,
        }
      : {
          pos: [...DEFAULT_CAMERA_SESSION.pos],
          target: [...DEFAULT_CAMERA_SESSION.target],
          activeView: DEFAULT_CAMERA_SESSION.activeView,
        },
  };
}

function computeCameraHudMetrics(
  pos: [number, number, number],
  target: [number, number, number]
): { azimuthDeg: number; distance: number } {
  const dx = pos[0] - target[0];
  const dy = pos[1] - target[1];
  const dz = pos[2] - target[2];
  const distance = Number(Math.hypot(dx, dy, dz).toFixed(2));
  let az = (Math.atan2(dx, dz) * 180) / Math.PI;
  if (az < 0) az += 360;
  return { azimuthDeg: Math.round(az), distance };
}

function loadLocalCustomPresets(): CharacterPreset[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    window.localStorage.removeItem(LEGACY_PRESETS_STORAGE_KEY);
    const raw = window.localStorage.getItem(PRESETS_STORAGE_KEY);
    const custom: CharacterPreset[] = [];
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (item && typeof item.id === 'string' && !item.locked) {
            custom.push({
              id: item.id,
              name: String(item.name || 'Preset Karakter'),
              head: sanitizeHeadConfig(item.head),
              accessories: sanitizeAccessoryConfig(item.accessories),
              faceStyle: sanitizeFaceStyle(item.faceStyle),
              eyeConfig: sanitizeEyeCustomConfig(item.eyeConfig),
              ...(item.gaze ? { gaze: item.gaze } : {}),
              ...(typeof item.autoBlink === 'boolean' ? { autoBlink: item.autoBlink } : {}),
              ...(item.expression ? { expression: item.expression } : {}),
              ...(item.skinColor ? { skinColor: item.skinColor } : {}),
              ...(item.outfitStyle ? { outfitStyle: item.outfitStyle } : {}),
              ...(item.bodyScale ? { bodyScale: item.bodyScale } : {}),
              ...(item.externalConfig
                ? { externalConfig: sanitizeExternalHairConfig(item.externalConfig) }
                : {}),
              ...(item.motionMode ? { motionMode: item.motionMode } : {}),
              ...(typeof item.outlineOn === 'boolean' ? { outlineOn: item.outlineOn } : {}),
              ...(typeof item.showReference === 'boolean'
                ? { showReference: item.showReference }
                : {}),
              ...(item.camera ? { camera: item.camera } : {}),
            });
          }
        }
      }
    }
    return custom;
  } catch {
    return [];
  }
}

function loadSavedPresets(): CharacterPreset[] {
  return [DEFAULT_STANDARD_PRESET, ...loadLocalCustomPresets()];
}

function persistCustomPresetsLocal(allPresets: CharacterPreset[]) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const customOnly = allPresets
      .filter((p) => !p.locked)
      .map(({ glbRecord: _omitBinary, ...rest }) => rest);
    window.localStorage.setItem(PRESETS_STORAGE_KEY, JSON.stringify(customOnly));
  } catch {
    // ignore storage quota errors; IndexedDB remains secondary cache
  }
}

function VerticalAccordion({
  title,
  badge,
  defaultOpen = false,
  children,
}: {
  title: string;
  badge?: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className="w-full rounded-xl bg-[#17171D] border border-white/10 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="w-full flex items-center justify-between gap-2 px-4 py-3 text-left text-sm font-semibold text-white hover:bg-white/[0.03] transition-colors cursor-pointer"
      >
        <div className="min-w-0 flex-1 flex flex-col gap-0.5">
          <span className="truncate">{title}</span>
          {badge && (
            <span className="text-[11px] font-medium text-[#F6C453]/90">{badge}</span>
          )}
        </div>
        {open ? (
          <ChevronUp className="w-4 h-4 text-zinc-400 shrink-0" />
        ) : (
          <ChevronDown className="w-4 h-4 text-zinc-400 shrink-0" />
        )}
      </button>
      {open && (
        <div className="px-4 pb-4 pt-2 border-t border-white/10 flex flex-col gap-3">
          {children}
        </div>
      )}
    </section>
  );
}

export default function App() {
  const viewportRef = useRef<LumiViewportHandle | null>(null);
  const previewStageRef = useRef<HTMLDivElement | null>(null);
  const jsonImportInputRef = useRef<HTMLInputElement | null>(null);
  const zipRestoreInputRef = useRef<HTMLInputElement | null>(null);

  const [mainTab, setMainTab] = useState<StudioMainTab>('preview');
  const [sessionRestored, setSessionRestored] = useState(false);
  const [permanentLoading, setPermanentLoading] = useState(true);
  const [permanentError, setPermanentError] = useState<string | null>(null);
  const [permanentStatusText, setPermanentStatusText] = useState<string>(
    'Memvalidasi aset fisik...'
  );
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');

  // V4.1 Multi-Character Library & Libraries
  const initialLumiChar = useMemo(
    () => buildAuthoritativeLumiCharacter(createDefaultStudioSession(), null),
    []
  );
  const [characters, setCharacters] = useState<StudioCharacterProfile[]>([initialLumiChar]);
  const [activeCharacterId, setActiveCharacterId] = useState<string>(STANDARD_MAIN_PRESET_ID);
  const [characterDraftDirty, setCharacterDraftDirty] = useState(false);
  const [faceLibrary, setFaceLibrary] = useState<FaceLibraryPreset[]>([]);
  const [outfitLibrary, setOutfitLibrary] = useState<OutfitPreset[]>([]);
  const [episodes, setEpisodes] = useState<StudioEpisode[]>([createEmptyEpisode()]);
  const [selectedEpisodeId, setSelectedEpisodeId] = useState<string>('template-kosong');
  const [activeSceneIndex, setActiveSceneIndex] = useState<number>(0);
  const [episodePlaying, setEpisodePlaying] = useState(false);
  const [videoRecording, setVideoRecording] = useState(false);
  const [videoExportError, setVideoExportError] = useState<string | null>(null);
  const [lastVideoSizeKb, setLastVideoSizeKb] = useState<number | null>(null);
  const [outfitAssetError, setOutfitAssetError] = useState<string | null>(null);
  const [facePngError, setFacePngError] = useState<string | null>(null);
  const [pendingJsonImport, setPendingJsonImport] = useState<{
    fileName: string;
    parsed: ParsedCharacterProfileBundle;
  } | null>(null);

  // Active live rig state
  const [head, setHead] = useState<HeadConfig>(() => ({ ...BUNDLED_PERMANENT_CHARACTER.head }));
  const [accessories, setAccessories] = useState<AccessoryConfig>(() => ({
    ...BUNDLED_PERMANENT_CHARACTER.accessories,
  }));
  const [faceStyle, setFaceStyle] = useState<FaceStyleId>(
    BUNDLED_PERMANENT_CHARACTER.faceStyle ?? DEFAULT_FACE_STYLE
  );
  const [eyeConfig, setEyeConfig] = useState<EyeCustomConfig>(() => ({
    ...BUNDLED_PERMANENT_CHARACTER.eyeConfig,
  }));
  const [gaze, setGaze] = useState<{ x: number; y: number }>(() => ({
    ...BUNDLED_PERMANENT_CHARACTER.gaze,
  }));
  const [autoBlink, setAutoBlink] = useState(BUNDLED_PERMANENT_CHARACTER.autoBlink);
  const [bodyConfig, setBodyConfig] = useState<BodyConfig>(() => ({
    ...DEFAULT_BODY_CONFIG,
    skinColor: BUNDLED_PERMANENT_CHARACTER.skinColor,
    bodyScale: { ...BUNDLED_PERMANENT_CHARACTER.bodyScale },
  }));
  const [outfitConfig, setOutfitConfig] = useState<OutfitConfig>(() => ({
    ...LUMI_DEFAULT_OUTFIT_CONFIG,
  }));
  const [activeOutfitId, setActiveOutfitId] = useState<string | null>(
    LUMI_DEFAULT_OUTFIT_CONFIG.presetId
  );
  const [activeOutfitGlbAsset, setActiveOutfitGlbAsset] = useState<LoadedCustomOutfitGlb | null>(
    null
  );
  const [skinColor, setSkinColor] = useState(BUNDLED_PERMANENT_CHARACTER.skinColor);
  const [outfitStyle, setOutfitStyle] = useState(BUNDLED_PERMANENT_CHARACTER.outfitStyle);
  const [bodyScale, setBodyScale] = useState(() => ({
    ...BUNDLED_PERMANENT_CHARACTER.bodyScale,
  }));

  const [externalConfig, setExternalConfig] = useState<ExternalHairConfig>(() => ({
    ...BUNDLED_PERMANENT_CHARACTER.externalConfig,
  }));
  const [externalAsset, setExternalAsset] = useState<LoadedExternalHairAsset | null>(null);
  const [storedHairs, setStoredHairs] = useState<StoredGlbHairRecord[]>([]);
  const [editingImportedId, setEditingImportedId] = useState<string | null>(null);
  const [importedSavedNotice, setImportedSavedNotice] = useState(false);
  const [externalLoading, setExternalLoading] = useState(false);
  const [externalError, setExternalError] = useState<string | null>(null);

  const assetCacheRef = useRef<Map<string, LoadedExternalHairAsset>>(new Map());
  const outfitGlbCacheRef = useRef<Map<string, LoadedCustomOutfitGlb>>(new Map());
  const binaryAssetsRef = useRef<Map<string, StoredStudioAssetRecord>>(new Map());
  const bundledRecordsRef = useRef<StoredGlbHairRecord[]>([]);
  const defaultStandardPresetRef = useRef<CharacterPreset>(DEFAULT_STANDARD_PRESET);
  const authoritativeLumiRef = useRef<StudioCharacterProfile>(initialLumiChar);

  const [presets, setPresets] = useState<CharacterPreset[]>(loadSavedPresets);
  const [activePresetId, setActivePresetId] = useState<string | null>(STANDARD_MAIN_PRESET_ID);
  const [customizerTab, setCustomizerTab] = useState<CustomizerTab>('hair');
  const [appliedNotice, setAppliedNotice] = useState(false);
  const [standardPresetNotice, setStandardPresetNotice] = useState(false);
  const [profileTransferNotice, setProfileTransferNotice] = useState<string | null>(null);
  const [profileTransferError, setProfileTransferError] = useState<string | null>(null);
  const [profileImporting, setProfileImporting] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const initialCamHud = computeCameraHudMetrics(
    DEFAULT_CAMERA_SESSION.pos,
    DEFAULT_CAMERA_SESSION.target
  );
  const [ready, setReady] = useState(false);
  const [azimuthDeg, setAzimuthDeg] = useState(initialCamHud.azimuthDeg);
  const [distance, setDistance] = useState(initialCamHud.distance);
  const [activeView, setActiveView] = useState<ViewKey | null>(DEFAULT_CAMERA_SESSION.activeView);
  const [cameraPose, setCameraPose] = useState<{
    pos: [number, number, number];
    target: [number, number, number];
  }>({
    pos: [...DEFAULT_CAMERA_SESSION.pos],
    target: [...DEFAULT_CAMERA_SESSION.target],
  });
  const [expression, setExpression] = useState<ExpressionKey>(
    BUNDLED_PERMANENT_CHARACTER.expression
  );
  const [motionMode, setMotionMode] = useState<MotionTestMode>(
    BUNDLED_PERMANENT_CHARACTER.motionMode
  );
  const [lastMotionMode, setLastMotionMode] = useState<MotionTestMode>('turn_head');

  const [selectedPlatform, setSelectedPlatform] = useState<SocialPlatform>('TikTok');
  const [coverCaption, setCoverCaption] = useState<string>('');
  const [screenshotDataUrl, setScreenshotDataUrl] = useState<string | null>(null);
  const [fullscreenError, setFullscreenError] = useState<string | null>(null);
  const [bootAttempt, setBootAttempt] = useState(0);

  // Storyboard inline input states
  const [newEpisodeTitle, setNewEpisodeTitle] = useState('');
  const [newShotTitle, setNewShotTitle] = useState('');

  const isMountedRef = useRef(true);
  const canAutoSaveRef = useRef(false);
  const skipFirstEffectSaveRef = useRef(true);
  const idbSaveTimerRef = useRef(0);
  const glbConfigSyncTimerRef = useRef(0);
  const pendingSessionDebounceRef = useRef(false);
  const pendingGlbDebounceRef = useRef(false);
  const pendingIdbTxCountRef = useRef(0);
  const lastTxFailedRef = useRef(false);
  const latestSnapshotRef = useRef<StudioSessionSnapshot>(createDefaultStudioSession());
  const storedHairsRef = useRef<StoredGlbHairRecord[]>([]);
  storedHairsRef.current = storedHairs;
  const presetsRef = useRef<CharacterPreset[]>(presets);
  presetsRef.current = presets;
  const activeGlbRecordRef = useRef<StoredGlbHairRecord | null>(null);

  const activeCharacterIdRef = useRef<string>(activeCharacterId);
  activeCharacterIdRef.current = activeCharacterId;
  const charactersRef = useRef<StudioCharacterProfile[]>(characters);
  charactersRef.current = characters;
  const episodesRef = useRef<StudioEpisode[]>(episodes);
  episodesRef.current = episodes;
  const outfitLibraryRef = useRef<OutfitPreset[]>(outfitLibrary);
  outfitLibraryRef.current = outfitLibrary;
  const faceLibraryRef = useRef<FaceLibraryPreset[]>(faceLibrary);
  faceLibraryRef.current = faceLibrary;

  const activeCharacter = useMemo(
    () =>
      characters.find((c) => c.id === activeCharacterId) ??
      characters[0] ??
      authoritativeLumiRef.current,
    [characters, activeCharacterId]
  );
  const isActiveCharacterLocked = Boolean(
    activeCharacter?.locked || activeCharacterId === STANDARD_MAIN_PRESET_ID
  );

  const activeEpisode = useMemo(
    () => episodes.find((ep) => ep.id === selectedEpisodeId) ?? episodes[0] ?? createEmptyEpisode(),
    [episodes, selectedEpisodeId]
  );

  const activeScene: EpisodeSceneShot | null = useMemo(() => {
    if (!activeEpisode.scenes.length) return null;
    const safeIdx = Math.max(0, Math.min(activeSceneIndex, activeEpisode.scenes.length - 1));
    return activeEpisode.scenes[safeIdx] ?? null;
  }, [activeEpisode, activeSceneIndex]);

  const findGlbRecordById = useCallback(
    (id: string | null | undefined): StoredGlbHairRecord | null => {
      if (!id) return null;
      const fromStored = storedHairsRef.current.find((r) => r.id === id);
      if (fromStored) return fromStored;
      if (activeGlbRecordRef.current?.id === id) return activeGlbRecordRef.current;
      for (const preset of presetsRef.current) {
        if (preset.glbRecord?.id === id) return preset.glbRecord;
      }
      const fromBundled = bundledRecordsRef.current.find((r) => r.id === id);
      if (fromBundled) return fromBundled;
      return null;
    },
    []
  );

  const createIndependentGlbCopy = useCallback(
    (
      source: StoredGlbHairRecord,
      newId: string,
      config: ExternalHairConfig,
      ownerPresetId?: string
    ): StoredGlbHairRecord => {
      const now = Date.now();
      return {
        ...source,
        id: newId,
        buffer: source.buffer.slice(0),
        config: sanitizeExternalHairConfig({
          ...config,
          enabled: true,
          activeId: newId,
          fileName: source.fileName,
        }),
        isBundled: false,
        ...(ownerPresetId ? { ownerPresetId } : { ownerPresetId: undefined }),
        createdAt: now,
        updatedAt: now,
      };
    },
    []
  );

  const refreshSaveStatus = useCallback(() => {
    if (!isMountedRef.current) return;
    if (lastTxFailedRef.current) {
      setSaveStatus('error');
      return;
    }
    if (
      pendingSessionDebounceRef.current ||
      pendingGlbDebounceRef.current ||
      pendingIdbTxCountRef.current > 0
    ) {
      setSaveStatus('saving');
    } else {
      setSaveStatus('saved');
    }
  }, []);

  const trackIdbWrite = useCallback(
    async <T,>(op: () => Promise<T>): Promise<T> => {
      lastTxFailedRef.current = false;
      pendingIdbTxCountRef.current += 1;
      refreshSaveStatus();
      try {
        return await op();
      } catch (err) {
        lastTxFailedRef.current = true;
        throw err;
      } finally {
        pendingIdbTxCountRef.current = Math.max(0, pendingIdbTxCountRef.current - 1);
        refreshSaveStatus();
      }
    },
    [refreshSaveStatus]
  );

  const persistCharactersList = useCallback(
    (nextList: StudioCharacterProfile[]) => {
      const unlockedOnly = nextList.filter((c) => !c.locked && c.id !== STANDARD_MAIN_PRESET_ID);
      void trackIdbWrite(() => saveCharacterLibraryData(unlockedOnly)).catch(() => {});
    },
    [trackIdbWrite]
  );

  const persistEpisodesList = useCallback(
    (nextList: StudioEpisode[]) => {
      episodesRef.current = nextList;
      setEpisodes(nextList);
      void trackIdbWrite(() => saveEpisodeLibraryData(nextList)).catch(() => {});
    },
    [trackIdbWrite]
  );

  const flushActiveGlbRecordNow = useCallback(
    (cfg: ExternalHairConfig, syncImmediately = false) => {
      if (!cfg.enabled || !cfg.activeId) return;
      window.clearTimeout(glbConfigSyncTimerRef.current);
      pendingGlbDebounceRef.current = false;
      const rec = storedHairsRef.current.find((r) => r.id === cfg.activeId);
      if (!rec || rec.isBundled) {
        refreshSaveStatus();
        return;
      }
      const updatedRecord: StoredGlbHairRecord = {
        ...rec,
        config: sanitizeExternalHairConfig({
          ...cfg,
          enabled: true,
          activeId: rec.id,
          fileName: rec.fileName,
        }),
        updatedAt: Date.now(),
      };
      storedHairsRef.current = storedHairsRef.current.map((r) =>
        r.id === rec.id ? updatedRecord : r
      );
      setStoredHairs(storedHairsRef.current);
      if (activeGlbRecordRef.current?.id === updatedRecord.id) {
        activeGlbRecordRef.current = updatedRecord;
      }
      void trackIdbWrite(() =>
        syncImmediately ? flushStoredGlbHairSync(updatedRecord) : saveStoredGlbHair(updatedRecord)
      ).catch(() => {});
    },
    [refreshSaveStatus, trackIdbWrite]
  );

  const pushAppearance = useCallback(
    (
      nextHead: HeadConfig,
      nextAcc: AccessoryConfig,
      nextExtCfg: ExternalHairConfig,
      nextExtAsset: LoadedExternalHairAsset | null
    ) => {
      viewportRef.current?.setAppearance(nextHead, nextAcc, {
        asset: nextExtAsset,
        config: nextExtCfg,
      });
    },
    []
  );

  const getOrLoadCachedAsset = useCallback(
    async (record: StoredGlbHairRecord): Promise<LoadedExternalHairAsset> => {
      const existing = assetCacheRef.current.get(record.id);
      if (existing) return existing;
      const loaded = await loadExternalHairFromBuffer(record.buffer.slice(0), record.fileName);
      assetCacheRef.current.set(record.id, loaded);
      return loaded;
    },
    []
  );

  // Dispose cached GLB templates on app unmount
  useEffect(() => {
    const cache = assetCacheRef.current;
    const outfitCache = outfitGlbCacheRef.current;
    return () => {
      cache.forEach((asset) => asset.dispose());
      cache.clear();
      outfitCache.forEach((asset) => asset.dispose());
      outfitCache.clear();
    };
  }, []);

  // Authoritative permanent assets + V4.1 library loader
  useEffect(() => {
    let cancelled = false;
    isMountedRef.current = true;

    (async () => {
      setPermanentLoading(true);
      setPermanentError(null);
      setSessionRestored(false);
      setReady(false);
      setPermanentStatusText('Memvalidasi manifest, profil & aset GLB Lumi...');

      try {
        const permanentResult = await loadAndValidatePermanentAssets();
        if (cancelled) return;

        assetCacheRef.current.set(permanentResult.defaultHairId, permanentResult.defaultAsset);
        bundledRecordsRef.current = permanentResult.records;

        const [
          { snapshot, hasPersistedSession },
          initialRecords,
          idbCustomPresets,
          storedAssets,
          loadedChars,
          loadedFaceLib,
          loadedOutfitLib,
          loadedEpisodes,
        ] = await Promise.all([
          loadLastStudioSession(),
          listStoredGlbHairs(),
          loadCustomPresetsFromIdb(),
          listStudioAssets(),
          loadCharacterLibraryData<StudioCharacterProfile[]>(),
          loadFaceLibraryData<FaceLibraryPreset[]>(),
          loadOutfitLibraryData<OutfitPreset[]>(),
          loadEpisodeLibraryData<StudioEpisode[]>(),
        ]);
        if (cancelled) return;

        // Register binary assets (face PNG, outfit PNG, outfit GLB)
        const assetMap = new Map<string, StoredStudioAssetRecord>();
        for (const a of storedAssets) {
          assetMap.set(a.id, a);
          try {
            if (a.kind === 'face_png') {
              await decodeAndRegisterFacePng(a.id, a.buffer);
            } else if (a.kind === 'outfit_png') {
              await decodeAndRegisterClothingPng(a.id, a.buffer);
            } else if (a.kind === 'outfit_glb' && !outfitGlbCacheRef.current.has(a.id)) {
              const loadedGlb = await validateAndLoadOutfitGlb(a.buffer.slice(0), a.fileName);
              outfitGlbCacheRef.current.set(a.id, loadedGlb);
            }
          } catch {
            // Skip corrupt cached binary without crashing boot
          }
        }
        binaryAssetsRef.current = assetMap;

        let records = initialRecords.filter((r) => r.id !== LEGACY_BUNDLED_HAIR_ID);
        if (initialRecords.some((r) => r.id === LEGACY_BUNDLED_HAIR_ID)) {
          void deleteStoredGlbHair(LEGACY_BUNDLED_HAIR_ID).catch(() => {});
        }

        const byId = new Map<string, StoredGlbHairRecord>();
        for (const rec of records) {
          byId.set(rec.id, rec);
        }
        for (const bundledRec of permanentResult.records) {
          byId.set(bundledRec.id, bundledRec);
          void saveStoredGlbHair(bundledRec).catch(() => {});
        }
        records = Array.from(byId.values());

        const mergedCustomMap = new Map<string, CharacterPreset>();
        for (const p of loadLocalCustomPresets()) mergedCustomMap.set(p.id, p);
        for (const p of idbCustomPresets) mergedCustomMap.set(p.id, p);

        const baseCleanSession = createDefaultStudioSession();
        const standardSourceSnapshot: StudioSessionSnapshot = {
          ...baseCleanSession,
          head: permanentResult.profileConfig.head,
          faceStyle: permanentResult.profileConfig.faceStyle,
          eyeConfig: permanentResult.profileConfig.eyeConfig,
          gaze: permanentResult.profileConfig.gaze,
          autoBlink: permanentResult.profileConfig.autoBlink,
          expression: permanentResult.profileConfig.expression,
          skinColor: permanentResult.profileConfig.skinColor,
          outfitStyle: permanentResult.profileConfig.outfitStyle,
          bodyScale: permanentResult.profileConfig.bodyScale,
          accessories: { ...EMPTY_ACCESSORY_CONFIG },
          externalConfig: permanentResult.defaultRecord.config,
          motionMode: permanentResult.profileConfig.motionMode,
          camera: {
            pos: [...permanentResult.profileConfig.camera.pos],
            target: [...permanentResult.profileConfig.camera.target],
            activeView: permanentResult.profileConfig.camera.activeView,
          },
        };

        const resolvedStandardPreset = buildPresetFromSnapshot(
          STANDARD_MAIN_PRESET_ID,
          STANDARD_MAIN_PRESET_NAME,
          true,
          standardSourceSnapshot,
          permanentResult.defaultRecord
        );
        defaultStandardPresetRef.current = resolvedStandardPreset;
        void saveStandardMainPresetToStorage(resolvedStandardPreset).catch(() => {});

        // Authoritative locked Lumi character profile (ALWAYS protected index 0)
        const authoritativeLumiChar = buildAuthoritativeLumiCharacter(
          standardSourceSnapshot,
          permanentResult.defaultRecord
        );
        authoritativeLumiRef.current = authoritativeLumiChar;

        const nonLumiChars = (loadedChars ?? []).filter(
          (c) => !c.locked && c.id !== STANDARD_MAIN_PRESET_ID
        );
        const allChars = [authoritativeLumiChar, ...nonLumiChars];
        charactersRef.current = allChars;
        setCharacters(allChars);

        setFaceLibrary(loadedFaceLib ?? []);
        setOutfitLibrary(loadedOutfitLib ?? []);

        const safeLoadedEpisodes = loadedEpisodes ?? [];
        const restoredEpisodes =
          safeLoadedEpisodes.length > 0 ? safeLoadedEpisodes : [createEmptyEpisode()];
        episodesRef.current = restoredEpisodes;
        setEpisodes(restoredEpisodes);
        setSelectedEpisodeId((prev) =>
          restoredEpisodes.some((ep) => ep.id === prev) ? prev : restoredEpisodes[0].id
        );

        let savedCharId = STANDARD_MAIN_PRESET_ID;
        try {
          const fromLocal = window.localStorage.getItem(ACTIVE_CHARACTER_LOCAL_KEY);
          if (fromLocal && allChars.some((c) => c.id === fromLocal)) {
            savedCharId = fromLocal;
          }
        } catch {
          // ignore
        }

        const initialActiveChar =
          allChars.find((c) => c.id === savedCharId) ?? authoritativeLumiChar;

        let restoredAsset: LoadedExternalHairAsset | null = null;
        let restoredGlbRecord: StoredGlbHairRecord | null = null;
        let finalRestored: StudioSessionSnapshot = {
          ...standardSourceSnapshot,
          sourceSchemaVersion: STANDARD_PRESET_SCHEMA_VERSION,
          activePresetId: STANDARD_MAIN_PRESET_ID,
        };
        let nextBody = initialActiveChar.bodyConfig;
        let nextOutfit = initialActiveChar.outfitConfig;
        let nextOutfitId = initialActiveChar.activeOutfitId;
        let nextOutfitGlb: LoadedCustomOutfitGlb | null = null;

        if (initialActiveChar.id === STANDARD_MAIN_PRESET_ID) {
          restoredAsset = permanentResult.defaultAsset;
          restoredGlbRecord = permanentResult.defaultRecord;
          if (
            hasPersistedSession &&
            snapshot.activePresetId !== STANDARD_MAIN_PRESET_ID &&
            snapshot.externalConfig.enabled &&
            snapshot.externalConfig.activeId &&
            snapshot.externalConfig.activeId !== LEGACY_BUNDLED_HAIR_ID
          ) {
            const targetId = snapshot.externalConfig.activeId;
            const targetRec = records.find((r) => r.id === targetId);
            if (targetRec) {
              try {
                const loadedCustom = await getOrLoadCachedAsset(targetRec);
                if (!cancelled) {
                  restoredAsset = loadedCustom;
                  restoredGlbRecord = targetRec;
                  finalRestored = {
                    ...snapshot,
                    sourceSchemaVersion: STANDARD_PRESET_SCHEMA_VERSION,
                    accessories: sanitizeAccessoryConfig(snapshot.accessories),
                    externalConfig: sanitizeExternalHairConfig({
                      ...snapshot.externalConfig,
                      enabled: true,
                      activeId: targetRec.id,
                      fileName: targetRec.fileName,
                    }),
                  };
                }
              } catch {
                // fallback to authoritative Lumi
              }
            }
          }
        } else {
          // Restore selected non-Lumi character cleanly
          if (initialActiveChar.externalConfig.enabled && initialActiveChar.externalConfig.activeId) {
            const targetRec = records.find(
              (r) => r.id === initialActiveChar.externalConfig.activeId
            );
            if (targetRec) {
              try {
                restoredAsset = await getOrLoadCachedAsset(targetRec);
                restoredGlbRecord = targetRec;
              } catch {
                restoredAsset = null;
                restoredGlbRecord = null;
              }
            }
          }
          if (initialActiveChar.outfitConfig.customGlb?.assetId) {
            nextOutfitGlb =
              outfitGlbCacheRef.current.get(initialActiveChar.outfitConfig.customGlb.assetId) ??
              null;
          }
          finalRestored = {
            ...standardSourceSnapshot,
            head: initialActiveChar.head,
            accessories: initialActiveChar.accessories,
            faceStyle: initialActiveChar.faceStyle,
            eyeConfig: initialActiveChar.eyeConfig,
            gaze: initialActiveChar.gaze,
            autoBlink: initialActiveChar.autoBlink,
            expression: initialActiveChar.expression,
            skinColor: initialActiveChar.bodyConfig.skinColor,
            outfitStyle: initialActiveChar.outfitConfig.presetId ?? 'custom',
            bodyScale: initialActiveChar.bodyConfig.bodyScale,
            externalConfig: initialActiveChar.externalConfig,
            motionMode: initialActiveChar.motionMode,
            camera: initialActiveChar.camera,
            activePresetId: null,
          };
        }

        activeGlbRecordRef.current = restoredGlbRecord;
        storedHairsRef.current = records;
        setStoredHairs(records);

        const nextPresetList = [
          resolvedStandardPreset,
          ...Array.from(mergedCustomMap.values()),
        ];
        presetsRef.current = nextPresetList;
        setPresets(nextPresetList);
        persistCustomPresetsLocal(nextPresetList);

        const camHud = computeCameraHudMetrics(
          finalRestored.camera.pos,
          finalRestored.camera.target
        );

        latestSnapshotRef.current = finalRestored;
        setActiveCharacterId(initialActiveChar.id);
        setCharacterDraftDirty(false);
        setHead(finalRestored.head);
        setAccessories(finalRestored.accessories);
        setFaceStyle(finalRestored.faceStyle);
        setEyeConfig(finalRestored.eyeConfig);
        setGaze(finalRestored.gaze);
        setAutoBlink(finalRestored.autoBlink);
        setBodyConfig(nextBody);
        setOutfitConfig(nextOutfit);
        setActiveOutfitId(nextOutfitId);
        setActiveOutfitGlbAsset(nextOutfitGlb);
        setSkinColor(nextBody.skinColor);
        setOutfitStyle(finalRestored.outfitStyle);
        setBodyScale(nextBody.bodyScale);
        setExternalConfig(finalRestored.externalConfig);
        setExternalAsset(restoredAsset);
        setEditingImportedId(finalRestored.editingImportedId);
        setActivePresetId(finalRestored.activePresetId);
        setMotionMode(finalRestored.motionMode);
        if (finalRestored.motionMode !== 'idle') {
          setLastMotionMode(finalRestored.motionMode);
        }
        setCustomizerTab(
          finalRestored.customizerTab === 'presets' ? 'presets' : finalRestored.customizerTab
        );
        setActiveView(finalRestored.camera.activeView);
        setCameraPose({
          pos: [...finalRestored.camera.pos],
          target: [...finalRestored.camera.target],
        });
        setAzimuthDeg(camHud.azimuthDeg);
        setDistance(camHud.distance);
        setExpression(finalRestored.expression);

        setPermanentStatusText(
          `Tervalidasi (${permanentResult.defaultHairId} · ${allChars.length} karakter)`
        );
        setSaveStatus('saved');

        skipFirstEffectSaveRef.current = true;
        canAutoSaveRef.current = true;
        setPermanentLoading(false);
        setSessionRestored(true);
      } catch (err) {
        if (cancelled) return;
        const msg =
          err instanceof Error
            ? err.message
            : 'Gagal memuat profil permanen dan rambut GLB Lumi.';
        setPermanentError(msg);
        setPermanentLoading(false);
        setSessionRestored(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [bootAttempt, getOrLoadCachedAsset]);

  // Unified Auto-Save effect
  useEffect(() => {
    if (!sessionRestored || !canAutoSaveRef.current) return;

    const snapshot: StudioSessionSnapshot = {
      version: 3,
      sourceSchemaVersion: STANDARD_PRESET_SCHEMA_VERSION,
      updatedAt: Date.now(),
      head,
      accessories,
      faceStyle,
      eyeConfig,
      gaze,
      autoBlink,
      expression,
      externalConfig,
      skinColor,
      outfitStyle,
      bodyScale,
      motionMode,
      outlineOn: false,
      showReference: false,
      dockCollapsed: false,
      hairPanelOpen: true,
      customizerTab,
      editingImportedId,
      activePresetId,
      camera: {
        pos: [...cameraPose.pos],
        target: [...cameraPose.target],
        activeView,
      },
    };
    latestSnapshotRef.current = snapshot;

    try {
      window.localStorage.setItem(ACTIVE_CHARACTER_LOCAL_KEY, activeCharacterId);
    } catch {
      // ignore
    }

    if (skipFirstEffectSaveRef.current) {
      skipFirstEffectSaveRef.current = false;
      return;
    }

    const activeGlbRecForSync =
      externalConfig.enabled && externalConfig.activeId
        ? storedHairsRef.current.find((r) => r.id === externalConfig.activeId)
        : undefined;
    const shouldSyncGlbRecord = Boolean(activeGlbRecForSync && !activeGlbRecForSync.isBundled);

    lastTxFailedRef.current = false;
    pendingSessionDebounceRef.current = true;
    if (shouldSyncGlbRecord) {
      pendingGlbDebounceRef.current = true;
    }
    refreshSaveStatus();

    saveStudioSessionToLocalSync(snapshot);

    window.clearTimeout(idbSaveTimerRef.current);
    idbSaveTimerRef.current = window.setTimeout(() => {
      pendingSessionDebounceRef.current = false;
      void trackIdbWrite(() => saveStudioSessionToIdb(snapshot)).catch(() => {});
    }, 60);

    if (shouldSyncGlbRecord && activeGlbRecForSync) {
      const activeId = activeGlbRecForSync.id;
      window.clearTimeout(glbConfigSyncTimerRef.current);
      glbConfigSyncTimerRef.current = window.setTimeout(() => {
        pendingGlbDebounceRef.current = false;
        const rec = storedHairsRef.current.find((r) => r.id === activeId);
        if (!rec || rec.isBundled) {
          refreshSaveStatus();
          return;
        }
        const updatedRec: StoredGlbHairRecord = {
          ...rec,
          config: sanitizeExternalHairConfig({
            ...externalConfig,
            enabled: true,
            activeId: rec.id,
            fileName: rec.fileName,
          }),
          updatedAt: Date.now(),
        };
        storedHairsRef.current = storedHairsRef.current.map((r) =>
          r.id === rec.id ? updatedRec : r
        );
        if (activeGlbRecordRef.current?.id === updatedRec.id) {
          activeGlbRecordRef.current = updatedRec;
        }
        void trackIdbWrite(() => saveStoredGlbHair(updatedRec)).catch(() => {});
      }, 180);
    }
  }, [
    sessionRestored,
    activeCharacterId,
    head,
    accessories,
    faceStyle,
    eyeConfig,
    gaze,
    autoBlink,
    expression,
    externalConfig,
    skinColor,
    outfitStyle,
    bodyScale,
    motionMode,
    customizerTab,
    editingImportedId,
    activePresetId,
    cameraPose,
    activeView,
    refreshSaveStatus,
    trackIdbWrite,
  ]);

  const commitSessionSnapshotNow = useCallback(
    (patch: Partial<StudioSessionSnapshot>) => {
      if (!canAutoSaveRef.current) return;
      window.clearTimeout(idbSaveTimerRef.current);
      pendingSessionDebounceRef.current = false;
      const liveCam = viewportRef.current?.getCameraPose();
      const base = latestSnapshotRef.current;
      const nextSnap: StudioSessionSnapshot = {
        ...base,
        ...patch,
        updatedAt: Date.now(),
        camera: patch.camera ?? {
          ...base.camera,
          pos: liveCam ? liveCam.pos : base.camera.pos,
          target: liveCam ? liveCam.target : base.camera.target,
        },
      };
      latestSnapshotRef.current = nextSnap;
      saveStudioSessionToLocalSync(nextSnap);
      void trackIdbWrite(() => saveStudioSessionToIdb(nextSnap)).catch(() => {});
    },
    [trackIdbWrite]
  );

  // Flush state on visibility change / unload
  useEffect(() => {
    const flushNow = () => {
      if (!canAutoSaveRef.current) return;
      window.clearTimeout(idbSaveTimerRef.current);
      window.clearTimeout(glbConfigSyncTimerRef.current);
      pendingSessionDebounceRef.current = false;
      pendingGlbDebounceRef.current = false;

      const liveCam = viewportRef.current?.getCameraPose();
      const current = latestSnapshotRef.current;
      const flushed: StudioSessionSnapshot = {
        ...current,
        updatedAt: Date.now(),
        camera: {
          ...current.camera,
          pos: liveCam ? liveCam.pos : current.camera.pos,
          target: liveCam ? liveCam.target : current.camera.target,
        },
      };
      latestSnapshotRef.current = flushed;
      saveStudioSessionToLocalSync(flushed);
      void trackIdbWrite(() => flushStudioSessionToIdbSync(flushed)).catch(() => {});

      if (flushed.externalConfig.enabled && flushed.externalConfig.activeId) {
        flushActiveGlbRecordNow(flushed.externalConfig, true);
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushNow();
      }
    };

    window.addEventListener('pagehide', flushNow);
    window.addEventListener('beforeunload', flushNow);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      flushNow();
      isMountedRef.current = false;
      window.clearTimeout(idbSaveTimerRef.current);
      window.clearTimeout(glbConfigSyncTimerRef.current);
      window.removeEventListener('pagehide', flushNow);
      window.removeEventListener('beforeunload', flushNow);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [flushActiveGlbRecordNow, trackIdbWrite]);

  // Multi-cast scene builder
  const resolveOutfitForActor = useCallback(
    (char: StudioCharacterProfile, overrideId: string | null): OutfitConfig => {
      if (!overrideId) return char.outfitConfig;
      const fromChar = char.savedOutfits.find((o) => o.outfitId === overrideId);
      if (fromChar) return fromChar.config;
      const fromLib = outfitLibraryRef.current.find((o) => o.outfitId === overrideId);
      if (fromLib) return fromLib.config;
      const fromBuiltIn = BUILT_IN_OUTFIT_PRESETS.find((o) => o.outfitId === overrideId);
      if (fromBuiltIn) return fromBuiltIn.config;
      return char.outfitConfig;
    },
    []
  );

  const previewStageActors: ViewportActorSpec[] | null = useMemo(() => {
    if (mainTab !== 'preview' || !activeScene || activeScene.actors.length === 0) {
      return null;
    }
    const specs: ViewportActorSpec[] = [];
    for (const act of activeScene.actors) {
      const char =
        characters.find((c) => c.id === act.characterId) ??
        (act.characterId === STANDARD_MAIN_PRESET_ID ? authoritativeLumiRef.current : null);
      if (!char) continue;
      const effOutfit = resolveOutfitForActor(char, act.outfitIdOverride);
      const hairRec =
        char.externalConfig.enabled && char.externalConfig.activeId
          ? storedHairs.find((r) => r.id === char.externalConfig.activeId) ?? char.glbRecord ?? null
          : null;
      const cachedHairAsset = hairRec ? assetCacheRef.current.get(hairRec.id) ?? null : null;
      const cachedOutfitGlb = effOutfit.customGlb?.assetId
        ? outfitGlbCacheRef.current.get(effOutfit.customGlb.assetId) ?? null
        : null;

      specs.push({
        actorId: act.actorId,
        characterId: char.id,
        x: act.x,
        y: act.y,
        z: act.z,
        rotYDeg: act.rotYDeg,
        head: char.head,
        accessories: char.accessories,
        faceStyle: char.faceStyle,
        eyeConfig: char.eyeConfig,
        expression: act.expression,
        gaze: act.gaze,
        autoBlink: char.autoBlink,
        motionMode: act.motionMode,
        body: char.bodyConfig,
        outfit: effOutfit,
        customOutfitGlbAsset: cachedOutfitGlb,
        externalHair: {
          asset: cachedHairAsset,
          config: char.externalConfig,
        },
      });
    }
    return specs.length > 0 ? specs : null;
  }, [mainTab, activeScene, characters, storedHairs, resolveOutfitForActor]);

  // Ensure any uncached GLB hairs referenced by active scene actors are loaded on demand
  useEffect(() => {
    if (!activeScene || mainTab !== 'preview') return;
    let cancelled = false;
    (async () => {
      let loadedAny = false;
      for (const act of activeScene.actors) {
        const char = charactersRef.current.find((c) => c.id === act.characterId);
        if (!char?.externalConfig.enabled || !char.externalConfig.activeId) continue;
        if (assetCacheRef.current.has(char.externalConfig.activeId)) continue;
        const rec = findGlbRecordById(char.externalConfig.activeId);
        if (rec) {
          try {
            await getOrLoadCachedAsset(rec);
            loadedAny = true;
          } catch {
            // ignore broken hair cache
          }
        }
      }
      if (!cancelled && loadedAny) {
        setStoredHairs((prev) => [...prev]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeScene, mainTab, findGlbRecordById, getOrLoadCachedAsset]);

  // Push multi-cast stage actors when preview scene changes
  useEffect(() => {
    if (!ready || mainTab !== 'preview') return;
    viewportRef.current?.setStageActors(previewStageActors);
    if (activeScene && previewStageActors) {
      viewportRef.current?.setCameraPose(activeScene.cameraPose.pos, activeScene.cameraPose.target);
    }
  }, [ready, mainTab, previewStageActors, activeScene]);

  // Auto-advance shot timer during Episode playback
  useEffect(() => {
    if (!episodePlaying || mainTab !== 'preview' || activeEpisode.scenes.length === 0) return;
    const durationMs = ((activeScene?.durationSec ?? 4) * 1000);
    const timer = window.setTimeout(() => {
      setActiveSceneIndex((prev) => {
        if (prev + 1 < activeEpisode.scenes.length) {
          return prev + 1;
        }
        setEpisodePlaying(false);
        return 0;
      });
    }, durationMs);
    return () => window.clearTimeout(timer);
  }, [episodePlaying, mainTab, activeEpisode.scenes.length, activeScene]);

  const handleCameraChange = useCallback((az: number, dist: number) => {
    setAzimuthDeg(az);
    setDistance(dist);
  }, []);

  const handleCameraPoseChange = useCallback(
    (
      pos: [number, number, number],
      target: [number, number, number],
      isUserAdjustment?: boolean
    ) => {
      setCameraPose((prev) => {
        if (
          prev.pos[0] === pos[0] &&
          prev.pos[1] === pos[1] &&
          prev.pos[2] === pos[2] &&
          prev.target[0] === target[0] &&
          prev.target[1] === target[1] &&
          prev.target[2] === target[2]
        ) {
          return prev;
        }
        return { pos, target };
      });
      if (isUserAdjustment) {
        setActiveView(null);
      }
    },
    []
  );

  // ===========================================================================
  // V4.1 MULTI-CHARACTER SELECTION, CREATION, DUPLICATION, SAVE/DISCARD
  // ===========================================================================
  const applyCharacterProfileToEditor = useCallback(
    async (char: StudioCharacterProfile, opts?: { preserveNotice?: boolean }) => {
      if (externalConfig.enabled && externalConfig.activeId) {
        flushActiveGlbRecordNow(externalConfig, false);
      }
      const cloned = cloneCharacterProfileDeep(char);

      let nextAsset: LoadedExternalHairAsset | null = null;
      let nextGlbRec: StoredGlbHairRecord | null = null;
      let nextExtCfg: ExternalHairConfig = { ...DEFAULT_EXTERNAL_HAIR_CONFIG };

      if (cloned.externalConfig.enabled && cloned.externalConfig.activeId) {
        const rec =
          (cloned.locked
            ? bundledRecordsRef.current.find((r) => r.id === cloned.externalConfig.activeId)
            : null) ??
          findGlbRecordById(cloned.externalConfig.activeId) ??
          cloned.glbRecord ??
          null;
        if (rec) {
          try {
            nextAsset = await getOrLoadCachedAsset(rec);
            nextGlbRec = rec;
            nextExtCfg = sanitizeExternalHairConfig({
              ...cloned.externalConfig,
              enabled: true,
              activeId: rec.id,
              fileName: rec.fileName,
            });
          } catch {
            nextAsset = null;
            nextGlbRec = null;
          }
        }
      }

      let nextOutfitGlb: LoadedCustomOutfitGlb | null = null;
      if (cloned.outfitConfig.customGlb?.assetId) {
        nextOutfitGlb = outfitGlbCacheRef.current.get(cloned.outfitConfig.customGlb.assetId) ?? null;
      }

      activeGlbRecordRef.current = nextGlbRec;
      setActiveCharacterId(cloned.id);
      setCharacterDraftDirty(false);
      setOutfitAssetError(null);
      setFacePngError(null);
      setExternalError(null);
      if (!opts?.preserveNotice) {
        setProfileTransferError(null);
      }

      setHead(cloned.head);
      setAccessories(cloned.accessories);
      setFaceStyle(cloned.faceStyle);
      setEyeConfig(cloned.eyeConfig);
      setGaze(cloned.gaze);
      setAutoBlink(cloned.autoBlink);
      setExpression(cloned.expression);
      setBodyConfig(cloned.bodyConfig);
      setOutfitConfig(cloned.outfitConfig);
      setActiveOutfitId(cloned.activeOutfitId);
      setActiveOutfitGlbAsset(nextOutfitGlb);
      setSkinColor(cloned.bodyConfig.skinColor);
      setOutfitStyle(cloned.outfitConfig.presetId ?? 'custom');
      setBodyScale(cloned.bodyConfig.bodyScale);
      setExternalAsset(nextAsset);
      setExternalConfig(nextExtCfg);
      setMotionMode(cloned.motionMode);
      setActiveView(cloned.camera.activeView);
      setCameraPose({
        pos: [...cloned.camera.pos],
        target: [...cloned.camera.target],
      });
      const camHud = computeCameraHudMetrics(cloned.camera.pos, cloned.camera.target);
      setAzimuthDeg(camHud.azimuthDeg);
      setDistance(camHud.distance);
      setEditingImportedId(null);
      setActivePresetId(cloned.locked ? STANDARD_MAIN_PRESET_ID : null);

      viewportRef.current?.setStageActors(null);
      viewportRef.current?.setBodyAndOutfit(cloned.bodyConfig, cloned.outfitConfig, nextOutfitGlb);
      pushAppearance(cloned.head, cloned.accessories, nextExtCfg, nextAsset);
      viewportRef.current?.setFaceConfig(cloned.faceStyle, cloned.eyeConfig);
      viewportRef.current?.setGaze(cloned.gaze.x, cloned.gaze.y);
      viewportRef.current?.setAutoBlink(cloned.autoBlink);
      viewportRef.current?.setExpressionPreset(cloned.expression);
      viewportRef.current?.setMotionMode(cloned.motionMode);
      viewportRef.current?.setCameraPose(cloned.camera.pos, cloned.camera.target);

      commitSessionSnapshotNow({
        head: cloned.head,
        accessories: cloned.accessories,
        faceStyle: cloned.faceStyle,
        eyeConfig: cloned.eyeConfig,
        gaze: cloned.gaze,
        autoBlink: cloned.autoBlink,
        expression: cloned.expression,
        skinColor: cloned.bodyConfig.skinColor,
        outfitStyle: cloned.outfitConfig.presetId ?? 'custom',
        bodyScale: cloned.bodyConfig.bodyScale,
        externalConfig: nextExtCfg,
        motionMode: cloned.motionMode,
        camera: {
          pos: [...cloned.camera.pos],
          target: [...cloned.camera.target],
          activeView: cloned.camera.activeView,
        },
        editingImportedId: null,
        activePresetId: cloned.locked ? STANDARD_MAIN_PRESET_ID : null,
      });
    },
    [
      commitSessionSnapshotNow,
      externalConfig,
      findGlbRecordById,
      flushActiveGlbRecordNow,
      getOrLoadCachedAsset,
      pushAppearance,
    ]
  );

  const handleSelectCharacter = (id: string) => {
    const target = charactersRef.current.find((c) => c.id === id);
    if (!target) return;
    void applyCharacterProfileToEditor(target);
  };

  const handleCreateCharacter = (templateId: string, customName: string) => {
    const newChar = createIndependentCharacterFromTemplate(templateId, customName);
    const nextList = [...charactersRef.current, newChar];
    charactersRef.current = nextList;
    setCharacters(nextList);
    persistCharactersList(nextList);
    void applyCharacterProfileToEditor(newChar);
    setProfileTransferNotice(`Karakter baru "${newChar.name}" dibuat secara independen.`);
    window.setTimeout(() => setProfileTransferNotice(null), 2600);
  };

  const handleDuplicateCharacter = async (id: string) => {
    const src = charactersRef.current.find((c) => c.id === id);
    if (!src) return;
    const dupId = `char-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const dupChar = cloneCharacterProfileDeep(src, {
      newId: dupId,
      newName: `${src.name} (Salinan)`,
      unlock: true,
    });

    if (src.externalConfig.enabled && src.externalConfig.activeId) {
      const srcGlb = findGlbRecordById(src.externalConfig.activeId);
      if (srcGlb) {
        const dupGlbId = `glb-char-${dupId}`;
        const dupGlb = createIndependentGlbCopy(srcGlb, dupGlbId, src.externalConfig, dupId);
        dupChar.hairAssetId = dupGlb.id;
        dupChar.externalConfig = dupGlb.config;
        dupChar.glbRecord = dupGlb;
        const nextStored = [...storedHairsRef.current, dupGlb];
        storedHairsRef.current = nextStored;
        setStoredHairs(nextStored);
        try {
          const loadedDup = await getOrLoadCachedAsset(dupGlb);
          assetCacheRef.current.set(dupGlb.id, loadedDup);
          await trackIdbWrite(() => saveStoredGlbHair(dupGlb));
        } catch {
          // ignore
        }
      }
    }

    const nextList = [...charactersRef.current, dupChar];
    charactersRef.current = nextList;
    setCharacters(nextList);
    persistCharactersList(nextList);
    await applyCharacterProfileToEditor(dupChar);
    setProfileTransferNotice(`Duplikat "${dupChar.name}" dibuat independen dan siap diedit.`);
    window.setTimeout(() => setProfileTransferNotice(null), 2600);
  };

  const handleRenameCharacter = (id: string, nextName: string) => {
    const target = charactersRef.current.find((c) => c.id === id);
    if (!target || target.locked || id === STANDARD_MAIN_PRESET_ID) return;
    const trimmed = nextName.trim();
    if (!trimmed) return;
    const nextList = charactersRef.current.map((c) =>
      c.id === id ? { ...c, name: trimmed, updatedAt: Date.now() } : c
    );
    charactersRef.current = nextList;
    setCharacters(nextList);
    persistCharactersList(nextList);
  };

  const handleDeleteCharacter = (id: string) => {
    const target = charactersRef.current.find((c) => c.id === id);
    if (!target || target.locked || id === STANDARD_MAIN_PRESET_ID) return;

    const nextList = charactersRef.current.filter((c) => c.id !== id);
    charactersRef.current = nextList;
    setCharacters(nextList);
    persistCharactersList(nextList);

    // Clean owned GLB hairs and binary assets
    const ownedHairs = storedHairsRef.current.filter((h) => h.ownerPresetId === id && !h.isBundled);
    if (ownedHairs.length > 0) {
      const ownedSet = new Set(ownedHairs.map((h) => h.id));
      const remainingHairs = storedHairsRef.current.filter((h) => !ownedSet.has(h.id));
      storedHairsRef.current = remainingHairs;
      setStoredHairs(remainingHairs);
      ownedHairs.forEach((h) => {
        void deleteStoredGlbHair(h.id).catch(() => {});
      });
    }

    for (const [assetId, assetRec] of binaryAssetsRef.current.entries()) {
      if (assetRec.ownerCharacterId === id) {
        binaryAssetsRef.current.delete(assetId);
        void deleteStudioAsset(assetId).catch(() => {});
      }
    }

    if (activeCharacterIdRef.current === id) {
      void applyCharacterProfileToEditor(authoritativeLumiRef.current);
    }
  };

  const handleSaveCharacterDraft = async () => {
    const currentChar = charactersRef.current.find((c) => c.id === activeCharacterIdRef.current);
    if (!currentChar) return;
    if (currentChar.locked || currentChar.id === STANDARD_MAIN_PRESET_ID) {
      setProfileTransferError(
        'Karakter Lumi Standar Utama terkunci dan tidak dapat ditimpa. Gunakan "Duplikat" jika ingin variasi yang dapat diedit.'
      );
      return;
    }

    if (externalConfig.enabled && externalConfig.activeId) {
      flushActiveGlbRecordNow(externalConfig, false);
    }
    const liveCam = viewportRef.current?.getCameraPose();
    const activeGlb =
      externalConfig.enabled && externalConfig.activeId
        ? findGlbRecordById(externalConfig.activeId)
        : null;

    const updatedChar: StudioCharacterProfile = cloneCharacterProfileDeep({
      ...currentChar,
      bodyConfig,
      head,
      faceStyle,
      eyeConfig,
      gaze,
      autoBlink,
      expression,
      accessories,
      outfitConfig,
      activeOutfitId,
      hairAssetId: externalConfig.enabled ? externalConfig.activeId : null,
      externalConfig,
      glbRecord: activeGlb,
      motionMode,
      camera: {
        pos: liveCam ? liveCam.pos : cameraPose.pos,
        target: liveCam ? liveCam.target : cameraPose.target,
        activeView,
      },
      updatedAt: Date.now(),
    });

    const nextList = charactersRef.current.map((c) =>
      c.id === updatedChar.id ? updatedChar : c
    );
    charactersRef.current = nextList;
    setCharacters(nextList);
    persistCharactersList(nextList);
    setCharacterDraftDirty(false);
    setProfileTransferError(null);
    setProfileTransferNotice(`Perubahan karakter "${updatedChar.name}" berhasil disimpan.`);
    window.setTimeout(() => setProfileTransferNotice(null), 2200);
  };

  const handleDiscardCharacterDraft = () => {
    const saved = charactersRef.current.find((c) => c.id === activeCharacterIdRef.current);
    if (!saved) return;
    void applyCharacterProfileToEditor(saved);
  };

  // ===========================================================================
  // HEAD, BODY, OUTFIT & FACE LIVE HANDLERS
  // ===========================================================================
  const handleHeadChange = (next: HeadConfig) => {
    setHead(next);
    setCharacterDraftDirty(true);
    setActivePresetId(null);
    pushAppearance(next, accessories, externalConfig, externalAsset);
  };

  const handleSelectHeadPreset = (shape: HeadShapeId) => {
    const found = HEAD_SHAPE_PRESETS.find((p) => p.id === shape);
    if (!found) return;
    const nextHead = { ...found.config };
    setHead(nextHead);
    setCharacterDraftDirty(true);
    setActivePresetId(null);
    pushAppearance(nextHead, accessories, externalConfig, externalAsset);
  };

  const handleChangeBodyConfig = (next: BodyConfig) => {
    const clean = sanitizeBodyConfig(next);
    setBodyConfig(clean);
    setSkinColor(clean.skinColor);
    setBodyScale(clean.bodyScale);
    setCharacterDraftDirty(true);
    setActivePresetId(null);
    viewportRef.current?.setBodyAndOutfit(clean, outfitConfig, activeOutfitGlbAsset);
  };

  const handleChangeOutfitConfig = (next: OutfitConfig) => {
    const clean = sanitizeOutfitConfig(next);
    const glbAsset = clean.customGlb?.assetId
      ? outfitGlbCacheRef.current.get(clean.customGlb.assetId) ?? activeOutfitGlbAsset
      : null;
    setOutfitConfig(clean);
    setActiveOutfitGlbAsset(clean.customGlb ? glbAsset : null);
    setOutfitStyle(clean.presetId ?? 'custom');
    setCharacterDraftDirty(true);
    setActivePresetId(null);
    viewportRef.current?.setBodyAndOutfit(bodyConfig, clean, clean.customGlb ? glbAsset : null);
  };

  const handleApplyOutfitPreset = (preset: OutfitPreset) => {
    const clonedCfg = sanitizeOutfitConfig({
      ...preset.config,
      presetId: preset.outfitId,
    });
    const glbAsset = clonedCfg.customGlb?.assetId
      ? outfitGlbCacheRef.current.get(clonedCfg.customGlb.assetId) ?? null
      : null;
    setOutfitConfig(clonedCfg);
    setActiveOutfitId(preset.outfitId);
    setActiveOutfitGlbAsset(glbAsset);
    setOutfitStyle(preset.outfitId);
    setCharacterDraftDirty(true);
    setOutfitAssetError(null);
    viewportRef.current?.setBodyAndOutfit(bodyConfig, clonedCfg, glbAsset);
  };

  const handleSaveOutfitPreset = (name: string, category: OutfitCategory) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const newId = `outfit-custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const thumb = getOutfitThumbnail(outfitConfig, bodyConfig.skinColor);
    const now = Date.now();
    const newPreset: OutfitPreset = {
      outfitId: newId,
      name: trimmed,
      category,
      thumbnail: thumb,
      config: sanitizeOutfitConfig({ ...outfitConfig, presetId: newId }),
      compatibleRig: 'R15',
      isBuiltIn: false,
      ownerCharacterId: activeCharacterIdRef.current,
      createdAt: now,
      updatedAt: now,
    };

    const nextLib = [...outfitLibraryRef.current, newPreset];
    outfitLibraryRef.current = nextLib;
    setOutfitLibrary(nextLib);
    void trackIdbWrite(() => saveOutfitLibraryData(nextLib)).catch(() => {});

    // Also attach preset copy to active unlocked character
    if (!isActiveCharacterLocked) {
      const nextChars = charactersRef.current.map((c) =>
        c.id === activeCharacterIdRef.current
          ? { ...c, savedOutfits: [...c.savedOutfits, newPreset], activeOutfitId: newId }
          : c
      );
      charactersRef.current = nextChars;
      setCharacters(nextChars);
      persistCharactersList(nextChars);
    }
    setActiveOutfitId(newId);
    setOutfitConfig(newPreset.config);
    setProfileTransferNotice(`Preset pakaian "${trimmed}" tersimpan di Clothing Library.`);
    window.setTimeout(() => setProfileTransferNotice(null), 2200);
  };

  const handleDeleteOutfitPreset = (outfitId: string) => {
    const nextLib = outfitLibraryRef.current.filter((o) => o.outfitId !== outfitId);
    outfitLibraryRef.current = nextLib;
    setOutfitLibrary(nextLib);
    void trackIdbWrite(() => saveOutfitLibraryData(nextLib)).catch(() => {});
  };

  const handleResetCharacterOutfitOnly = () => {
    const targetIsLumi = isActiveCharacterLocked;
    const baseOutfit = sanitizeOutfitConfig(
      targetIsLumi ? LUMI_DEFAULT_OUTFIT_CONFIG : NEUTRAL_STARTER_OUTFIT_CONFIG
    );
    setOutfitConfig(baseOutfit);
    setActiveOutfitId(baseOutfit.presetId);
    setActiveOutfitGlbAsset(null);
    setOutfitStyle(baseOutfit.presetId ?? 'reset');
    setOutfitAssetError(null);
    setCharacterDraftDirty(!targetIsLumi);
    viewportRef.current?.setBodyAndOutfit(bodyConfig, baseOutfit, null);
  };

  const handleUploadCustomOutfitPng = async (file: File) => {
    const targetCharId = activeCharacterIdRef.current;
    const targetCharName = activeCharacter.name;
    setOutfitAssetError(null);
    try {
      if (!file.name.toLowerCase().endsWith('.png') && file.type !== 'image/png') {
        throw new Error('Tekstur pakaian kustom wajib berformat PNG (.png).');
      }
      if (file.size > 12 * 1024 * 1024) {
        throw new Error('Ukuran PNG tekstur pakaian melebihi batas 12 MB.');
      }
      const buffer = await file.arrayBuffer();
      const assetId = `asset-outfit-png-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const { width, height } = await decodeAndRegisterClothingPng(assetId, buffer);
      const hash = await computeShortContentHash(buffer);

      const rec: StoredStudioAssetRecord = {
        id: assetId,
        kind: 'outfit_png',
        ownerCharacterId: targetCharId,
        name: file.name,
        fileName: file.name,
        mimeType: 'image/png',
        buffer,
        width,
        height,
        sha256Like: hash,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      await trackIdbWrite(() => saveStudioAsset(rec));
      binaryAssetsRef.current.set(rec.id, rec);

      if (activeCharacterIdRef.current !== targetCharId) {
        setOutfitAssetError(
          `Target berpindah selama proses unggah PNG. Aset disimpan untuk ${targetCharName} (${targetCharId}) dan tidak dipasang otomatis ke karakter aktif.`
        );
        return;
      }

      const nextOutfit = sanitizeOutfitConfig({
        ...outfitConfig,
        fullSetStyle: outfitConfig.fullSetStyle === 'lumi_pastel_default' ? 'none' : outfitConfig.fullSetStyle,
        customTexture: {
          assetId,
          fileName: file.name,
          target: 'top',
          offsetX: 0,
          offsetY: 0,
          scale: 1,
          rotationDeg: 0,
        },
      });
      handleChangeOutfitConfig(nextOutfit);
    } catch (err) {
      setOutfitAssetError(err instanceof Error ? err.message : 'Gagal memuat PNG pakaian kustom.');
    }
  };

  const handleUploadCustomOutfitGlb = async (file: File) => {
    const targetCharId = activeCharacterIdRef.current;
    const targetCharName = activeCharacter.name;
    setOutfitAssetError(null);
    try {
      const buffer = await file.arrayBuffer();
      const loaded = await validateAndLoadOutfitGlb(buffer.slice(0), file.name);
      const assetId = `asset-outfit-glb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const hash = await computeShortContentHash(buffer);

      const rec: StoredStudioAssetRecord = {
        id: assetId,
        kind: 'outfit_glb',
        ownerCharacterId: targetCharId,
        name: file.name,
        fileName: file.name,
        mimeType: file.type || 'model/gltf-binary',
        buffer,
        sha256Like: hash,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      await trackIdbWrite(() => saveStudioAsset(rec));
      binaryAssetsRef.current.set(rec.id, rec);
      outfitGlbCacheRef.current.set(assetId, loaded);

      if (activeCharacterIdRef.current !== targetCharId) {
        setOutfitAssetError(
          `Target berpindah selama proses unggah GLB. Model 3D pakaian disimpan ke ${targetCharName} (${targetCharId}) dan tidak dipasang ke karakter aktif.`
        );
        return;
      }

      const nextOutfit = sanitizeOutfitConfig({
        ...outfitConfig,
        fullSetStyle: outfitConfig.fullSetStyle === 'lumi_pastel_default' ? 'none' : outfitConfig.fullSetStyle,
        customGlb: {
          assetId,
          fileName: file.name,
          attachBone: 'torso',
          posX: 0,
          posY: 0,
          posZ: 0,
          rotXDeg: 0,
          rotYDeg: 0,
          rotZDeg: 0,
          scale: 1,
          scaleX: 1,
          scaleY: 1,
          scaleZ: 1,
          lockAspectRatio: true,
        },
      });
      setOutfitConfig(nextOutfit);
      setActiveOutfitGlbAsset(loaded);
      setCharacterDraftDirty(true);
      viewportRef.current?.setBodyAndOutfit(bodyConfig, nextOutfit, loaded);
    } catch (err) {
      setOutfitAssetError(
        err instanceof Error ? err.message : 'Gagal memuat model 3D pakaian (.glb/.gltf).'
      );
    }
  };

  // ===========================================================================
  // HAIR GLB PRESERVED HANDLERS (WITH ASYNC TARGET CHARACTER BINDING)
  // ===========================================================================
  const handleUnequipExternalHair = () => {
    if (externalConfig.enabled && externalConfig.activeId) {
      flushActiveGlbRecordNow(externalConfig, false);
    }
    const nextExt: ExternalHairConfig = { ...DEFAULT_EXTERNAL_HAIR_CONFIG };
    activeGlbRecordRef.current = null;
    setExternalAsset(null);
    setExternalConfig(nextExt);
    setEditingImportedId(null);
    setActivePresetId(null);
    setCharacterDraftDirty(true);
    pushAppearance(head, accessories, nextExt, null);
    commitSessionSnapshotNow({
      externalConfig: nextExt,
      editingImportedId: null,
      activePresetId: null,
    });
  };

  const handleAccessoriesChange = (next: AccessoryConfig) => {
    setAccessories(next);
    setCharacterDraftDirty(true);
    setActivePresetId(null);
    pushAppearance(head, next, externalConfig, externalAsset);
  };

  const handleExternalConfigChange = (next: ExternalHairConfig) => {
    const sanitized = sanitizeExternalHairConfig(next);
    setExternalConfig(sanitized);
    setCharacterDraftDirty(true);
    setActivePresetId(null);
    if (sanitized.activeId) {
      const targetItem = storedHairsRef.current.find((item) => item.id === sanitized.activeId);
      if (targetItem && !targetItem.isBundled) {
        const updatedItem: StoredGlbHairRecord = { ...targetItem, config: sanitized };
        const updatedList = storedHairsRef.current.map((item) =>
          item.id === targetItem.id ? updatedItem : item
        );
        storedHairsRef.current = updatedList;
        setStoredHairs(updatedList);
        if (activeGlbRecordRef.current?.id === targetItem.id) {
          activeGlbRecordRef.current = updatedItem;
        }
      }
    }
    pushAppearance(head, accessories, sanitized, externalAsset);
  };

  const handleUploadExternalFile = async (file: File) => {
    const targetCharId = activeCharacterIdRef.current;
    const targetCharName = activeCharacter.name;

    if (externalConfig.enabled && externalConfig.activeId) {
      flushActiveGlbRecordNow(externalConfig, false);
    }
    setExternalLoading(true);
    setExternalError(null);
    try {
      const lower = file.name.toLowerCase();
      if (!lower.endsWith('.glb') && !lower.endsWith('.gltf')) {
        throw new Error('Format file harus .glb atau .gltf.');
      }
      const buffer = await file.arrayBuffer();
      const loaded = await loadExternalHairFromBuffer(buffer.slice(0), file.name);
      const id = `glb-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const targetCharProfile =
        charactersRef.current.find((c) => c.id === targetCharId) ?? null;

      if (!targetCharProfile) {
        loaded.dispose();
        setExternalError(
          `Impor rambut "${file.name}" dibatalkan karena karakter tujuan (${targetCharName}) telah dihapus.`
        );
        return;
      }

      const autoCfg = createAutoFittedExternalConfig(
        {
          enabled: true,
          activeId: id,
          fileName: file.name,
        },
        loaded
      );
      const thumbnail = getExternalHairThumbnail(targetCharProfile.head, loaded, autoCfg);
      const now = Date.now();
      const record: StoredGlbHairRecord = {
        id,
        name: cleanGlbDisplayName(file.name),
        fileName: file.name,
        mimeType: file.type || 'model/gltf-binary',
        buffer,
        config: autoCfg,
        thumbnail,
        ownerPresetId: targetCharId !== STANDARD_MAIN_PRESET_ID ? targetCharId : undefined,
        createdAt: now,
        updatedAt: now,
        isBundled: false,
      };

      await trackIdbWrite(() => saveStoredGlbHair(record));
      assetCacheRef.current.set(id, loaded);
      const nextStored = [...storedHairsRef.current, record];
      storedHairsRef.current = nextStored;
      setStoredHairs(nextStored);

      // Strict ID binding check: do NOT auto-mount onto newly switched character!
      if (activeCharacterIdRef.current !== targetCharId) {
        setExternalError(
          `Karakter berpindah saat impor GLB. Rambut "${record.name}" disimpan untuk ${targetCharName} (${targetCharId}) dan tidak dipasang otomatis ke karakter yang sekarang aktif.`
        );
        return;
      }

      activeGlbRecordRef.current = record;
      const clearedAcc: AccessoryConfig = { ...EMPTY_ACCESSORY_CONFIG };
      setAccessories(clearedAcc);
      setExternalAsset(loaded);
      setExternalConfig(autoCfg);
      setEditingImportedId(null);
      setActivePresetId(null);
      setCharacterDraftDirty(true);
      pushAppearance(head, clearedAcc, autoCfg, loaded);
      commitSessionSnapshotNow({
        accessories: clearedAcc,
        externalConfig: autoCfg,
        editingImportedId: null,
        activePresetId: null,
      });
    } catch (err) {
      setExternalError(err instanceof Error ? err.message : 'Gagal memuat aset rambut 3D.');
    } finally {
      setExternalLoading(false);
    }
  };

  const handleSelectImportedHair = async (id: string) => {
    const targetCharId = activeCharacterIdRef.current;
    if (externalConfig.enabled && externalConfig.activeId && externalConfig.activeId !== id) {
      flushActiveGlbRecordNow(externalConfig, false);
    }
    const record = storedHairsRef.current.find((item) => item.id === id);
    if (!record) return;
    setExternalLoading(true);
    setExternalError(null);
    try {
      const loaded = await getOrLoadCachedAsset(record);
      if (activeCharacterIdRef.current !== targetCharId) return;
      const clearedAcc: AccessoryConfig = { ...EMPTY_ACCESSORY_CONFIG };
      const nextCfg = sanitizeExternalHairConfig({
        ...record.config,
        enabled: true,
        activeId: record.id,
        fileName: record.fileName,
      });
      activeGlbRecordRef.current = record;
      setAccessories(clearedAcc);
      setExternalAsset(loaded);
      setExternalConfig(nextCfg);
      setActivePresetId(null);
      setCharacterDraftDirty(true);
      pushAppearance(head, clearedAcc, nextCfg, loaded);
      commitSessionSnapshotNow({
        accessories: clearedAcc,
        externalConfig: nextCfg,
        activePresetId: null,
      });
    } catch (err) {
      setExternalError(err instanceof Error ? err.message : 'Gagal memuat rambut tersimpan.');
    } finally {
      setExternalLoading(false);
    }
  };

  const handleStartEditImportedHair = async (id: string) => {
    if (!externalConfig.enabled || externalConfig.activeId !== id) {
      await handleSelectImportedHair(id);
    }
    setEditingImportedId(id);
  };

  const handleAutoFitExternalHair = () => {
    if (!externalAsset || !externalConfig.activeId) return;
    const fitted = createAutoFittedExternalConfig(
      {
        enabled: true,
        activeId: externalConfig.activeId,
        fileName: externalConfig.fileName,
        materialMode: externalConfig.materialMode,
        color: externalConfig.color,
        roughness: externalConfig.roughness,
        metalness: externalConfig.metalness,
      },
      externalAsset
    );
    const prevValidation = validateExternalHairFit(externalAsset, externalConfig, head);
    const nextValidation = validateExternalHairFit(externalAsset, fitted, head);
    if (prevValidation.score > nextValidation.score && prevValidation.score >= 85) {
      setExternalError('Pengaturan rambut saat ini dipertahankan karena sudah lebih pas.');
      return;
    }
    setExternalError(null);
    handleExternalConfigChange(fitted);
  };

  const handleResetExternalTransform = () => {
    if (!externalConfig.activeId) return;
    const isPermanentDefault =
      externalConfig.activeId === defaultStandardPresetRef.current.externalConfig?.activeId &&
      defaultStandardPresetRef.current.externalConfig;
    const resetCfg = isPermanentDefault
      ? sanitizeExternalHairConfig({
          ...defaultStandardPresetRef.current.externalConfig!,
          enabled: true,
        })
      : createAutoFittedExternalConfig(
          {
            enabled: true,
            activeId: externalConfig.activeId,
            fileName: externalConfig.fileName,
            materialMode: externalConfig.materialMode,
            color: externalConfig.color,
            roughness: externalConfig.roughness,
            metalness: externalConfig.metalness,
          },
          externalAsset
        );
    handleExternalConfigChange(resetCfg);
  };

  const handleSaveExternalSettings = async () => {
    const targetId = editingImportedId ?? externalConfig.activeId;
    if (!targetId) return;
    const existing = storedHairsRef.current.find((r) => r.id === targetId);
    if (!existing) return;

    try {
      if (existing.isBundled) {
        const customId = `glb-custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        const forkedAsset = await loadExternalHairFromBuffer(
          existing.buffer.slice(0),
          existing.fileName
        );
        const nextCfg = sanitizeExternalHairConfig({
          ...externalConfig,
          enabled: true,
          activeId: customId,
          fileName: existing.fileName,
        });
        const updatedThumb = getExternalHairThumbnail(head, forkedAsset, nextCfg);
        const now = Date.now();
        const forkedRecord: StoredGlbHairRecord = {
          id: customId,
          name: `${existing.name} (Kustom)`,
          fileName: existing.fileName,
          mimeType: existing.mimeType,
          buffer: existing.buffer.slice(0),
          config: nextCfg,
          thumbnail: updatedThumb,
          ownerPresetId:
            activeCharacterIdRef.current !== STANDARD_MAIN_PRESET_ID
              ? activeCharacterIdRef.current
              : undefined,
          createdAt: now,
          updatedAt: now,
          isBundled: false,
        };
        window.clearTimeout(glbConfigSyncTimerRef.current);
        pendingGlbDebounceRef.current = false;
        assetCacheRef.current.set(customId, forkedAsset);
        await trackIdbWrite(() => saveStoredGlbHair(forkedRecord));
        const updatedList = [...storedHairsRef.current, forkedRecord];
        storedHairsRef.current = updatedList;
        setStoredHairs(updatedList);
        activeGlbRecordRef.current = forkedRecord;
        setExternalAsset(forkedAsset);
        setExternalConfig(nextCfg);
        setEditingImportedId(customId);
        setActivePresetId(null);
        pushAppearance(head, accessories, nextCfg, forkedAsset);
        commitSessionSnapshotNow({
          externalConfig: nextCfg,
          editingImportedId: customId,
          activePresetId: null,
        });
        setImportedSavedNotice(true);
        window.setTimeout(() => setImportedSavedNotice(false), 1600);
        return;
      }

      const asset = await getOrLoadCachedAsset(existing);
      const nextCfg = sanitizeExternalHairConfig({
        ...externalConfig,
        enabled: true,
        activeId: targetId,
        fileName: existing.fileName,
      });
      const updatedThumb = getExternalHairThumbnail(head, asset, nextCfg);
      const updatedRecord: StoredGlbHairRecord = {
        ...existing,
        config: nextCfg,
        thumbnail: updatedThumb,
        updatedAt: Date.now(),
      };
      window.clearTimeout(glbConfigSyncTimerRef.current);
      pendingGlbDebounceRef.current = false;
      await trackIdbWrite(() => saveStoredGlbHair(updatedRecord));
      const updatedList = storedHairsRef.current.map((r) =>
        r.id === targetId ? updatedRecord : r
      );
      storedHairsRef.current = updatedList;
      setStoredHairs(updatedList);
      if (activeGlbRecordRef.current?.id === updatedRecord.id) {
        activeGlbRecordRef.current = updatedRecord;
      }
      commitSessionSnapshotNow({ externalConfig: nextCfg });
      setImportedSavedNotice(true);
      window.setTimeout(() => setImportedSavedNotice(false), 1600);
    } catch (err) {
      setExternalError(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan rambut.');
    }
  };

  const handleRenameImportedHair = async (id: string, nextName: string) => {
    const existing = storedHairsRef.current.find((r) => r.id === id);
    if (!existing || existing.isBundled) return;
    const updatedRecord: StoredGlbHairRecord = {
      ...existing,
      name: nextName,
      updatedAt: Date.now(),
    };
    try {
      await trackIdbWrite(() => saveStoredGlbHair(updatedRecord));
      const updatedList = storedHairsRef.current.map((r) => (r.id === id ? updatedRecord : r));
      storedHairsRef.current = updatedList;
      setStoredHairs(updatedList);
      if (activeGlbRecordRef.current?.id === updatedRecord.id) {
        activeGlbRecordRef.current = updatedRecord;
      }
    } catch (err) {
      setExternalError(err instanceof Error ? err.message : 'Gagal mengganti nama rambut.');
    }
  };

  const handleDeleteImportedHair = async (id: string) => {
    const existing = storedHairsRef.current.find((r) => r.id === id);
    if (!existing || existing.isBundled) return;
    if (externalConfig.activeId === id) {
      window.clearTimeout(glbConfigSyncTimerRef.current);
      pendingGlbDebounceRef.current = false;
    }
    try {
      await trackIdbWrite(() => deleteStoredGlbHair(id));
    } catch (err) {
      setExternalError(
        err instanceof Error ? err.message : 'Gagal menghapus rambut dari penyimpanan.'
      );
      return;
    }

    const cached = assetCacheRef.current.get(id);
    if (cached) {
      cached.dispose();
      assetCacheRef.current.delete(id);
    }

    const nextStored = storedHairsRef.current.filter((r) => r.id !== id);
    storedHairsRef.current = nextStored;
    setStoredHairs(nextStored);
    const nextEditId = editingImportedId === id ? null : editingImportedId;
    if (editingImportedId === id) {
      setEditingImportedId(null);
    }
    if (externalConfig.activeId === id) {
      const nextCfg: ExternalHairConfig = { ...DEFAULT_EXTERNAL_HAIR_CONFIG };
      activeGlbRecordRef.current = null;
      setExternalAsset(null);
      setExternalConfig(nextCfg);
      pushAppearance(head, accessories, nextCfg, null);
      commitSessionSnapshotNow({
        externalConfig: nextCfg,
        editingImportedId: nextEditId,
      });
    }
  };

  // ===========================================================================
  // FACE LIBRARY, CUSTOM FACE CONTROLS & CUSTOM PNG HANDLERS
  // ===========================================================================
  const handleFaceStyleChange = (next: FaceStyleId) => {
    setFaceStyle(next);
    setCharacterDraftDirty(true);
    setActivePresetId(null);
    viewportRef.current?.setFaceConfig(next, eyeConfig);
  };

  const handleEyeConfigChange = (next: EyeCustomConfig) => {
    setEyeConfig(next);
    setCharacterDraftDirty(true);
    setActivePresetId(null);
    viewportRef.current?.setFaceConfig(faceStyle, next);
  };

  const handleResetEyeConfig = () => {
    const next = sanitizeEyeCustomConfig({
      ...DEFAULT_EYE_CUSTOM_CONFIG,
      skinColor: bodyConfig.skinColor,
    });
    setEyeConfig(next);
    setGaze({ x: 0, y: 0 });
    setCharacterDraftDirty(true);
    setActivePresetId(null);
    viewportRef.current?.setFaceConfig(faceStyle, next);
    viewportRef.current?.setGaze(0, 0);
  };

  const handleApplyBuiltInFacePreset = (preset: BuiltInFacePreset) => {
    const nextStyle = sanitizeFaceStyle(preset.faceStyle);
    const nextEye = sanitizeEyeCustomConfig({
      ...preset.eyeConfig,
      skinColor: bodyConfig.skinColor,
      customFacePng: null,
    });
    setFaceStyle(nextStyle);
    setEyeConfig(nextEye);
    setCharacterDraftDirty(true);
    setFacePngError(null);
    if (preset.suggestedHeadShape) {
      const foundHead = HEAD_SHAPE_PRESETS.find((h) => h.id === preset.suggestedHeadShape);
      if (foundHead) {
        const nextHead = { ...foundHead.config };
        setHead(nextHead);
        pushAppearance(nextHead, accessories, externalConfig, externalAsset);
      }
    }
    viewportRef.current?.setFaceConfig(nextStyle, nextEye);
  };

  const handleApplySavedFacePreset = (preset: FaceLibraryPreset) => {
    const nextStyle = sanitizeFaceStyle(preset.faceStyle);
    const nextEye = sanitizeEyeCustomConfig({
      ...preset.eyeConfig,
      skinColor: bodyConfig.skinColor,
    });
    setFaceStyle(nextStyle);
    setEyeConfig(nextEye);
    setCharacterDraftDirty(true);
    viewportRef.current?.setFaceConfig(nextStyle, nextEye);
  };

  const handleSaveNewFacePreset = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const newId = `face-custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const clonedEye = sanitizeEyeCustomConfig({ ...eyeConfig });
    const thumb = getFaceThumbnail(head, faceStyle, clonedEye);
    const newFace: FaceLibraryPreset = {
      id: newId,
      name: trimmed,
      group: 'Kustom',
      thumbnail: thumb,
      faceStyle,
      eyeConfig: clonedEye,
      headShapeHint: head.shape,
      isBuiltIn: false,
      ownerCharacterId: activeCharacterIdRef.current,
      createdAt: Date.now(),
    };
    const nextLib = [...faceLibraryRef.current, newFace];
    faceLibraryRef.current = nextLib;
    setFaceLibrary(nextLib);
    void trackIdbWrite(() => saveFaceLibraryData(nextLib)).catch(() => {});
    setProfileTransferNotice(`Wajah "${trimmed}" tersimpan di Face Library.`);
    window.setTimeout(() => setProfileTransferNotice(null), 2200);
  };

  const handleDeleteSavedFacePreset = (id: string) => {
    const nextLib = faceLibraryRef.current.filter((f) => f.id !== id);
    faceLibraryRef.current = nextLib;
    setFaceLibrary(nextLib);
    void trackIdbWrite(() => saveFaceLibraryData(nextLib)).catch(() => {});
  };

  const handleUploadCustomFacePng = async (file: File) => {
    const targetCharId = activeCharacterIdRef.current;
    const targetCharName = activeCharacter.name;
    setFacePngError(null);
    try {
      if (!file.name.toLowerCase().endsWith('.png') && file.type !== 'image/png') {
        throw new Error('Wajah kustom wajib berformat PNG transparan (.png).');
      }
      if (file.size > 10 * 1024 * 1024) {
        throw new Error('Ukuran file PNG wajah melebihi batas 10 MB.');
      }
      const buffer = await file.arrayBuffer();
      const assetId = `asset-face-png-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const { width, height } = await decodeAndRegisterFacePng(assetId, buffer);
      const hash = await computeShortContentHash(buffer);

      const rec: StoredStudioAssetRecord = {
        id: assetId,
        kind: 'face_png',
        ownerCharacterId: targetCharId,
        name: file.name,
        fileName: file.name,
        mimeType: 'image/png',
        buffer,
        width,
        height,
        sha256Like: hash,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      await trackIdbWrite(() => saveStudioAsset(rec));
      binaryAssetsRef.current.set(rec.id, rec);

      if (activeCharacterIdRef.current !== targetCharId) {
        setFacePngError(
          `Target berpindah selama unggah PNG wajah. Aset disimpan untuk ${targetCharName} (${targetCharId}) dan tidak diterapkan ke karakter aktif.`
        );
        return;
      }

      const nextEye = sanitizeEyeCustomConfig({
        ...eyeConfig,
        customFacePng: {
          assetId,
          fileName: file.name,
          offsetX: 0,
          offsetY: 0,
          scale: 1,
          rotationDeg: 0,
          mode: 'static',
        },
      });
      setEyeConfig(nextEye);
      setCharacterDraftDirty(true);
      viewportRef.current?.setFaceConfig(faceStyle, nextEye);
    } catch (err) {
      setFacePngError(err instanceof Error ? err.message : 'Gagal memuat PNG wajah kustom.');
    }
  };

  const handleClearCustomFacePng = () => {
    const nextEye = sanitizeEyeCustomConfig({
      ...eyeConfig,
      customFacePng: null,
    });
    setEyeConfig(nextEye);
    setCharacterDraftDirty(true);
    setFacePngError(null);
    viewportRef.current?.setFaceConfig(faceStyle, nextEye);
  };

  const handleGazeChange = (gx: number, gy: number) => {
    setGaze({ x: gx, y: gy });
    viewportRef.current?.setGaze(gx, gy);
  };

  const handleTriggerBlink = () => {
    viewportRef.current?.triggerBlink();
  };

  const handleToggleAutoBlink = () => {
    const next = !autoBlink;
    setAutoBlink(next);
    viewportRef.current?.setAutoBlink(next);
  };

  // ===========================================================================
  // PRESETS, IMPORT/EXPORT JSON, FULL STUDIO BACKUP ZIP & RESTORE ZIP
  // ===========================================================================
  const applyPresetAppearance = useCallback(
    async (preset: CharacterPreset) => {
      if (preset.locked || preset.id === STANDARD_MAIN_PRESET_ID) {
        await applyCharacterProfileToEditor(authoritativeLumiRef.current);
        return;
      }
      if (externalConfig.enabled && externalConfig.activeId) {
        flushActiveGlbRecordNow(externalConfig, false);
      }
      const cloned = clonePresetData(preset);

      let nextExt: ExternalHairConfig = { ...DEFAULT_EXTERNAL_HAIR_CONFIG };
      let nextAsset: LoadedExternalHairAsset | null = null;
      let nextGlbRec: StoredGlbHairRecord | null = null;
      const nextAcc: AccessoryConfig = cloned.accessories;

      if (cloned.externalConfig?.enabled && cloned.externalConfig.activeId) {
        const targetId = cloned.externalConfig.activeId;
        let rec =
          (cloned.glbRecord && cloned.glbRecord.id === targetId ? cloned.glbRecord : null) ??
          storedHairsRef.current.find((r) => r.id === targetId) ??
          bundledRecordsRef.current.find((r) => r.id === targetId) ??
          null;
        if (!rec) {
          const bundled = await loadBundledGlbHairRecords();
          if (bundled.records.length > 0) {
            bundledRecordsRef.current = bundled.records;
            rec = bundled.records.find((r) => r.id === targetId) ?? null;
          }
        }
        if (rec && !storedHairsRef.current.some((r) => r.id === rec!.id)) {
          const nextStored = [...storedHairsRef.current, rec];
          storedHairsRef.current = nextStored;
          setStoredHairs(nextStored);
          void trackIdbWrite(() => saveStoredGlbHair(rec!)).catch(() => {});
        }
        if (rec) {
          try {
            nextAsset = await getOrLoadCachedAsset(rec);
            nextGlbRec = rec;
            nextExt = sanitizeExternalHairConfig({
              ...cloned.externalConfig,
              enabled: true,
              activeId: rec.id,
              fileName: rec.fileName,
            });
          } catch {
            nextAsset = null;
            nextGlbRec = null;
            nextExt = { ...DEFAULT_EXTERNAL_HAIR_CONFIG };
          }
        }
      }

      activeGlbRecordRef.current = nextGlbRec;
      setHead(cloned.head);
      setAccessories(nextAcc);
      setFaceStyle(cloned.faceStyle);
      setEyeConfig(cloned.eyeConfig);
      setGaze(cloned.gaze);
      setAutoBlink(cloned.autoBlink);
      setExpression(cloned.expression);
      setSkinColor(cloned.skinColor);
      setOutfitStyle(cloned.outfitStyle);
      setBodyScale(cloned.bodyScale);
      setExternalAsset(nextAsset);
      setExternalConfig(nextExt);
      setMotionMode(cloned.motionMode);
      setActiveView(cloned.camera.activeView);
      setCameraPose({
        pos: [...cloned.camera.pos],
        target: [...cloned.camera.target],
      });
      const camHud = computeCameraHudMetrics(cloned.camera.pos, cloned.camera.target);
      setAzimuthDeg(camHud.azimuthDeg);
      setDistance(camHud.distance);
      setEditingImportedId(null);
      setActivePresetId(preset.id);
      setCharacterDraftDirty(true);

      pushAppearance(cloned.head, nextAcc, nextExt, nextAsset);
      viewportRef.current?.setFaceConfig(cloned.faceStyle, cloned.eyeConfig);
      viewportRef.current?.setGaze(cloned.gaze.x, cloned.gaze.y);
      viewportRef.current?.setAutoBlink(cloned.autoBlink);
      viewportRef.current?.setExpressionPreset(cloned.expression);
      viewportRef.current?.setMotionMode(cloned.motionMode);
      viewportRef.current?.setCameraPose(cloned.camera.pos, cloned.camera.target);

      commitSessionSnapshotNow({
        head: cloned.head,
        accessories: nextAcc,
        faceStyle: cloned.faceStyle,
        eyeConfig: cloned.eyeConfig,
        gaze: cloned.gaze,
        autoBlink: cloned.autoBlink,
        expression: cloned.expression,
        skinColor: cloned.skinColor,
        outfitStyle: cloned.outfitStyle,
        bodyScale: cloned.bodyScale,
        externalConfig: nextExt,
        motionMode: cloned.motionMode,
        camera: {
          pos: [...cloned.camera.pos],
          target: [...cloned.camera.target],
          activeView: cloned.camera.activeView,
        },
        editingImportedId: null,
        activePresetId: preset.id,
      });
    },
    [
      applyCharacterProfileToEditor,
      commitSessionSnapshotNow,
      externalConfig,
      flushActiveGlbRecordNow,
      getOrLoadCachedAsset,
      pushAppearance,
      trackIdbWrite,
    ]
  );

  const handleCapturePreviewToStandardPreset = async () => {
    if (activeCharacterIdRef.current !== STANDARD_MAIN_PRESET_ID) {
      setProfileTransferError(
        'Pilih karakter "Lumi - Standar Utama" terlebih dahulu untuk menyimpan permanen Lumi ke source code.'
      );
      return;
    }
    if (externalConfig.enabled && externalConfig.activeId) {
      flushActiveGlbRecordNow(externalConfig, false);
    }
    const liveCam = viewportRef.current?.getCameraPose();
    const currentSnap: StudioSessionSnapshot = {
      ...latestSnapshotRef.current,
      updatedAt: Date.now(),
      head,
      accessories,
      faceStyle,
      eyeConfig,
      gaze,
      autoBlink,
      expression,
      externalConfig,
      skinColor,
      outfitStyle,
      bodyScale,
      motionMode,
      outlineOn: false,
      showReference: false,
      camera: {
        pos: liveCam ? liveCam.pos : cameraPose.pos,
        target: liveCam ? liveCam.target : cameraPose.target,
        activeView,
      },
    };

    const activeGlb =
      currentSnap.externalConfig.enabled && currentSnap.externalConfig.activeId
        ? findGlbRecordById(currentSnap.externalConfig.activeId)
        : null;

    const updatedStandard = buildPresetFromSnapshot(
      STANDARD_MAIN_PRESET_ID,
      STANDARD_MAIN_PRESET_NAME,
      true,
      currentSnap,
      activeGlb
    );

    try {
      const commitRes = await commitPermanentCharacterToSource(currentSnap, activeGlb);
      const finalStandard: CharacterPreset =
        commitRes.persistedToSource && typeof commitRes.schemaVersion === 'number'
          ? { ...updatedStandard, schemaVersion: commitRes.schemaVersion }
          : updatedStandard;

      await trackIdbWrite(() => saveStandardMainPresetToStorage(finalStandard));
      setPresets((prev) => {
        const hasStd = prev.some((p) => p.id === STANDARD_MAIN_PRESET_ID);
        if (hasStd) {
          return prev.map((p) => (p.id === STANDARD_MAIN_PRESET_ID ? finalStandard : p));
        }
        return [finalStandard, ...prev];
      });
      setActivePresetId(STANDARD_MAIN_PRESET_ID);
      commitSessionSnapshotNow({ activePresetId: STANDARD_MAIN_PRESET_ID });
      setStandardPresetNotice(true);
      window.setTimeout(() => setStandardPresetNotice(false), 1800);
      if (commitRes.persistedToSource) {
        setProfileTransferNotice(
          'Lumi - Standar Utama beserta rambut GLB aktif berhasil ditulis permanen ke source code.'
        );
        window.setTimeout(() => setProfileTransferNotice(null), 3200);
      }
    } catch {
      // saveStatus reflects error
    }
  };

  const handleResetAll = () => {
    setResetConfirmOpen(false);
    void applyCharacterProfileToEditor(authoritativeLumiRef.current);
  };

  const handleExportPermanentCharacter = () => {
    setProfileTransferError(null);
    const liveCam = viewportRef.current?.getCameraPose();
    const lumiChar = authoritativeLumiRef.current;
    const lumiSnap: StudioSessionSnapshot = {
      ...latestSnapshotRef.current,
      updatedAt: Date.now(),
      head: lumiChar.head,
      accessories: lumiChar.accessories,
      faceStyle: lumiChar.faceStyle,
      eyeConfig: lumiChar.eyeConfig,
      gaze: lumiChar.gaze,
      autoBlink: lumiChar.autoBlink,
      expression: lumiChar.expression,
      externalConfig: lumiChar.externalConfig,
      skinColor: lumiChar.bodyConfig.skinColor,
      outfitStyle: lumiChar.outfitConfig.presetId ?? 'lumi_pastel_default',
      bodyScale: lumiChar.bodyConfig.bodyScale,
      motionMode: lumiChar.motionMode,
      camera: {
        pos: liveCam ? liveCam.pos : lumiChar.camera.pos,
        target: liveCam ? liveCam.target : lumiChar.camera.target,
        activeView: lumiChar.camera.activeView,
      },
    };
    const lumiGlb =
      lumiChar.glbRecord ??
      (lumiChar.externalConfig.activeId ? findGlbRecordById(lumiChar.externalConfig.activeId) : null);

    const zipBlob = buildFullStudioBackupZip({
      characters: charactersRef.current,
      faceLibrary: faceLibraryRef.current,
      outfitLibrary: outfitLibraryRef.current,
      episodes: episodesRef.current,
      glbHairs: storedHairsRef.current,
      binaryAssets: Array.from(binaryAssetsRef.current.values()),
      lumiSnapshot: lumiSnap,
      lumiGlb,
    });
    triggerFileDownload(zipBlob, `lumi-studio-v4-1-backup-${Date.now()}.zip`);
    setProfileTransferNotice(
      `Backup lengkap (.zip) berisi ${charactersRef.current.length} karakter, Face/Outfit Library, ${episodesRef.current.length} episode, GLB & PNG berhasil diunduh.`
    );
    window.setTimeout(() => setProfileTransferNotice(null), 3500);
  };

  const handleExportCharacterProfile = () => {
    setProfileTransferError(null);
    const liveCam = viewportRef.current?.getCameraPose();
    const char = activeCharacter;
    const currentSnap: StudioSessionSnapshot = {
      ...latestSnapshotRef.current,
      updatedAt: Date.now(),
      head,
      accessories,
      faceStyle,
      eyeConfig,
      gaze,
      autoBlink,
      expression,
      externalConfig,
      skinColor: bodyConfig.skinColor,
      outfitStyle: outfitConfig.presetId ?? 'custom',
      bodyScale: bodyConfig.bodyScale,
      motionMode,
      outlineOn: false,
      showReference: false,
      camera: {
        pos: liveCam ? liveCam.pos : cameraPose.pos,
        target: liveCam ? liveCam.target : cameraPose.target,
        activeView,
      },
    };

    const activeRec =
      currentSnap.externalConfig.enabled && currentSnap.externalConfig.activeId
        ? findGlbRecordById(currentSnap.externalConfig.activeId)
        : null;

    // Collect binary assets referenced ONLY by selected character
    const neededAssets: StoredStudioAssetRecord[] = [];
    const seenIds = new Set<string>();
    const addIfFound = (assetId?: string | null) => {
      if (!assetId || seenIds.has(assetId)) return;
      const a = binaryAssetsRef.current.get(assetId);
      if (a) {
        seenIds.add(assetId);
        neededAssets.push(a);
      }
    };
    addIfFound(eyeConfig.customFacePng?.assetId);
    addIfFound(outfitConfig.customTexture?.assetId);
    addIfFound(outfitConfig.customGlb?.assetId);
    char.savedOutfits.forEach((so) => {
      addIfFound(so.config.customTexture?.assetId);
      addIfFound(so.config.customGlb?.assetId);
    });

    const bundle = buildCharacterProfileBundle(currentSnap, activeRec, char.name, {
      characterId: char.id,
      demographics: char.demographics,
      bodyConfig,
      outfitConfig,
      savedOutfits: char.savedOutfits,
      binaryAssets: neededAssets,
    });
    const safeFileSlug = char.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'karakter';
    const jsonBlob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    triggerFileDownload(jsonBlob, `${safeFileSlug}-profile-v41.json`);
    setProfileTransferNotice(
      `Profil "${char.name}" (${char.id}) & ${neededAssets.length + (activeRec ? 1 : 0)} aset berhasil diekspor (.json).`
    );
    window.setTimeout(() => setProfileTransferNotice(null), 2800);
  };

  // Validate JSON profile first, then present 2 explicit choices (never overwrite silently!)
  const handleImportCharacterProfile = async (file: File) => {
    setProfileImporting(true);
    setProfileTransferError(null);
    setProfileTransferNotice(null);
    try {
      const text = await file.text();
      const parsed = await parseAndValidateCharacterProfileBundle(text);
      setPendingJsonImport({ fileName: file.name, parsed });
    } catch (err) {
      setProfileTransferError(
        err instanceof Error ? err.message : 'Gagal memvalidasi file profil karakter (.json).'
      );
    } finally {
      setProfileImporting(false);
    }
  };

  const commitJsonImport = async (mode: 'create_new' | 'update_selected') => {
    if (!pendingJsonImport) return;
    const { parsed } = pendingJsonImport;
    const targetSelected = charactersRef.current.find((c) => c.id === activeCharacterIdRef.current);

    if (mode === 'update_selected') {
      if (!targetSelected || targetSelected.locked || targetSelected.id === STANDARD_MAIN_PRESET_ID) {
        setProfileTransferError(
          'Tidak boleh memperbarui Lumi Standar Utama yang terkunci. Pilih "Tambahkan sebagai Karakter Baru".'
        );
        return;
      }
    }

    setProfileImporting(true);
    setProfileTransferError(null);
    try {
      const newCharId =
        mode === 'create_new'
          ? `char-import-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
          : targetSelected!.id;

      // Clone and persist any binary assets under new/target characterId namespace
      const assetIdMap = new Map<string, string>();
      for (const a of parsed.binaryAssets) {
        const clonedAssetId = `asset-imp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        assetIdMap.set(a.id, clonedAssetId);
        const rec: StoredStudioAssetRecord = {
          ...a,
          id: clonedAssetId,
          ownerCharacterId: newCharId,
          buffer: a.buffer.slice(0),
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
        await trackIdbWrite(() => saveStudioAsset(rec));
        binaryAssetsRef.current.set(rec.id, rec);
        if (rec.kind === 'face_png') {
          await decodeAndRegisterFacePng(rec.id, rec.buffer);
        } else if (rec.kind === 'outfit_png') {
          await decodeAndRegisterClothingPng(rec.id, rec.buffer);
        } else if (rec.kind === 'outfit_glb') {
          const loadedOutfit = await validateAndLoadOutfitGlb(rec.buffer.slice(0), rec.fileName);
          outfitGlbCacheRef.current.set(rec.id, loadedOutfit);
        }
      }

      let importedGlbRec: StoredGlbHairRecord | null = null;
      let nextExtCfg: ExternalHairConfig = { ...DEFAULT_EXTERNAL_HAIR_CONFIG };
      if (parsed.glbRecord && parsed.loadedAsset) {
        const safeHairId = `glb-imp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const safeConfig = sanitizeExternalHairConfig({
          ...parsed.snapshot.externalConfig,
          enabled: true,
          activeId: safeHairId,
          fileName: parsed.glbRecord.fileName,
        });
        const thumb =
          parsed.glbRecord.thumbnail ||
          getExternalHairThumbnail(parsed.snapshot.head, parsed.loadedAsset, safeConfig);
        const createdGlbRec: StoredGlbHairRecord = {
          ...parsed.glbRecord,
          id: safeHairId,
          buffer: parsed.glbRecord.buffer.slice(0),
          config: safeConfig,
          thumbnail: thumb,
          isBundled: false,
          ownerPresetId: newCharId,
          updatedAt: Date.now(),
        };
        importedGlbRec = createdGlbRec;
        assetCacheRef.current.set(safeHairId, parsed.loadedAsset);
        await trackIdbWrite(() => saveStoredGlbHair(createdGlbRec));
        const nextHairs = [...storedHairsRef.current, createdGlbRec];
        storedHairsRef.current = nextHairs;
        setStoredHairs(nextHairs);
        nextExtCfg = safeConfig;
      }

      const remappedEye = sanitizeEyeCustomConfig({
        ...parsed.snapshot.eyeConfig,
        customFacePng: parsed.snapshot.eyeConfig.customFacePng
          ? {
              ...parsed.snapshot.eyeConfig.customFacePng,
              assetId:
                assetIdMap.get(parsed.snapshot.eyeConfig.customFacePng.assetId) ??
                parsed.snapshot.eyeConfig.customFacePng.assetId,
            }
          : null,
      });

      const baseOutfit = parsed.outfitConfig ?? NEUTRAL_STARTER_OUTFIT_CONFIG;
      const remappedOutfit = sanitizeOutfitConfig({
        ...baseOutfit,
        customTexture: baseOutfit.customTexture
          ? {
              ...baseOutfit.customTexture,
              assetId: assetIdMap.get(baseOutfit.customTexture.assetId) ?? baseOutfit.customTexture.assetId,
            }
          : null,
        customGlb: baseOutfit.customGlb
          ? {
              ...baseOutfit.customGlb,
              assetId: assetIdMap.get(baseOutfit.customGlb.assetId) ?? baseOutfit.customGlb.assetId,
            }
          : null,
      });

      const importedProfile: StudioCharacterProfile = cloneCharacterProfileDeep({
        id: newCharId,
        name:
          mode === 'create_new'
            ? parsed.profileName
            : targetSelected!.name,
        locked: false,
        demographics: parsed.demographics ?? {
          gender: 'neutral',
          ageGroup: 'adult',
          bodyArchetype: 'standard',
        },
        bodyConfig: parsed.bodyConfig ?? sanitizeBodyConfig(undefined, parsed.snapshot.skinColor),
        head: parsed.snapshot.head,
        faceStyle: parsed.snapshot.faceStyle,
        eyeConfig: remappedEye,
        gaze: parsed.snapshot.gaze,
        autoBlink: parsed.snapshot.autoBlink,
        expression: parsed.snapshot.expression,
        accessories: sanitizeAccessoryConfig(parsed.snapshot.accessories),
        outfitConfig: remappedOutfit,
        activeOutfitId: remappedOutfit.presetId,
        savedOutfits: (parsed.savedOutfits ?? []).map((so) => ({
          ...so,
          ownerCharacterId: newCharId,
        })),
        hairAssetId: importedGlbRec?.id ?? null,
        externalConfig: nextExtCfg,
        glbRecord: importedGlbRec,
        motionMode: parsed.snapshot.motionMode,
        camera: parsed.snapshot.camera,
        updatedAt: Date.now(),
      });

      const nextChars =
        mode === 'create_new'
          ? [...charactersRef.current, importedProfile]
          : charactersRef.current.map((c) => (c.id === newCharId ? importedProfile : c));

      charactersRef.current = nextChars;
      setCharacters(nextChars);
      persistCharactersList(nextChars);
      setPendingJsonImport(null);
      await applyCharacterProfileToEditor(importedProfile, { preserveNotice: true });
      setProfileTransferNotice(
        mode === 'create_new'
          ? `Karakter baru "${importedProfile.name}" (${newCharId}) berhasil ditambahkan dari JSON.`
          : `Karakter "${importedProfile.name}" (${newCharId}) berhasil diperbarui dari JSON.`
      );
      window.setTimeout(() => setProfileTransferNotice(null), 3200);
    } catch (err) {
      setProfileTransferError(
        err instanceof Error ? err.message : 'Gagal menerapkan impor profil karakter (.json).'
      );
    } finally {
      setProfileImporting(false);
    }
  };

  const handleImportFullBackupZip = async (file: File) => {
    setProfileImporting(true);
    setProfileTransferError(null);
    setProfileTransferNotice(null);
    try {
      const buffer = await file.arrayBuffer();
      const parsed = await parseAndValidateFullBackupZip(
        buffer,
        charactersRef.current.map((c) => c.id),
        storedHairsRef.current.map((h) => h.id)
      );

      for (const asset of parsed.binaryAssets) {
        await trackIdbWrite(() => saveStudioAsset(asset));
        binaryAssetsRef.current.set(asset.id, asset);
        try {
          if (asset.kind === 'face_png') {
            await decodeAndRegisterFacePng(asset.id, asset.buffer);
          } else if (asset.kind === 'outfit_png') {
            await decodeAndRegisterClothingPng(asset.id, asset.buffer);
          } else if (asset.kind === 'outfit_glb') {
            const loadedGlb = await validateAndLoadOutfitGlb(asset.buffer.slice(0), asset.fileName);
            outfitGlbCacheRef.current.set(asset.id, loadedGlb);
          }
        } catch {
          // surface in summary below if invalid
        }
      }

      for (const glb of parsed.glbHairs) {
        await trackIdbWrite(() => saveStoredGlbHair(glb));
        try {
          await getOrLoadCachedAsset(glb);
        } catch {
          // ignore broken hair
        }
      }
      if (parsed.glbHairs.length > 0) {
        const mergedHairs = [...storedHairsRef.current, ...parsed.glbHairs];
        storedHairsRef.current = mergedHairs;
        setStoredHairs(mergedHairs);
      }

      if (parsed.characters.length > 0) {
        const nextChars = [
          authoritativeLumiRef.current,
          ...charactersRef.current.filter((c) => !c.locked && c.id !== STANDARD_MAIN_PRESET_ID),
          ...parsed.characters,
        ];
        charactersRef.current = nextChars;
        setCharacters(nextChars);
        persistCharactersList(nextChars);
      }

      if (parsed.faceLibrary.length > 0) {
        const existingFaceIds = new Set(faceLibraryRef.current.map((f) => f.id));
        const nextFaces = [
          ...faceLibraryRef.current,
          ...parsed.faceLibrary.filter((f) => !existingFaceIds.has(f.id)),
        ];
        faceLibraryRef.current = nextFaces;
        setFaceLibrary(nextFaces);
        void trackIdbWrite(() => saveFaceLibraryData(nextFaces)).catch(() => {});
      }

      if (parsed.outfitLibrary.length > 0) {
        const existingOutfitIds = new Set(outfitLibraryRef.current.map((o) => o.outfitId));
        const nextOutfits = [
          ...outfitLibraryRef.current,
          ...parsed.outfitLibrary.filter((o) => !existingOutfitIds.has(o.outfitId)),
        ];
        outfitLibraryRef.current = nextOutfits;
        setOutfitLibrary(nextOutfits);
        void trackIdbWrite(() => saveOutfitLibraryData(nextOutfits)).catch(() => {});
      }

      if (parsed.episodes.length > 0) {
        const existingEpIds = new Set(episodesRef.current.map((e) => e.id));
        const nextEps = [
          ...episodesRef.current,
          ...parsed.episodes.map((ep) =>
            existingEpIds.has(ep.id)
              ? { ...ep, id: `${ep.id}-zip-${Date.now()}`, title: `${ep.title} (Pulihan)` }
              : ep
          ),
        ];
        persistEpisodesList(nextEps);
      }

      const msgParts = [
        `Restore ZIP selesai: +${parsed.characters.length} karakter, +${parsed.episodes.length} episode, +${parsed.glbHairs.length} rambut GLB, +${parsed.binaryAssets.length} aset PNG/GLB.`,
      ];
      if (parsed.conflictsResolved.length > 0) {
        msgParts.push(`Penanganan konflik: ${parsed.conflictsResolved.join('; ')}`);
      }
      if (parsed.missingAssets.length > 0) {
        msgParts.push(`Peringatan aset hilang: ${parsed.missingAssets.join(', ')}`);
      }
      setProfileTransferNotice(msgParts.join(' '));
      window.setTimeout(() => setProfileTransferNotice(null), 6000);
    } catch (err) {
      setProfileTransferError(
        err instanceof Error ? err.message : 'Gagal memulihkan arsip ZIP studio.'
      );
    } finally {
      setProfileImporting(false);
    }
  };

  const handleApplyAll = async () => {
    await handleSaveCharacterDraft();
    window.clearTimeout(idbSaveTimerRef.current);
    window.clearTimeout(glbConfigSyncTimerRef.current);
    pendingSessionDebounceRef.current = false;
    pendingGlbDebounceRef.current = false;

    const liveCam = viewportRef.current?.getCameraPose();
    const current = latestSnapshotRef.current;
    const snapshot: StudioSessionSnapshot = {
      ...current,
      updatedAt: Date.now(),
      camera: {
        ...current.camera,
        pos: liveCam ? liveCam.pos : current.camera.pos,
        target: liveCam ? liveCam.target : current.camera.target,
      },
    };
    latestSnapshotRef.current = snapshot;
    saveStudioSessionToLocalSync(snapshot);
    try {
      await trackIdbWrite(() => saveStudioSessionToIdb(snapshot));
      setAppliedNotice(true);
      window.setTimeout(() => setAppliedNotice(false), 1600);
    } catch {
      // saveStatus reflects error
    }
  };

  const handleSavePreset = async (name: string) => {
    const presetId = `preset-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const liveCam = viewportRef.current?.getCameraPose();
    const activeRec =
      externalConfig.enabled && externalConfig.activeId
        ? findGlbRecordById(externalConfig.activeId)
        : null;

    let independentGlb: StoredGlbHairRecord | null = null;
    let nextExtCfg: ExternalHairConfig = { ...DEFAULT_EXTERNAL_HAIR_CONFIG };

    if (activeRec && externalConfig.enabled) {
      const charGlbId = `glb-char-${presetId}`;
      independentGlb = createIndependentGlbCopy(
        activeRec,
        charGlbId,
        externalConfig,
        presetId
      );
      nextExtCfg = independentGlb.config;
    }

    const snap: StudioSessionSnapshot = {
      ...latestSnapshotRef.current,
      updatedAt: Date.now(),
      head,
      accessories,
      faceStyle,
      eyeConfig,
      gaze,
      autoBlink,
      expression,
      externalConfig: nextExtCfg,
      skinColor,
      outfitStyle,
      bodyScale,
      motionMode,
      outlineOn: false,
      showReference: false,
      camera: {
        pos: liveCam ? liveCam.pos : cameraPose.pos,
        target: liveCam ? liveCam.target : cameraPose.target,
        activeView,
      },
    };

    const newPreset = buildPresetFromSnapshot(
      presetId,
      name,
      false,
      snap,
      independentGlb
    );

    if (independentGlb) {
      try {
        const charAsset = await loadExternalHairFromBuffer(
          independentGlb.buffer.slice(0),
          independentGlb.fileName
        );
        assetCacheRef.current.set(independentGlb.id, charAsset);
        activeGlbRecordRef.current = independentGlb;
        const nextStored = [...storedHairsRef.current, independentGlb];
        storedHairsRef.current = nextStored;
        setStoredHairs(nextStored);
        setExternalAsset(charAsset);
        setExternalConfig(nextExtCfg);
        setEditingImportedId(null);
        pushAppearance(head, accessories, nextExtCfg, charAsset);
        void trackIdbWrite(() => saveStoredGlbHair(independentGlb!)).catch(() => {});
      } catch {
        // Fallback
      }
    }

    const next = [...presetsRef.current, newPreset];
    presetsRef.current = next;
    setPresets(next);
    setActivePresetId(newPreset.id);
    persistCustomPresetsLocal(next);
    void trackIdbWrite(() => saveCustomPresetsToIdb(next)).catch(() => {});
    commitSessionSnapshotNow({
      externalConfig: nextExtCfg,
      editingImportedId: null,
      activePresetId: newPreset.id,
    });
  };

  const handleLoadPreset = async (preset: CharacterPreset) => {
    await applyPresetAppearance(preset);
  };

  const handleDuplicatePreset = (preset: CharacterPreset) => {
    const dupId = `preset-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const cloned = clonePresetData(preset);
    const sourceGlb =
      cloned.externalConfig?.enabled && cloned.externalConfig.activeId
        ? cloned.glbRecord ?? findGlbRecordById(cloned.externalConfig.activeId)
        : null;

    let dupGlb: StoredGlbHairRecord | null = null;
    let dupExtCfg: ExternalHairConfig = { ...DEFAULT_EXTERNAL_HAIR_CONFIG };

    if (sourceGlb && cloned.externalConfig?.enabled) {
      const dupGlbId = `glb-char-${dupId}`;
      dupGlb = createIndependentGlbCopy(sourceGlb, dupGlbId, cloned.externalConfig, dupId);
      dupExtCfg = dupGlb.config;
      const nextStored = [...storedHairsRef.current, dupGlb];
      storedHairsRef.current = nextStored;
      setStoredHairs(nextStored);
      void trackIdbWrite(() => saveStoredGlbHair(dupGlb!)).catch(() => {});
    }

    const dup: CharacterPreset = {
      id: dupId,
      name: `${preset.name} (Salinan)`,
      schemaVersion: STANDARD_PRESET_SCHEMA_VERSION,
      updatedAt: Date.now(),
      head: cloned.head,
      accessories: cloned.accessories,
      faceStyle: cloned.faceStyle,
      eyeConfig: cloned.eyeConfig,
      gaze: cloned.gaze,
      autoBlink: cloned.autoBlink,
      expression: cloned.expression,
      skinColor: cloned.skinColor,
      outfitStyle: cloned.outfitStyle,
      bodyScale: cloned.bodyScale,
      motionMode: cloned.motionMode,
      outlineOn: cloned.outlineOn,
      showReference: cloned.showReference,
      camera: cloned.camera,
      externalConfig: dupExtCfg,
      glbRecord: dupGlb,
    };
    const next = [...presetsRef.current, dup];
    presetsRef.current = next;
    setPresets(next);
    persistCustomPresetsLocal(next);
    void trackIdbWrite(() => saveCustomPresetsToIdb(next)).catch(() => {});
  };

  const handleDeletePreset = (id: string) => {
    const target = presetsRef.current.find((p) => p.id === id);
    if (!target || target.locked) return;

    const ownedIds = new Set<string>();
    for (const rec of storedHairsRef.current) {
      if (rec.ownerPresetId === id) ownedIds.add(rec.id);
    }
    if (target.glbRecord?.id && target.glbRecord.ownerPresetId === id) {
      ownedIds.add(target.glbRecord.id);
    }

    const next = presetsRef.current.filter((p) => p.id !== id || p.locked);
    presetsRef.current = next;
    setPresets(next);
    if (activePresetId === id) setActivePresetId(null);
    persistCustomPresetsLocal(next);
    void trackIdbWrite(() => saveCustomPresetsToIdb(next)).catch(() => {});

    if (ownedIds.size > 0) {
      const nextStored = storedHairsRef.current.filter((r) => !ownedIds.has(r.id));
      storedHairsRef.current = nextStored;
      setStoredHairs(nextStored);
      for (const ownedId of ownedIds) {
        void trackIdbWrite(() => deleteStoredGlbHair(ownedId)).catch(() => {});
        if (externalConfig.activeId !== ownedId) {
          const cached = assetCacheRef.current.get(ownedId);
          if (cached) {
            cached.dispose();
            assetCacheRef.current.delete(ownedId);
          }
        } else if (activeGlbRecordRef.current?.id === ownedId) {
          activeGlbRecordRef.current = {
            ...activeGlbRecordRef.current,
            ownerPresetId: undefined,
          };
        }
      }
    }
  };

  // ===========================================================================
  // EPISODE / STORYBOARD MULTI-CAST & VIDEO EXPORT HANDLERS
  // ===========================================================================
  const updateEpisode = (episodeId: string, updater: (ep: StudioEpisode) => StudioEpisode) => {
    const next = episodesRef.current.map((ep) =>
      ep.id === episodeId ? updater({ ...ep, updatedAt: Date.now() }) : ep
    );
    persistEpisodesList(next);
  };

  const handleCreateEpisode = (titleInput: string) => {
    const cleanTitle = titleInput.trim() || `Episode ${episodesRef.current.length + 1}`;
    const newId = `ep-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    const newEp: StudioEpisode = {
      ...createEmptyEpisode(cleanTitle),
      id: newId,
      cast: [activeCharacterIdRef.current],
    };
    const next = [...episodesRef.current, newEp];
    persistEpisodesList(next);
    setSelectedEpisodeId(newId);
    setActiveSceneIndex(0);
    setNewEpisodeTitle('');
  };

  const handleDuplicateEpisode = () => {
    const ep = activeEpisode;
    const dupId = `ep-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    const dup: StudioEpisode = {
      ...ep,
      id: dupId,
      title: `${ep.title} (Salinan)`,
      scenes: ep.scenes.map((sc) => ({
        ...sc,
        id: `shot-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        actors: sc.actors.map((act) => ({
          ...act,
          actorId: `actor-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        })),
      })),
      updatedAt: Date.now(),
    };
    const next = [...episodesRef.current, dup];
    persistEpisodesList(next);
    setSelectedEpisodeId(dupId);
    setActiveSceneIndex(0);
  };

  const handleAddSceneShot = (titleInput: string) => {
    const liveCam = viewportRef.current?.getCameraPose();
    const defaultActorChar =
      charactersRef.current.find((c) => c.id === activeCharacterIdRef.current) ??
      charactersRef.current[0];

    const newShot: EpisodeSceneShot = {
      id: `shot-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      title: titleInput.trim() || `Shot ${activeEpisode.scenes.length + 1}`,
      durationSec: 4,
      cameraPose: {
        pos: liveCam ? liveCam.pos : [...cameraPose.pos],
        target: liveCam ? liveCam.target : [...cameraPose.target],
        activeView,
      },
      narration: '',
      actors: defaultActorChar
        ? [
            {
              actorId: `actor-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
              characterId: defaultActorChar.id,
              outfitIdOverride: null,
              x: 0,
              y: 0,
              z: 0,
              rotYDeg: 0,
              motionMode: 'idle',
              expression: 'netral',
              gaze: { x: 0, y: 0 },
              dialog: '',
              audioCue: '',
            },
          ]
        : [],
    };
    updateEpisode(activeEpisode.id, (ep) => ({
      ...ep,
      cast:
        defaultActorChar && !ep.cast.includes(defaultActorChar.id)
          ? [...ep.cast, defaultActorChar.id]
          : ep.cast,
      scenes: [...ep.scenes, newShot],
    }));
    setActiveSceneIndex(activeEpisode.scenes.length);
    setNewShotTitle('');
  };

  const handleMoveShot = (idx: number, dir: -1 | 1) => {
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= activeEpisode.scenes.length) return;
    updateEpisode(activeEpisode.id, (ep) => {
      const copy = [...ep.scenes];
      const [item] = copy.splice(idx, 1);
      copy.splice(targetIdx, 0, item);
      return { ...ep, scenes: copy };
    });
    setActiveSceneIndex(targetIdx);
  };

  const handleDeleteShot = (shotId: string) => {
    updateEpisode(activeEpisode.id, (ep) => ({
      ...ep,
      scenes: ep.scenes.filter((s) => s.id !== shotId),
    }));
    setActiveSceneIndex((prev) => Math.max(0, prev - 1));
  };

  const handleRecordShortVideo = async () => {
    if (!viewportRef.current) return;
    setVideoExportError(null);
    setLastVideoSizeKb(null);

    if (videoRecording) {
      try {
        const blob = await viewportRef.current.stopVideoRecording();
        setVideoRecording(false);
        setEpisodePlaying(false);
        if (blob && blob.size > 0) {
          setLastVideoSizeKb(Math.round(blob.size / 1024));
          triggerFileDownload(
            blob,
            `${activeEpisode.id}-9x16-${Date.now()}.webm`
          );
          setProfileTransferNotice('Video WebM 9:16 berhasil direkam dan diunduh.');
          window.setTimeout(() => setProfileTransferNotice(null), 3200);
        }
      } catch (err) {
        setVideoRecording(false);
        setVideoExportError(err instanceof Error ? err.message : 'Gagal menghentikan rekaman video.');
      }
      return;
    }

    try {
      await viewportRef.current.startVideoRecording();
      setVideoRecording(true);
      if (activeEpisode.scenes.length > 0) {
        setActiveSceneIndex(0);
        setEpisodePlaying(true);
      } else if (motionMode === 'idle') {
        handleMotionModeChange('turn_head');
      }
    } catch (err) {
      setVideoRecording(false);
      setVideoExportError(err instanceof Error ? err.message : 'Gagal memulai perekaman WebM.');
    }
  };

  // ===========================================================================
  // CAMERA & MEDIA CONTROLS
  // ===========================================================================
  const handleSelectView = (view: (typeof CAMERA_VIEWS)[number]) => {
    setActiveView(view.key);
    viewportRef.current?.setPresetView(view.azimuth, view.options);
  };

  const handleResetCamera = () => {
    setActiveView('depan');
    viewportRef.current?.resetCamera();
  };

  const handleExpressionChange = (key: ExpressionKey) => {
    setExpression(key);
    setCharacterDraftDirty(true);
    viewportRef.current?.setExpressionPreset(key);
  };

  const handleMotionModeChange = (mode: MotionTestMode) => {
    if (mode !== 'idle') setLastMotionMode(mode);
    setMotionMode(mode);
    viewportRef.current?.setMotionMode(mode);
  };

  const handleTogglePlayPause = () => {
    if (motionMode === 'idle') {
      handleMotionModeChange(lastMotionMode === 'idle' ? 'turn_head' : lastMotionMode);
    } else {
      handleMotionModeChange('idle');
    }
  };

  const handleFullscreenPreview = async () => {
    setFullscreenError(null);
    const el = previewStageRef.current;
    if (!el || typeof el.requestFullscreen !== 'function') {
      setFullscreenError('Mode layar penuh tidak didukung pada browser/iframe ini.');
      return;
    }
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await el.requestFullscreen();
      }
    } catch {
      setFullscreenError('Layar penuh diblokir oleh sandbox preview saat ini.');
    }
  };

  const handleCaptureScreenshot = (download = true) => {
    const dataUrl = viewportRef.current?.captureSnapshot();
    if (!dataUrl) return;
    setScreenshotDataUrl(dataUrl);
    if (download) {
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `lumi-preview-9x16-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
  };

  const activeHairRecord =
    externalConfig.enabled && externalConfig.activeId
      ? storedHairs.find((r) => r.id === externalConfig.activeId) ??
        (activeGlbRecordRef.current?.id === externalConfig.activeId
          ? activeGlbRecordRef.current
          : null)
      : null;

  const activeHairDisplay = externalConfig.enabled
    ? activeHairRecord?.name ?? externalConfig.fileName ?? externalConfig.activeId ?? 'GLB Aktif'
    : 'Rambut GLB Dilepas';

  const renderPendingJsonImportCard = () => {
    if (!pendingJsonImport) return null;
    const { fileName, parsed } = pendingJsonImport;
    return (
      <div className="rounded-xl border border-[#F6C453]/60 bg-[#17171D] p-3 flex flex-col gap-2">
        <div className="text-xs font-bold text-[#F6C453]">
          Konfirmasi Impor Profil JSON: {parsed.profileName}
        </div>
        <div className="text-[11px] text-zinc-300 break-words">
          File: {fileName} · Aset tambahan: {parsed.binaryAssets.length + (parsed.glbRecord ? 1 : 0)} file
        </div>
        <button
          type="button"
          onClick={() => void commitJsonImport('create_new')}
          className="w-full px-3 py-2 rounded-lg bg-[#F6C453] text-[#0D0D10] text-xs font-bold hover:brightness-105 cursor-pointer"
        >
          Tambahkan sebagai Karakter Baru (Default · ID Baru)
        </button>
        <button
          type="button"
          disabled={isActiveCharacterLocked}
          onClick={() => void commitJsonImport('update_selected')}
          className="w-full px-3 py-2 rounded-lg bg-[#0D0D10] border border-white/20 text-xs font-semibold text-white hover:border-[#F6C453] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          {isActiveCharacterLocked
            ? `Perbarui Terkunci (${activeCharacter.name} dilindungi)`
            : `Perbarui Karakter Terpilih (${activeCharacter.name} · ${activeCharacter.id})`}
        </button>
        <button
          type="button"
          onClick={() => setPendingJsonImport(null)}
          className="w-full px-3 py-1.5 rounded-lg bg-white/5 text-[11px] text-zinc-300 hover:bg-white/10 cursor-pointer"
        >
          Batal Impor
        </button>
      </div>
    );
  };

  const renderViewportStage = () => {
    if (permanentLoading) {
      return (
        <div
          ref={previewStageRef}
          className="preview-stage rounded-2xl border border-white/10 bg-[#17171D] flex flex-col items-center justify-center gap-3 p-6 text-center"
        >
          <Loader2 className="w-7 h-7 text-[#F6C453] animate-spin" />
          <p className="text-sm font-medium text-white">Menyiapkan Karakter Studio V4.1...</p>
          <p className="text-xs text-zinc-400">{permanentStatusText}</p>
        </div>
      );
    }

    if (permanentError || !sessionRestored) {
      return (
        <div
          ref={previewStageRef}
          className="preview-stage rounded-2xl border border-rose-500/40 bg-[#17171D] flex flex-col items-center justify-center gap-3 p-6 text-center"
        >
          <AlertCircle className="w-8 h-8 text-rose-400" />
          <p className="text-sm font-semibold text-white">Aset Permanen Lumi Gagal Dimuat</p>
          <p className="text-xs text-rose-200 max-w-xs break-words">
            {permanentError ?? 'Profil dan GLB rambut permanen wajib dimuat sebelum menampilkan Lumi.'}
          </p>
          <button
            type="button"
            onClick={() => setBootAttempt((n) => n + 1)}
            className="w-full max-w-[220px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#F6C453] text-[#0D0D10] text-xs font-bold hover:brightness-105 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Coba Muat Ulang
          </button>
        </div>
      );
    }

    return (
      <div
        ref={previewStageRef}
        className="preview-stage rounded-2xl overflow-hidden border border-white/10 bg-[#0D0D10] relative"
      >
        <LumiViewport
          key={mainTab}
          ref={viewportRef}
          initialHead={head}
          initialAccessories={accessories}
          initialFaceStyle={faceStyle}
          initialFaceConfig={eyeConfig}
          initialExpression={expression}
          initialGaze={gaze}
          initialAutoBlink={autoBlink}
          initialMotionMode={motionMode}
          initialOutline={false}
          initialBody={bodyConfig}
          initialOutfit={outfitConfig}
          initialCustomOutfitGlb={activeOutfitGlbAsset}
          initialExternal={{ asset: externalAsset, config: externalConfig }}
          initialStageActors={previewStageActors}
          initialCamera={cameraPose}
          onReady={() => setReady(true)}
          onCameraChange={handleCameraChange}
          onCameraPoseChange={handleCameraPoseChange}
        />
      </div>
    );
  };

  const renderLumiInfoCard = () => (
    <section
      aria-label="Informasi Karakter Aktif"
      className="w-full rounded-xl bg-[#17171D] border border-white/10 px-4 py-3 flex flex-col gap-1.5"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-bold text-white truncate">
          {activeCharacter.name}
        </span>
        <span className="text-[11px] font-medium text-[#F6C453] shrink-0">
          {isActiveCharacterLocked ? 'Terkunci Permanen · R15' : 'Karakter Independen · R15'}
        </span>
      </div>
      <div className="text-xs text-zinc-300 font-mono">
        Tinggi {Math.round(bodyConfig.heightCm)}cm · Sudut {azimuthDeg}° · Jarak {distance.toFixed(1)}m
      </div>
      <div className="text-xs text-zinc-300 break-words">
        Rambut:{' '}
        <span className={externalAsset ? 'text-emerald-400 font-medium' : 'text-amber-300'}>
          {externalLoading
            ? 'Memuat aset rambut...'
            : permanentError
            ? 'Gagal validasi'
            : externalAsset
            ? `${activeHairDisplay} (Terpasang di Head Bone)`
            : 'Tidak aktif / Tanpa Rambut GLB'}
        </span>
      </div>
    </section>
  );

  const renderVerticalCameraAndPoseControls = (includePreviewMediaControls: boolean) => (
    <section className="w-full rounded-xl bg-[#17171D] border border-white/10 p-4 flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 className="font-serif-title text-base font-bold text-white">
          {includePreviewMediaControls ? 'Kontrol Preview, Adegan & Gerak' : 'Kamera & Pose Uji'}
        </h2>
        <p className="text-[11px] text-zinc-400">
          Seluruh kontrol disusun satu kolom vertikal di bawah layar video 9:16.
        </p>
      </div>

      {includePreviewMediaControls && activeEpisode.scenes.length > 0 && (
        <div className="rounded-xl bg-[#0D0D10] border border-[#F6C453]/30 p-3 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#F6C453]">
              Playback Adegan: {activeScene?.title ?? '-'} ({activeSceneIndex + 1}/{activeEpisode.scenes.length})
            </span>
            <span className="text-[11px] font-mono text-zinc-400">
              {activeScene?.durationSec ?? 4}d
            </span>
          </div>
          {activeScene?.narration && (
            <p className="text-[11px] text-white bg-white/5 rounded-lg p-2">
              {activeScene.narration}
            </p>
          )}
          {activeScene?.actors.some((a) => a.dialog.trim()) && (
            <div className="flex flex-col gap-1">
              {activeScene.actors
                .filter((a) => a.dialog.trim())
                .map((a) => {
                  const ch = characters.find((c) => c.id === a.characterId);
                  return (
                    <div key={a.actorId} className="text-[11px] text-zinc-200">
                      <span className="font-semibold text-[#F6C453]">{ch?.name ?? a.characterId}: </span>
                      &ldquo;{a.dialog}&rdquo;
                    </div>
                  );
                })}
            </div>
          )}
          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => setEpisodePlaying((p) => !p)}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-[#F6C453] text-[#0D0D10] text-xs font-bold hover:brightness-105 cursor-pointer"
            >
              {episodePlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {episodePlaying ? 'Jeda Pemutaran Episode' : 'Putar Urutan Shot Episode'}
            </button>
            <button
              type="button"
              onClick={() => setActiveSceneIndex((i) => Math.max(0, i - 1))}
              disabled={activeSceneIndex <= 0}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#17171D] border border-white/15 text-xs text-white disabled:opacity-40 cursor-pointer"
            >
              <SkipBack className="w-3.5 h-3.5" />
              Shot Sebelumnya
            </button>
            <button
              type="button"
              onClick={() =>
                setActiveSceneIndex((i) => Math.min(activeEpisode.scenes.length - 1, i + 1))
              }
              disabled={activeSceneIndex >= activeEpisode.scenes.length - 1}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#17171D] border border-white/15 text-xs text-white disabled:opacity-40 cursor-pointer"
            >
              <SkipForward className="w-3.5 h-3.5" />
              Shot Berikutnya
            </button>
          </div>
        </div>
      )}

      {/* Play / Pause Gerak */}
      <button
        type="button"
        onClick={handleTogglePlayPause}
        className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#F6C453] text-[#0D0D10] text-xs font-bold hover:brightness-105 transition cursor-pointer"
      >
        {motionMode === 'idle' ? (
          <>
            <Play className="w-4 h-4" />
            Putar Gerak ({MOTION_MODES.find((m) => m.key === lastMotionMode)?.label ?? 'Menoleh'})
          </>
        ) : (
          <>
            <Pause className="w-4 h-4" />
            Jeda ke Diam (Idle)
          </>
        )}
      </button>

      {/* Pose & Gerak Dropdown */}
      <label className="w-full flex flex-col gap-1">
        <span className="text-[11px] font-medium text-zinc-300">
          Pose & Gerak Rig R15 (Uji Pakaian & Rambut Menyatu)
        </span>
        <select
          value={motionMode}
          onChange={(e) => handleMotionModeChange(e.target.value as MotionTestMode)}
          className="w-full rounded-xl bg-[#0D0D10] border border-white/15 px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#F6C453]"
        >
          {MOTION_MODES.map((m) => (
            <option key={m.key} value={m.key}>
              {m.label}
            </option>
          ))}
        </select>
      </label>

      {/* Sudut Kamera */}
      <label className="w-full flex flex-col gap-1">
        <span className="text-[11px] font-medium text-zinc-300">Preset Sudut Kamera</span>
        <select
          value={activeView ?? ''}
          onChange={(e) => {
            const found = CAMERA_VIEWS.find((v) => v.key === e.target.value);
            if (found) handleSelectView(found);
          }}
          className="w-full rounded-xl bg-[#0D0D10] border border-white/15 px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#F6C453]"
        >
          <option value="">Kustom (Geser Manual)</option>
          {CAMERA_VIEWS.map((v) => (
            <option key={v.key} value={v.key}>
              {v.label}
            </option>
          ))}
        </select>
      </label>

      {/* Vertical Orbit / Zoom / Reset buttons */}
      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={() => {
            setActiveView(null);
            viewportRef.current?.orbitBy(-Math.PI / 4);
          }}
          className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-[#0D0D10] border border-white/15 text-xs font-medium text-white hover:border-[#F6C453]/60 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5 text-[#F6C453]" />
          Putar Kamera Kiri 45°
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveView(null);
            viewportRef.current?.orbitBy(Math.PI / 4);
          }}
          className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-[#0D0D10] border border-white/15 text-xs font-medium text-white hover:border-[#F6C453]/60 cursor-pointer"
        >
          <RotateCw className="w-3.5 h-3.5 text-[#F6C453]" />
          Putar Kamera Kanan 45°
        </button>
        <button
          type="button"
          onClick={() => viewportRef.current?.zoomBy(0.8)}
          className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-[#0D0D10] border border-white/15 text-xs font-medium text-white hover:border-[#F6C453]/60 cursor-pointer"
        >
          <ZoomIn className="w-3.5 h-3.5 text-[#F6C453]" />
          Perbesar (Zoom In)
        </button>
        <button
          type="button"
          onClick={() => viewportRef.current?.zoomBy(1.25)}
          className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-[#0D0D10] border border-white/15 text-xs font-medium text-white hover:border-[#F6C453]/60 cursor-pointer"
        >
          <ZoomOut className="w-3.5 h-3.5 text-[#F6C453]" />
          Perkecil (Zoom Out)
        </button>
        <button
          type="button"
          onClick={handleResetCamera}
          className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-white/10 border border-white/15 text-xs font-semibold text-white hover:bg-white/15 cursor-pointer"
        >
          Reset Camera
        </button>
      </div>

      {/* Ekspresi Wajah & Kedip */}
      <label className="w-full flex flex-col gap-1">
        <span className="text-[11px] font-medium text-zinc-300">Ekspresi Wajah (17 Preset)</span>
        <select
          value={expression}
          onChange={(e) => handleExpressionChange(e.target.value as ExpressionKey)}
          className="w-full rounded-xl bg-[#0D0D10] border border-white/15 px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#F6C453]"
        >
          {EXPRESSION_PRESETS.map((exp) => (
            <option key={exp.key} value={exp.key}>
              {exp.label}
            </option>
          ))}
        </select>
      </label>

      <button
        type="button"
        onClick={handleTriggerBlink}
        className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-[#0D0D10] border border-white/15 text-xs font-medium text-white hover:border-[#F6C453]/60 cursor-pointer"
      >
        Kedip Mata
      </button>

      {includePreviewMediaControls && (
        <div className="flex flex-col gap-2 pt-1 border-t border-white/10">
          <button
            type="button"
            onClick={() => void handleFullscreenPreview()}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-[#0D0D10] border border-white/15 text-xs font-medium text-white hover:border-[#F6C453]/60 cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5 text-[#F6C453]" />
            Layar Penuh (Fullscreen)
          </button>
          {fullscreenError && <p className="text-[11px] text-amber-300">{fullscreenError}</p>}

          <button
            type="button"
            onClick={() => handleCaptureScreenshot(true)}
            disabled={!sessionRestored || !ready}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-[#F6C453]/15 border border-[#F6C453]/50 text-xs font-semibold text-[#F6C453] hover:bg-[#F6C453]/25 disabled:opacity-40 cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5" />
            Unduh Screenshot 9:16 (PNG)
          </button>

          <button
            type="button"
            onClick={() => void handleRecordShortVideo()}
            disabled={!sessionRestored || !ready}
            className={`w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold cursor-pointer ${
              videoRecording
                ? 'bg-rose-600 text-white hover:bg-rose-500'
                : 'bg-[#F6C453] text-[#0D0D10] hover:brightness-105'
            } disabled:opacity-40`}
          >
            <Video className="w-3.5 h-3.5" />
            {videoRecording ? 'Hentikan & Unduh Video (.webm)' : 'Rekam Video Singkat 9:16 (.webm)'}
          </button>
          {videoExportError && <p className="text-[11px] text-rose-300">{videoExportError}</p>}
          {lastVideoSizeKb !== null && (
            <p className="text-[11px] text-emerald-300">
              Video WebM terakhir berhasil diunduh ({lastVideoSizeKb} KB).
            </p>
          )}
        </div>
      )}
    </section>
  );

  const renderTransferMessages = () => (
    <>
      {profileTransferNotice && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/50 px-3 py-2 text-[11px] text-emerald-200 break-words">
          {profileTransferNotice}
        </div>
      )}
      {profileTransferError && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-950/50 px-3 py-2 text-[11px] text-rose-200 break-words">
          {profileTransferError}
        </div>
      )}
    </>
  );

  return (
    <div className="w-full min-h-screen bg-[#0D0D10] text-white flex flex-col items-center">
      <input
        ref={jsonImportInputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handleImportCharacterProfile(f);
          e.currentTarget.value = '';
        }}
      />
      <input
        ref={zipRestoreInputRef}
        type="file"
        accept=".zip,application/zip,application/x-zip-compressed"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handleImportFullBackupZip(f);
          e.currentTarget.value = '';
        }}
      />

      <main className="studio-main w-full max-w-[540px] px-3 py-3">
        <div className="studio-stack gap-4">
          {/* 01. Header studio dan menu navigasi vertikal */}
          <header className="w-full rounded-2xl bg-[#17171D] border border-white/10 p-4 flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#F6C453]">
                  Lumi Studio V4.1 · Mobile Vertical
                </span>
                {saveStatus !== 'idle' && (
                  <span
                    role="status"
                    aria-live="polite"
                    className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                      saveStatus === 'error'
                        ? 'text-rose-400'
                        : saveStatus === 'saving'
                        ? 'text-zinc-400'
                        : 'text-emerald-400'
                    }`}
                  >
                    {saveStatus === 'saving' && <Loader2 className="w-3 h-3 animate-spin" />}
                    {saveStatus === 'saved' && <Check className="w-3 h-3" />}
                    {saveStatus === 'error' && <AlertCircle className="w-3 h-3" />}
                    <span>
                      {saveStatus === 'saving'
                        ? 'Menyimpan…'
                        : saveStatus === 'error'
                        ? 'Gagal menyimpan'
                        : 'Tersimpan'}
                    </span>
                  </span>
                )}
              </div>
              <h1 className="font-serif-title text-xl font-bold text-white leading-tight">
                Lumi Animation Master
              </h1>
            </div>

            <nav aria-label="Menu Studio Vertikal" className="w-full flex flex-col gap-1.5">
              {STUDIO_NAV_ITEMS.map((item) => {
                const active = mainTab === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setMainTab(item.key)}
                    className={`w-full text-left px-3.5 py-2.5 rounded-xl border transition-colors flex flex-col gap-0.5 cursor-pointer ${
                      active
                        ? 'bg-[#F6C453] text-[#0D0D10] border-[#F6C453]'
                        : 'bg-[#0D0D10] text-white border-white/10 hover:border-[#F6C453]/50'
                    }`}
                  >
                    <span className="text-xs font-bold">{item.label}</span>
                    <span
                      className={`text-[11px] ${
                        active ? 'text-[#0D0D10]/80' : 'text-zinc-400'
                      }`}
                    >
                      {item.subtitle}
                    </span>
                  </button>
                );
              })}
            </nav>
          </header>

          {/* TAB 1: PREVIEW */}
          {mainTab === 'preview' && (
            <div className="studio-stack gap-4">
              <section
                aria-label="Pemilih Episode dan Pemulihan Data"
                className="w-full rounded-xl bg-[#17171D] border border-white/10 p-4 flex flex-col gap-3"
              >
                <div className="flex flex-col gap-1">
                  <h2 className="font-serif-title text-base font-bold text-white">
                    Pemilih Episode & Pemulihan Studio
                  </h2>
                  <p className="text-[11px] text-zinc-400">
                    Pilih episode multi-cast, cadangkan profil karakter terpilih (.json), atau pulihkan penuh arsip (.zip).
                  </p>
                </div>

                <label className="w-full flex flex-col gap-1">
                  <span className="text-[11px] font-medium text-zinc-300">Episode Aktif</span>
                  <select
                    value={activeEpisode.id}
                    onChange={(e) => {
                      setSelectedEpisodeId(e.target.value);
                      setActiveSceneIndex(0);
                      setEpisodePlaying(false);
                    }}
                    className="w-full rounded-xl bg-[#0D0D10] border border-white/15 px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#F6C453]"
                  >
                    {episodes.map((ep) => (
                      <option key={ep.id} value={ep.id}>
                        {ep.title} ({ep.scenes.length} shot)
                      </option>
                    ))}
                  </select>
                </label>

                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={handleDuplicateEpisode}
                    className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-[#0D0D10] border border-white/15 text-xs font-semibold text-white hover:border-[#F6C453]/60 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5 text-[#F6C453]" />
                    Duplikat Episode Aktif
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedEpisodeId('template-kosong');
                      setActiveSceneIndex(0);
                      setEpisodePlaying(false);
                      handleMotionModeChange('idle');
                      handleResetCamera();
                    }}
                    className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#0D0D10] border border-white/15 text-xs font-semibold text-white hover:border-[#F6C453]/60 cursor-pointer"
                  >
                    <Film className="w-3.5 h-3.5 text-[#F6C453]" />
                    Gunakan Template Kosong (Reset Pose & Kamera)
                  </button>

                  <button
                    type="button"
                    onClick={handleExportCharacterProfile}
                    className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#0D0D10] border border-white/15 text-xs font-semibold text-white hover:border-[#F6C453]/60 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-[#F6C453]" />
                    Cadangkan JSON ({activeCharacter.name})
                  </button>

                  <button
                    type="button"
                    disabled={profileImporting}
                    onClick={() => jsonImportInputRef.current?.click()}
                    className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#0D0D10] border border-white/15 text-xs font-semibold text-white hover:border-[#F6C453]/60 disabled:opacity-50 cursor-pointer"
                  >
                    {profileImporting ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#F6C453]" />
                    ) : (
                      <FolderOpen className="w-3.5 h-3.5 text-[#F6C453]" />
                    )}
                    Impor Profil JSON (2 Pilihan Aman)
                  </button>

                  <button
                    type="button"
                    onClick={handleExportPermanentCharacter}
                    className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#F6C453]/15 border border-[#F6C453]/45 text-xs font-semibold text-[#F6C453] hover:bg-[#F6C453]/25 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    Backup Lengkap Studio (.zip)
                  </button>

                  <button
                    type="button"
                    disabled={profileImporting}
                    onClick={() => zipRestoreInputRef.current?.click()}
                    className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#0D0D10] border border-[#F6C453]/40 text-xs font-semibold text-[#F6C453] hover:bg-[#F6C453]/10 cursor-pointer"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    Pulihkan Lengkap Studio (.zip)
                  </button>

                  {!resetConfirmOpen ? (
                    <button
                      type="button"
                      onClick={() => setResetConfirmOpen(true)}
                      className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-rose-950/40 border border-rose-500/40 text-xs font-semibold text-rose-200 hover:bg-rose-900/50 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Kembalikan Tampilan ke Lumi Standar Utama
                    </button>
                  ) : (
                    <div className="rounded-xl border border-rose-500/50 bg-rose-950/50 p-3 flex flex-col gap-2">
                      <p className="text-[11px] text-rose-100">
                        Beralih kembali ke karakter Lumi Standar Utama beserta rambut Ponytail Pink GLB?
                      </p>
                      <button
                        type="button"
                        onClick={handleResetAll}
                        className="w-full px-3 py-2 rounded-lg bg-rose-600 text-xs font-bold text-white hover:bg-rose-500 cursor-pointer"
                      >
                        Ya, Tampilkan Lumi Standar Utama
                      </button>
                      <button
                        type="button"
                        onClick={() => setResetConfirmOpen(false)}
                        className="w-full px-3 py-2 rounded-lg bg-[#0D0D10] border border-white/15 text-xs font-semibold text-zinc-200 hover:bg-white/5 cursor-pointer"
                      >
                        Batal
                      </button>
                    </div>
                  )}
                </div>

                {renderPendingJsonImportCard()}
                {renderTransferMessages()}
              </section>

              {renderLumiInfoCard()}

              <div className="flex flex-col gap-1.5">
                {renderViewportStage()}
                <p className="text-[11px] text-zinc-400 text-center">
                  Resolusi target ekspor tetap 1080 × 1920 · 30 FPS (Pratinjau 9:16 tanpa crop)
                </p>
              </div>

              {renderVerticalCameraAndPoseControls(true)}

              <section
                aria-label="Ringkasan Episode Aktif"
                className="w-full rounded-xl bg-[#17171D] border border-white/10 p-4 flex flex-col gap-2"
              >
                <h2 className="font-serif-title text-base font-bold text-white">
                  Detail Episode Aktif
                </h2>
                <dl className="flex flex-col gap-1.5 text-xs">
                  <div className="flex flex-col py-1 border-b border-white/5">
                    <dt className="text-zinc-400">Judul</dt>
                    <dd className="font-semibold text-white">{activeEpisode.title}</dd>
                  </div>
                  <div className="flex flex-col py-1 border-b border-white/5">
                    <dt className="text-zinc-400">Genre</dt>
                    <dd className="text-zinc-300">{activeEpisode.genre}</dd>
                  </div>
                  <div className="flex flex-col py-1 border-b border-white/5">
                    <dt className="text-zinc-400">Sinopsis</dt>
                    <dd className="text-zinc-300">{activeEpisode.synopsis}</dd>
                  </div>
                  <div className="flex flex-col py-1 border-b border-white/5">
                    <dt className="text-zinc-400">Jumlah Adegan / Cast</dt>
                    <dd className="text-white font-mono">
                      {activeEpisode.scenes.length} shot ·{' '}
                      {activeEpisode.scenes.reduce((s, sc) => s + sc.durationSec, 0)} detik ·{' '}
                      {activeEpisode.cast.length} karakter
                    </dd>
                  </div>
                </dl>
              </section>

              <VerticalAccordion
                title="10. Denah 3D & Skala Properti/Karakter"
                badge={`${characters.length} Karakter Terdaftar`}
              >
                <div className="rounded-lg bg-[#0D0D10] border border-white/10 p-3 text-xs text-zinc-200 flex flex-col gap-1">
                  <div className="font-semibold text-[#F6C453]">
                    Skala Karakter Aktif: {activeCharacter.name}
                  </div>
                  <div className="font-mono text-[11px]">
                    Tinggi: {Math.round(bodyConfig.heightCm)} cm · Bahu:{' '}
                    {bodyConfig.shoulderWidth.toFixed(2)} · Torso:{' '}
                    {bodyConfig.torsoScale.toFixed(2)}
                  </div>
                  <div className="font-mono text-[11px] text-zinc-400">
                    Kepala W/H/D: {head.width.toFixed(2)} / {head.height.toFixed(2)} /{' '}
                    {head.depth.toFixed(2)}
                  </div>
                </div>
              </VerticalAccordion>

              <VerticalAccordion
                title="11. Sampul 9:16 & Template Caption"
                badge="Screenshot 9:16 PNG siap"
              >
                <label className="w-full flex flex-col gap-1">
                  <span className="text-[11px] font-medium text-zinc-300">Platform Target</span>
                  <select
                    value={selectedPlatform}
                    onChange={(e) => setSelectedPlatform(e.target.value as SocialPlatform)}
                    className="w-full rounded-xl bg-[#0D0D10] border border-white/15 px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#F6C453]"
                  >
                    {SOCIAL_PLATFORMS.map((pl) => (
                      <option key={pl} value={pl}>
                        {pl}
                      </option>
                    ))}
                  </select>
                </label>

                <button
                  type="button"
                  onClick={() => handleCaptureScreenshot(true)}
                  disabled={!sessionRestored || !ready}
                  className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#F6C453] text-[#0D0D10] text-xs font-bold hover:brightness-105 disabled:opacity-40 cursor-pointer"
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  Ambil & Unduh Sampul 9:16 PNG ({selectedPlatform})
                </button>
              </VerticalAccordion>
            </div>
          )}

          {/* TAB 2: STORYBOARD MULTI-CAST */}
          {mainTab === 'storyboard' && (
            <div className="studio-stack gap-4">
              <section className="w-full rounded-xl bg-[#17171D] border border-white/10 p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-serif-title text-lg font-bold text-white">
                    Storyboard Multi-Cast V4.1
                  </h2>
                  <span className="text-[11px] font-mono text-[#F6C453]">
                    {activeEpisode.scenes.length} Shot
                  </span>
                </div>

                {/* Pilih / Buat Episode Baru */}
                <label className="w-full flex flex-col gap-1">
                  <span className="text-[11px] font-medium text-zinc-300">Pilih Episode</span>
                  <select
                    value={activeEpisode.id}
                    onChange={(e) => {
                      setSelectedEpisodeId(e.target.value);
                      setActiveSceneIndex(0);
                    }}
                    className="w-full rounded-xl bg-[#0D0D10] border border-white/15 px-3 py-2.5 text-xs text-white"
                  >
                    {episodes.map((ep) => (
                      <option key={ep.id} value={ep.id}>
                        {ep.title} ({ep.scenes.length} shot)
                      </option>
                    ))}
                  </select>
                </label>

                <div className="flex flex-col gap-1.5">
                  <input
                    type="text"
                    value={newEpisodeTitle}
                    onChange={(e) => setNewEpisodeTitle(e.target.value)}
                    placeholder="Judul episode baru..."
                    className="w-full rounded-xl bg-[#0D0D10] border border-white/15 px-3 py-2 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={() => handleCreateEpisode(newEpisodeTitle)}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#F6C453] text-[#0D0D10] text-xs font-bold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Buat Episode Baru
                  </button>
                </div>

                {/* Metadata Episode */}
                <div className="rounded-xl bg-[#0D0D10] border border-white/10 p-3 flex flex-col gap-2">
                  <label className="flex flex-col gap-1">
                    <span className="text-[11px] text-zinc-400">Judul Episode</span>
                    <input
                      type="text"
                      value={activeEpisode.title}
                      onChange={(e) =>
                        updateEpisode(activeEpisode.id, (ep) => ({ ...ep, title: e.target.value }))
                      }
                      className="w-full rounded-lg bg-[#17171D] border border-white/15 px-2.5 py-1.5 text-xs text-white"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="text-[11px] text-zinc-400">Genre</span>
                    <input
                      type="text"
                      value={activeEpisode.genre}
                      onChange={(e) =>
                        updateEpisode(activeEpisode.id, (ep) => ({ ...ep, genre: e.target.value }))
                      }
                      className="w-full rounded-lg bg-[#17171D] border border-white/15 px-2.5 py-1.5 text-xs text-white"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="text-[11px] text-zinc-400">Sinopsis</span>
                    <textarea
                      rows={2}
                      value={activeEpisode.synopsis}
                      onChange={(e) =>
                        updateEpisode(activeEpisode.id, (ep) => ({
                          ...ep,
                          synopsis: e.target.value,
                        }))
                      }
                      className="w-full rounded-lg bg-[#17171D] border border-white/15 px-2.5 py-1.5 text-xs text-white"
                    />
                  </label>
                </div>

                {/* Daftar Cast Episode */}
                <div className="rounded-xl bg-[#0D0D10] border border-white/10 p-3 flex flex-col gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#F6C453]">
                    <Users className="w-3.5 h-3.5" />
                    Daftar Cast Episode (Independen per characterId)
                  </div>
                  <div className="flex flex-col gap-1.5">
                    {characters.map((ch) => {
                      const inCast = activeEpisode.cast.includes(ch.id);
                      return (
                        <button
                          key={ch.id}
                          type="button"
                          onClick={() =>
                            updateEpisode(activeEpisode.id, (ep) => ({
                              ...ep,
                              cast: inCast
                                ? ep.cast.filter((id) => id !== ch.id)
                                : [...ep.cast, ch.id],
                            }))
                          }
                          className={`w-full text-left px-3 py-2 rounded-lg border text-xs flex items-center justify-between gap-2 cursor-pointer ${
                            inCast
                              ? 'bg-[#F6C453]/15 border-[#F6C453] text-white'
                              : 'bg-[#17171D] border-white/10 text-zinc-300'
                          }`}
                        >
                          <span className="truncate">{ch.name}</span>
                          <span className="text-[10px] font-semibold text-[#F6C453]">
                            {inCast ? 'Terpilih' : '+ Tambah'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Tambah Shot Baru */}
                <div className="rounded-xl bg-[#0D0D10] border border-white/10 p-3 flex flex-col gap-2">
                  <span className="text-xs font-bold text-white">Tambah Adegan / Shot</span>
                  <input
                    type="text"
                    value={newShotTitle}
                    onChange={(e) => setNewShotTitle(e.target.value)}
                    placeholder="Nama shot (mis. Dialog Pembuka)..."
                    className="w-full rounded-lg bg-[#17171D] border border-white/15 px-3 py-2 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddSceneShot(newShotTitle)}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#F6C453] text-[#0D0D10] text-xs font-bold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Tambah Shot Multi-Cast
                  </button>
                </div>

                {/* Daftar Shot Vertikal */}
                {activeEpisode.scenes.map((shot, idx) => (
                  <div
                    key={shot.id}
                    className="rounded-xl bg-[#0D0D10] border border-white/15 p-3 flex flex-col gap-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#F6C453]">
                        Shot {idx + 1}: {shot.title}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleMoveShot(idx, -1)}
                          disabled={idx === 0}
                          aria-label="Naikkan shot"
                          className="p-1.5 rounded-lg bg-[#17171D] border border-white/10 text-zinc-200 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveShot(idx, 1)}
                          disabled={idx === activeEpisode.scenes.length - 1}
                          aria-label="Turunkan shot"
                          className="p-1.5 rounded-lg bg-[#17171D] border border-white/10 text-zinc-200 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteShot(shot.id)}
                          aria-label="Hapus shot"
                          className="p-1.5 rounded-lg bg-rose-950/50 border border-rose-500/30 text-rose-300 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    <label className="flex flex-col gap-1">
                      <span className="text-[11px] text-zinc-400">Judul & Durasi (detik)</span>
                      <input
                        type="text"
                        value={shot.title}
                        onChange={(e) =>
                          updateEpisode(activeEpisode.id, (ep) => ({
                            ...ep,
                            scenes: ep.scenes.map((s) =>
                              s.id === shot.id ? { ...s, title: e.target.value } : s
                            ),
                          }))
                        }
                        className="w-full rounded-lg bg-[#17171D] border border-white/15 px-2.5 py-1.5 text-xs text-white"
                      />
                      <input
                        type="number"
                        min={1}
                        max={30}
                        value={shot.durationSec}
                        onChange={(e) =>
                          updateEpisode(activeEpisode.id, (ep) => ({
                            ...ep,
                            scenes: ep.scenes.map((s) =>
                              s.id === shot.id
                                ? { ...s, durationSec: Math.max(1, Math.min(30, Number(e.target.value) || 4)) }
                                : s
                            ),
                          }))
                        }
                        className="w-full rounded-lg bg-[#17171D] border border-white/15 px-2.5 py-1.5 text-xs text-white font-mono"
                      />
                    </label>

                    <label className="flex flex-col gap-1">
                      <span className="text-[11px] text-zinc-400">Narasi Adegan</span>
                      <textarea
                        rows={2}
                        value={shot.narration}
                        onChange={(e) =>
                          updateEpisode(activeEpisode.id, (ep) => ({
                            ...ep,
                            scenes: ep.scenes.map((s) =>
                              s.id === shot.id ? { ...s, narration: e.target.value } : s
                            ),
                          }))
                        }
                        className="w-full rounded-lg bg-[#17171D] border border-white/15 px-2.5 py-1.5 text-xs text-white"
                      />
                    </label>

                    {/* Actors in Shot */}
                    <div className="flex flex-col gap-2 border-t border-white/10 pt-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-white">
                          Aktor di Shot ({shot.actors.length})
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const nextChar =
                              characters.find((c) => !shot.actors.some((a) => a.characterId === c.id)) ??
                              characters[0];
                            if (!nextChar) return;
                            const nextAct: SceneActorInstance = {
                              actorId: `actor-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                              characterId: nextChar.id,
                              outfitIdOverride: null,
                              x: shot.actors.length === 0 ? -0.65 : shot.actors.length * 0.85,
                              y: 0,
                              z: 0,
                              rotYDeg: shot.actors.length % 2 === 0 ? 15 : -15,
                              motionMode: 'idle',
                              expression: 'netral',
                              gaze: { x: 0, y: 0 },
                              dialog: '',
                              audioCue: '',
                            };
                            updateEpisode(activeEpisode.id, (ep) => ({
                              ...ep,
                              scenes: ep.scenes.map((s) =>
                                s.id === shot.id ? { ...s, actors: [...s.actors, nextAct] } : s
                              ),
                            }));
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F6C453]/15 border border-[#F6C453]/50 text-[11px] font-semibold text-[#F6C453] cursor-pointer"
                        >
                          <UserPlus className="w-3 h-3" />
                          Tambah Aktor
                        </button>
                      </div>

                      {shot.actors.map((act, aIdx) => {
                        const actorChar = characters.find((c) => c.id === act.characterId);
                        const overrideChoices: OutfitPreset[] = [
                          ...(actorChar?.savedOutfits ?? []),
                          ...outfitLibrary,
                          ...BUILT_IN_OUTFIT_PRESETS,
                        ];
                        return (
                          <div
                            key={act.actorId}
                            className="rounded-lg bg-[#17171D] border border-white/10 p-2.5 flex flex-col gap-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-bold text-white">
                                Aktor #{aIdx + 1}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateEpisode(activeEpisode.id, (ep) => ({
                                    ...ep,
                                    scenes: ep.scenes.map((s) =>
                                      s.id === shot.id
                                        ? {
                                            ...s,
                                            actors: s.actors.filter((x) => x.actorId !== act.actorId),
                                          }
                                        : s
                                    ),
                                  }))
                                }
                                className="text-[10px] text-rose-300 hover:text-rose-200 cursor-pointer"
                              >
                                Hapus Aktor
                              </button>
                            </div>

                            <label className="flex flex-col gap-1">
                              <span className="text-[10px] text-zinc-400">Karakter</span>
                              <select
                                value={act.characterId}
                                onChange={(e) =>
                                  updateEpisode(activeEpisode.id, (ep) => ({
                                    ...ep,
                                    scenes: ep.scenes.map((s) =>
                                      s.id === shot.id
                                        ? {
                                            ...s,
                                            actors: s.actors.map((x) =>
                                              x.actorId === act.actorId
                                                ? { ...x, characterId: e.target.value, outfitIdOverride: null }
                                                : x
                                            ),
                                          }
                                        : s
                                    ),
                                  }))
                                }
                                className="w-full rounded-lg bg-[#0D0D10] border border-white/15 px-2.5 py-1.5 text-xs text-white"
                              >
                                {characters.map((ch) => (
                                  <option key={ch.id} value={ch.id}>
                                    {ch.name}
                                  </option>
                                ))}
                              </select>
                            </label>

                            <label className="flex flex-col gap-1">
                              <span className="text-[10px] text-zinc-400">
                                Kostum Shot (Override tanpa mengubah profil asli)
                              </span>
                              <select
                                value={act.outfitIdOverride ?? ''}
                                onChange={(e) =>
                                  updateEpisode(activeEpisode.id, (ep) => ({
                                    ...ep,
                                    scenes: ep.scenes.map((s) =>
                                      s.id === shot.id
                                        ? {
                                            ...s,
                                            actors: s.actors.map((x) =>
                                              x.actorId === act.actorId
                                                ? { ...x, outfitIdOverride: e.target.value || null }
                                                : x
                                            ),
                                          }
                                        : s
                                    ),
                                  }))
                                }
                                className="w-full rounded-lg bg-[#0D0D10] border border-white/15 px-2.5 py-1.5 text-xs text-white"
                              >
                                <option value="">Default Karakter Asli</option>
                                {overrideChoices.map((o) => (
                                  <option key={o.outfitId} value={o.outfitId}>
                                    {o.name}
                                  </option>
                                ))}
                              </select>
                            </label>

                            <label className="flex flex-col gap-1">
                              <span className="text-[10px] text-zinc-400">
                                Posisi X ({act.x.toFixed(2)}m)
                              </span>
                              <input
                                type="range"
                                min={-2.5}
                                max={2.5}
                                step={0.05}
                                value={act.x}
                                onChange={(e) =>
                                  updateEpisode(activeEpisode.id, (ep) => ({
                                    ...ep,
                                    scenes: ep.scenes.map((s) =>
                                      s.id === shot.id
                                        ? {
                                            ...s,
                                            actors: s.actors.map((x) =>
                                              x.actorId === act.actorId
                                                ? { ...x, x: parseFloat(e.target.value) }
                                                : x
                                            ),
                                          }
                                        : s
                                    ),
                                  }))
                                }
                                className="w-full accent-[#F6C453]"
                              />
                            </label>

                            <label className="flex flex-col gap-1">
                              <span className="text-[10px] text-zinc-400">
                                Posisi Z ({act.z.toFixed(2)}m) · Orientasi {Math.round(act.rotYDeg)}°
                              </span>
                              <input
                                type="range"
                                min={-2.5}
                                max={2.5}
                                step={0.05}
                                value={act.z}
                                onChange={(e) =>
                                  updateEpisode(activeEpisode.id, (ep) => ({
                                    ...ep,
                                    scenes: ep.scenes.map((s) =>
                                      s.id === shot.id
                                        ? {
                                            ...s,
                                            actors: s.actors.map((x) =>
                                              x.actorId === act.actorId
                                                ? { ...x, z: parseFloat(e.target.value) }
                                                : x
                                            ),
                                          }
                                        : s
                                    ),
                                  }))
                                }
                                className="w-full accent-[#F6C453]"
                              />
                              <input
                                type="range"
                                min={-180}
                                max={180}
                                step={5}
                                value={act.rotYDeg}
                                onChange={(e) =>
                                  updateEpisode(activeEpisode.id, (ep) => ({
                                    ...ep,
                                    scenes: ep.scenes.map((s) =>
                                      s.id === shot.id
                                        ? {
                                            ...s,
                                            actors: s.actors.map((x) =>
                                              x.actorId === act.actorId
                                                ? { ...x, rotYDeg: parseFloat(e.target.value) }
                                                : x
                                            ),
                                          }
                                        : s
                                    ),
                                  }))
                                }
                                className="w-full accent-[#F6C453]"
                              />
                            </label>

                            <label className="flex flex-col gap-1">
                              <span className="text-[10px] text-zinc-400">Pose & Ekspresi</span>
                              <select
                                value={act.motionMode}
                                onChange={(e) =>
                                  updateEpisode(activeEpisode.id, (ep) => ({
                                    ...ep,
                                    scenes: ep.scenes.map((s) =>
                                      s.id === shot.id
                                        ? {
                                            ...s,
                                            actors: s.actors.map((x) =>
                                              x.actorId === act.actorId
                                                ? { ...x, motionMode: e.target.value as MotionTestMode }
                                                : x
                                            ),
                                          }
                                        : s
                                    ),
                                  }))
                                }
                                className="w-full rounded-lg bg-[#0D0D10] border border-white/15 px-2.5 py-1.5 text-xs text-white"
                              >
                                {MOTION_MODES.map((m) => (
                                  <option key={m.key} value={m.key}>
                                    {m.label}
                                  </option>
                                ))}
                              </select>
                              <select
                                value={act.expression}
                                onChange={(e) =>
                                  updateEpisode(activeEpisode.id, (ep) => ({
                                    ...ep,
                                    scenes: ep.scenes.map((s) =>
                                      s.id === shot.id
                                        ? {
                                            ...s,
                                            actors: s.actors.map((x) =>
                                              x.actorId === act.actorId
                                                ? { ...x, expression: e.target.value as ExpressionKey }
                                                : x
                                            ),
                                          }
                                        : s
                                    ),
                                  }))
                                }
                                className="w-full rounded-lg bg-[#0D0D10] border border-white/15 px-2.5 py-1.5 text-xs text-white"
                              >
                                {EXPRESSION_PRESETS.map((exp) => (
                                  <option key={exp.key} value={exp.key}>
                                    {exp.label}
                                  </option>
                                ))}
                              </select>
                            </label>

                            <label className="flex flex-col gap-1">
                              <span className="text-[10px] text-zinc-400">Dialog & Audio Cue</span>
                              <input
                                type="text"
                                value={act.dialog}
                                placeholder="Dialog karakter pada shot ini..."
                                onChange={(e) =>
                                  updateEpisode(activeEpisode.id, (ep) => ({
                                    ...ep,
                                    scenes: ep.scenes.map((s) =>
                                      s.id === shot.id
                                        ? {
                                            ...s,
                                            actors: s.actors.map((x) =>
                                              x.actorId === act.actorId
                                                ? { ...x, dialog: e.target.value }
                                                : x
                                            ),
                                          }
                                        : s
                                    ),
                                  }))
                                }
                                className="w-full rounded-lg bg-[#0D0D10] border border-white/15 px-2.5 py-1.5 text-xs text-white"
                              />
                              <input
                                type="text"
                                value={act.audioCue}
                                placeholder="Audio / SFX cue..."
                                onChange={(e) =>
                                  updateEpisode(activeEpisode.id, (ep) => ({
                                    ...ep,
                                    scenes: ep.scenes.map((s) =>
                                      s.id === shot.id
                                        ? {
                                            ...s,
                                            actors: s.actors.map((x) =>
                                              x.actorId === act.actorId
                                                ? { ...x, audioCue: e.target.value }
                                                : x
                                            ),
                                          }
                                        : s
                                    ),
                                  }))
                                }
                                className="w-full rounded-lg bg-[#0D0D10] border border-white/15 px-2.5 py-1.5 text-xs text-white"
                              />
                            </label>
                          </div>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveSceneIndex(idx);
                        setMainTab('preview');
                      }}
                      className="w-full px-3 py-2 rounded-lg bg-[#F6C453]/15 border border-[#F6C453]/50 text-xs font-semibold text-[#F6C453] cursor-pointer"
                    >
                      Pratinjau Shot Ini di Preview 9:16
                    </button>
                  </div>
                ))}
              </section>
            </div>
          )}

          {/* TAB 3: KARAKTER (MULTI-CHARACTER + PRESERVED HAIR EDITOR + FACE & CLOTHING) */}
          {mainTab === 'karakter' && (
            <div className="studio-stack gap-4">
              {renderLumiInfoCard()}
              {renderViewportStage()}
              {renderVerticalCameraAndPoseControls(false)}
              {renderPendingJsonImportCard()}

              {sessionRestored ? (
                <HairCustomizerPanel
                  characters={characters}
                  activeCharacterId={activeCharacter.id}
                  activeCharacterName={activeCharacter.name}
                  isActiveCharacterLocked={isActiveCharacterLocked}
                  characterDraftDirty={characterDraftDirty}
                  faceLibrary={faceLibrary}
                  outfitLibrary={outfitLibrary}
                  bodyConfig={bodyConfig}
                  outfitConfig={outfitConfig}
                  outfitAssetError={outfitAssetError}
                  facePngError={facePngError}
                  head={head}
                  accessories={accessories}
                  faceStyle={faceStyle}
                  eyeConfig={eyeConfig}
                  gaze={gaze}
                  autoBlink={autoBlink}
                  skinColor={skinColor}
                  outfitStyle={outfitStyle}
                  bodyScale={bodyScale}
                  activeTab={customizerTab}
                  externalConfig={externalConfig}
                  importedHairs={storedHairs
                    .filter(
                      (r) =>
                        !r.ownerPresetId || r.ownerPresetId === activeCharacter.id
                    )
                    .map(
                      (r): ImportedGlbHairItem => ({
                        id: r.id,
                        name: r.name,
                        fileName: r.fileName,
                        thumbnail: r.thumbnail,
                        config: r.config,
                        isBundled: Boolean(r.isBundled),
                      })
                    )}
                  editingImportedId={editingImportedId}
                  importedSavedNotice={importedSavedNotice}
                  externalLoading={externalLoading}
                  externalError={externalError}
                  presets={presets}
                  activePresetId={activePresetId}
                  appliedNotice={appliedNotice}
                  standardPresetNotice={standardPresetNotice}
                  profileTransferNotice={profileTransferNotice}
                  profileTransferError={profileTransferError}
                  profileImporting={profileImporting}
                  onSelectCharacter={handleSelectCharacter}
                  onCreateCharacter={handleCreateCharacter}
                  onDuplicateCharacter={(id) => void handleDuplicateCharacter(id)}
                  onRenameCharacter={handleRenameCharacter}
                  onDeleteCharacter={handleDeleteCharacter}
                  onSaveCharacterDraft={() => void handleSaveCharacterDraft()}
                  onDiscardCharacterDraft={handleDiscardCharacterDraft}
                  onApplyBuiltInFacePreset={handleApplyBuiltInFacePreset}
                  onApplySavedFacePreset={handleApplySavedFacePreset}
                  onSaveNewFacePreset={handleSaveNewFacePreset}
                  onDeleteSavedFacePreset={handleDeleteSavedFacePreset}
                  onUploadCustomFacePng={(f) => void handleUploadCustomFacePng(f)}
                  onClearCustomFacePng={handleClearCustomFacePng}
                  onChangeBodyConfig={handleChangeBodyConfig}
                  onChangeOutfitConfig={handleChangeOutfitConfig}
                  onApplyOutfitPreset={handleApplyOutfitPreset}
                  onSaveOutfitPreset={handleSaveOutfitPreset}
                  onDeleteOutfitPreset={handleDeleteOutfitPreset}
                  onResetCharacterOutfitOnly={handleResetCharacterOutfitOnly}
                  onUploadCustomOutfitPng={(f) => void handleUploadCustomOutfitPng(f)}
                  onUploadCustomOutfitGlb={(f) => void handleUploadCustomOutfitGlb(f)}
                  onImportFullBackupZip={(f) => void handleImportFullBackupZip(f)}
                  onChangeTab={setCustomizerTab}
                  onChangeFaceStyle={handleFaceStyleChange}
                  onChangeEyeConfig={handleEyeConfigChange}
                  onResetEyeConfig={handleResetEyeConfig}
                  onChangeGaze={handleGazeChange}
                  onTriggerBlink={handleTriggerBlink}
                  onToggleAutoBlink={handleToggleAutoBlink}
                  onChangeHead={handleHeadChange}
                  onSelectHeadPreset={handleSelectHeadPreset}
                  onChangeAccessories={handleAccessoriesChange}
                  onChangeExternalConfig={handleExternalConfigChange}
                  onUploadExternalFile={(f) => void handleUploadExternalFile(f)}
                  onSelectImportedHair={(id) => void handleSelectImportedHair(id)}
                  onUnequipExternalHair={handleUnequipExternalHair}
                  onStartEditImportedHair={(id) => void handleStartEditImportedHair(id)}
                  onCloseEditImportedHair={() => setEditingImportedId(null)}
                  onRenameImportedHair={(id, n) => void handleRenameImportedHair(id, n)}
                  onDeleteImportedHair={(id) => void handleDeleteImportedHair(id)}
                  onAutoFitExternalHair={handleAutoFitExternalHair}
                  onResetExternalTransform={handleResetExternalTransform}
                  onSaveExternalSettings={() => void handleSaveExternalSettings()}
                  onReset={handleResetAll}
                  onApply={() => void handleApplyAll()}
                  onCapturePreviewToStandardPreset={() =>
                    void handleCapturePreviewToStandardPreset()
                  }
                  onExportPermanentCharacter={handleExportPermanentCharacter}
                  onExportCharacterProfile={handleExportCharacterProfile}
                  onImportCharacterProfile={(f) => void handleImportCharacterProfile(f)}
                  onSavePreset={(n) => void handleSavePreset(n)}
                  onLoadPreset={(p) => void handleLoadPreset(p)}
                  onDuplicatePreset={handleDuplicatePreset}
                  onDeletePreset={handleDeletePreset}
                  onClose={() => setMainTab('preview')}
                />
              ) : (
                <div className="rounded-xl bg-[#17171D] border border-white/10 p-4 text-xs text-zinc-400">
                  Editor karakter terbuka otomatis setelah profil dan GLB Lumi tervalidasi.
                </div>
              )}
            </div>
          )}

          {/* TAB 4: SAMPUL */}
          {mainTab === 'sampul' && (
            <div className="studio-stack gap-4">
              <section className="w-full rounded-xl bg-[#17171D] border border-white/10 p-4 flex flex-col gap-3">
                <h2 className="font-serif-title text-lg font-bold text-white">
                  Sampul 9:16 & Template Caption
                </h2>
                <label className="w-full flex flex-col gap-1">
                  <span className="text-[11px] font-medium text-zinc-300">Pilih Platform</span>
                  <select
                    value={selectedPlatform}
                    onChange={(e) => setSelectedPlatform(e.target.value as SocialPlatform)}
                    className="w-full rounded-xl bg-[#0D0D10] border border-white/15 px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#F6C453]"
                  >
                    {SOCIAL_PLATFORMS.map((pl) => (
                      <option key={pl} value={pl}>
                        {pl}
                      </option>
                    ))}
                  </select>
                </label>

                <button
                  type="button"
                  onClick={() =>
                    setCoverCaption(
                      `${activeEpisode.title} — bersama ${characters
                        .slice(0, 3)
                        .map((c) => c.name)
                        .join(', ')} (${selectedPlatform})`
                    )
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[#0D0D10] border border-white/15 text-xs font-semibold text-[#F6C453] hover:border-[#F6C453]/60 cursor-pointer"
                >
                  Buat Draft Caption dari Data Episode & Cast
                </button>

                <label className="w-full flex flex-col gap-1">
                  <span className="text-[11px] font-medium text-zinc-300">Caption Sosial Media</span>
                  <textarea
                    rows={3}
                    value={coverCaption}
                    onChange={(e) => setCoverCaption(e.target.value)}
                    placeholder="Tulis caption sampul di sini..."
                    className="w-full rounded-xl bg-[#0D0D10] border border-white/15 px-3 py-2 text-xs text-white"
                  />
                </label>

                {screenshotDataUrl ? (
                  <div className="rounded-xl overflow-hidden border border-white/10 bg-[#0D0D10] p-2 flex flex-col gap-2">
                    <img
                      src={screenshotDataUrl}
                      alt="Sampul 9:16 Lumi"
                      className="w-full aspect-[9/16] object-contain rounded-lg"
                    />
                    <a
                      href={screenshotDataUrl}
                      download={`sampul-lumi-9x16-${selectedPlatform.toLowerCase().replace(/\s+/g, '-')}.png`}
                      className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#F6C453] text-[#0D0D10] text-xs font-bold hover:brightness-105"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Unduh Gambar Sampul PNG
                    </a>
                  </div>
                ) : (
                  <p className="text-xs text-zinc-300">
                    Belum ada screenshot sampul. Ambil screenshot 9:16 langsung dari tab Preview.
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => setMainTab('preview')}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D0D10] border border-white/15 text-xs font-semibold text-white hover:border-[#F6C453]/60 cursor-pointer"
                >
                  Buka Preview 9:16 untuk Ambil Screenshot
                </button>
              </section>
            </div>
          )}

          {/* TAB 5: EKSPOR */}
          {mainTab === 'ekspor' && (
            <div className="studio-stack gap-4">
              <section className="w-full rounded-xl bg-[#17171D] border border-white/10 p-4 flex flex-col gap-3">
                <h2 className="font-serif-title text-lg font-bold text-white">
                  Ekspor Video, Backup Lengkap & Profil
                </h2>
                <div className="rounded-lg bg-[#0D0D10] border border-white/10 p-3 text-xs text-zinc-300 flex flex-col gap-1">
                  <div className="font-semibold text-white">Target Render Video 9:16:</div>
                  <div className="font-mono text-[#F6C453]">1080 × 1920 · 30 FPS (WebM Canvas Stream)</div>
                  <div className="text-[11px] text-zinc-400">
                    Rekam video WebM nyata tersedia langsung dari layar 9:16 pada tab Preview (termasuk episode multi-cast).
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setMainTab('preview')}
                  className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#F6C453] text-[#0D0D10] text-xs font-bold hover:brightness-105 cursor-pointer"
                >
                  <Video className="w-4 h-4" />
                  Buka Preview untuk Rekam Video 9:16 (.webm)
                </button>

                <button
                  type="button"
                  onClick={handleExportPermanentCharacter}
                  className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#F6C453]/15 border border-[#F6C453]/50 text-xs font-bold text-[#F6C453] hover:bg-[#F6C453]/25 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  Unduh Backup Lengkap Studio (.zip)
                </button>

                <button
                  type="button"
                  disabled={profileImporting}
                  onClick={() => zipRestoreInputRef.current?.click()}
                  className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#0D0D10] border border-[#F6C453]/40 text-xs font-semibold text-[#F6C453] hover:bg-[#F6C453]/10 cursor-pointer"
                >
                  <FolderOpen className="w-4 h-4" />
                  Pulihkan Backup Lengkap (.zip)
                </button>

                <button
                  type="button"
                  onClick={handleExportCharacterProfile}
                  className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#0D0D10] border border-white/15 text-xs font-semibold text-white hover:border-[#F6C453]/60 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-[#F6C453]" />
                  Cadangkan Profil Terpilih: {activeCharacter.name} (.json)
                </button>

                <button
                  type="button"
                  disabled={profileImporting}
                  onClick={() => jsonImportInputRef.current?.click()}
                  className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#0D0D10] border border-white/15 text-xs font-semibold text-white hover:border-[#F6C453]/60 cursor-pointer"
                >
                  <FolderOpen className="w-3.5 h-3.5 text-[#F6C453]" />
                  Impor Profil Karakter (.json)
                </button>

                {renderPendingJsonImportCard()}

                <button
                  type="button"
                  disabled={activeCharacter.id !== STANDARD_MAIN_PRESET_ID}
                  onClick={() => void handleCapturePreviewToStandardPreset()}
                  className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#0D0D10] border border-white/15 text-xs font-semibold text-zinc-200 hover:border-[#F6C453]/60 disabled:opacity-40 cursor-pointer"
                >
                  Simpan Permanen Lumi ke Source Code
                </button>

                {renderTransferMessages()}
              </section>
            </div>
          )}

          {/* Footer status kecil */}
          <footer className="w-full py-2 text-center text-[11px] text-zinc-500 break-words">
            Lumi Animation Master V4.1 · Satu Kolom Vertikal · {permanentStatusText}
          </footer>
        </div>
      </main>
    </div>
  );
}
