import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { createStudioKit } from './engine';
import type {
  BodyConfig,
  CustomOutfitGlbConfig,
  OutfitConfig,
  OutfitPattern,
} from './characterTypes';

type StudioKit = ReturnType<typeof createStudioKit>;

export interface LoadedCustomOutfitGlb {
  rootGroup: THREE.Group;
  dispose: () => void;
  meshCount: number;
  vertexCount: number;
  size: THREE.Vector3;
}

const customClothingImageCache = new Map<string, HTMLImageElement | ImageBitmap>();

export function registerCustomClothingImage(assetId: string, img: HTMLImageElement | ImageBitmap) {
  customClothingImageCache.set(assetId, img);
}

export function getRegisteredCustomClothingImage(
  assetId: string
): HTMLImageElement | ImageBitmap | null {
  return customClothingImageCache.get(assetId) ?? null;
}

export async function decodeAndRegisterClothingPng(
  assetId: string,
  buffer: ArrayBuffer
): Promise<{ width: number; height: number }> {
  const blob = new Blob([buffer], { type: 'image/png' });
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('File PNG tekstur pakaian gagal dibaca browser.'));
      el.src = url;
    });
    if (img.naturalWidth < 32 || img.naturalHeight < 32) {
      throw new Error('Resolusi PNG terlalu kecil (minimal 32×32 px).');
    }
    if (img.naturalWidth > 4096 || img.naturalHeight > 4096) {
      throw new Error('Resolusi PNG terlalu besar (maksimal 4096×4096 px).');
    }
    registerCustomClothingImage(assetId, img);
    return { width: img.naturalWidth, height: img.naturalHeight };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function validateAndLoadOutfitGlb(
  buffer: ArrayBuffer,
  fileName: string
): Promise<LoadedCustomOutfitGlb> {
  const lower = fileName.toLowerCase();
  if (!lower.endsWith('.glb') && !lower.endsWith('.gltf')) {
    throw new Error('Format model 3D pakaian harus .glb atau .gltf (bukan foto/gambar biasa).');
  }
  if (buffer.byteLength === 0) {
    throw new Error('File model 3D pakaian kosong (0 byte).');
  }
  if (buffer.byteLength > 25 * 1024 * 1024) {
    throw new Error('Ukuran file 3D pakaian melebihi batas 25 MB.');
  }

  // Validate .gltf external URI dependencies honestly before GLTFLoader runs
  if (lower.endsWith('.gltf')) {
    const text = new TextDecoder().decode(buffer);
    let parsed: { buffers?: Array<{ uri?: string }>; images?: Array<{ uri?: string }> };
    try {
      parsed = JSON.parse(text) as { buffers?: Array<{ uri?: string }>; images?: Array<{ uri?: string }> };
    } catch {
      throw new Error('File .gltf bukan JSON yang valid.');
    }
    const extBuffer = parsed.buffers?.find((b) => b.uri && !b.uri.startsWith('data:'));
    const extImg = parsed.images?.find((i) => i.uri && !i.uri.startsWith('data:'));
    if (extBuffer || extImg) {
      throw new Error(
        `File .gltf memiliki dependensi eksternal (${extBuffer?.uri ?? extImg?.uri}). Gunakan .glb mandiri atau .gltf dengan data URI embedded.`
      );
    }
  }

  const loader = new GLTFLoader();
  const gltf = await loader.parseAsync(buffer, '');
  const sceneRoot = gltf.scene || gltf.scenes?.[0];
  if (!sceneRoot) {
    throw new Error('Model GLB/GLTF pakaian tidak berisi scene 3D yang valid.');
  }

  let meshCount = 0;
  let vertexCount = 0;
  sceneRoot.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      meshCount += 1;
      const posAttr = m.geometry?.getAttribute('position');
      if (posAttr) vertexCount += posAttr.count;
      m.castShadow = true;
      m.receiveShadow = true;
    }
  });

  if (meshCount === 0 || vertexCount === 0) {
    throw new Error('File GLB/GLTF tidak mengandung mesh 3D yang dapat dipasang ke rig R15.');
  }

  const wrapper = new THREE.Group();
  wrapper.name = 'CustomOutfitGlbTemplate';
  const rawBox = new THREE.Box3().setFromObject(sceneRoot);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  rawBox.getSize(size);
  rawBox.getCenter(center);

  // Normalize giant/micro exports softly around center
  const maxSpan = Math.max(size.x, size.y, size.z, 0.001);
  if (maxSpan > 6 || maxSpan < 0.08) {
    const norm = 1.05 / maxSpan;
    sceneRoot.scale.multiplyScalar(norm);
    sceneRoot.updateMatrixWorld(true);
    rawBox.setFromObject(sceneRoot);
    rawBox.getSize(size);
    rawBox.getCenter(center);
  }
  sceneRoot.position.sub(center);
  wrapper.add(sceneRoot);

  return {
    rootGroup: wrapper,
    meshCount,
    vertexCount,
    size,
    dispose: () => {
      wrapper.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          const mats = Array.isArray(m.material) ? m.material : [m.material];
          mats.forEach((mat) => mat?.dispose?.());
        }
      });
    },
  };
}

