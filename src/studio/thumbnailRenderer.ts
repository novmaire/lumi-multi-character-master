import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { createStudioKit, detectSoftwareGl } from './engine';
import { type HeadConfig, createHeadGeometry, getHeadMetrics, sanitizeHeadConfig } from './headEngine';
import {
  type AccessoryConfig,
  EMPTY_ACCESSORY_CONFIG,
  buildHeadAccessories,
} from './accessoriesEngine';
import {
  type EyeCustomConfig,
  type FaceStyleId,
  DEFAULT_EYE_CUSTOM_CONFIG,
  drawLumiFace,
} from './faceEngine';
import {
  type ExternalHairConfig,
  type LoadedExternalHairAsset,
  applyExternalHairTransform,
  cloneExternalHairInstance,
} from './gltfHairLoader';

const THUMB_SIZE = 152;
const cache = new Map<string, string>();

let sharedCtx: {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  kit: ReturnType<typeof createStudioKit>;
  fabricBump: THREE.Texture;
  faceTex: THREE.CanvasTexture;
  skinMat: THREE.Material;
  faceMat: THREE.Material;
  envTex: THREE.Texture;
} | null = null;

function ensureRenderer() {
  if (sharedCtx) return sharedCtx;

  const isSw = detectSoftwareGl();
  const renderer = new THREE.WebGLRenderer({
    antialias: !isSw,
    alpha: false,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance',
  });
  renderer.setSize(THUMB_SIZE, THUMB_SIZE, false);
  renderer.setPixelRatio(1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.98;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf1f3f8);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.30;
  pmrem.dispose();

  const hemi = new THREE.HemisphereLight(0xffffff, 0xcac6d4, 0.78);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xfff7ee, 1.15);
  key.position.set(2.4, 3.6, 3.8);
  scene.add(key);

  const fill = new THREE.DirectionalLight(0xeef3ff, 0.48);
  fill.position.set(-2.6, 1.8, 2.4);
  scene.add(fill);

  const rim = new THREE.DirectionalLight(0xfff0f6, 0.44);
  rim.position.set(-1.0, 2.5, -3.2);
  scene.add(rim);

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 30);
  const kit = createStudioKit(renderer);

  const fabricBump = kit.canvasTex(
    64,
    64,
    (g, w, h) => {
      g.fillStyle = '#808080';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#909090';
      for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1.5);
    },
    true
  );

  // Subtle neutral Lumi face texture for authentic head/hair framing in thumbnails
  const faceTex = kit.canvasTex(256, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#deb095');
    gr.addColorStop(0.55, '#f4cab1');
    gr.addColorStop(1, '#f4cab1');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);

    for (const s of [-1, 1]) {
      const cx = 128 + s * 52;
      g.fillStyle = 'rgba(238, 118, 128, 0.34)';
      g.beginPath();
      g.ellipse(cx, 176, 30, 18, 0, 0, Math.PI * 2);
      g.fill();

      // Cute eyes
      g.fillStyle = '#251a1e';
      g.beginPath();
      g.ellipse(cx, 146, 22, 24, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.arc(cx - 7, 138, 6, 0, Math.PI * 2);
      g.fill();
    }
    // Smile
    g.strokeStyle = '#3d2320';
    g.lineWidth = 3.5;
    g.lineCap = 'round';
    g.beginPath();
    g.arc(128, 188, 9, Math.PI * 0.2, Math.PI * 0.8);
    g.stroke();
  });

  const skinMat = kit.softStandard(0xf4cab1, 0.72, 0.02);
  const faceMat = kit.softStandard(0xffffff, 0.72, 0.02, faceTex);

  const created = {
    renderer,
    scene,
    camera,
    kit,
    fabricBump,
    faceTex,
    skinMat,
    faceMat,
    envTex,
  };
  sharedCtx = created;
  return created;
}

function renderStage(
  headCfg: HeadConfig,
  accCfg: AccessoryConfig | null,
  camOpts: { azDeg: number; elDeg: number; dist: number; targetY: number }
): string {
  const ctx = ensureRenderer();
  const safeHead = sanitizeHeadConfig(headCfg);
  const metrics = getHeadMetrics(safeHead);

  const stage = new THREE.Group();
  const headGeo = createHeadGeometry(safeHead, 14);
  const headMesh = new THREE.Mesh(headGeo, [
    ctx.skinMat,
    ctx.skinMat,
    ctx.skinMat,
    ctx.skinMat,
    ctx.faceMat,
    ctx.skinMat,
  ]);
  headMesh.position.y = metrics.centerY;
  stage.add(headMesh);

  let builtAcc: ReturnType<typeof buildHeadAccessories> | null = null;
  if (accCfg) {
    builtAcc = buildHeadAccessories(ctx.kit, ctx.fabricBump, safeHead, accCfg);
    stage.add(builtAcc.accessoryGroup);
  }

  ctx.scene.add(stage);

  const az = THREE.MathUtils.degToRad(camOpts.azDeg);
  const el = THREE.MathUtils.degToRad(camOpts.elDeg);
  const r = camOpts.dist;
  ctx.camera.position.set(
    Math.sin(az) * Math.cos(el) * r,
    camOpts.targetY + Math.sin(el) * r,
    Math.cos(az) * Math.cos(el) * r
  );
  ctx.camera.lookAt(0, camOpts.targetY, 0);

  ctx.renderer.render(ctx.scene, ctx.camera);
  const url = ctx.renderer.domElement.toDataURL('image/png');

  ctx.scene.remove(stage);
  builtAcc?.dispose();
  headGeo.dispose();

  return url;
}

