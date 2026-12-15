import { useEffect, useState, type ReactNode } from 'react';
import {
  BookmarkCheck,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  FolderOpen,
  Lock,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Unlock,
  Upload,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  type HeadConfig,
  type HeadShapeId,
  HEAD_SHAPE_PRESETS,
} from '../studio/headEngine';
import {
  type AccessoryConfig,
  ACCESSORY_OPTIONS,
  EMPTY_ACCESSORY_CONFIG,
} from '../studio/accessoriesEngine';
import {
  type ExternalHairConfig,
  type ExternalMaterialMode,
} from '../studio/gltfHairLoader';
import {
  getAccessoryThumbnail,
  getFaceThumbnail,
  getHeadThumbnail,
  getOutfitThumbnail,
} from '../studio/thumbnailRenderer';
import {
  type BeautyMolePlacement,
  type BuiltInFacePreset,
  type ExpressionKey,
  type EyeArchetype,
  type EyeCustomConfig,
  type FaceStyleId,
  type FacialHairStyle,
  type MouthStyleMode,
  type NoseStyleMode,
  BROW_SHAPE_OPTIONS,
  BUILT_IN_FACE_PRESETS,
  EYE_DESIGN_OPTIONS,
  IRIS_COLOR_SWATCHES,
} from '../studio/faceEngine';
import {
  type BodyConfig,
  type BottomStyle,
  type FaceLibraryPreset,
  type FullSetStyle,
  type OutfitCategory,
  type OutfitConfig,
  type OutfitPattern,
  type OutfitPreset,
  type OuterwearStyle,
  type ShoeStyle,
  type StudioCharacterProfile,
  type TopStyle,
  BUILT_IN_OUTFIT_PRESETS,
  CHARACTER_BASE_TEMPLATES,
  SKIN_TONE_SWATCHES,
} from '../studio/characterTypes';
import { type StoredGlbHairRecord } from '../studio/externalHairStorage';
import { type MotionTestMode } from '../studio/engine';
import type { StudioViewKey } from '../studio/sessionStorage';

export interface ImportedGlbHairItem {
  id: string;
  name: string;
  fileName: string;
  thumbnail: string;
  config: ExternalHairConfig;
  isBundled?: boolean;
}

export interface CharacterPreset {
  id: string;
  name: string;
  locked?: boolean;
  schemaVersion?: number;
  updatedAt?: number;
  head: HeadConfig;
  accessories: AccessoryConfig;
  faceStyle?: FaceStyleId;
  eyeConfig?: EyeCustomConfig;
  gaze?: { x: number; y: number };
  autoBlink?: boolean;
  expression?: ExpressionKey;
  skinColor?: string;
  outfitStyle?: string;
  bodyScale?: { x: number; y: number; z: number };
  externalConfig?: ExternalHairConfig;
  glbRecord?: StoredGlbHairRecord | null;
  motionMode?: MotionTestMode;
  outlineOn?: boolean;
  showReference?: boolean;
  camera?: {
    pos: [number, number, number];
    target: [number, number, number];
    activeView: StudioViewKey | null;
  };
}

export type CustomizerTab = 'face' | 'head' | 'hair' | 'accessories' | 'presets';

interface HairCustomizerPanelProps {
  characters: StudioCharacterProfile[];
  activeCharacterId: string;
  activeCharacterName: string;
  isActiveCharacterLocked: boolean;
  characterDraftDirty: boolean;
  faceLibrary: FaceLibraryPreset[];
  outfitLibrary: OutfitPreset[];
  bodyConfig: BodyConfig;
  outfitConfig: OutfitConfig;
  outfitAssetError: string | null;
  facePngError: string | null;
  head: HeadConfig;
  accessories: AccessoryConfig;
  faceStyle: FaceStyleId;
  eyeConfig: EyeCustomConfig;
  gaze: { x: number; y: number };
  autoBlink: boolean;
  skinColor: string;
  outfitStyle: string;
  bodyScale: { x: number; y: number; z: number };
  activeTab: CustomizerTab;
  externalConfig: ExternalHairConfig;
  importedHairs: ImportedGlbHairItem[];
  editingImportedId: string | null;
  importedSavedNotice: boolean;
  externalLoading: boolean;
  externalError: string | null;
  presets: CharacterPreset[];
  activePresetId: string | null;
  appliedNotice: boolean;
  standardPresetNotice: boolean;
  profileTransferNotice: string | null;
  profileTransferError: string | null;
  profileImporting: boolean;
  onSelectCharacter: (id: string) => void;
  onCreateCharacter: (templateId: string, customName: string) => void;
  onDuplicateCharacter: (id: string) => void;
  onRenameCharacter: (id: string, nextName: string) => void;
  onDeleteCharacter: (id: string) => void;
  onSaveCharacterDraft: () => void;
  onDiscardCharacterDraft: () => void;
  onApplyBuiltInFacePreset: (preset: BuiltInFacePreset) => void;
  onApplySavedFacePreset: (preset: FaceLibraryPreset) => void;
  onSaveNewFacePreset: (name: string) => void;
  onDeleteSavedFacePreset: (id: string) => void;
  onUploadCustomFacePng: (file: File) => void;
  onClearCustomFacePng: () => void;
  onChangeBodyConfig: (next: BodyConfig) => void;
  onChangeOutfitConfig: (next: OutfitConfig) => void;
  onApplyOutfitPreset: (preset: OutfitPreset) => void;
  onSaveOutfitPreset: (name: string, category: OutfitCategory) => void;
  onDeleteOutfitPreset: (outfitId: string) => void;
  onResetCharacterOutfitOnly: () => void;
  onUploadCustomOutfitPng: (file: File) => void;
  onUploadCustomOutfitGlb: (file: File) => void;
  onImportFullBackupZip: (file: File) => void;
  onChangeTab: (tab: CustomizerTab) => void;
  onChangeFaceStyle: (next: FaceStyleId) => void;
  onChangeEyeConfig: (next: EyeCustomConfig) => void;
  onResetEyeConfig: () => void;
  onChangeGaze: (gx: number, gy: number) => void;
  onTriggerBlink: () => void;
  onToggleAutoBlink: () => void;
  onChangeHead: (next: HeadConfig) => void;
  onSelectHeadPreset: (shape: HeadShapeId) => void;
  onChangeAccessories: (next: AccessoryConfig) => void;
  onChangeExternalConfig: (next: ExternalHairConfig) => void;
  onUploadExternalFile: (file: File) => void;
  onSelectImportedHair: (id: string) => void;
  onUnequipExternalHair: () => void;
  onStartEditImportedHair: (id: string) => void;
  onCloseEditImportedHair: () => void;
  onRenameImportedHair: (id: string, nextName: string) => void;
  onDeleteImportedHair: (id: string) => void;
  onAutoFitExternalHair: () => void;
  onResetExternalTransform: () => void;
  onSaveExternalSettings: () => void;
  onReset: () => void;
  onApply: () => void;
  onCapturePreviewToStandardPreset: () => void;
  onExportPermanentCharacter: () => void;
  onExportCharacterProfile: () => void;
  onImportCharacterProfile: (file: File) => void;
  onSavePreset: (name: string) => void;
  onLoadPreset: (preset: CharacterPreset) => void;
  onDuplicatePreset: (preset: CharacterPreset) => void;
  onDeletePreset: (id: string) => void;
  onClose: () => void;
}

interface SliderRowProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  formatValue?: (v: number) => string;
  onChange: (val: number) => void;
}

function SliderRow({ id, label, value, min, max, step, formatValue, onChange }: SliderRowProps) {
  return (
    <div className="flex flex-col gap-1.5 w-full min-w-0">
      <div className="flex items-center justify-between gap-2 text-xs">
        <label htmlFor={id} className="font-medium text-zinc-200 truncate">
          {label}
        </label>
        <span className="font-mono tabular-nums text-[#F6C453] shrink-0">
          {formatValue ? formatValue(value) : value.toFixed(2)}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full h-2 bg-white/15 rounded-lg appearance-none cursor-pointer accent-[#F6C453]"
      />
    </div>
  );
}

interface AccordionSectionProps {
  title: string;
  subtitle?: string;
  defaultOpen?: boolean;
  children: ReactNode;
}

function AccordionSection({ title, subtitle, defaultOpen = false, children }: AccordionSectionProps) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="w-full min-w-0 rounded-xl border border-white/10 bg-[#0D0D10]/70 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full min-h-[44px] px-3.5 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-white/5 transition-colors cursor-pointer"
      >
        <div className="min-w-0 flex-1 flex flex-col">
          <span className="text-xs font-semibold text-white break-words">{title}</span>
          {subtitle && <span className="text-[11px] text-zinc-400 truncate">{subtitle}</span>}
        </div>
        {open ? (
          <ChevronUp className="w-4 h-4 text-[#F6C453] shrink-0" />
        ) : (
          <ChevronDown className="w-4 h-4 text-zinc-400 shrink-0" />
        )}
      </button>
      {open && <div className="px-3.5 pb-3.5 pt-2 border-t border-white/10 flex flex-col gap-3">{children}</div>}
    </div>
  );
}