export function cloneOutfitGlbInstance(asset: LoadedCustomOutfitGlb): {
  rootGroup: THREE.Group;
  dispose: () => void;
} {
  const cloned = asset.rootGroup.clone(true);
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  cloned.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      if (m.geometry) {
        m.geometry = m.geometry.clone();
        geometries.add(m.geometry);
      }
      if (Array.isArray(m.material)) {
        m.material = m.material.map((mat) => {
          const cm = mat.clone();
          materials.add(cm);
          return cm;
        });
      } else if (m.material) {
        const cm = m.material.clone();
        materials.add(cm);
        m.material = cm;
      }
    }
  });
  return {
    rootGroup: cloned,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}

export function applyCustomOutfitGlbTransform(
  instance: THREE.Group,
  cfg: CustomOutfitGlbConfig
) {
  const defaultY = cfg.attachBone === 'torso' ? 0.52 : 0;
  instance.position.set(cfg.posX, defaultY + cfg.posY, cfg.posZ);
  instance.rotation.set(
    THREE.MathUtils.degToRad(cfg.rotXDeg),
    THREE.MathUtils.degToRad(cfg.rotYDeg),
    THREE.MathUtils.degToRad(cfg.rotZDeg)
  );
  instance.scale.set(
    cfg.scale * cfg.scaleX,
    cfg.scale * cfg.scaleY,
    cfg.scale * cfg.scaleZ
  );
}

function hexToNum(hex: string): number {
  const clean = hex.replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return 0xd9dce2;
  return parseInt(clean, 16);
}

function darkenHex(hex: string, factor = 0.22): string {
  const n = hexToNum(hex);
  const r = Math.max(0, Math.round(((n >> 16) & 255) * (1 - factor)));
  const g = Math.max(0, Math.round(((n >> 8) & 255) * (1 - factor)));
  const b = Math.max(0, Math.round((n & 255) * (1 - factor)));
  return `rgb(${r},${g},${b})`;
}

function makePatternTexture(
  kit: StudioKit,
  baseColor: string,
  accentColor: string,
  pattern: OutfitPattern,
  customTex?: OutfitConfig['customTexture'] | null,
  isTarget = false
): THREE.CanvasTexture | undefined {
  const customImg =
    isTarget && customTex ? getRegisteredCustomClothingImage(customTex.assetId) : null;
  if (!customImg && pattern === 'solid') return undefined;

  return kit.canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = baseColor;
    g.fillRect(0, 0, w, h);

    if (pattern === 'stripe') {
      g.fillStyle = accentColor;
      g.globalAlpha = 0.38;
      for (let x = 0; x < w; x += 32) {
        g.fillRect(x, 0, 12, h);
      }
      g.globalAlpha = 1;
    } else if (pattern === 'plaid') {
      g.fillStyle = accentColor;
      g.globalAlpha = 0.26;
      for (let i = 0; i < w; i += 48) {
        g.fillRect(i, 0, 18, h);
        g.fillRect(0, i, w, 18);
      }
      g.fillStyle = darkenHex(baseColor, 0.35);
      for (let i = 24; i < w; i += 48) {
        g.fillRect(i, 0, 4, h);
        g.fillRect(0, i, w, 4);
      }
      g.globalAlpha = 1;
    } else if (pattern === 'polka') {
      g.fillStyle = accentColor;
      g.globalAlpha = 0.72;
      for (let y = 24; y < h; y += 48) {
        const shift = ((y / 48) % 2) * 24;
        for (let x = 24 + shift; x < w; x += 48) {
          g.beginPath();
          g.arc(x % w, y, 7, 0, Math.PI * 2);
          g.fill();
        }
      }
      g.globalAlpha = 1;
    } else if (pattern === 'gradient') {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, baseColor);
      gr.addColorStop(1, accentColor);
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
    }

    if (customImg && customTex) {
      g.save();
      g.translate(w * (0.5 + customTex.offsetX), h * (0.5 + customTex.offsetY));
      g.rotate((customTex.rotationDeg * Math.PI) / 180);
      const imgW = 'naturalWidth' in customImg ? customImg.naturalWidth : customImg.width;
      const imgH = 'naturalHeight' in customImg ? customImg.naturalHeight : customImg.height;
      const fit = Math.min(w / Math.max(1, imgW), h / Math.max(1, imgH)) * customTex.scale;
      g.drawImage(customImg, (-imgW * fit) / 2, (-imgH * fit) / 2, imgW * fit, imgH * fit);
      g.restore();
    }
  });
}