export function getHeadThumbnail(headCfg: HeadConfig): string {
  const key = `head:${headCfg.shape}:${headCfg.width.toFixed(2)}:${headCfg.height.toFixed(2)}:${headCfg.depth.toFixed(2)}:${headCfg.topCurve.toFixed(2)}:${headCfg.cornerRadius.toFixed(2)}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const metrics = getHeadMetrics(headCfg);
  const url = renderStage(headCfg, null, {
    azDeg: 24,
    elDeg: 14,
    dist: 1.95,
    targetY: metrics.centerY + 0.02,
  });
  cache.set(key, url);
  return url;
}

export function getAccessoryThumbnail(
  headCfg: HeadConfig,
  accKey: keyof AccessoryConfig | 'none'
): string {
  const key = `acc:${headCfg.shape}:${accKey}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const metrics = getHeadMetrics(headCfg);
  const acc: AccessoryConfig = { ...EMPTY_ACCESSORY_CONFIG };
  if (accKey !== 'none') acc[accKey] = true;

  const url = renderStage(headCfg, acc, {
    azDeg: 22,
    elDeg: 18,
    dist: 2.25,
    targetY: metrics.centerY + 0.08,
  });
  cache.set(key, url);
  return url;
}

import {
  type BodyConfig,
  type OutfitConfig,
  DEFAULT_BODY_CONFIG,
  sanitizeOutfitConfig,
} from './characterTypes';
import { buildProceduralR15Outfit } from './clothingEngine';

export function getFaceThumbnail(
  headCfg: HeadConfig,
  faceStyle: FaceStyleId,
  eyeCustom: EyeCustomConfig = DEFAULT_EYE_CUSTOM_CONFIG
): string {
  const key = [
    'face2',
    headCfg.shape,
    faceStyle,
    eyeCustom.irisColor,
    eyeCustom.eyeArchetype ?? 'default',
    eyeCustom.skinColor ?? '#f4cab1',
    eyeCustom.facialHair ?? 'none',
    eyeCustom.browShape,
    eyeCustom.browColor ?? '',
    eyeCustom.lipColor ?? '',
    eyeCustom.lashesEnabled === false ? 'nolash' : 'lash',
    eyeCustom.wrinkles ?? 0,
    eyeCustom.freckles ? 'fr' : '',
    eyeCustom.beautyMole ?? 'none',
    eyeCustom.customFacePng?.assetId ?? '',
  ].join(':');
  const hit = cache.get(key);
  if (hit) return hit;

  const ctx = ensureRenderer();
  const safeHead = sanitizeHeadConfig(headCfg);
  const metrics = getHeadMetrics(safeHead);

  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const g = canvas.getContext('2d');
  if (g) {
    drawLumiFace(
      g,
      { eyes: 'normal', mouth: 'smile', brow: 'neutral', blush: 0.36 },
      faceStyle,
      eyeCustom
    );
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, ctx.renderer.capabilities.getMaxAnisotropy());
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex,
    roughness: 0.72,
    metalness: 0.02,
  });
  const localSkinMat = new THREE.MeshStandardMaterial({
    color: eyeCustom.skinColor ?? '#f4cab1',
    roughness: 0.72,
    metalness: 0.02,
  });

  const stage = new THREE.Group();
  const headGeo = createHeadGeometry(safeHead, 14);
  const headMesh = new THREE.Mesh(headGeo, [
    localSkinMat,
    localSkinMat,
    localSkinMat,
    localSkinMat,
    mat,
    localSkinMat,
  ]);
  headMesh.position.y = metrics.centerY;
  stage.add(headMesh);
  ctx.scene.add(stage);

  const dist = 1.52;
  ctx.camera.position.set(0.10, metrics.centerY + 0.02, dist);
  ctx.camera.lookAt(0, metrics.centerY - 0.02, 0);
  ctx.renderer.render(ctx.scene, ctx.camera);
  const url = ctx.renderer.domElement.toDataURL('image/png');

  ctx.scene.remove(stage);
  headGeo.dispose();
  mat.dispose();
  localSkinMat.dispose();
  tex.dispose();

  cache.set(key, url);
  return url;
}