export function HairCustomizerPanel({
  characters,
  activeCharacterId,
  activeCharacterName,
  isActiveCharacterLocked,
  characterDraftDirty,
  faceLibrary,
  outfitLibrary,
  bodyConfig,
  outfitConfig,
  outfitAssetError,
  facePngError,
  head,
  accessories,
  faceStyle,
  eyeConfig,
  gaze,
  autoBlink,
  skinColor,
  outfitStyle,
  bodyScale,
  activeTab,
  externalConfig,
  importedHairs,
  editingImportedId,
  importedSavedNotice,
  externalLoading,
  externalError,
  presets,
  activePresetId,
  appliedNotice,
  standardPresetNotice,
  profileTransferNotice,
  profileTransferError,
  profileImporting,
  onSelectCharacter,
  onCreateCharacter,
  onDuplicateCharacter,
  onRenameCharacter,
  onDeleteCharacter,
  onSaveCharacterDraft,
  onDiscardCharacterDraft,
  onApplyBuiltInFacePreset,
  onApplySavedFacePreset,
  onSaveNewFacePreset,
  onDeleteSavedFacePreset,
  onUploadCustomFacePng,
  onClearCustomFacePng,
  onChangeBodyConfig,
  onChangeOutfitConfig,
  onApplyOutfitPreset,
  onSaveOutfitPreset,
  onDeleteOutfitPreset,
  onResetCharacterOutfitOnly,
  onUploadCustomOutfitPng,
  onUploadCustomOutfitGlb,
  onImportFullBackupZip,
  onChangeTab,
  onChangeFaceStyle,
  onChangeEyeConfig,
  onResetEyeConfig,
  onChangeGaze,
  onTriggerBlink,
  onToggleAutoBlink,
  onChangeHead,
  onSelectHeadPreset,
  onChangeAccessories,
  onChangeExternalConfig,
  onUploadExternalFile,
  onSelectImportedHair,
  onUnequipExternalHair,
  onStartEditImportedHair,
  onCloseEditImportedHair,
  onRenameImportedHair,
  onDeleteImportedHair,
  onAutoFitExternalHair,
  onResetExternalTransform,
  onSaveExternalSettings,
  onReset,
  onApply,
  onCapturePreviewToStandardPreset,
  onExportPermanentCharacter,
  onExportCharacterProfile,
  onImportCharacterProfile,
  onSavePreset,
  onLoadPreset,
  onDuplicatePreset,
  onDeletePreset,
  onClose,
}: HairCustomizerPanelProps) {
  const [presetName, setPresetName] = useState('');
  const [quickEyePresetName, setQuickEyePresetName] = useState('');
  const [quickSavedNotice, setQuickSavedNotice] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  // V4.1 Multi-Character, Face Library & Clothing Library UI state
  const [charPickerOpen, setCharPickerOpen] = useState(false);
  const [newCharOpen, setNewCharOpen] = useState(false);
  const [newCharTplId, setNewCharTplId] = useState(CHARACTER_BASE_TEMPLATES[0].id);
  const [newCharName, setNewCharName] = useState('');
  const [renamingCharOpen, setRenamingCharOpen] = useState(false);
  const [renameCharDraft, setRenameCharDraft] = useState('');
  const [confirmDeleteCharId, setConfirmDeleteCharId] = useState<string | null>(null);

  const [faceGroupFilter, setFaceGroupFilter] = useState<string>('Semua');
  const [newFacePresetName, setNewFacePresetName] = useState('');
  const [faceSavedNotice, setFaceSavedNotice] = useState(false);

  const [outfitCatFilter, setOutfitCatFilter] = useState<string>('Semua');
  const [newOutfitName, setNewOutfitName] = useState('');
  const [newOutfitCat, setNewOutfitCat] = useState<OutfitCategory>('kasual');
  const [outfitSavedNotice, setOutfitSavedNotice] = useState(false);
  const [confirmResetOutfitOpen, setConfirmResetOutfitOpen] = useState(false);

  const [faceThumbs, setFaceThumbs] = useState<Record<string, string>>({});
  const [builtInFaceThumbs, setBuiltInFaceThumbs] = useState<Record<string, string>>({});
  const [outfitThumbs, setOutfitThumbs] = useState<Record<string, string>>({});
  const [headThumbs, setHeadThumbs] = useState<Record<string, string>>({});
  const [accThumbs, setAccThumbs] = useState<Record<string, string>>({});

  useEffect(() => {
    if (activeTab !== 'face') return;
    let cancelled = false;
    let idx = 0;
    let raf = 0;
    const step = () => {
      if (cancelled || idx >= EYE_DESIGN_OPTIONS.length) return;
      const batch: Record<string, string> = {};
      for (let b = 0; b < 2 && idx < EYE_DESIGN_OPTIONS.length; b++, idx++) {
        const opt = EYE_DESIGN_OPTIONS[idx];
        batch[`${head.shape}:${opt.id}:${eyeConfig.irisColor}`] = getFaceThumbnail(head, opt.id, eyeConfig);
      }
      setFaceThumbs((prev) => ({ ...prev, ...batch }));
      if (idx < EYE_DESIGN_OPTIONS.length) {
        raf = window.requestAnimationFrame(step);
      }
    };
    raf = window.requestAnimationFrame(step);
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(raf);
    };
  }, [activeTab, head.shape, eyeConfig.irisColor]);

  // Render thumbnails for built-in Face Library lazily when face tab is open
  useEffect(() => {
    if (activeTab !== 'face') return;
    let cancelled = false;
    let idx = 0;
    let raf = 0;
    const step = () => {
      if (cancelled || idx >= BUILT_IN_FACE_PRESETS.length) return;
      const batch: Record<string, string> = {};
      for (let b = 0; b < 2 && idx < BUILT_IN_FACE_PRESETS.length; b++, idx++) {
        const fp = BUILT_IN_FACE_PRESETS[idx];
        const hPreset = HEAD_SHAPE_PRESETS.find((h) => h.id === fp.suggestedHeadShape)?.config ?? head;
        batch[fp.id] = getFaceThumbnail(hPreset, fp.faceStyle, {
          ...fp.eyeConfig,
          skinColor: fp.suggestedSkinColor,
        });
      }
      setBuiltInFaceThumbs((prev) => ({ ...prev, ...batch }));
      if (idx < BUILT_IN_FACE_PRESETS.length) {
        raf = window.requestAnimationFrame(step);
      }
    };
    raf = window.requestAnimationFrame(step);
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(raf);
    };
  }, [activeTab, head]);

  useEffect(() => {
    if (activeTab !== 'head') return;
    let cancelled = false;
    let idx = 0;
    let raf = 0;
    const allOutfits = [...BUILT_IN_OUTFIT_PRESETS, ...outfitLibrary];
    const step = () => {
      if (cancelled) return;
      if (idx < HEAD_SHAPE_PRESETS.length) {
        const batch: Record<string, string> = {};
        for (let b = 0; b < 2 && idx < HEAD_SHAPE_PRESETS.length; b++, idx++) {
          const p = HEAD_SHAPE_PRESETS[idx];
          batch[p.id] = getHeadThumbnail(p.config);
        }
        setHeadThumbs((prev) => ({ ...prev, ...batch }));
        raf = window.requestAnimationFrame(step);
        return;
      }
      const oIdx = idx - HEAD_SHAPE_PRESETS.length;
      if (oIdx < allOutfits.length) {
        const batch: Record<string, string> = {};
        for (let b = 0; b < 2 && idx - HEAD_SHAPE_PRESETS.length < allOutfits.length; b++, idx++) {
          const op = allOutfits[idx - HEAD_SHAPE_PRESETS.length];
          const k = `${op.outfitId}:${bodyConfig.skinColor}`;
          batch[k] = getOutfitThumbnail(op.config, bodyConfig.skinColor);
        }
        setOutfitThumbs((prev) => ({ ...prev, ...batch }));
        raf = window.requestAnimationFrame(step);
      }
    };
    raf = window.requestAnimationFrame(step);
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(raf);
    };
  }, [activeTab, outfitLibrary, bodyConfig.skinColor]);

  useEffect(() => {
    if (activeTab !== 'accessories') return;
    let cancelled = false;
    const keys: Array<keyof AccessoryConfig | 'none'> = ['none', ...ACCESSORY_OPTIONS.map((a) => a.key)];
    let idx = 0;
    let raf = 0;
    const step = () => {
      if (cancelled || idx >= keys.length) return;
      const batch: Record<string, string> = {};
      for (let b = 0; b < 2 && idx < keys.length; b++, idx++) {
        const k = keys[idx];
        const cacheKey = `${head.shape}:${k}`;
        batch[cacheKey] = getAccessoryThumbnail(head, k);
      }
      setAccThumbs((prev) => ({ ...prev, ...batch }));
      if (idx < keys.length) {
        raf = window.requestAnimationFrame(step);
      }
    };
    raf = window.requestAnimationFrame(step);
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(raf);
    };
  }, [activeTab, head]);

  const noAccessories =
    !accessories.clips &&
    !accessories.bows &&
    !accessories.flowers &&
    !accessories.headband &&
    !accessories.bonnet &&
    !accessories.hat &&
    !accessories.headphones;

  const toggleAccessory = (key: keyof AccessoryConfig) => {
    onChangeAccessories({
      ...accessories,
      [key]: !accessories[key],
    });
  };

  const handleSaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = presetName.trim();
    if (!trimmed) return;
    onSavePreset(trimmed);
    setPresetName('');
  };

  const editingItem = editingImportedId
    ? importedHairs.find((item) => item.id === editingImportedId) ?? null
    : null;

  const handleAxisScaleChange = (axis: 'scaleX' | 'scaleY' | 'scaleZ', nextVal: number) => {
    const clampAxis = (v: number) => Math.max(0.25, Math.min(2.5, Number(v.toFixed(2))));
    const clampedNext = clampAxis(nextVal);
    if (!externalConfig.lockAspectRatio) {
      onChangeExternalConfig({ ...externalConfig, [axis]: clampedNext });
      return;
    }
    const prevAxis = Math.max(0.01, externalConfig[axis]);
    const ratio = clampedNext / prevAxis;
    onChangeExternalConfig({
      ...externalConfig,
      scaleX: axis === 'scaleX' ? clampedNext : clampAxis(externalConfig.scaleX * ratio),
      scaleY: axis === 'scaleY' ? clampedNext : clampAxis(externalConfig.scaleY * ratio),
      scaleZ: axis === 'scaleZ' ? clampedNext : clampAxis(externalConfig.scaleZ * ratio),
    });
  };

  return (
    <section
      aria-label="Editor Kustomisasi Lumi"
      className="w-full min-w-0 rounded-xl bg-[#17171D] border border-white/10 p-4 flex flex-col gap-4 text-white"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/10">
        <div className="min-w-0">
          <h2 className="font-serif-title text-base font-bold text-white">
            Editor Karakter Studio V4.1
          </h2>
          <p className="text-xs text-zinc-400">
            Karakter aktif:{' '}
            <span className="text-[#F6C453] font-semibold">{activeCharacterName}</span>
            {isActiveCharacterLocked ? ' · Terkunci (Lumi Asli)' : ' · Independen'}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup editor kustomisasi"
          className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border border-white/15 text-zinc-300 hover:border-[#F6C453]/60 hover:text-white transition-colors cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Collapsible Multi-Character Library Selector (keeps preview close above) */}
      <div className="w-full rounded-xl border border-white/10 bg-[#0D0D10]/80 overflow-hidden">
        <button
          type="button"
          onClick={() => setCharPickerOpen((v) => !v)}
          className="w-full min-h-[46px] px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-white/5 cursor-pointer"
        >
          <div className="min-w-0 flex-1 flex flex-col gap-0.5">
            <div className="flex items-center gap-2 flex-wrap">
              <Users className="w-3.5 h-3.5 text-[#F6C453] shrink-0" />
              <span className="text-xs font-bold text-white break-words">
                Pemilih Karakter ({characters.length})
              </span>
              {isActiveCharacterLocked ? (
                <span className="text-[10px] font-semibold text-[#F6C453]">[Terkunci]</span>
              ) : (
                <span className="text-[10px] font-mono text-zinc-400">[{activeCharacterId}]</span>
              )}
              {characterDraftDirty && (
                <span className="text-[10px] font-semibold text-amber-300">
                  · Draft belum disimpan
                </span>
              )}
            </div>
            <span className="text-[11px] text-zinc-400 truncate">
              Aktif: {activeCharacterName} — klik untuk pilih atau + Tambah Karakter Baru
            </span>
          </div>
          {charPickerOpen ? (
            <ChevronUp className="w-4 h-4 text-[#F6C453] shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-zinc-400 shrink-0" />
          )}
        </button>

        {charPickerOpen && (
          <div className="px-3.5 pb-3.5 pt-2.5 border-t border-white/10 flex flex-col gap-2.5">
            {isActiveCharacterLocked && (
              <div className="rounded-lg border border-[#F6C453]/35 bg-[#F6C453]/10 p-2.5 text-[11px] text-amber-100 leading-relaxed">
                Lumi permanen dilindungi agar tidak tertimpa. Klik{' '}
                <strong>Duplikat Karakter</strong> bila ingin membuat variasi Lumi yang dapat
                diubah &amp; disimpan, atau pilih/buat karakter lain.
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              {characters.map((ch) => {
                const isCurr = ch.id === activeCharacterId;
                return (
                  <div
                    key={ch.id}
                    className={`rounded-lg border p-2.5 flex flex-col gap-1.5 ${
                      isCurr
                        ? 'border-[#F6C453] bg-[#F6C453]/10'
                        : 'border-white/10 bg-[#17171D]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectCharacter(ch.id)}
                      className="w-full text-left flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-white truncate">
                          {ch.name}
                          {ch.locked ? ' (Permanen)' : ''}
                        </div>
                        <div className="text-[10px] text-zinc-400 font-mono truncate">
                          {ch.id} · {ch.bodyConfig.heightCm} cm ·{' '}
                          {ch.demographics.gender === 'male'
                            ? 'Laki-laki'
                            : ch.demographics.gender === 'female'
                            ? 'Perempuan'
                            : 'Netral'}
                        </div>
                      </div>
                      {isCurr && <Check className="w-4 h-4 text-[#F6C453] shrink-0" />}
                    </button>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                setNewCharOpen((v) => !v);
                setRenamingCharOpen(false);
                setConfirmDeleteCharId(null);
              }}
              className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold bg-[#F6C453] text-[#0D0D10] hover:bg-[#f8cf6e] cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>+ Tambah Karakter Baru</span>
            </button>

            {newCharOpen && (
              <div className="rounded-lg border border-white/15 bg-[#17171D] p-3 flex flex-col gap-2">
                <div className="text-xs font-semibold text-white">
                  Pilih Rig &amp; Tipe Tubuh Independen
                </div>
                <p className="text-[11px] text-zinc-400">
                  Karakter baru memakai profil netral sendiri (tidak menyalin wajah, pakaian, atau
                  rambut Lumi).
                </p>
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] text-zinc-300">Template Dasar</span>
                  <select
                    value={newCharTplId}
                    onChange={(e) => setNewCharTplId(e.target.value)}
                    className="w-full rounded-lg bg-[#0D0D10] border border-white/15 px-3 py-2 text-xs text-white"
                  >
                    {CHARACTER_BASE_TEMPLATES.map((tpl) => (
                      <option key={tpl.id} value={tpl.id}>
                        {tpl.label} — {tpl.subtitle}
                      </option>
                    ))}
                  </select>
                </label>
                <input
                  type="text"
                  value={newCharName}
                  onChange={(e) => setNewCharName(e.target.value)}
                  placeholder="Nama karakter (opsional, mis. Raka / Nadia)"
                  maxLength={36}
                  className="w-full min-h-[40px] px-3 py-1.5 text-xs bg-[#0D0D10] border border-white/15 rounded-lg text-white placeholder:text-zinc-500"
                />
                <button
                  type="button"
                  onClick={() => {
                    onCreateCharacter(newCharTplId, newCharName);
                    setNewCharName('');
                    setNewCharOpen(false);
                  }}
                  className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-[#F6C453] text-[#0D0D10] text-xs font-bold cursor-pointer"
                >
                  Buat Karakter Independen
                </button>
                <button
                  type="button"
                  onClick={() => setNewCharOpen(false)}
                  className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[#0D0D10] border border-white/15 text-xs text-zinc-300 cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => onDuplicateCharacter(activeCharacterId)}
              className="w-full min-h-[40px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium bg-[#17171D] border border-white/15 text-white hover:border-[#F6C453]/60 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5 text-[#F6C453]" />
              <span>Duplikat Karakter ({activeCharacterName})</span>
            </button>

            {!isActiveCharacterLocked && (
              <>
                {renamingCharOpen ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (renameCharDraft.trim()) {
                        onRenameCharacter(activeCharacterId, renameCharDraft.trim());
                      }
                      setRenamingCharOpen(false);
                    }}
                    className="flex flex-col gap-1.5"
                  >
                    <input
                      type="text"
                      value={renameCharDraft}
                      onChange={(e) => setRenameCharDraft(e.target.value)}
                      maxLength={36}
                      placeholder="Nama baru karakter..."
                      className="w-full min-h-[40px] px-3 py-1.5 text-xs bg-[#17171D] border border-white/20 rounded-lg text-white"
                    />
                    <button
                      type="submit"
                      className="w-full min-h-[38px] rounded-lg bg-[#F6C453] text-[#0D0D10] text-xs font-semibold cursor-pointer"
                    >
                      Simpan Nama Karakter
                    </button>
                    <button
                      type="button"
                      onClick={() => setRenamingCharOpen(false)}
                      className="w-full min-h-[36px] rounded-lg bg-[#17171D] border border-white/15 text-zinc-300 text-xs cursor-pointer"
                    >
                      Batal
                    </button>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setRenameCharDraft(activeCharacterName);
                      setRenamingCharOpen(true);
                    }}
                    className="w-full min-h-[40px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium bg-[#17171D] border border-white/15 text-zinc-200 hover:border-white/30 cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Ubah Nama Karakter</span>
                  </button>
                )}

                {confirmDeleteCharId === activeCharacterId ? (
                  <div className="rounded-lg border border-rose-500/40 bg-rose-950/30 p-2.5 flex flex-col gap-1.5">
                    <p className="text-[11px] text-rose-100">
                      Hapus karakter "{activeCharacterName}" beserta aset miliknya?
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteCharacter(activeCharacterId);
                        setConfirmDeleteCharId(null);
                      }}
                      className="w-full min-h-[38px] rounded-lg bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                    >
                      Ya, Hapus Karakter Ini
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteCharId(null)}
                      className="w-full min-h-[36px] rounded-lg bg-[#0D0D10] border border-white/15 text-zinc-300 text-xs cursor-pointer"
                    >
                      Batal
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteCharId(activeCharacterId)}
                    className="w-full min-h-[40px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium bg-[#17171D] border border-white/15 text-rose-300 hover:border-rose-400/50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus Karakter Ini</span>
                  </button>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* Draft Save / Discard Bar for Active Editable Character */}
      {!isActiveCharacterLocked && characterDraftDirty && (
        <div className="rounded-xl border border-amber-400/40 bg-amber-950/25 p-3 flex flex-col gap-2">
          <p className="text-[11px] text-amber-100">
            Ada perubahan draft pada <strong>{activeCharacterName}</strong>. Simpan agar profil
            permanen tersimpan dan tidak hilang saat pindah karakter.
          </p>
          <button
            type="button"
            onClick={onSaveCharacterDraft}
            className="w-full min-h-[40px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-[#F6C453] text-[#0D0D10] text-xs font-bold cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Simpan Karakter ({activeCharacterName})</span>
          </button>
          <button
            type="button"
            onClick={onDiscardCharacterDraft}
            className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[#0D0D10] border border-white/15 text-xs text-zinc-200 cursor-pointer"
          >
            Batal Perubahan Draft
          </button>
        </div>
      )}

      {/* Category Selector (Strict 1-column vertical list) */}
      <div className="flex flex-col gap-1.5 w-full">
        <span className="text-[11px] font-medium text-zinc-400">Kategori Pengaturan</span>
        {(
          [
            { id: 'face', label: 'Wajah & Mata' },
            { id: 'head', label: 'Kepala, Kulit, Pakaian & Proporsi' },
            { id: 'hair', label: 'Rambut GLB Permanen & Kustom' },
            { id: 'accessories', label: 'Aksesori Kepala' },
            { id: 'presets', label: 'Preset, Permanent Character & Impor/Ekspor' },
          ] as const
        ).map((t) => {
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onChangeTab(t.id)}
              className={`w-full min-h-[44px] px-3.5 py-2 rounded-lg text-xs font-semibold text-left transition-colors cursor-pointer ${
                active
                  ? 'bg-[#F6C453] text-[#0D0D10]'
                  : 'bg-[#0D0D10]/70 text-zinc-200 border border-white/10 hover:border-[#F6C453]/50'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* ==================== TAB 0: WAJAH -> FACE LIBRARY, MANUAL & PNG ==================== */}
      {activeTab === 'face' && (
        <div className="flex flex-col gap-3">
          <AccordionSection
            title="Pustaka Wajah (15 Bawaan & Tersimpan)"
            subtitle={`Terapkan ke ${activeCharacterName} sebagai salinan independen`}
            defaultOpen={false}
          >
            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-zinc-400">Filter Kategori Wajah</span>
              <select
                value={faceGroupFilter}
                onChange={(e) => setFaceGroupFilter(e.target.value)}
                className="w-full rounded-lg bg-[#17171D] border border-white/15 px-3 py-2 text-xs text-white"
              >
                {['Semua', 'Lumi', 'Laki-laki', 'Perempuan', 'Anak', 'Keluarga & Lansia', 'Tersimpan'].map(
                  (grp) => (
                    <option key={grp} value={grp}>
                      {grp}
                    </option>
                  )
                )}
              </select>
            </label>

            {faceGroupFilter !== 'Tersimpan' && (
              <div className="flex flex-col gap-2">
                {BUILT_IN_FACE_PRESETS.filter(
                  (fp) => faceGroupFilter === 'Semua' || fp.group === faceGroupFilter
                ).map((fp) => {
                  const thumb = builtInFaceThumbs[fp.id];
                  return (
                    <button
                      key={fp.id}
                      type="button"
                      onClick={() => onApplyBuiltInFacePreset(fp)}
                      className="w-full flex flex-col overflow-hidden rounded-xl border border-white/10 bg-[#17171D] hover:border-[#F6C453]/60 text-left transition-colors cursor-pointer"
                    >
                      <div className="w-full h-32 bg-[#0D0D10] overflow-hidden flex items-center justify-center">
                        {thumb ? (
                          <img src={thumb} alt={fp.label} className="h-full w-auto object-contain block" />
                        ) : (
                          <span className="text-xs text-zinc-400">Memuat pratinjau...</span>
                        )}
                      </div>
                      <div className="px-3 py-2 flex flex-col gap-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-white">{fp.label}</span>
                          <span className="text-[10px] font-mono text-[#F6C453]">{fp.group}</span>
                        </div>
                        <span className="text-[11px] text-zinc-400">{fp.subtitle}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {(faceGroupFilter === 'Semua' || faceGroupFilter === 'Tersimpan') &&
              faceLibrary.length > 0 && (
                <div className="flex flex-col gap-2 pt-2 border-t border-white/10">
                  <span className="text-[11px] font-semibold text-[#F6C453]">
                    Wajah Tersimpan Pengguna ({faceLibrary.length})
                  </span>
                  {faceLibrary.map((saved) => (
                    <div
                      key={saved.id}
                      className="rounded-xl border border-white/10 bg-[#17171D] p-2.5 flex flex-col gap-2"
                    >
                      <button
                        type="button"
                        onClick={() => onApplySavedFacePreset(saved)}
                        className="w-full text-left flex items-center gap-3 cursor-pointer"
                      >
                        {saved.thumbnail ? (
                          <img
                            src={saved.thumbnail}
                            alt={saved.name}
                            className="w-14 h-14 rounded-lg object-contain bg-[#0D0D10] shrink-0"
                          />
                        ) : null}
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-white truncate">{saved.name}</div>
                          <div className="text-[10px] text-zinc-400">Klik untuk terapkan ke {activeCharacterName}</div>
                        </div>
                      </button>
                      {!saved.isBuiltIn && (
                        <button
                          type="button"
                          onClick={() => onDeleteSavedFacePreset(saved.id)}
                          className="w-full min-h-[34px] rounded-lg border border-white/10 text-[11px] text-rose-300 hover:border-rose-400/50 cursor-pointer"
                        >
                          Hapus Wajah Tersimpan
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
          </AccordionSection>

          <AccordionSection title="Simpan Wajah Baru ke Pustaka">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const tr = newFacePresetName.trim();
                if (!tr) return;
                onSaveNewFacePreset(tr);
                setNewFacePresetName('');
                setFaceSavedNotice(true);
                window.setTimeout(() => setFaceSavedNotice(false), 1600);
              }}
              className="flex flex-col gap-2"
            >
              <input
                type="text"
                value={newFacePresetName}
                onChange={(e) => setNewFacePresetName(e.target.value)}
                placeholder="Nama preset wajah baru..."
                maxLength={36}
                className="w-full min-h-[42px] px-3 py-2 text-xs bg-[#17171D] border border-white/15 rounded-lg text-white placeholder:text-zinc-500"
              />
              <button
                type="submit"
                disabled={!newFacePresetName.trim()}
                className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold bg-[#F6C453] text-[#0D0D10] disabled:opacity-40 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{faceSavedNotice ? 'Wajah Disimpan!' : 'Simpan Wajah Baru'}</span>
              </button>
            </form>
          </AccordionSection>

          <AccordionSection
            title="Desain Mata"
            subtitle="5 desain · Dipertahankan di seluruh 17 ekspresi & kedipan"
            defaultOpen={true}
          >
            <div className="flex flex-col gap-2">
              {EYE_DESIGN_OPTIONS.map((opt) => {
                const active = faceStyle === opt.id;
                const thumb = faceThumbs[`${head.shape}:${opt.id}:${eyeConfig.irisColor}`];
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeFaceStyle(opt.id)}
                    className={`w-full flex flex-col overflow-hidden rounded-xl border text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-[#F6C453] bg-[#F6C453]/10'
                        : 'border-white/10 bg-[#17171D] hover:border-white/25'
                    }`}
                  >
                    <div className="w-full h-36 bg-[#0D0D10] overflow-hidden flex items-center justify-center">
                      {thumb ? (
                        <img
                          src={thumb}
                          alt={opt.label}
                          className="h-full w-auto object-contain block"
                        />
                      ) : (
                        <span className="text-xs text-zinc-400">Memuat pratinjau 3D...</span>
                      )}
                    </div>
                    <div className="px-3 py-2 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-white truncate">{opt.label}</div>
                        <div className="text-[11px] text-zinc-400 truncate">{opt.subtitle}</div>
                      </div>
                      {active && <Check className="w-4 h-4 text-[#F6C453] shrink-0" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </AccordionSection>

          <AccordionSection
            title="Warna Iris"
            subtitle={
              eyeConfig.irisColor === 'default'
                ? EYE_DESIGN_OPTIONS.find((d) => d.id === faceStyle)?.defaultIrisHex ?? '#281e22'
                : eyeConfig.irisColor
            }
          >
            <div className="flex flex-col gap-2">
              {IRIS_COLOR_SWATCHES.map((sw) => {
                const active = eyeConfig.irisColor.toLowerCase() === sw.value.toLowerCase();
                return (
                  <button
                    key={sw.value}
                    type="button"
                    onClick={() => onChangeEyeConfig({ ...eyeConfig, irisColor: sw.value })}
                    className={`w-full min-h-[40px] px-3 py-2 rounded-lg border flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer ${
                      active
                        ? 'border-[#F6C453] bg-[#F6C453]/10 text-white font-semibold'
                        : 'border-white/10 bg-[#17171D] text-zinc-200 hover:border-white/25'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-5 h-5 rounded border border-white/25 shrink-0"
                        style={{ background: sw.swatch }}
                      />
                      <span className="truncate">{sw.label}</span>
                    </span>
                    {active && <Check className="w-4 h-4 text-[#F6C453] shrink-0" />}
                  </button>
                );
              })}
              <label className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-white/15 bg-[#17171D] flex items-center justify-between gap-2 text-xs text-zinc-200 cursor-pointer">
                <span>Warna Iris Kustom</span>
                <input
                  type="color"
                  value={
                    eyeConfig.irisColor === 'default'
                      ? EYE_DESIGN_OPTIONS.find((d) => d.id === faceStyle)?.defaultIrisHex ?? '#281e22'
                      : eyeConfig.irisColor
                  }
                  onChange={(e) => onChangeEyeConfig({ ...eyeConfig, irisColor: e.target.value })}
                  className="w-8 h-6 p-0 border-0 bg-transparent cursor-pointer"
                />
              </label>
            </div>
          </AccordionSection>

          <AccordionSection title="Bentuk & Posisi Mata" subtitle="Ukuran, lebar, tinggi, jarak, dan kemiringan">
            <button
              type="button"
              onClick={onResetEyeConfig}
              className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-white/15 bg-[#17171D] text-xs font-medium text-zinc-200 hover:border-[#F6C453]/50 cursor-pointer"
            >
              Reset Pengaturan Mata
            </button>
            <SliderRow
              id="eye-size"
              label="Ukuran Mata"
              value={eyeConfig.size}
              min={0.78}
              max={1.26}
              step={0.02}
              formatValue={(v) => `${Math.round(v * 100)}%`}
              onChange={(size) => onChangeEyeConfig({ ...eyeConfig, size })}
            />
            <SliderRow
              id="eye-width"
              label="Lebar Mata"
              value={eyeConfig.width}
              min={0.78}
              max={1.26}
              step={0.02}
              formatValue={(v) => `${Math.round(v * 100)}%`}
              onChange={(width) => onChangeEyeConfig({ ...eyeConfig, width })}
            />
            <SliderRow
              id="eye-height"
              label="Tinggi Mata"
              value={eyeConfig.height}
              min={0.75}
              max={1.28}
              step={0.02}
              formatValue={(v) => `${Math.round(v * 100)}%`}
              onChange={(height) => onChangeEyeConfig({ ...eyeConfig, height })}
            />
            <SliderRow
              id="eye-spacing"
              label="Jarak Antarmata"
              value={eyeConfig.spacing}
              min={0.82}
              max={1.22}
              step={0.02}
              formatValue={(v) => `${Math.round(v * 100)}%`}
              onChange={(spacing) => onChangeEyeConfig({ ...eyeConfig, spacing })}
            />
            <SliderRow
              id="eye-offx"
              label="Posisi Horizontal Mata"
              value={eyeConfig.offsetX}
              min={-16}
              max={16}
              step={1}
              formatValue={(v) => (v >= 0 ? `+${v}` : `${v}`)}
              onChange={(offsetX) => onChangeEyeConfig({ ...eyeConfig, offsetX })}
            />
            <SliderRow
              id="eye-offy"
              label="Posisi Vertikal Mata"
              value={eyeConfig.offsetY}
              min={-18}
              max={18}
              step={1}
              formatValue={(v) => (v >= 0 ? `+${v}` : `${v}`)}
              onChange={(offsetY) => onChangeEyeConfig({ ...eyeConfig, offsetY })}
            />
            <SliderRow
              id="eye-tilt"
              label="Kemiringan Mata"
              value={eyeConfig.tiltDeg}
              min={-16}
              max={16}
              step={1}
              formatValue={(v) => `${v > 0 ? '+' : ''}${v}°`}
              onChange={(tiltDeg) => onChangeEyeConfig({ ...eyeConfig, tiltDeg })}
            />
          </AccordionSection>

          <AccordionSection title="Detail Iris, Bulu Mata, Alis & Blush">
            <SliderRow
              id="eye-iris-size"
              label="Ukuran Iris"
              value={eyeConfig.irisSize}
              min={0.76}
              max={1.24}
              step={0.02}
              formatValue={(v) => `${Math.round(v * 100)}%`}
              onChange={(irisSize) => onChangeEyeConfig({ ...eyeConfig, irisSize })}
            />
            <SliderRow
              id="eye-pupil-size"
              label="Ukuran Pupil"
              value={eyeConfig.pupilSize}
              min={0.65}
              max={1.35}
              step={0.02}
              formatValue={(v) => `${Math.round(v * 100)}%`}
              onChange={(pupilSize) => onChangeEyeConfig({ ...eyeConfig, pupilSize })}
            />
            <SliderRow
              id="eye-lash-len"
              label="Panjang Bulu Mata"
              value={eyeConfig.lashLength}
              min={0.65}
              max={1.45}
              step={0.02}
              formatValue={(v) => `${Math.round(v * 100)}%`}
              onChange={(lashLength) => onChangeEyeConfig({ ...eyeConfig, lashLength })}
            />
            <SliderRow
              id="eye-lash-thk"
              label="Ketebalan Bulu Mata"
              value={eyeConfig.lashThickness}
              min={0.65}
              max={1.45}
              step={0.02}
              formatValue={(v) => `${Math.round(v * 100)}%`}
              onChange={(lashThickness) => onChangeEyeConfig({ ...eyeConfig, lashThickness })}
            />
            <SliderRow
              id="eye-hi"
              label="Intensitas Highlight"
              value={eyeConfig.highlightIntensity}
              min={0}
              max={1.4}
              step={0.05}
              formatValue={(v) => `${Math.round(v * 100)}%`}
              onChange={(highlightIntensity) => onChangeEyeConfig({ ...eyeConfig, highlightIntensity })}
            />
            <div className="flex flex-col gap-1.5 pt-1">
              <span className="text-xs font-medium text-zinc-200">Bentuk Alis</span>
              {BROW_SHAPE_OPTIONS.map((b) => {
                const active = eyeConfig.browShape === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => onChangeEyeConfig({ ...eyeConfig, browShape: b.id })}
                    className={`w-full min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium border text-left flex items-center justify-between cursor-pointer ${
                      active
                        ? 'bg-[#F6C453] text-[#0D0D10] border-[#F6C453] font-semibold'
                        : 'bg-[#17171D] text-zinc-200 border-white/10 hover:border-white/25'
                    }`}
                  >
                    <span>{b.label}</span>
                    {active && <Check className="w-3.5 h-3.5" />}
                  </button>
                );
              })}
            </div>
            <SliderRow
              id="eye-brow-thk"
              label="Ketebalan Alis"
              value={eyeConfig.browThickness}
              min={0.65}
              max={1.45}
              step={0.02}
              formatValue={(v) => `${Math.round(v * 100)}%`}
              onChange={(browThickness) => onChangeEyeConfig({ ...eyeConfig, browThickness })}
            />
            <SliderRow
              id="eye-blush"
              label="Intensitas Blush"
              value={eyeConfig.blushIntensity}
              min={0}
              max={1.4}
              step={0.05}
              formatValue={(v) => `${Math.round(v * 100)}%`}
              onChange={(blushIntensity) => onChangeEyeConfig({ ...eyeConfig, blushIntensity })}
            />
          </AccordionSection>

          <AccordionSection title="Arah Pandangan & Kedipan">
            {[
              { label: 'Pusatkan (Tengah)', gx: 0, gy: 0 },
              { label: 'Pandang Kiri', gx: -0.75, gy: 0 },
              { label: 'Pandang Kanan', gx: 0.75, gy: 0 },
              { label: 'Pandang Atas', gx: 0, gy: -0.65 },
              { label: 'Pandang Bawah', gx: 0, gy: 0.65 },
            ].map((pos) => {
              const active = Math.abs(gaze.x - pos.gx) < 0.08 && Math.abs(gaze.y - pos.gy) < 0.08;
              return (
                <button
                  key={pos.label}
                  type="button"
                  onClick={() => onChangeGaze(pos.gx, pos.gy)}
                  className={`w-full min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium border text-left cursor-pointer ${
                    active
                      ? 'bg-[#F6C453] text-[#0D0D10] border-[#F6C453] font-semibold'
                      : 'bg-[#17171D] text-zinc-200 border-white/10 hover:border-white/25'
                  }`}
                >
                  {pos.label}
                </button>
              );
            })}
            <SliderRow
              id="eye-gaze-x"
              label="Pandangan Kiri / Kanan"
              value={gaze.x}
              min={-1}
              max={1}
              step={0.05}
              onChange={(gx) => onChangeGaze(gx, gaze.y)}
            />
            <SliderRow
              id="eye-gaze-y"
              label="Pandangan Atas / Bawah"
              value={gaze.y}
              min={-1}
              max={1}
              step={0.05}
              onChange={(gy) => onChangeGaze(gaze.x, gy)}
            />
            <button
              type="button"
              onClick={onTriggerBlink}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg text-xs font-semibold bg-[#F6C453] text-[#0D0D10] hover:bg-[#f8cf6e] cursor-pointer"
            >
              Uji Kedipan Mata
            </button>
            <button
              type="button"
              onClick={onToggleAutoBlink}
              className={`w-full min-h-[44px] px-3 py-2 rounded-lg text-xs font-medium border cursor-pointer ${
                autoBlink
                  ? 'bg-[#17171D] text-white border-[#F6C453]/60'
                  : 'bg-[#17171D] text-zinc-400 border-white/15'
              }`}
            >
              {autoBlink ? 'Auto Kedip: Aktif' : 'Auto Kedip: Nonaktif'}
            </button>
          </AccordionSection>

          <AccordionSection
            title="Manual Wajah Lanjutan (Alis, Hidung, Mulut & Detail)"
            subtitle="Arketipe mata, alis, hidung, bibir, tahi lalat, kerutan & kumis"
          >
            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-zinc-300">Siluet Mata Karakter</span>
              <select
                value={eyeConfig.eyeArchetype ?? 'default'}
                onChange={(e) =>
                  onChangeEyeConfig({
                    ...eyeConfig,
                    eyeArchetype: e.target.value as EyeArchetype,
                  })
                }
                className="w-full rounded-lg bg-[#17171D] border border-white/15 px-3 py-2 text-xs text-white"
              >
                <option value="default">Bawaan Desain Lumi</option>
                <option value="male_friendly">Laki-laki Ramah</option>
                <option value="male_cool">Laki-laki Cool (Tajam)</option>
                <option value="male_stern">Laki-laki Tegas</option>
                <option value="male_casual">Laki-laki Cuek (Rileks)</option>
                <option value="female_adult">Perempuan Dewasa</option>
                <option value="female_elegant">Perempuan Elegan</option>
                <option value="child_innocent">Anak Polos</option>
                <option value="elder_warm">Lansia Hangat</option>
              </select>
            </label>

            <button
              type="button"
              onClick={() =>
                onChangeEyeConfig({
                  ...eyeConfig,
                  lashesEnabled: eyeConfig.lashesEnabled === false,
                })
              }
              className={`w-full min-h-[40px] px-3 py-2 rounded-lg text-xs font-medium border cursor-pointer ${
                eyeConfig.lashesEnabled !== false
                  ? 'bg-[#F6C453]/15 border-[#F6C453] text-white'
                  : 'bg-[#17171D] border-white/15 text-zinc-400'
              }`}
            >
              Bulu Mata: {eyeConfig.lashesEnabled !== false ? 'Aktif' : 'Nonaktif'}
            </button>

            <SliderRow
              id="brow-len"
              label="Panjang Alis"
              value={eyeConfig.browLength ?? 1}
              min={0.65}
              max={1.45}
              step={0.02}
              formatValue={(v) => `${Math.round(v * 100)}%`}
              onChange={(browLength) => onChangeEyeConfig({ ...eyeConfig, browLength })}
            />
            <SliderRow
              id="brow-offy"
              label="Posisi Vertikal Alis"
              value={eyeConfig.browOffsetY ?? 0}
              min={-24}
              max={24}
              step={1}
              formatValue={(v) => `${v >= 0 ? '+' : ''}${v}`}
              onChange={(browOffsetY) => onChangeEyeConfig({ ...eyeConfig, browOffsetY })}
            />
            <SliderRow
              id="brow-tilt"
              label="Rotasi / Kemiringan Alis"
              value={eyeConfig.browTiltDeg ?? 0}
              min={-20}
              max={20}
              step={1}
              formatValue={(v) => `${v >= 0 ? '+' : ''}${v}°`}
              onChange={(browTiltDeg) => onChangeEyeConfig({ ...eyeConfig, browTiltDeg })}
            />
            <label className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-white/15 bg-[#17171D] flex items-center justify-between text-xs text-zinc-200 cursor-pointer">
              <span>Warna Alis</span>
              <input
                type="color"
                value={eyeConfig.browColor ?? '#342429'}
                onChange={(e) => onChangeEyeConfig({ ...eyeConfig, browColor: e.target.value })}
                className="w-8 h-6 p-0 border-0 bg-transparent cursor-pointer"
              />
            </label>

            <label className="flex flex-col gap-1 pt-1">
              <span className="text-[11px] text-zinc-300">Bentuk Hidung</span>
              <select
                value={eyeConfig.noseStyle ?? 'default'}
                onChange={(e) =>
                  onChangeEyeConfig({ ...eyeConfig, noseStyle: e.target.value as NoseStyleMode })
                }
                className="w-full rounded-lg bg-[#17171D] border border-white/15 px-3 py-2 text-xs text-white"
              >
                <option value="default">Bawaan Lumi</option>
                <option value="subtle">Halus Minimalis</option>
                <option value="button">Kancing Mungil</option>
                <option value="straight">Lurus Tegas</option>
                <option value="broad">Lebar Dewasa</option>
              </select>
            </label>
            <SliderRow
              id="nose-size"
              label="Ukuran Hidung"
              value={eyeConfig.noseSize ?? 1}
              min={0.65}
              max={1.45}
              step={0.02}
              formatValue={(v) => `${Math.round(v * 100)}%`}
              onChange={(noseSize) => onChangeEyeConfig({ ...eyeConfig, noseSize })}
            />
            <SliderRow
              id="nose-offy"
              label="Posisi Vertikal Hidung"
              value={eyeConfig.noseOffsetY ?? 0}
              min={-22}
              max={22}
              step={1}
              formatValue={(v) => `${v >= 0 ? '+' : ''}${v}`}
              onChange={(noseOffsetY) => onChangeEyeConfig({ ...eyeConfig, noseOffsetY })}
            />

            <label className="flex flex-col gap-1 pt-1">
              <span className="text-[11px] text-zinc-300">Gaya Mulut &amp; Bibir</span>
              <select
                value={eyeConfig.mouthStyle ?? 'default'}
                onChange={(e) =>
                  onChangeEyeConfig({ ...eyeConfig, mouthStyle: e.target.value as MouthStyleMode })
                }
                className="w-full rounded-lg bg-[#17171D] border border-white/15 px-3 py-2 text-xs text-white"
              >
                <option value="default">Bawaan Lumi</option>
                <option value="soft">Lembut</option>
                <option value="thin">Garis Tipis (Netral/Pria)</option>
                <option value="full">Bibir Penuh</option>
                <option value="gentle_arc">Lengkungan Ramah</option>
              </select>
            </label>
            <SliderRow
              id="mouth-size"
              label="Ukuran Mulut"
              value={eyeConfig.mouthSize ?? 1}
              min={0.7}
              max={1.45}
              step={0.02}
              formatValue={(v) => `${Math.round(v * 100)}%`}
              onChange={(mouthSize) => onChangeEyeConfig({ ...eyeConfig, mouthSize })}
            />
            <SliderRow
              id="mouth-offy"
              label="Posisi Vertikal Mulut"
              value={eyeConfig.mouthOffsetY ?? 0}
              min={-22}
              max={22}
              step={1}
              formatValue={(v) => `${v >= 0 ? '+' : ''}${v}`}
              onChange={(mouthOffsetY) => onChangeEyeConfig({ ...eyeConfig, mouthOffsetY })}
            />
            <label className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-white/15 bg-[#17171D] flex items-center justify-between text-xs text-zinc-200 cursor-pointer">
              <span>Warna Bibir</span>
              <input
                type="color"
                value={eyeConfig.lipColor ?? '#c55b65'}
                onChange={(e) => onChangeEyeConfig({ ...eyeConfig, lipColor: e.target.value })}
                className="w-8 h-6 p-0 border-0 bg-transparent cursor-pointer"
              />
            </label>
            <label className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-white/15 bg-[#17171D] flex items-center justify-between text-xs text-zinc-200 cursor-pointer">
              <span>Warna Blush Pipi</span>
              <input
                type="color"
                value={eyeConfig.blushColor ?? '#ee7680'}
                onChange={(e) => onChangeEyeConfig({ ...eyeConfig, blushColor: e.target.value })}
                className="w-8 h-6 p-0 border-0 bg-transparent cursor-pointer"
              />
            </label>

            <button
              type="button"
              onClick={() => onChangeEyeConfig({ ...eyeConfig, freckles: !eyeConfig.freckles })}
              className={`w-full min-h-[40px] px-3 py-2 rounded-lg text-xs font-medium border cursor-pointer ${
                eyeConfig.freckles
                  ? 'bg-[#F6C453]/15 border-[#F6C453] text-white'
                  : 'bg-[#17171D] border-white/15 text-zinc-400'
              }`}
            >
              Bintik Wajah (Freckles): {eyeConfig.freckles ? 'Aktif' : 'Nonaktif'}
            </button>

            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-zinc-300">Tahi Lalat (Beauty Mole)</span>
              <select
                value={eyeConfig.beautyMole ?? 'none'}
                onChange={(e) =>
                  onChangeEyeConfig({
                    ...eyeConfig,
                    beautyMole: e.target.value as BeautyMolePlacement,
                  })
                }
                className="w-full rounded-lg bg-[#17171D] border border-white/15 px-3 py-2 text-xs text-white"
              >
                <option value="none">Tidak Ada</option>
                <option value="left_cheek">Pipi Kiri</option>
                <option value="right_cheek">Pipi Kanan</option>
                <option value="under_eye">Bawah Mata</option>
              </select>
            </label>

            <SliderRow
              id="face-wrinkles"
              label="Garis Kerutan Usia"
              value={eyeConfig.wrinkles ?? 0}
              min={0}
              max={1}
              step={0.05}
              formatValue={(v) => `${Math.round(v * 100)}%`}
              onChange={(wrinkles) => onChangeEyeConfig({ ...eyeConfig, wrinkles })}
            />

            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-zinc-300">Kumis &amp; Jenggot</span>
              <select
                value={eyeConfig.facialHair ?? 'none'}
                onChange={(e) =>
                  onChangeEyeConfig({
                    ...eyeConfig,
                    facialHair: e.target.value as FacialHairStyle,
                  })
                }
                className="w-full rounded-lg bg-[#17171D] border border-white/15 px-3 py-2 text-xs text-white"
              >
                <option value="none">Tidak Ada</option>
                <option value="stubble">Jambang Tipis (Stubble)</option>
                <option value="mustache">Kumis</option>
                <option value="goatee">Kumis &amp; Jenggot Dagu</option>
                <option value="full_beard">Jenggot Penuh</option>
              </select>
            </label>

            {eyeConfig.facialHair && eyeConfig.facialHair !== 'none' && (
              <label className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-white/15 bg-[#17171D] flex items-center justify-between text-xs text-zinc-200 cursor-pointer">
                <span>Warna Kumis / Jenggot</span>
                <input
                  type="color"
                  value={eyeConfig.facialHairColor ?? '#2a221f'}
                  onChange={(e) =>
                    onChangeEyeConfig({ ...eyeConfig, facialHairColor: e.target.value })
                  }
                  className="w-8 h-6 p-0 border-0 bg-transparent cursor-pointer"
                />
              </label>
            )}
          </AccordionSection>

          <AccordionSection
            title="Impor Wajah PNG Transparan"
            subtitle={`Target: ${activeCharacterName} (${activeCharacterId})`}
          >
            <p className="text-[11px] text-zinc-400 leading-relaxed">
              Unggah file PNG transparan khusus untuk <strong>{activeCharacterName}</strong>.
              Kulit dasar tetap opaque dan tidak memengaruhi Lumi maupun karakter lain.
            </p>
            <label className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold bg-[#F6C453] text-[#0D0D10] cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>Pilih File Wajah (.png)</span>
              <input
                type="file"
                accept=".png,image/png"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onUploadCustomFacePng(f);
                  e.target.value = '';
                }}
                className="sr-only"
              />
            </label>
            {facePngError && (
              <div className="px-3 py-2 rounded-lg bg-rose-950/60 border border-rose-500/40 text-xs text-rose-200 break-words">
                {facePngError}
              </div>
            )}
            {eyeConfig.customFacePng && (
              <div className="flex flex-col gap-2 pt-1 border-t border-white/10">
                <div className="text-[11px] text-emerald-300 font-mono truncate">
                  Aktif: {eyeConfig.customFacePng.fileName}
                </div>
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] text-zinc-300">Mode Integrasi PNG</span>
                  <select
                    value={eyeConfig.customFacePng.mode}
                    onChange={(e) =>
                      onChangeEyeConfig({
                        ...eyeConfig,
                        customFacePng: {
                          ...eyeConfig.customFacePng!,
                          mode: e.target.value === 'overlay_eyes_mouth' ? 'overlay_eyes_mouth' : 'static',
                        },
                      })
                    }
                    className="w-full rounded-lg bg-[#17171D] border border-white/15 px-3 py-2 text-xs text-white"
                  >
                    <option value="static">Statis (Tekstur Datar — tanpa lip-sync)</option>
                    <option value="overlay_eyes_mouth">
                      Layer Mata &amp; Mulut Animasi (Masking Pengganti)
                    </option>
                  </select>
                </label>
                <SliderRow
                  id="fpng-ox"
                  label="Offset Horizontal U"
                  value={eyeConfig.customFacePng.offsetX}
                  min={-0.45}
                  max={0.45}
                  step={0.01}
                  onChange={(offsetX) =>
                    onChangeEyeConfig({
                      ...eyeConfig,
                      customFacePng: { ...eyeConfig.customFacePng!, offsetX },
                    })
                  }
                />
                <SliderRow
                  id="fpng-oy"
                  label="Offset Vertikal V"
                  value={eyeConfig.customFacePng.offsetY}
                  min={-0.45}
                  max={0.45}
                  step={0.01}
                  onChange={(offsetY) =>
                    onChangeEyeConfig({
                      ...eyeConfig,
                      customFacePng: { ...eyeConfig.customFacePng!, offsetY },
                    })
                  }
                />
                <SliderRow
                  id="fpng-scale"
                  label="Skala PNG Wajah"
                  value={eyeConfig.customFacePng.scale}
                  min={0.4}
                  max={1.8}
                  step={0.02}
                  formatValue={(v) => `${Math.round(v * 100)}%`}
                  onChange={(scale) =>
                    onChangeEyeConfig({
                      ...eyeConfig,
                      customFacePng: { ...eyeConfig.customFacePng!, scale },
                    })
                  }
                />
                <SliderRow
                  id="fpng-rot"
                  label="Rotasi PNG Wajah"
                  value={eyeConfig.customFacePng.rotationDeg}
                  min={-45}
                  max={45}
                  step={1}
                  formatValue={(v) => `${v}°`}
                  onChange={(rotationDeg) =>
                    onChangeEyeConfig({
                      ...eyeConfig,
                      customFacePng: { ...eyeConfig.customFacePng!, rotationDeg },
                    })
                  }
                />
                <button
                  type="button"
                  onClick={() =>
                    onChangeEyeConfig({
                      ...eyeConfig,
                      customFacePng: {
                        ...eyeConfig.customFacePng!,
                        offsetX: 0,
                        offsetY: 0,
                        scale: 1,
                        rotationDeg: 0,
                      },
                    })
                  }
                  className="w-full min-h-[38px] rounded-lg bg-[#17171D] border border-white/15 text-xs text-zinc-200 cursor-pointer"
                >
                  Reset Fitting Wajah PNG
                </button>
                <button
                  type="button"
                  onClick={onClearCustomFacePng}
                  className="w-full min-h-[38px] rounded-lg bg-[#17171D] border border-rose-500/40 text-xs text-rose-300 cursor-pointer"
                >
                  Lepas Wajah PNG
                </button>
              </div>
            )}
          </AccordionSection>

          <AccordionSection title="Simpan Preset Mata & Karakter">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const trimmed = quickEyePresetName.trim();
                if (!trimmed) return;
                onSavePreset(trimmed);
                setQuickEyePresetName('');
                setQuickSavedNotice(true);
                window.setTimeout(() => setQuickSavedNotice(false), 1600);
              }}
              className="flex flex-col gap-2"
            >
              <input
                type="text"
                value={quickEyePresetName}
                onChange={(e) => setQuickEyePresetName(e.target.value)}
                placeholder="Nama preset baru..."
                maxLength={36}
                className="w-full min-h-[44px] px-3 py-2 text-xs bg-[#17171D] border border-white/15 rounded-lg text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#F6C453]"
              />
              <button
                type="submit"
                disabled={!quickEyePresetName.trim()}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold bg-[#F6C453] text-[#0D0D10] hover:bg-[#f8cf6e] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{quickSavedNotice ? 'Tersimpan' : 'Simpan Preset'}</span>
              </button>
            </form>
          </AccordionSection>
        </div>
      )}

      {/* ==================== TAB 1: HEAD, SKIN, OUTFIT, BODY ==================== */}
      {activeTab === 'head' && (
        <div className="flex flex-col gap-3">
          <AccordionSection title="Bentuk Kepala" subtitle="6 model kepala" defaultOpen={true}>
            <div className="flex flex-col gap-2">
              {HEAD_SHAPE_PRESETS.map((preset) => {
                const active = head.shape === preset.id;
                const thumb = headThumbs[preset.id];
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onSelectHeadPreset(preset.id)}
                    className={`w-full flex flex-col overflow-hidden rounded-xl border text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-[#F6C453] bg-[#F6C453]/10'
                        : 'border-white/10 bg-[#17171D] hover:border-white/25'
                    }`}
                  >
                    <div className="w-full h-36 bg-[#0D0D10] overflow-hidden flex items-center justify-center">
                      {thumb ? (
                        <img
                          src={thumb}
                          alt={preset.label}
                          className="h-full w-auto object-contain block"
                        />
                      ) : (
                        <span className="text-xs text-zinc-400">Memuat pratinjau 3D...</span>
                      )}
                    </div>
                    <div className="px-3 py-2 flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-white truncate">{preset.label}</span>
                      {active && <Check className="w-4 h-4 text-[#F6C453] shrink-0" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </AccordionSection>

          <AccordionSection title="Proporsi & Lengkungan Kepala" defaultOpen={true}>
            <SliderRow
              id="head-width"
              label="Lebar Kepala"
              value={head.width}
              min={0.68}
              max={0.96}
              step={0.01}
              onChange={(width) => onChangeHead({ ...head, width })}
            />
            <SliderRow
              id="head-height"
              label="Tinggi Kepala"
              value={head.height}
              min={0.60}
              max={0.84}
              step={0.01}
              onChange={(height) => onChangeHead({ ...head, height })}
            />
            <SliderRow
              id="head-depth"
              label="Kedalaman Kepala"
              value={head.depth}
              min={0.64}
              max={0.86}
              step={0.01}
              onChange={(depth) => onChangeHead({ ...head, depth })}
            />
            <SliderRow
              id="head-topcurve"
              label="Kelengkungan Bagian Atas"
              value={head.topCurve}
              min={0}
              max={1}
              step={0.02}
              formatValue={(v) => `${Math.round(v * 100)}%`}
              onChange={(topCurve) => onChangeHead({ ...head, topCurve })}
            />
            <SliderRow
              id="head-corner"
              label="Kebulatan Sudut Kepala"
              value={head.cornerRadius}
              min={0.03}
              max={0.18}
              step={0.005}
              formatValue={(v) => v.toFixed(3)}
              onChange={(cornerRadius) => onChangeHead({ ...head, cornerRadius })}
            />
          </AccordionSection>

          <AccordionSection
            title="Tinggi Badan, Warna Kulit & Proporsi Rig R15"
            subtitle={`${bodyConfig.heightCm} cm · Kulit ${bodyConfig.skinColor}`}
            defaultOpen={true}
          >
            <div className="flex flex-col gap-2">
              <span className="text-[11px] text-zinc-300">Warna Kulit Karakter</span>
              {SKIN_TONE_SWATCHES.map((sw) => {
                const active = bodyConfig.skinColor.toLowerCase() === sw.value.toLowerCase();
                return (
                  <button
                    key={sw.value}
                    type="button"
                    onClick={() => onChangeBodyConfig({ ...bodyConfig, skinColor: sw.value })}
                    className={`w-full min-h-[38px] px-3 py-1.5 rounded-lg border flex items-center justify-between text-xs cursor-pointer ${
                      active
                        ? 'border-[#F6C453] bg-[#F6C453]/10 text-white font-semibold'
                        : 'border-white/10 bg-[#17171D] text-zinc-200'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className="w-4 h-4 rounded border border-white/25 inline-block"
                        style={{ background: sw.value }}
                      />
                      <span>{sw.label}</span>
                    </span>
                    {active && <Check className="w-3.5 h-3.5 text-[#F6C453]" />}
                  </button>
                );
              })}
              <label className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-white/15 bg-[#17171D] flex items-center justify-between text-xs text-zinc-200 cursor-pointer">
                <span>Warna Kulit Kustom</span>
                <input
                  type="color"
                  value={bodyConfig.skinColor}
                  onChange={(e) => onChangeBodyConfig({ ...bodyConfig, skinColor: e.target.value })}
                  className="w-8 h-6 p-0 border-0 bg-transparent cursor-pointer"
                />
              </label>
            </div>

            <SliderRow
              id="body-height"
              label="Tinggi Badan"
              value={bodyConfig.heightCm}
              min={110}
              max={200}
              step={1}
              formatValue={(v) => `${Math.round(v)} cm`}
              onChange={(heightCm) => onChangeBodyConfig({ ...bodyConfig, heightCm })}
            />
            <SliderRow
              id="body-shoulder"
              label="Lebar Bahu"
              value={bodyConfig.shoulderWidth}
              min={0.78}
              max={1.32}
              step={0.01}
              formatValue={(v) => `${Math.round(v * 100)}%`}
              onChange={(shoulderWidth) => onChangeBodyConfig({ ...bodyConfig, shoulderWidth })}
            />
            <SliderRow
              id="body-torso"
              label="Skala Torso"
              value={bodyConfig.torsoScale}
              min={0.78}
              max={1.32}
              step={0.01}
              formatValue={(v) => `${Math.round(v * 100)}%`}
              onChange={(torsoScale) => onChangeBodyConfig({ ...bodyConfig, torsoScale })}
            />
            <SliderRow
              id="body-arm"
              label="Ketebalan Lengan & Kaki"
              value={bodyConfig.armThickness}
              min={0.75}
              max={1.32}
              step={0.01}
              formatValue={(v) => `${Math.round(v * 100)}%`}
              onChange={(armThickness) => onChangeBodyConfig({ ...bodyConfig, armThickness })}
            />
            <SliderRow
              id="body-leg"
              label="Panjang Kaki (Kontak Lantai Terjaga)"
              value={bodyConfig.legLength}
              min={0.8}
              max={1.24}
              step={0.01}
              formatValue={(v) => `${Math.round(v * 100)}%`}
              onChange={(legLength) => onChangeBodyConfig({ ...bodyConfig, legLength })}
            />
            <SliderRow
              id="body-sx"
              label="Proporsi Tubuh X (Lebar)"
              value={bodyConfig.bodyScale.x}
              min={0.75}
              max={1.35}
              step={0.01}
              onChange={(x) =>
                onChangeBodyConfig({ ...bodyConfig, bodyScale: { ...bodyConfig.bodyScale, x } })
              }
            />
            <SliderRow
              id="body-sy"
              label="Proporsi Tubuh Y (Tinggi Lokal)"
              value={bodyConfig.bodyScale.y}
              min={0.75}
              max={1.35}
              step={0.01}
              onChange={(y) =>
                onChangeBodyConfig({ ...bodyConfig, bodyScale: { ...bodyConfig.bodyScale, y } })
              }
            />
            <SliderRow
              id="body-sz"
              label="Proporsi Tubuh Z (Kedalaman)"
              value={bodyConfig.bodyScale.z}
              min={0.75}
              max={1.35}
              step={0.01}
              onChange={(z) =>
                onChangeBodyConfig({ ...bodyConfig, bodyScale: { ...bodyConfig.bodyScale, z } })
              }
            />
          </AccordionSection>

          <AccordionSection
            title="Clothing Library & Preset Pakaian"
            subtitle={`Target: ${activeCharacterName} (${activeCharacterId})`}
            defaultOpen={true}
          >
            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-zinc-400">Kategori Pakaian</span>
              <select
                value={outfitCatFilter}
                onChange={(e) => setOutfitCatFilter(e.target.value)}
                className="w-full rounded-lg bg-[#17171D] border border-white/15 px-3 py-2 text-xs text-white"
              >
                <option value="Semua">Semua Kategori</option>
                <option value="kasual">Kasual</option>
                <option value="sekolah">Sekolah / Seragam</option>
                <option value="formal">Formal</option>
                <option value="tidur">Pakaian Tidur</option>
                <option value="kostum_cerita">Kostum Cerita</option>
              </select>
            </label>

            <div className="flex flex-col gap-2">
              {[...BUILT_IN_OUTFIT_PRESETS, ...outfitLibrary]
                .filter((op) => outfitCatFilter === 'Semua' || op.category === outfitCatFilter)
                .map((op) => {
                  const active = outfitConfig.presetId === op.outfitId;
                  const thumb = outfitThumbs[`${op.outfitId}:${bodyConfig.skinColor}`] || op.thumbnail;
                  return (
                    <div
                      key={op.outfitId}
                      className={`rounded-xl border overflow-hidden ${
                        active ? 'border-[#F6C453] bg-[#F6C453]/10' : 'border-white/10 bg-[#17171D]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onApplyOutfitPreset(op)}
                        className="w-full text-left flex flex-col cursor-pointer"
                      >
                        <div className="w-full h-32 bg-[#0D0D10] flex items-center justify-center overflow-hidden">
                          {thumb ? (
                            <img src={thumb} alt={op.name} className="h-full w-auto object-contain block" />
                          ) : (
                            <span className="text-xs text-zinc-400">Memuat pratinjau 3D...</span>
                          )}
                        </div>
                        <div className="px-3 py-2 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-white truncate">{op.name}</div>
                            <div className="text-[10px] font-mono text-zinc-400">
                              {op.category} · {op.compatibleRig}
                            </div>
                          </div>
                          {active && <Check className="w-4 h-4 text-[#F6C453] shrink-0" />}
                        </div>
                      </button>
                      {!op.isBuiltIn && (
                        <div className="px-3 pb-2">
                          <button
                            type="button"
                            onClick={() => onDeleteOutfitPreset(op.outfitId)}
                            className="w-full min-h-[34px] rounded-lg border border-white/10 text-[11px] text-rose-300 hover:border-rose-400/50 cursor-pointer"
                          >
                            Hapus Preset Outfit
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newOutfitName.trim()) return;
                onSaveOutfitPreset(newOutfitName.trim(), newOutfitCat);
                setNewOutfitName('');
                setOutfitSavedNotice(true);
                window.setTimeout(() => setOutfitSavedNotice(false), 1600);
              }}
              className="pt-2 border-t border-white/10 flex flex-col gap-2"
            >
              <span className="text-[11px] font-semibold text-[#F6C453]">
                Simpan Pakaian Aktif sebagai Preset Baru
              </span>
              <input
                type="text"
                value={newOutfitName}
                onChange={(e) => setNewOutfitName(e.target.value)}
                placeholder="Nama preset pakaian baru..."
                maxLength={36}
                className="w-full min-h-[40px] px-3 py-1.5 text-xs bg-[#17171D] border border-white/15 rounded-lg text-white placeholder:text-zinc-500"
              />
              <select
                value={newOutfitCat}
                onChange={(e) => setNewOutfitCat(e.target.value as OutfitCategory)}
                className="w-full rounded-lg bg-[#17171D] border border-white/15 px-3 py-2 text-xs text-white"
              >
                <option value="kasual">Kasual</option>
                <option value="sekolah">Sekolah</option>
                <option value="formal">Formal</option>
                <option value="tidur">Tidur</option>
                <option value="kostum_cerita">Kostum Cerita</option>
              </select>
              <button
                type="submit"
                disabled={!newOutfitName.trim()}
                className="w-full min-h-[40px] rounded-lg bg-[#F6C453] text-[#0D0D10] text-xs font-bold disabled:opacity-40 cursor-pointer"
              >
                {outfitSavedNotice ? 'Preset Outfit Tersimpan!' : '+ Simpan Preset Outfit'}
              </button>
            </form>

            {confirmResetOutfitOpen ? (
              <div className="rounded-lg border border-rose-500/40 bg-rose-950/30 p-2.5 flex flex-col gap-1.5">
                <p className="text-[11px] text-rose-100">
                  Reset HANYA pakaian {activeCharacterName}? Wajah, rambut, tubuh, dan karakter lain
                  tetap utuh.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onResetCharacterOutfitOnly();
                    setConfirmResetOutfitOpen(false);
                  }}
                  className="w-full min-h-[38px] rounded-lg bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                >
                  Ya, Reset Pakaian Karakter Ini
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmResetOutfitOpen(false)}
                  className="w-full min-h-[36px] rounded-lg bg-[#0D0D10] border border-white/15 text-zinc-300 text-xs cursor-pointer"
                >
                  Batal
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmResetOutfitOpen(true)}
                className="w-full min-h-[40px] rounded-lg bg-[#17171D] border border-white/15 text-xs text-zinc-200 hover:border-white/30 cursor-pointer"
              >
                Reset Pakaian Saja (Karakter Aktif)
              </button>
            )}
          </AccordionSection>

          <AccordionSection
            title="Editor Model, Motif, PNG & 3D Outfit (.glb)"
            subtitle={`Kombinasi komponen 3D R15 untuk ${activeCharacterName}`}
          >
            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-zinc-300">Setelan Penuh (Full Set)</span>
              <select
                value={outfitConfig.fullSetStyle}
                onChange={(e) =>
                  onChangeOutfitConfig({
                    ...outfitConfig,
                    fullSetStyle: e.target.value as FullSetStyle,
                  })
                }
                className="w-full rounded-lg bg-[#17171D] border border-white/15 px-3 py-2 text-xs text-white"
              >
                <option value="none">Kombinasi Manual (Atasan + Bawahan)</option>
                {isActiveCharacterLocked && (
                  <option value="lumi_pastel_default">Lumi Pastel Asli (Default Lumi)</option>
                )}
                <option value="dress_casual">Gaun Santai</option>
                <option value="uniform_school">Seragam Sekolah</option>
                <option value="pajamas">Piyama Tidur</option>
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-zinc-300">Atasan (Top)</span>
              <select
                value={outfitConfig.topStyle}
                onChange={(e) =>
                  onChangeOutfitConfig({
                    ...outfitConfig,
                    fullSetStyle: 'none',
                    topStyle: e.target.value as TopStyle,
                  })
                }
                className="w-full rounded-lg bg-[#17171D] border border-white/15 px-3 py-2 text-xs text-white"
              >
                <option value="tshirt">Kaus (Lengan Pendek)</option>
                <option value="shirt">Kemeja Berkerah</option>
                <option value="hoodie">Hoodie</option>
                <option value="jacket">Jaket Resleting</option>
                <option value="blouse">Blus</option>
                <option value="none">Tanpa Atasan</option>
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-zinc-300">Bawahan (Bottom)</span>
              <select
                value={outfitConfig.bottomStyle}
                onChange={(e) =>
                  onChangeOutfitConfig({
                    ...outfitConfig,
                    fullSetStyle: 'none',
                    bottomStyle: e.target.value as BottomStyle,
                  })
                }
                className="w-full rounded-lg bg-[#17171D] border border-white/15 px-3 py-2 text-xs text-white"
              >
                <option value="pants_long">Celana Panjang</option>
                <option value="shorts">Celana Pendek</option>
                <option value="skirt_pleated">Rok Lipit</option>
                <option value="skirt_straight">Rok Lurus</option>
                <option value="none">Tanpa Bawahan</option>
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-zinc-300">Luaran (Outerwear)</span>
              <select
                value={outfitConfig.outerwearStyle}
                onChange={(e) =>
                  onChangeOutfitConfig({
                    ...outfitConfig,
                    outerwearStyle: e.target.value as OuterwearStyle,
                  })
                }
                className="w-full rounded-lg bg-[#17171D] border border-white/15 px-3 py-2 text-xs text-white"
              >
                <option value="none">Tanpa Luaran</option>
                <option value="hoodie_open">Hoodie Terbuka</option>
                <option value="jacket_zip">Jaket / Blazer Terbuka</option>
                <option value="cardigan">Kardigan</option>
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-zinc-300">Alas Kaki (Sepatu)</span>
              <select
                value={outfitConfig.shoeStyle}
                onChange={(e) =>
                  onChangeOutfitConfig({
                    ...outfitConfig,
                    shoeStyle: e.target.value as ShoeStyle,
                  })
                }
                className="w-full rounded-lg bg-[#17171D] border border-white/15 px-3 py-2 text-xs text-white"
              >
                <option value="sneakers">Sneakers</option>
                <option value="boots">Sepatu Boots</option>
                <option value="loafers">Loafers</option>
                <option value="sandals">Sandal</option>
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-zinc-300">Motif Kain</span>
              <select
                value={outfitConfig.pattern}
                onChange={(e) =>
                  onChangeOutfitConfig({
                    ...outfitConfig,
                    pattern: e.target.value as OutfitPattern,
                  })
                }
                className="w-full rounded-lg bg-[#17171D] border border-white/15 px-3 py-2 text-xs text-white"
              >
                <option value="solid">Polos (Solid)</option>
                <option value="stripe">Garis-garis (Stripe)</option>
                <option value="plaid">Kotak-kotak (Plaid)</option>
                <option value="polka">Polka Dot</option>
                <option value="gradient">Gradasi</option>
              </select>
            </label>

            {(
              [
                { key: 'topColor', label: 'Warna Atasan' },
                { key: 'bottomColor', label: 'Warna Bawahan' },
                { key: 'outerwearColor', label: 'Warna Outerwear' },
                { key: 'shoeColor', label: 'Warna Sepatu' },
                { key: 'accentColor', label: 'Warna Aksen / Motif' },
              ] as const
            ).map((c) => (
              <label
                key={c.key}
                className="w-full min-h-[38px] px-3 py-1.5 rounded-lg border border-white/15 bg-[#17171D] flex items-center justify-between text-xs text-zinc-200 cursor-pointer"
              >
                <span>{c.label}</span>
                <input
                  type="color"
                  value={outfitConfig[c.key]}
                  onChange={(e) =>
                    onChangeOutfitConfig({
                      ...outfitConfig,
                      fullSetStyle:
                        outfitConfig.fullSetStyle === 'lumi_pastel_default'
                          ? 'none'
                          : outfitConfig.fullSetStyle,
                      [c.key]: e.target.value,
                    })
                  }
                  className="w-8 h-6 p-0 border-0 bg-transparent cursor-pointer"
                />
              </label>
            ))}

            <SliderRow
              id="outfit-rough"
              label="Kekasaran Bahan (Roughness)"
              value={outfitConfig.roughness}
              min={0.2}
              max={1}
              step={0.02}
              onChange={(roughness) => onChangeOutfitConfig({ ...outfitConfig, roughness })}
            />

            <div className="pt-2 border-t border-white/10 flex flex-col gap-2">
              <span className="text-[11px] font-semibold text-[#F6C453]">
                Tekstur Pakaian PNG (Target: {activeCharacterName})
              </span>
              <label className="w-full min-h-[40px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold bg-[#17171D] border border-white/15 text-white hover:border-[#F6C453]/60 cursor-pointer">
                <Upload className="w-3.5 h-3.5 text-[#F6C453]" />
                <span>Unggah PNG Tekstur Pakaian</span>
                <input
                  type="file"
                  accept=".png,image/png"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onUploadCustomOutfitPng(f);
                    e.target.value = '';
                  }}
                  className="sr-only"
                />
              </label>
              {outfitConfig.customTexture && (
                <div className="flex flex-col gap-2">
                  <div className="text-[11px] text-emerald-300 font-mono truncate">
                    Tekstur PNG: {outfitConfig.customTexture.fileName}
                  </div>
                  <select
                    value={outfitConfig.customTexture.target}
                    onChange={(e) =>
                      onChangeOutfitConfig({
                        ...outfitConfig,
                        customTexture: {
                          ...outfitConfig.customTexture!,
                          target: e.target.value as 'top' | 'bottom' | 'full',
                        },
                      })
                    }
                    className="w-full rounded-lg bg-[#17171D] border border-white/15 px-3 py-2 text-xs text-white"
                  >
                    <option value="top">Tempel pada Atasan</option>
                    <option value="bottom">Tempel pada Bawahan</option>
                    <option value="full">Tempel pada Atasan &amp; Bawahan</option>
                  </select>
                  <SliderRow
                    id="otex-ox"
                    label="Offset U"
                    value={outfitConfig.customTexture.offsetX}
                    min={-0.5}
                    max={0.5}
                    step={0.01}
                    onChange={(offsetX) =>
                      onChangeOutfitConfig({
                        ...outfitConfig,
                        customTexture: { ...outfitConfig.customTexture!, offsetX },
                      })
                    }
                  />
                  <SliderRow
                    id="otex-oy"
                    label="Offset V"
                    value={outfitConfig.customTexture.offsetY}
                    min={-0.5}
                    max={0.5}
                    step={0.01}
                    onChange={(offsetY) =>
                      onChangeOutfitConfig({
                        ...outfitConfig,
                        customTexture: { ...outfitConfig.customTexture!, offsetY },
                      })
                    }
                  />
                  <SliderRow
                    id="otex-sc"
                    label="Skala Motif PNG"
                    value={outfitConfig.customTexture.scale}
                    min={0.3}
                    max={2.5}
                    step={0.02}
                    onChange={(scale) =>
                      onChangeOutfitConfig({
                        ...outfitConfig,
                        customTexture: { ...outfitConfig.customTexture!, scale },
                      })
                    }
                  />
                  <SliderRow
                    id="otex-rot"
                    label="Rotasi Motif PNG"
                    value={outfitConfig.customTexture.rotationDeg}
                    min={-180}
                    max={180}
                    step={1}
                    formatValue={(v) => `${v}°`}
                    onChange={(rotationDeg) =>
                      onChangeOutfitConfig({
                        ...outfitConfig,
                        customTexture: { ...outfitConfig.customTexture!, rotationDeg },
                      })
                    }
                  />
                  <button
                    type="button"
                    onClick={() => onChangeOutfitConfig({ ...outfitConfig, customTexture: null })}
                    className="w-full min-h-[36px] rounded-lg border border-rose-500/40 text-xs text-rose-300 cursor-pointer"
                  >
                    Lepas Tekstur PNG Pakaian
                  </button>
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-white/10 flex flex-col gap-2">
              <span className="text-[11px] font-semibold text-[#F6C453]">
                Model 3D Pakaian (.glb / .gltf) — Target: {activeCharacterName}
              </span>
              <label className="w-full min-h-[40px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold bg-[#17171D] border border-white/15 text-white hover:border-[#F6C453]/60 cursor-pointer">
                <Upload className="w-3.5 h-3.5 text-[#F6C453]" />
                <span>Unggah Model Pakaian (.glb / .gltf)</span>
                <input
                  type="file"
                  accept=".glb,.gltf"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onUploadCustomOutfitGlb(f);
                    e.target.value = '';
                  }}
                  className="sr-only"
                />
              </label>
              {outfitAssetError && (
                <div className="px-3 py-2 rounded-lg bg-rose-950/60 border border-rose-500/40 text-xs text-rose-200 break-words">
                  {outfitAssetError}
                </div>
              )}
              {outfitConfig.customGlb && (
                <div className="flex flex-col gap-2">
                  <div className="text-[11px] text-emerald-300 font-mono truncate">
                    GLB Pakaian: {outfitConfig.customGlb.fileName}
                  </div>
                  <select
                    value={outfitConfig.customGlb.attachBone}
                    onChange={(e) =>
                      onChangeOutfitConfig({
                        ...outfitConfig,
                        customGlb: {
                          ...outfitConfig.customGlb!,
                          attachBone: e.target.value as 'torso' | 'hips' | 'head',
                        },
                      })
                    }
                    className="w-full rounded-lg bg-[#17171D] border border-white/15 px-3 py-2 text-xs text-white"
                  >
                    <option value="torso">Pasang di Tulang Torso</option>
                    <option value="hips">Pasang di Tulang Hips (Pinggul)</option>
                  </select>
                  <SliderRow
                    id="oglb-px"
                    label="Posisi X"
                    value={outfitConfig.customGlb.posX}
                    min={-0.8}
                    max={0.8}
                    step={0.01}
                    onChange={(posX) =>
                      onChangeOutfitConfig({
                        ...outfitConfig,
                        customGlb: { ...outfitConfig.customGlb!, posX },
                      })
                    }
                  />
                  <SliderRow
                    id="oglb-py"
                    label="Posisi Y"
                    value={outfitConfig.customGlb.posY}
                    min={-0.8}
                    max={0.8}
                    step={0.01}
                    onChange={(posY) =>
                      onChangeOutfitConfig({
                        ...outfitConfig,
                        customGlb: { ...outfitConfig.customGlb!, posY },
                      })
                    }
                  />
                  <SliderRow
                    id="oglb-pz"
                    label="Posisi Z"
                    value={outfitConfig.customGlb.posZ}
                    min={-0.8}
                    max={0.8}
                    step={0.01}
                    onChange={(posZ) =>
                      onChangeOutfitConfig({
                        ...outfitConfig,
                        customGlb: { ...outfitConfig.customGlb!, posZ },
                      })
                    }
                  />
                  <SliderRow
                    id="oglb-ry"
                    label="Rotasi Y"
                    value={outfitConfig.customGlb.rotYDeg}
                    min={-180}
                    max={180}
                    step={1}
                    formatValue={(v) => `${v}°`}
                    onChange={(rotYDeg) =>
                      onChangeOutfitConfig({
                        ...outfitConfig,
                        customGlb: { ...outfitConfig.customGlb!, rotYDeg },
                      })
                    }
                  />
                  <SliderRow
                    id="oglb-sc"
                    label="Skala Model 3D Pakaian"
                    value={outfitConfig.customGlb.scale}
                    min={0.2}
                    max={3}
                    step={0.02}
                    formatValue={(v) => `${v.toFixed(2)}x`}
                    onChange={(scale) =>
                      onChangeOutfitConfig({
                        ...outfitConfig,
                        customGlb: { ...outfitConfig.customGlb!, scale },
                      })
                    }
                  />
                  <button
                    type="button"
                    onClick={() => onChangeOutfitConfig({ ...outfitConfig, customGlb: null })}
                    className="w-full min-h-[36px] rounded-lg border border-rose-500/40 text-xs text-rose-300 cursor-pointer"
                  >
                    Lepas Model 3D Pakaian
                  </button>
                </div>
              )}
            </div>

            <div className="text-[11px] text-zinc-500 font-mono pt-1">
              Ringkasan rig: {skinColor} · {outfitStyle} · {bodyScale.x.toFixed(2)}/
              {bodyScale.y.toFixed(2)}/{bodyScale.z.toFixed(2)}
            </div>
          </AccordionSection>
        </div>
      )}

      {/* ==================== TAB 2: GLB HAIR GALLERY & IMPORTER (ORIGINAL PRESERVED) ==================== */}
      {activeTab === 'hair' && (
        <div className="flex flex-col gap-3">
          <div className="rounded-xl border border-[#F6C453]/35 bg-[#F6C453]/10 px-3 py-2 text-[11px] text-amber-100">
            Target Pemasangan Rambut: <strong>{activeCharacterName}</strong> (
            <span className="font-mono">{activeCharacterId}</span>) · Terpasang di Head Bone rig
            tujuan.
          </div>
          <AccordionSection
            title="Koleksi Rambut GLB"
            subtitle={`${importedHairs.length} aset rambut tersedia`}
            defaultOpen={true}
          >
            <label className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold bg-[#F6C453] text-[#0D0D10] hover:bg-[#f8cf6e] transition-colors cursor-pointer">
              <Plus className="w-4 h-4" />
              <span>{externalLoading ? 'Memuat GLB...' : 'Tambah Rambut (.glb / .gltf)'}</span>
              <input
                type="file"
                accept=".glb,.gltf"
                disabled={externalLoading}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onUploadExternalFile(file);
                  e.target.value = '';
                }}
                className="sr-only"
              />
            </label>

            {externalConfig.enabled && externalConfig.activeId && (
              <button
                type="button"
                onClick={onUnequipExternalHair}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium bg-[#17171D] border border-white/15 text-zinc-200 hover:border-white/30 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
                <span>Lepas Rambut Sementara</span>
              </button>
            )}

            {externalError && (
              <div className="px-3 py-2 rounded-lg bg-rose-950/60 border border-rose-500/40 text-xs text-rose-200 break-words">
                {externalError}
              </div>
            )}

            {importedHairs.length === 0 ? (
              <div className="p-4 rounded-xl border border-dashed border-white/15 bg-[#17171D] text-center flex flex-col gap-1">
                <p className="text-xs font-semibold text-white">Belum ada rambut GLB dimuat</p>
                <p className="text-[11px] text-zinc-400">
                  Klik Tambah Rambut untuk mengimpor file .glb atau .gltf.
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                {importedHairs.map((item) => {
                  const isActive = externalConfig.enabled && externalConfig.activeId === item.id;
                  const isEditing = editingImportedId === item.id;
                  const isRenaming = renamingId === item.id;
                  const isConfirmingDelete = confirmDeleteId === item.id;

                  return (
                    <div
                      key={item.id}
                      className={`w-full flex flex-col overflow-hidden rounded-xl border ${
                        isActive
                          ? 'border-[#F6C453] bg-[#F6C453]/10'
                          : 'border-white/10 bg-[#17171D]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectImportedHair(item.id)}
                        className="w-full h-44 bg-[#0D0D10] overflow-hidden flex items-center justify-center cursor-pointer"
                      >
                        {item.thumbnail ? (
                          <img
                            src={item.thumbnail}
                            alt={item.name}
                            className="h-full w-auto object-contain block"
                          />
                        ) : (
                          <span className="text-xs text-zinc-400">Pratinjau 3D</span>
                        )}
                      </button>

                      <div className="p-3 flex flex-col gap-2">
                        {isRenaming ? (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              const trimmed = renameDraft.trim();
                              if (trimmed) onRenameImportedHair(item.id, trimmed);
                              setRenamingId(null);
                            }}
                            className="flex flex-col gap-2"
                          >
                            <input
                              type="text"
                              value={renameDraft}
                              onChange={(e) => setRenameDraft(e.target.value)}
                              maxLength={36}
                              autoFocus
                              className="w-full min-h-[40px] px-3 py-1.5 text-xs bg-[#0D0D10] border border-white/20 rounded-lg text-white focus:outline-none focus:border-[#F6C453]"
                            />
                            <button
                              type="submit"
                              className="w-full min-h-[40px] rounded-lg bg-[#F6C453] text-[#0D0D10] text-xs font-semibold cursor-pointer"
                            >
                              Simpan Nama
                            </button>
                            <button
                              type="button"
                              onClick={() => setRenamingId(null)}
                              className="w-full min-h-[40px] rounded-lg bg-[#0D0D10] border border-white/15 text-zinc-300 text-xs cursor-pointer"
                            >
                              Batal
                            </button>
                          </form>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onSelectImportedHair(item.id)}
                            className="w-full text-left flex items-center justify-between gap-2 cursor-pointer"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-white truncate">
                                {item.name}
                              </div>
                              <div className="text-[11px] font-mono text-zinc-400 truncate">
                                {item.fileName}
                              </div>
                              {item.isBundled && (
                                <div className="text-[10px] font-semibold text-[#F6C453]/90">
                                  Aset Permanen Lumi
                                </div>
                              )}
                            </div>
                            {isActive && (
                              <span className="text-[11px] font-semibold text-[#F6C453] shrink-0">
                                Aktif
                              </span>
                            )}
                          </button>
                        )}

                        {isConfirmingDelete && !item.isBundled ? (
                          <div className="flex flex-col gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteImportedHair(item.id);
                                setConfirmDeleteId(null);
                              }}
                              className="w-full min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 text-white hover:bg-rose-700 cursor-pointer"
                            >
                              Ya, Hapus Rambut Ini
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="w-full min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium bg-[#0D0D10] border border-white/15 text-zinc-300 cursor-pointer"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <div className="flex flex-col gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                isEditing
                                  ? onCloseEditImportedHair()
                                  : onStartEditImportedHair(item.id)
                              }
                              className={`w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                                isEditing
                                  ? 'bg-[#F6C453] text-[#0D0D10] border-[#F6C453]'
                                  : 'bg-[#0D0D10] text-white border-white/15 hover:border-[#F6C453]/60'
                              }`}
                            >
                              <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                              <span>{isEditing ? 'Tutup Edit Transformasi' : 'Edit Posisi / Rotasi / Skala'}</span>
                            </button>
                            {!item.isBundled ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRenamingId(item.id);
                                    setRenameDraft(item.name);
                                    setConfirmDeleteId(null);
                                  }}
                                  className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-white/15 bg-[#0D0D10] text-zinc-200 hover:border-white/30 cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5 shrink-0" />
                                  <span>Ganti Nama</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setConfirmDeleteId(item.id);
                                    setRenamingId(null);
                                  }}
                                  className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-white/15 bg-[#0D0D10] text-rose-300 hover:border-rose-400/50 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5 shrink-0" />
                                  <span>Hapus</span>
                                </button>
                              </>
                            ) : (
                              <div className="px-3 py-1.5 rounded-lg bg-[#0D0D10] border border-white/10 text-[11px] text-zinc-400 text-center">
                                Aset permanen Lumi dilindungi. Edit &amp; simpan akan membuat salinan kustom terpisah.
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </AccordionSection>

          {/* Live GLB Transform & Material Accordions (Strictly 1-column vertical) */}
          {editingItem && (
            <>
              <AccordionSection
                title={`Transformasi Aktif: ${editingItem.name}`}
                subtitle={editingItem.fileName}
                defaultOpen={true}
              >
                <button
                  type="button"
                  onClick={onAutoFitExternalHair}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold bg-[#17171D] border border-white/15 text-white hover:border-[#F6C453]/60 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-[#F6C453]" />
                  <span>Auto Fit (Sesuaikan Kepala)</span>
                </button>
                <button
                  type="button"
                  onClick={onCloseEditImportedHair}
                  className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-[#17171D] border border-white/15 text-zinc-300 hover:border-white/30 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Tutup Panel Edit</span>
                </button>
              </AccordionSection>

              <AccordionSection title="Posisi X / Y / Z" defaultOpen={true}>
                <SliderRow
                  id="ext-px"
                  label="Posisi X"
                  value={externalConfig.posX}
                  min={-0.6}
                  max={0.6}
                  step={0.005}
                  formatValue={(v) => (v >= 0 ? `+${v.toFixed(3)}` : v.toFixed(3))}
                  onChange={(posX) => onChangeExternalConfig({ ...externalConfig, posX })}
                />
                <SliderRow
                  id="ext-py"
                  label="Posisi Y"
                  value={externalConfig.posY}
                  min={-0.6}
                  max={0.6}
                  step={0.005}
                  formatValue={(v) => (v >= 0 ? `+${v.toFixed(3)}` : v.toFixed(3))}
                  onChange={(posY) => onChangeExternalConfig({ ...externalConfig, posY })}
                />
                <SliderRow
                  id="ext-pz"
                  label="Posisi Z"
                  value={externalConfig.posZ}
                  min={-0.6}
                  max={0.6}
                  step={0.005}
                  formatValue={(v) => (v >= 0 ? `+${v.toFixed(3)}` : v.toFixed(3))}
                  onChange={(posZ) => onChangeExternalConfig({ ...externalConfig, posZ })}
                />
              </AccordionSection>

              <AccordionSection title="Rotasi X / Y / Z">
                <SliderRow
                  id="ext-rx"
                  label="Rotasi X"
                  value={externalConfig.rotXDeg}
                  min={-180}
                  max={180}
                  step={1}
                  formatValue={(v) => `${Math.round(v)}°`}
                  onChange={(rotXDeg) => onChangeExternalConfig({ ...externalConfig, rotXDeg })}
                />
                <SliderRow
                  id="ext-ry"
                  label="Rotasi Y"
                  value={externalConfig.rotYDeg}
                  min={-180}
                  max={180}
                  step={1}
                  formatValue={(v) => `${Math.round(v)}°`}
                  onChange={(rotYDeg) => onChangeExternalConfig({ ...externalConfig, rotYDeg })}
                />
                <SliderRow
                  id="ext-rz"
                  label="Rotasi Z"
                  value={externalConfig.rotZDeg}
                  min={-180}
                  max={180}
                  step={1}
                  formatValue={(v) => `${Math.round(v)}°`}
                  onChange={(rotZDeg) => onChangeExternalConfig({ ...externalConfig, rotZDeg })}
                />
              </AccordionSection>

              <AccordionSection title="Skala X / Y / Z & Keseluruhan">
                <SliderRow
                  id="ext-scale"
                  label="Skala Keseluruhan"
                  value={externalConfig.scale}
                  min={0.2}
                  max={3.0}
                  step={0.01}
                  formatValue={(v) => `${v.toFixed(2)}x`}
                  onChange={(scale) => onChangeExternalConfig({ ...externalConfig, scale })}
                />
                <button
                  type="button"
                  onClick={() =>
                    onChangeExternalConfig({
                      ...externalConfig,
                      lockAspectRatio: !externalConfig.lockAspectRatio,
                    })
                  }
                  className={`w-full min-h-[40px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                    externalConfig.lockAspectRatio
                      ? 'bg-[#F6C453] text-[#0D0D10] border-[#F6C453] font-semibold'
                      : 'bg-[#17171D] text-zinc-200 border-white/15'
                  }`}
                >
                  {externalConfig.lockAspectRatio ? (
                    <Lock className="w-3.5 h-3.5" />
                  ) : (
                    <Unlock className="w-3.5 h-3.5" />
                  )}
                  <span>Lock Aspect Ratio: {externalConfig.lockAspectRatio ? 'Aktif' : 'Nonaktif'}</span>
                </button>
                <SliderRow
                  id="ext-sx"
                  label="Skala X (Lebar)"
                  value={externalConfig.scaleX}
                  min={0.25}
                  max={2.5}
                  step={0.01}
                  formatValue={(v) => `${v.toFixed(2)}x`}
                  onChange={(val) => handleAxisScaleChange('scaleX', val)}
                />
                <SliderRow
                  id="ext-sy"
                  label="Skala Y (Tinggi)"
                  value={externalConfig.scaleY}
                  min={0.25}
                  max={2.5}
                  step={0.01}
                  formatValue={(v) => `${v.toFixed(2)}x`}
                  onChange={(val) => handleAxisScaleChange('scaleY', val)}
                />
                <SliderRow
                  id="ext-sz"
                  label="Skala Z (Kedalaman)"
                  value={externalConfig.scaleZ}
                  min={0.25}
                  max={2.5}
                  step={0.01}
                  formatValue={(v) => `${v.toFixed(2)}x`}
                  onChange={(val) => handleAxisScaleChange('scaleZ', val)}
                />
              </AccordionSection>

              <AccordionSection title="Material & Warna Rambut GLB">
                {(
                  [
                    { id: 'original', label: 'Material: Original (Bawaan GLB)' },
                    { id: 'tint', label: 'Material: Tint Warna' },
                    { id: 'override', label: 'Material: Warna Solid' },
                  ] as Array<{ id: ExternalMaterialMode; label: string }>
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() =>
                      onChangeExternalConfig({ ...externalConfig, materialMode: m.id })
                    }
                    className={`w-full min-h-[42px] px-3 py-2 rounded-lg text-xs font-medium border text-left flex items-center justify-between cursor-pointer ${
                      externalConfig.materialMode === m.id
                        ? 'bg-[#F6C453] text-[#0D0D10] border-[#F6C453] font-semibold'
                        : 'bg-[#17171D] text-zinc-200 border-white/15'
                    }`}
                  >
                    <span>{m.label}</span>
                    {externalConfig.materialMode === m.id && <Check className="w-4 h-4" />}
                  </button>
                ))}
                {externalConfig.materialMode !== 'original' && (
                  <>
                    <label className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-white/15 bg-[#17171D] flex items-center justify-between text-xs text-zinc-200 cursor-pointer">
                      <span>Warna Material</span>
                      <input
                        type="color"
                        value={externalConfig.color}
                        onChange={(e) =>
                          onChangeExternalConfig({ ...externalConfig, color: e.target.value })
                        }
                        className="w-8 h-6 p-0 border-0 bg-transparent cursor-pointer"
                      />
                    </label>
                    <SliderRow
                      id="ext-rough"
                      label="Roughness"
                      value={externalConfig.roughness}
                      min={0.1}
                      max={1.0}
                      step={0.02}
                      onChange={(roughness) =>
                        onChangeExternalConfig({ ...externalConfig, roughness })
                      }
                    />
                    <SliderRow
                      id="ext-metal"
                      label="Metalness"
                      value={externalConfig.metalness}
                      min={0}
                      max={1.0}
                      step={0.02}
                      onChange={(metalness) =>
                        onChangeExternalConfig({ ...externalConfig, metalness })
                      }
                    />
                  </>
                )}
              </AccordionSection>

              <AccordionSection title="Simpan & Reset Transformasi Rambut" defaultOpen={true}>
                <button
                  type="button"
                  onClick={onResetExternalTransform}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium bg-[#17171D] border border-white/15 text-zinc-200 hover:border-white/30 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Reset Transform</span>
                </button>
                <button
                  type="button"
                  onClick={onSaveExternalSettings}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold bg-[#F6C453] text-[#0D0D10] hover:bg-[#f8cf6e] cursor-pointer"
                >
                  {importedSavedNotice ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Tersimpan</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      <span>Simpan Pengaturan Rambut</span>
                    </>
                  )}
                </button>
              </AccordionSection>
            </>
          )}
        </div>
      )}

      {/* ==================== TAB 3: HEAD ACCESSORIES ==================== */}
      {activeTab === 'accessories' && (
        <div className="flex flex-col gap-3">
          <AccordionSection
            title="Aksesori Kepala (Terpisah)"
            subtitle="Klik untuk aktif atau nonaktif"
            defaultOpen={true}
          >
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => onChangeAccessories({ ...EMPTY_ACCESSORY_CONFIG })}
                className={`w-full flex flex-col overflow-hidden rounded-xl border text-left transition-colors cursor-pointer ${
                  noAccessories
                    ? 'border-[#F6C453] bg-[#F6C453]/10'
                    : 'border-white/10 bg-[#17171D] hover:border-white/25'
                }`}
              >
                <div className="w-full h-36 bg-[#0D0D10] overflow-hidden flex items-center justify-center">
                  {accThumbs[`${head.shape}:none`] ? (
                    <img
                      src={accThumbs[`${head.shape}:none`]}
                      alt="Tanpa Aksesori"
                      className="h-full w-auto object-contain block"
                    />
                  ) : (
                    <span className="text-xs text-zinc-400">Memuat pratinjau 3D...</span>
                  )}
                </div>
                <div className="px-3 py-2 flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-white">Tanpa Aksesori</span>
                  {noAccessories && <Check className="w-4 h-4 text-[#F6C453]" />}
                </div>
              </button>

              {ACCESSORY_OPTIONS.map((item) => {
                const active = accessories[item.key];
                const thumb = accThumbs[`${head.shape}:${item.key}`];
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => toggleAccessory(item.key)}
                    className={`w-full flex flex-col overflow-hidden rounded-xl border text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-[#F6C453] bg-[#F6C453]/10'
                        : 'border-white/10 bg-[#17171D] hover:border-white/25'
                    }`}
                  >
                    <div className="w-full h-36 bg-[#0D0D10] overflow-hidden flex items-center justify-center">
                      {thumb ? (
                        <img
                          src={thumb}
                          alt={item.label}
                          className="h-full w-auto object-contain block"
                        />
                      ) : (
                        <span className="text-xs text-zinc-400">Memuat pratinjau 3D...</span>
                      )}
                    </div>
                    <div className="px-3 py-2 flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-white">{item.label}</span>
                      <span
                        className={`w-5 h-5 rounded flex items-center justify-center shrink-0 ${
                          active ? 'bg-[#F6C453] text-[#0D0D10]' : 'bg-white/10 text-transparent'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </AccordionSection>
        </div>
      )}

      {/* ==================== TAB 4: CHARACTER PRESETS & PERMANENT CHARACTER ==================== */}
      {activeTab === 'presets' && (
        <div className="flex flex-col gap-3">
          <AccordionSection
            title="Permanent Character & Impor/Ekspor Profil"
            subtitle="Ekspor paket .zip source code atau transfer profil .json"
            defaultOpen={true}
          >
            {profileTransferError && (
              <div className="px-3 py-2 rounded-lg bg-rose-950/60 border border-rose-500/40 text-xs text-rose-200 break-words">
                {profileTransferError}
              </div>
            )}
            {profileTransferNotice && (
              <div className="px-3 py-2 rounded-lg bg-emerald-950/60 border border-emerald-500/40 text-xs text-emerald-200 break-words">
                {profileTransferNotice}
              </div>
            )}
            <button
              type="button"
              onClick={onExportPermanentCharacter}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold bg-[#F6C453] text-[#0D0D10] hover:bg-[#f8cf6e] cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Export Permanent Character (.zip)</span>
            </button>
            <button
              type="button"
              onClick={onExportCharacterProfile}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold bg-[#17171D] border border-white/15 text-white hover:border-[#F6C453]/60 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Export Profil (.json)</span>
            </button>
            <label className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold bg-[#17171D] border border-white/15 text-white hover:border-[#F6C453]/60 cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>{profileImporting ? 'Mengimpor...' : 'Import Profil (.json)'}</span>
              <input
                type="file"
                accept=".json,application/json"
                disabled={profileImporting}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onImportCharacterProfile(file);
                  e.target.value = '';
                }}
                className="sr-only"
              />
            </label>
            <label className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold bg-[#17171D] border border-[#F6C453]/40 text-[#F6C453] hover:bg-[#F6C453]/10 cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>{profileImporting ? 'Memulihkan...' : 'Pulihkan Lengkap Studio (.zip)'}</span>
              <input
                type="file"
                accept=".zip,application/zip"
                disabled={profileImporting}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onImportFullBackupZip(file);
                  e.target.value = '';
                }}
                className="sr-only"
              />
            </label>
          </AccordionSection>

          <AccordionSection title="Simpan Preset Karakter Baru">
            <form onSubmit={handleSaveSubmit} className="flex flex-col gap-2">
              <input
                type="text"
                value={presetName}
                onChange={(e) => setPresetName(e.target.value)}
                placeholder="Nama preset karakter..."
                maxLength={36}
                className="w-full min-h-[44px] px-3 py-2 text-xs bg-[#17171D] border border-white/15 rounded-lg text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#F6C453]"
              />
              <button
                type="submit"
                disabled={!presetName.trim()}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold bg-[#F6C453] text-[#0D0D10] hover:bg-[#f8cf6e] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>Simpan Preset</span>
              </button>
            </form>
          </AccordionSection>

          <AccordionSection
            title="Daftar Preset Karakter"
            subtitle={`${presets.length} preset tersimpan`}
            defaultOpen={true}
          >
            <div className="flex flex-col gap-2.5">
              {presets.map((p) => {
                const isActive = activePresetId === p.id;
                const hasGlb = Boolean(p.externalConfig?.enabled && p.externalConfig?.activeId);
                return (
                  <div
                    key={p.id}
                    className={`p-3 rounded-xl border flex flex-col gap-2 ${
                      isActive
                        ? 'border-[#F6C453] bg-[#F6C453]/10'
                        : 'border-white/10 bg-[#17171D]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-white truncate">{p.name}</span>
                      {p.locked && (
                        <span className="text-[11px] font-mono text-[#F6C453] shrink-0">
                          Terkunci
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-zinc-400 leading-relaxed break-words">
                      {hasGlb ? `Rambut GLB (${p.externalConfig?.fileName ?? 'eksternal'})` : 'Tanpa Rambut'}
                      {' · '}Mata {(p.faceStyle ?? 'sweet_anime').replace(/_/g, ' ')}
                      {' · '}Ekspresi {p.expression ?? 'netral'}
                      {p.motionMode && p.motionMode !== 'idle' ? ` · Gerak ${p.motionMode}` : ''}
                    </p>
                    <div className="flex flex-col gap-1.5">
                      <button
                        type="button"
                        onClick={() => onLoadPreset(p)}
                        className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold bg-[#F6C453] text-[#0D0D10] hover:bg-[#f8cf6e] cursor-pointer"
                      >
                        <FolderOpen className="w-3.5 h-3.5" />
                        <span>Muat Preset</span>
                      </button>
                      {p.locked ? (
                        <button
                          type="button"
                          onClick={onCapturePreviewToStandardPreset}
                          className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium bg-[#0D0D10] border border-white/15 text-zinc-200 hover:border-[#F6C453]/60 cursor-pointer"
                        >
                          <BookmarkCheck className="w-3.5 h-3.5" />
                          <span>{standardPresetNotice ? 'Tersimpan ke Standar' : 'Set dari Preview'}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onDuplicatePreset(p)}
                          className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium bg-[#0D0D10] border border-white/15 text-zinc-200 hover:border-white/30 cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>Duplikat</span>
                        </button>
                      )}
                      {!p.locked && (
                        <button
                          type="button"
                          onClick={() => onDeletePreset(p.id)}
                          className="w-full min-h-[40px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium bg-[#0D0D10] border border-white/15 text-rose-300 hover:border-rose-400/50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Hapus Preset</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </AccordionSection>
        </div>
      )}

      {/* Vertical Footer Actions with Reset Confirmation */}
      <div className="pt-3 border-t border-white/10 flex flex-col gap-2">
        <button
          type="button"
          onClick={onApply}
          className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold text-[#0D0D10] bg-[#F6C453] hover:bg-[#f8cf6e] transition-colors cursor-pointer"
        >
          {appliedNotice ? (
            <>
              <Check className="w-4 h-4" />
              <span>Diterapkan &amp; Disimpan</span>
            </>
          ) : (
            <>
              <Download className="w-4 h-4" />
              <span>Terapkan Perubahan</span>
            </>
          )}
        </button>

        {confirmResetOpen ? (
          <div className="p-3 rounded-xl border border-rose-500/40 bg-rose-950/30 flex flex-col gap-2">
            <p className="text-xs text-rose-100">
              Konfirmasi reset karakter kembali ke Standar Utama (beserta rambut GLB permanen)?
            </p>
            <button
              type="button"
              onClick={() => {
                setConfirmResetOpen(false);
                onReset();
              }}
              className="w-full min-h-[42px] px-3 py-2 rounded-lg text-xs font-semibold bg-rose-600 text-white hover:bg-rose-700 cursor-pointer"
            >
              Ya, Reset ke Standar Utama
            </button>
            <button
              type="button"
              onClick={() => setConfirmResetOpen(false)}
              className="w-full min-h-[40px] px-3 py-2 rounded-lg text-xs font-medium bg-[#0D0D10] border border-white/15 text-zinc-200 cursor-pointer"
            >
              Batal
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmResetOpen(true)}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-zinc-200 bg-[#0D0D10] border border-white/15 hover:border-white/30 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset ke Standar Utama</span>
          </button>
        )}
      </div>
    </section>
  );
}