export interface BuiltOutfitParts {
  dispose: () => void;
}

/**
 * Builds distinct R15 geometric clothing directly attached to rig bone groups (torso, arms, hips, legs, knees, feet)
 * so every pose (sit, walk, run, jump, sleep, wake) stays aligned with zero floating or clipping.
 */
export function buildProceduralR15Outfit(params: {
  kit: StudioKit;
  fabricBump: THREE.Texture;
  torso: THREE.Group;
  hips: THREE.Group;
  arms: [THREE.Group, THREE.Group];
  elbows: [THREE.Group, THREE.Group];
  hands: [THREE.Group, THREE.Group];
  legs: [THREE.Group, THREE.Group];
  knees: [THREE.Group, THREE.Group];
  feet: [THREE.Group, THREE.Group];
  outfit: OutfitConfig;
  body: BodyConfig;
  customGlbAsset?: LoadedCustomOutfitGlb | null;
}): BuiltOutfitParts {
  const {
    kit,
    fabricBump,
    torso,
    hips,
    arms,
    elbows,
    hands,
    legs,
    knees,
    feet,
    outfit,
    body,
    customGlbAsset,
  } = params;

  const skinNum = hexToNum(body.skinColor);
  const topNum = hexToNum(outfit.topColor);
  const bottomNum = hexToNum(outfit.bottomColor);
  const outerNum = hexToNum(outfit.outerwearColor);
  const shoeNum = hexToNum(outfit.shoeColor);
  const accentNum = hexToNum(outfit.accentColor);

  const createdObjects: Array<{ parent: THREE.Object3D; child: THREE.Object3D }> = [];
  const disposables: Array<{ dispose: () => void }> = [];

  const addGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const addMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };
  const attach = (parent: THREE.Object3D, child: THREE.Object3D) => {
    parent.add(child);
    createdObjects.push({ parent, child });
  };

  const tex = outfit.customTexture;
  const topTex = makePatternTexture(
    kit,
    outfit.topColor,
    outfit.accentColor,
    outfit.pattern,
    tex,
    tex?.target === 'top' || tex?.target === 'full'
  );
  const bottomTex = makePatternTexture(
    kit,
    outfit.bottomColor,
    outfit.accentColor,
    outfit.pattern,
    tex,
    tex?.target === 'bottom' || tex?.target === 'full'
  );
  const outerTex = makePatternTexture(
    kit,
    outfit.outerwearColor,
    outfit.accentColor,
    outfit.pattern === 'polka' ? 'solid' : outfit.pattern,
    tex,
    false
  );

  const makeMat = (col: number, map?: THREE.Texture, rough = outfit.roughness) =>
    addMat(
      new THREE.MeshStandardMaterial({
        color: map ? 0xffffff : col,
        map: map ?? null,
        bumpMap: fabricBump,
        bumpScale: 0.006,
        roughness: rough,
        metalness: 0.02,
      })
    );

  const skinMat = addMat(
    new THREE.MeshStandardMaterial({ color: skinNum, roughness: 0.72, metalness: 0.02 })
  );
  const topMat = makeMat(topNum, topTex);
  const bottomMat = makeMat(bottomNum, bottomTex);
  const outerMat = makeMat(outerNum, outerTex);
  const accentMat = makeMat(accentNum, undefined, 0.65);
  const shoeMat = makeMat(shoeNum, undefined, 0.58);
  const soleMat = makeMat(0xf1f5f9, undefined, 0.68);

  const effectiveTop =
    outfit.fullSetStyle === 'dress_casual'
      ? 'blouse'
      : outfit.fullSetStyle === 'uniform_school'
      ? 'shirt'
      : outfit.fullSetStyle === 'pajamas'
      ? 'shirt'
      : outfit.topStyle;
  const effectiveBottom =
    outfit.fullSetStyle === 'dress_casual'
      ? 'skirt_pleated'
      : outfit.fullSetStyle === 'pajamas'
      ? 'pants_long'
      : outfit.bottomStyle;

  // ---------------- 1. TORSO & TOP ----------------
  const torsoMesh = new THREE.Mesh(
    addGeo(kit.RB(1.0, 1.04, 0.5, 0.055, 2)),
    effectiveTop === 'none' ? skinMat : topMat
  );
  torsoMesh.position.y = 0.53;
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  attach(torso, torsoMesh);

  if (effectiveTop === 'shirt' || outfit.fullSetStyle === 'uniform_school' || outfit.fullSetStyle === 'pajamas') {
    // Crisp shirt collar & button placket
    for (const s of [-1, 1]) {
      const collar = new THREE.Mesh(addGeo(kit.RB(0.18, 0.06, 0.16, 0.015, 2)), topMat);
      collar.position.set(s * 0.12, 1.03, 0.16);
      collar.rotation.z = -s * 0.25;
      attach(torso, collar);
    }
    const placket = new THREE.Mesh(addGeo(kit.RB(0.08, 0.96, 0.03, 0.008, 1)), accentMat);
    placket.position.set(0, 0.52, 0.255);
    attach(torso, placket);
    if (outfit.fullSetStyle === 'uniform_school') {
      // School tie
      const tie = new THREE.Mesh(addGeo(kit.RB(0.1, 0.42, 0.04, 0.01, 1)), accentMat);
      tie.position.set(0, 0.76, 0.27);
      attach(torso, tie);
    }
  } else if (effectiveTop === 'hoodie') {
    // Hood back collar + front kangaroo pocket + drawstrings
    const hood = new THREE.Mesh(addGeo(kit.RB(0.68, 0.26, 0.34, 0.07, 2)), topMat);
    hood.position.set(0, 0.96, -0.22);
    attach(torso, hood);
    const pocket = new THREE.Mesh(addGeo(kit.RB(0.62, 0.26, 0.06, 0.02, 2)), topMat);
    pocket.position.set(0, 0.24, 0.26);
    attach(torso, pocket);
    for (const s of [-1, 1]) {
      const cord = new THREE.Mesh(addGeo(kit.RB(0.028, 0.24, 0.025, 0.008, 1)), accentMat);
      cord.position.set(s * 0.08, 0.86, 0.265);
      attach(torso, cord);
    }
  } else if (effectiveTop === 'jacket') {
    const collar = new THREE.Mesh(addGeo(kit.RB(0.58, 0.12, 0.36, 0.03, 2)), accentMat);
    collar.position.set(0, 1.04, -0.02);
    attach(torso, collar);
    const zip = new THREE.Mesh(addGeo(kit.RB(0.045, 0.98, 0.03, 0.006, 1)), accentMat);
    zip.position.set(0, 0.52, 0.26);
    attach(torso, zip);
  } else if (effectiveTop === 'blouse') {
    const hemBand = new THREE.Mesh(addGeo(kit.RB(1.03, 0.12, 0.53, 0.025, 2)), accentMat);
    hemBand.position.set(0, 0.08, 0);
    attach(torso, hemBand);
  }

  // ---------------- 2. OUTERWEAR LAYER ----------------
  if (outfit.outerwearStyle !== 'none') {
    // Open left/right jacket/cardigan panels on torso front & back shell
    for (const s of [-1, 1]) {
      const panel = new THREE.Mesh(addGeo(kit.RB(0.36, 1.0, 0.075, 0.02, 2)), outerMat);
      panel.position.set(s * 0.34, 0.52, 0.235);
      panel.castShadow = true;
      attach(torso, panel);
    }
    const backShell = new THREE.Mesh(addGeo(kit.RB(1.05, 1.0, 0.16, 0.04, 2)), outerMat);
    backShell.position.set(0, 0.52, -0.19);
    backShell.castShadow = true;
    attach(torso, backShell);

    if (outfit.outerwearStyle === 'hoodie_open') {
      const hood = new THREE.Mesh(addGeo(kit.RB(0.7, 0.26, 0.34, 0.07, 2)), outerMat);
      hood.position.set(0, 0.95, -0.24);
      attach(torso, hood);
    }
  }

  // ---------------- 3. ARMS & SLEEVES ----------------
  const longSleeve =
    outfit.outerwearStyle !== 'none' ||
    effectiveTop === 'hoodie' ||
    effectiveTop === 'jacket' ||
    effectiveTop === 'shirt';

  for (const idx of [0, 1] as const) {
    const s = idx === 0 ? 1 : -1;
    const arm = arms[idx];
    const elbow = elbows[idx];
    const hand = hands[idx];

    const sleeveMat = outfit.outerwearStyle !== 'none' ? outerMat : effectiveTop === 'none' ? skinMat : topMat;

    if (longSleeve) {
      const upper = new THREE.Mesh(addGeo(kit.RB(0.41, 0.5, 0.43, 0.042, 2)), sleeveMat);
      upper.position.y = -0.26;
      upper.castShadow = true;
      attach(arm, upper);

      const lower = new THREE.Mesh(addGeo(kit.RB(0.4, 0.43, 0.42, 0.04, 2)), sleeveMat);
      lower.position.y = -0.21;
      lower.castShadow = true;
      attach(elbow, lower);
    } else {
      // Short sleeve cap + skin forearm
      if (effectiveTop !== 'none') {
        const cap = new THREE.Mesh(addGeo(kit.RB(0.42, 0.28, 0.44, 0.06, 2)), topMat);
        cap.position.set(0.01 * s, -0.14, 0);
        cap.castShadow = true;
        attach(arm, cap);
      }
      const upperSkin = new THREE.Mesh(addGeo(kit.RB(0.37, 0.48, 0.39, 0.036, 2)), skinMat);
      upperSkin.position.y = -0.26;
      upperSkin.castShadow = true;
      attach(arm, upperSkin);

      const foreSkin = new THREE.Mesh(addGeo(kit.RB(0.365, 0.42, 0.385, 0.036, 2)), skinMat);
      foreSkin.position.y = -0.21;
      foreSkin.castShadow = true;
      attach(elbow, foreSkin);
    }

    const handMesh = new THREE.Mesh(addGeo(kit.RB(0.355, 0.23, 0.375, 0.042, 2)), skinMat);
    handMesh.position.y = -0.11;
    handMesh.castShadow = true;
    attach(hand, handMesh);

    const thumbMesh = new THREE.Mesh(addGeo(kit.RB(0.105, 0.135, 0.125, 0.028, 2)), skinMat);
    thumbMesh.position.set(-0.135 * s, -0.068, 0.135);
    attach(hand, thumbMesh);
  }

  // ---------------- 4. HIPS / SKIRT / WAISTBAND ----------------
  const isSkirt = effectiveBottom === 'skirt_pleated' || effectiveBottom === 'skirt_straight';
  if (isSkirt) {
    const skirtCore = new THREE.Mesh(
      addGeo(new THREE.CylinderGeometry(0.46, effectiveBottom === 'skirt_pleated' ? 0.6 : 0.51, 0.36, 24)),
      bottomMat
    );
    skirtCore.scale.set(1.12, 1, 0.68);
    skirtCore.position.y = -0.06;
    skirtCore.castShadow = true;
    attach(hips, skirtCore);

    if (effectiveBottom === 'skirt_pleated') {
      const pleatGeo = addGeo(kit.RB(0.17, 0.36, 0.048, 0.015, 2));
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        const p = new THREE.Mesh(pleatGeo, i % 2 === 0 ? bottomMat : accentMat);
        p.position.set(Math.sin(a) * 0.51, -0.06, Math.cos(a) * 0.31);
        p.rotation.y = a;
        p.rotation.x = -0.18;
        attach(hips, p);
      }
    }
  } else if (effectiveBottom !== 'none') {
    const waist = new THREE.Mesh(addGeo(kit.RB(1.01, 0.14, 0.51, 0.03, 2)), bottomMat);
    waist.position.y = 0.02;
    attach(hips, waist);
  }

  // ---------------- 5. LEGS & SHOES ----------------
  for (const idx of [0, 1] as const) {
    const leg = legs[idx];
    const knee = knees[idx];
    const foot = feet[idx];

    const thighMat =
      effectiveBottom === 'pants_long' || effectiveBottom === 'shorts' ? bottomMat : skinMat;
    const shinMat = effectiveBottom === 'pants_long' ? bottomMat : skinMat;

    const thigh = new THREE.Mesh(
      addGeo(kit.RB(effectiveBottom === 'pants_long' ? 0.47 : 0.455, 0.56, 0.485, 0.036, 2)),
      thighMat
    );
    thigh.position.y = -0.28;
    thigh.castShadow = true;
    thigh.receiveShadow = true;
    attach(leg, thigh);

    const shin = new THREE.Mesh(
      addGeo(kit.RB(effectiveBottom === 'pants_long' ? 0.47 : 0.455, 0.43, 0.485, 0.036, 2)),
      shinMat
    );
    shin.position.y = -0.215;
    shin.castShadow = true;
    shin.receiveShadow = true;
    attach(knee, shin);

    // Shoes hitting exact bottom y = -0.1595 matching Lumi's sole height so feet sit on y=0.00!
    if (outfit.shoeStyle === 'boots') {
      const bootShaft = new THREE.Mesh(addGeo(kit.RB(0.49, 0.18, 0.52, 0.032, 2)), shoeMat);
      bootShaft.position.set(0, -0.35, 0);
      attach(knee, bootShaft);
      const upper = new THREE.Mesh(addGeo(kit.RB(0.48, 0.11, 0.53, 0.035, 2)), shoeMat);
      upper.position.set(0, -0.055, 0.015);
      attach(foot, upper);
      const sole = new THREE.Mesh(addGeo(kit.RB(0.5, 0.075, 0.55, 0.03, 2)), accentMat);
      sole.position.set(0, -0.122, 0.016);
      attach(foot, sole);
    } else if (outfit.shoeStyle === 'sandals') {
      const strap = new THREE.Mesh(addGeo(kit.RB(0.46, 0.045, 0.16, 0.016, 2)), shoeMat);
      strap.position.set(0, -0.08, 0.1);
      attach(foot, strap);
      const bareBase = new THREE.Mesh(addGeo(kit.RB(0.43, 0.06, 0.47, 0.025, 2)), skinMat);
      bareBase.position.set(0, -0.065, 0.01);
      attach(foot, bareBase);
      const sole = new THREE.Mesh(addGeo(kit.RB(0.47, 0.075, 0.52, 0.028, 2)), shoeMat);
      sole.position.set(0, -0.122, 0.016);
      attach(foot, sole);
    } else {
      const upper = new THREE.Mesh(addGeo(kit.RB(0.46, 0.11, 0.5, 0.035, 2)), shoeMat);
      upper.position.set(0, -0.055, 0.01);
      attach(foot, upper);
      const sole = new THREE.Mesh(
        addGeo(kit.RB(0.48, 0.075, 0.525, 0.032, 2)),
        outfit.shoeStyle === 'loafers' ? shoeMat : soleMat
      );
      sole.position.set(0, -0.122, 0.016);
      attach(foot, sole);
      if (outfit.shoeStyle === 'sneakers') {
        const toe = new THREE.Mesh(addGeo(kit.RB(0.39, 0.072, 0.25, 0.03, 2)), soleMat);
        toe.position.set(0, -0.048, 0.13);
        attach(foot, toe);
      }
    }
  }

  // ---------------- 6. OPTIONAL CUSTOM 3D GLB OUTFIT ----------------
  if (outfit.customGlb && customGlbAsset) {
    const inst = cloneOutfitGlbInstance(customGlbAsset);
    applyCustomOutfitGlbTransform(inst.rootGroup, outfit.customGlb);
    const anchor = outfit.customGlb.attachBone === 'hips' ? hips : torso;
    attach(anchor, inst.rootGroup);
    disposables.push({ dispose: inst.dispose });
  }

  return {
    dispose: () => {
      for (const { parent, child } of createdObjects) {
        parent.remove(child);
      }
      disposables.forEach((d) => d.dispose());
    },
  };
}