export function getOutfitThumbnail(
  outfitRaw: OutfitConfig,
  skinColor = '#e8b996'
): string {
  const o = sanitizeOutfitConfig(outfitRaw);
  const key = [
    'outfit',
    o.fullSetStyle,
    o.topStyle,
    o.bottomStyle,
    o.outerwearStyle,
    o.shoeStyle,
    o.topColor,
    o.bottomColor,
    o.outerwearColor,
    o.shoeColor,
    o.accentColor,
    o.pattern,
    o.customTexture?.assetId ?? '',
    skinColor,
  ].join(':');
  const hit = cache.get(key);
  if (hit) return hit;

  const ctx = ensureRenderer();
  const stage = new THREE.Group();
  const hips = new THREE.Group();
  hips.position.y = 1.16;
  stage.add(hips);

  const torso = new THREE.Group();
  hips.add(torso);
  const arms: [THREE.Group, THREE.Group] = [new THREE.Group(), new THREE.Group()];
  const elbows: [THREE.Group, THREE.Group] = [new THREE.Group(), new THREE.Group()];
  const hands: [THREE.Group, THREE.Group] = [new THREE.Group(), new THREE.Group()];
  for (const idx of [0, 1] as const) {
    const s = idx === 0 ? 1 : -1;
    arms[idx].position.set(0.715 * s, 1.03, 0);
    arms[idx].rotation.z = s * 0.08;
    torso.add(arms[idx]);
    elbows[idx].position.set(0, -0.51, 0);
    arms[idx].add(elbows[idx]);
    hands[idx].position.set(0, -0.435, 0);
    elbows[idx].add(hands[idx]);
  }
  const legs: [THREE.Group, THREE.Group] = [new THREE.Group(), new THREE.Group()];
  const knees: [THREE.Group, THREE.Group] = [new THREE.Group(), new THREE.Group()];
  const feet: [THREE.Group, THREE.Group] = [new THREE.Group(), new THREE.Group()];
  for (const idx of [0, 1] as const) {
    const s = idx === 0 ? 1 : -1;
    legs[idx].position.set(0.245 * s, 0, 0);
    hips.add(legs[idx]);
    knees[idx].position.set(0, -0.57, 0);
    legs[idx].add(knees[idx]);
    feet[idx].position.set(0, -0.43, 0);
    knees[idx].add(feet[idx]);
  }

  const body: BodyConfig = { ...DEFAULT_BODY_CONFIG, skinColor };
  const built = buildProceduralR15Outfit({
    kit: ctx.kit,
    fabricBump: ctx.fabricBump,
    torso,
    hips,
    arms,
    elbows,
    hands,
    legs,
    knees,
    feet,
    outfit: o,
    body,
  });

  ctx.scene.add(stage);
  ctx.camera.position.set(0.85, 1.45, 3.35);
  ctx.camera.lookAt(0, 1.15, 0);
  ctx.renderer.render(ctx.scene, ctx.camera);
  const url = ctx.renderer.domElement.toDataURL('image/png');

  ctx.scene.remove(stage);
  built.dispose();

  cache.set(key, url);
  return url;
}

/**
 * Renders a real 3D preview thumbnail of an imported GLB/GLTF hair model mounted on the head,
 * restoring the asset's live parent and transform state synchronously afterward.
 */
export function getExternalHairThumbnail(
  headCfg: HeadConfig,
  asset: LoadedExternalHairAsset,
  extCfg: ExternalHairConfig
): string {
  const ctx = ensureRenderer();
  const safeHead = sanitizeHeadConfig(headCfg);
  const metrics = getHeadMetrics(safeHead);

  const cloned = cloneExternalHairInstance(asset);
  const stage = new THREE.Group();
  const headGeo = createHeadGeometry(safeHead, 14);
  const headMesh = new THREE.Mesh(headGeo, [
    ctx.skinMat,
    ctx.skinMat,
    ctx.skinMat,
    ctx.skinMat,
    ctx.faceMat,
    ctx.skinMat,
  ]);
  headMesh.position.y = metrics.centerY;
  stage.add(headMesh);

  applyExternalHairTransform(cloned, extCfg, safeHead);
  stage.add(cloned.rootGroup);
  ctx.scene.add(stage);
  stage.updateMatrixWorld(true);

  // Frame both head & hair comfortably in the thumbnail
  const box = new THREE.Box3().setFromObject(stage);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const maxSpan = Math.max(size.x, size.y, size.z, 0.9);
  const dist = Math.max(1.95, Math.min(4.8, maxSpan * 1.95));
  const targetY = THREE.MathUtils.clamp(center.y, metrics.centerY - 0.35, metrics.centerY + 0.14);

  const az = THREE.MathUtils.degToRad(22);
  const el = THREE.MathUtils.degToRad(14);
  ctx.camera.position.set(
    Math.sin(az) * Math.cos(el) * dist,
    targetY + Math.sin(el) * dist,
    Math.cos(az) * Math.cos(el) * dist
  );
  ctx.camera.lookAt(0, targetY, 0);

  ctx.renderer.render(ctx.scene, ctx.camera);
  const url = ctx.renderer.domElement.toDataURL('image/png');

  stage.remove(cloned.rootGroup);
  ctx.scene.remove(stage);
  headGeo.dispose();
  cloned.dispose();

  return url;
}
