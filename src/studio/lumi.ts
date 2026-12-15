import * as THREE from 'three';
import {
  type FaceParams,
  type MotionTestMode,
  type PoseParams,
  type CharacterRig,
  type createStudioKit,
} from './engine';
import {
  type ExpressionKey,
  type EyeCustomConfig,
  type FaceAnimState,
  type FaceStyleId,
  DEFAULT_EYE_CUSTOM_CONFIG,
  DEFAULT_FACE_STYLE,
  cloneAnimState,
  drawExpressionAccent,
  drawLumiFaceFromState,
  faceParamsToAnimState,
  getExpressionPreset,
  sanitizeEyeCustomConfig,
  sanitizeFaceStyle,
} from './faceEngine';
import {
  type HeadConfig,
  DEFAULT_HEAD_CONFIG,
  createHeadGeometry,
  getHeadMetrics,
  sanitizeHeadConfig,
} from './headEngine';
import {
  type AccessoryConfig,
  type BuiltAccessoriesResult,
  DEFAULT_ACCESSORY_CONFIG,
  buildHeadAccessories,
  sanitizeAccessoryConfig,
} from './accessoriesEngine';
import {
  type ExternalHairConfig,
  type LoadedExternalHairAsset,
  applyExternalHairTransform,
  cloneExternalHairInstance,
} from './gltfHairLoader';
import {
  type BodyConfig,
  type OutfitConfig,
  DEFAULT_BODY_CONFIG,
  LUMI_BASE_HEIGHT_CM,
  LUMI_DEFAULT_OUTFIT_CONFIG,
  sanitizeBodyConfig,
  sanitizeOutfitConfig,
} from './characterTypes';
import {
  type BuiltOutfitParts,
  type LoadedCustomOutfitGlb,
  buildProceduralR15Outfit,
} from './clothingEngine';

type StudioKit = ReturnType<typeof createStudioKit>;

// Pastel Roblox palette matched directly to Lumi reference sheet
const SKIN = 0xf4cab1;
const SKIN_HEX = '#f4cab1';
const RIBBON_PINK = 0xf4b6cc;
const BLOUSE_WHITE = 0xfdfcfe;
const SHOE_PINK = 0xf2b5cb;
const SHOE_SOLE_PINK = 0xf5c9d9;
const SOCK_WHITE = 0xfaf7f9;



function buildDaisy(kit: StudioKit, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const center = kit.M(kit.SPH(0.033 * scale, 10), 0xf6d358, { outline: 0.0025, roughness: 0.6 });
  center.position.z = 0.014 * scale;
  g.add(center);

  const petalGeo = kit.SPH(0.028 * scale, 10);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const p = kit.M(petalGeo, BLOUSE_WHITE, { outline: 0.002, roughness: 0.72 });
    p.scale.set(0.95, 1.32, 0.52);
    p.position.set(Math.cos(a) * 0.043 * scale, Math.sin(a) * 0.043 * scale, 0.006 * scale);
    p.rotation.z = a - Math.PI / 2;
    g.add(p);
  }
  return g;
}

function buildRibbonBow(kit: StudioKit, color: number, knotColor: number, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const knot = kit.M(kit.SPH(0.035 * scale, 12), knotColor, { outline: 0.0025, roughness: 0.62 });
  knot.scale.set(1.0, 0.9, 0.82);
  g.add(knot);

  for (const s of [-1, 1]) {
    const loop = kit.M(new THREE.TorusGeometry(0.052 * scale, 0.02 * scale, 10, 18), color, {
      outline: 0.0025,
      roughness: 0.65,
    });
    loop.position.set(s * 0.064 * scale, 0.01 * scale, 0);
    loop.scale.set(1.22, 0.86, 0.76);
    loop.rotation.z = s * 0.24;
    g.add(loop);

    const tail = kit.M(kit.RB(0.032 * scale, 0.115 * scale, 0.015 * scale, 0.006, 2), color, {
      outline: 0.002,
      roughness: 0.65,
    });
    tail.position.set(s * 0.044 * scale, -0.068 * scale, -0.008 * scale);
    tail.rotation.z = s * 0.36;
    g.add(tail);
  }
  return g;
}

export function createLumiRig(kit: StudioKit): CharacterRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const fabricBump = kit.canvasTex(
    128,
    128,
    (g, w, h) => {
      g.fillStyle = '#808080';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#909090';
      for (let y = 0; y < h; y += 4) {
        g.fillRect(0, y, w, 1.5);
      }
      g.fillStyle = '#727272';
      for (let x = 0; x < w; x += 4) {
        g.fillRect(x, 0, 1.5, h);
      }
    },
    true
  );

  // Overall dress + white blouse texture (pure pastel pink overall + white polka dots, no mint bar)
  const makeTorsoTex = (isFront: boolean) =>
    kit.canvasTex(512, 512, (g, w, h) => {
      // Soft white inner blouse
      g.fillStyle = '#fcfafc';
      g.fillRect(0, 0, w, h);

      // Pastel pink shoulder straps
      g.fillStyle = '#f2b2ca';
      g.fillRect(102, 0, 62, 140);
      g.fillRect(348, 0, 62, 140);

      // Pastel strawberry-pink overall bib body
      g.fillStyle = '#f2b2ca';
      g.fillRect(66, 126, 380, 282);

      // Crisp white polka dots on bib
      g.fillStyle = 'rgba(255, 248, 251, 0.94)';
      const dots = [
        [114, 174], [184, 166], [256, 176], [328, 166], [398, 174],
        [146, 224], [218, 218], [294, 218], [366, 224],
        [112, 276], [182, 270], [256, 278], [330, 270], [400, 276],
        [146, 328], [218, 322], [294, 322], [366, 328],
        [114, 376], [186, 370], [326, 370], [398, 376],
      ];
      for (const [dx, dy] of dots) {
        g.beginPath();
        g.arc(dx, dy, 8.5, 0, Math.PI * 2);
        g.fill();
      }

      if (isFront) {
        // Rounded white blouse collar tabs
        g.fillStyle = '#fcfafc';
        g.strokeStyle = '#e7d9e1';
        g.lineWidth = 4.5;
        for (const s of [-1, 1]) {
          g.beginPath();
          g.ellipse(256 + s * 50, 42, 54, 32, s * 0.22, 0, Math.PI * 2);
          g.fill();
          g.stroke();
        }

        // Subtle center placket + tiny white buttons
        g.fillStyle = 'rgba(255, 247, 250, 0.36)';
        g.fillRect(243, 128, 26, 278);
        for (const by of [188, 258, 328]) {
          g.fillStyle = '#fffafc';
          g.strokeStyle = '#dc9eb8';
          g.lineWidth = 3.5;
          g.beginPath();
          g.arc(256, by, 10, 0, Math.PI * 2);
          g.fill();
          g.stroke();
        }
      }

      // Waist transition band
      g.fillStyle = '#e49fb9';
      g.fillRect(0, 404, w, 6);
      const stripeCount = 12;
      const stripeW = w / stripeCount;
      for (let i = 0; i < stripeCount; i++) {
        g.fillStyle = i % 2 === 0 ? '#f6c2d7' : '#fdeaf2';
        g.fillRect(i * stripeW, 410, stripeW + 1, h - 410);
      }
    });

  const torsoFrontTex = makeTorsoTex(true);
  const torsoBackTex = makeTorsoTex(false);

  // Clean thigh skin + scalloped lace rim + pastel pink sock cuff + crisp white thigh-high socks
  const thighTex = kit.canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = SKIN_HEX;
    g.fillRect(0, 0, w, 124);

    const skShadow = g.createLinearGradient(0, 0, 0, 56);
    skShadow.addColorStop(0, 'rgba(176, 120, 102, 0.24)');
    skShadow.addColorStop(1, 'rgba(176, 120, 102, 0)');
    g.fillStyle = skShadow;
    g.fillRect(0, 0, w, 56);

    // Delicate white lace scalloped top trim on sock
    g.fillStyle = '#ffffff';
    for (let i = 0; i < 8; i++) {
      g.beginPath();
      g.arc(16 + i * 32, 122, 17, 0, Math.PI * 2);
      g.fill();
    }

    // Pastel pink top band on thigh-high sock
    g.fillStyle = '#f2bfd4';
    g.fillRect(0, 126, w, 28);
    g.fillStyle = '#fdeef4';
    g.fillRect(0, 154, w, 6);

    // Soft crisp white sock body
    g.fillStyle = '#faf7f9';
    g.fillRect(0, 160, w, h - 160);
    g.fillStyle = '#f2e8ed';
    for (const [dx, dy] of [
      [48, 196], [128, 192], [208, 196],
      [88, 232], [168, 232],
    ]) {
      g.beginPath();
      g.arc(dx, dy, 6.5, 0, Math.PI * 2);
      g.fill();
    }
  });

  const shinTex = kit.canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#faf7f9';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#f2e8ed';
    for (const [dx, dy] of [
      [48, 44], [128, 38], [208, 44],
      [88, 96], [168, 96],
      [48, 152], [128, 146], [208, 152],
      [88, 208], [168, 208],
    ]) {
      g.beginPath();
      g.arc(dx, dy, 6.5, 0, Math.PI * 2);
      g.fill();
    }
  });

  const root = new THREE.Group();
  root.name = 'Lumi';

  // ---------------- HIPS & R15 BLOCKY-BEVELED LEGS (total leg height = 1.16) ----------------
  const hips = new THREE.Group();
  hips.position.y = 1.16;
  root.add(hips);

  const legs: [THREE.Group, THREE.Group] = [new THREE.Group(), new THREE.Group()];
  const knees: [THREE.Group, THREE.Group] = [new THREE.Group(), new THREE.Group()];
  const feet: [THREE.Group, THREE.Group] = [new THREE.Group(), new THREE.Group()];

  for (const idx of [0, 1] as const) {
    const s = idx === 0 ? 1 : -1;
    const hipLeg = legs[idx];
    hipLeg.position.set(0.245 * s, 0, 0);
    hips.add(hipLeg);

    const thighMatSide = kit.softStandard(0xffffff, 0.78, 0.02, thighTex, THREE.FrontSide, fabricBump, 0.006);
    const thighMatSkin = kit.softStandard(SKIN, 0.74, 0.02);
    const thighMatSock = kit.softStandard(SOCK_WHITE, 0.78, 0.02);
    const thighGeo = track(kit.RB(0.455, 0.56, 0.475, 0.036, 2));
    const thighMesh = new THREE.Mesh(thighGeo, [
      thighMatSide,
      thighMatSide,
      thighMatSkin,
      thighMatSock,
      thighMatSide,
      thighMatSide,
    ]);
    thighMesh.position.y = -0.28;
    thighMesh.castShadow = true;
    thighMesh.receiveShadow = true;
    hipLeg.add(thighMesh);

    // Centered white daisy on pink sock band (Detail Kaus Kaki)
    const legDaisy = buildDaisy(kit, 0.78);
    legDaisy.position.set(0, -0.305, 0.24);
    hipLeg.add(legDaisy);

    // Knee pivot
    const knee = knees[idx];
    knee.position.set(0, -0.57, 0);
    hipLeg.add(knee);

    const shinGeo = track(kit.RB(0.455, 0.43, 0.475, 0.036, 2));
    const shinMesh = kit.M(shinGeo, 0xffffff, {
      outline: 0.005,
      map: shinTex,
      bumpMap: fabricBump,
      bumpScale: 0.006,
      roughness: 0.8,
    });
    shinMesh.position.y = -0.215;
    knee.add(shinMesh);

    // Foot / pastel pink sneaker with white rounded toe panel (Detail Sepatu)
    const foot = feet[idx];
    foot.position.set(0, -0.43, 0);
    knee.add(foot);

    // Pink sneaker body
    const shoeUpper = kit.M(track(kit.RB(0.46, 0.11, 0.495, 0.035, 2)), SHOE_PINK, {
      outline: 0.005,
      roughness: 0.65,
    });
    shoeUpper.position.set(0, -0.055, 0.01);
    foot.add(shoeUpper);

    // Pastel pink platform sole hitting world y = 0.00
    const sole = kit.M(track(kit.RB(0.48, 0.075, 0.525, 0.032, 2)), SHOE_SOLE_PINK, {
      outline: 0.005,
      roughness: 0.64,
    });
    sole.position.set(0, -0.122, 0.016);
    foot.add(sole);

    // Smooth white rounded toe-top panel matching Detail Sepatu
    const whiteToe = kit.M(track(kit.RB(0.39, 0.078, 0.27, 0.034, 3)), BLOUSE_WHITE, {
      outline: 0.003,
      roughness: 0.58,
    });
    whiteToe.position.set(0, -0.048, 0.13);
    foot.add(whiteToe);

    // Soft pink top arch strap over instep
    const shoeStrap = kit.M(track(kit.RB(0.43, 0.036, 0.075, 0.014, 2)), SHOE_PINK, {
      roughness: 0.62,
    });
    shoeStrap.position.set(0, -0.008, 0.03);
    foot.add(shoeStrap);
  }

  // ---------------- SHORT SOFT-PINK PLEATED SKIRT ----------------
  const skirt = new THREE.Group();
  skirt.position.set(0, 0.03, 0);
  hips.add(skirt);

  const skirtCore = kit.M(track(new THREE.CylinderGeometry(0.45, 0.55, 0.25, 24)), 0xf5c1d6, {
    roughness: 0.78,
    bumpMap: fabricBump,
    bumpScale: 0.006,
  });
  skirtCore.scale.set(1.11, 1, 0.65);
  skirtCore.position.y = -0.015;
  skirt.add(skirtCore);

  const pleatCount = 16;
  const pleatGeo = track(kit.RB(0.185, 0.28, 0.052, 0.018, 2));
  for (let i = 0; i < pleatCount; i++) {
    const a = (i / pleatCount) * Math.PI * 2;
    const pleat = kit.M(pleatGeo, i % 2 === 0 ? 0xf6c4d8 : 0xfdeaf2, {
      outline: 0.0025,
      roughness: 0.76,
      bumpMap: fabricBump,
      bumpScale: 0.005,
    });
    const rx = 0.50;
    const rz = 0.295;
    pleat.position.set(Math.sin(a) * rx, -0.018, Math.cos(a) * rz);
    pleat.rotation.y = a;
    pleat.rotation.x = -0.22;
    skirt.add(pleat);
  }

  // ---------------- R15 PROPORTIONAL TORSO (width = 1.00, height = 1.04) ----------------
  const torso = new THREE.Group();
  hips.add(torso);

  const torsoSideMat = kit.softStandard(0xf2b2ca, 0.76, 0.02, undefined, THREE.FrontSide, fabricBump, 0.006);
  const torsoTopMat = kit.softStandard(BLOUSE_WHITE, 0.76, 0.02);
  const torsoFrontMat = kit.softStandard(0xffffff, 0.76, 0.02, torsoFrontTex, THREE.FrontSide, fabricBump, 0.006);
  const torsoBackMat = kit.softStandard(0xffffff, 0.76, 0.02, torsoBackTex, THREE.FrontSide, fabricBump, 0.006);
  const torsoGeo = track(kit.RB(1.00, 1.04, 0.50, 0.055, 2));
  const torsoMesh = new THREE.Mesh(torsoGeo, [
    torsoSideMat,
    torsoSideMat,
    torsoTopMat,
    torsoSideMat,
    torsoFrontMat,
    torsoBackMat,
  ]);
  torsoMesh.position.y = 0.53;
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  torso.add(torsoMesh);

  // Center chest pastel pink bow (Detail Pita)
  const chestBow = buildRibbonBow(kit, RIBBON_PINK, 0xeb9cb8, 0.96);
  chestBow.position.set(0, 0.89, 0.266);
  torso.add(chestBow);

  // Two round pink strap buttons with soft white ring (Detail Pita)
  for (const s of [-1, 1]) {
    const btnRing = kit.M(track(kit.SPH(0.036, 12)), BLOUSE_WHITE, { roughness: 0.55 });
    btnRing.scale.set(1, 1, 0.52);
    btnRing.position.set(0.245 * s, 0.80, 0.258);
    torso.add(btnRing);

    const btnCore = kit.M(track(kit.SPH(0.028, 12)), 0xef9cb8, { outline: 0.002, roughness: 0.5 });
    btnCore.scale.set(1, 1, 0.62);
    btnCore.position.set(0.245 * s, 0.80, 0.268);
    torso.add(btnCore);
  }

  // 3 white daisies on front waist & 3 on back waist (Detail Bunga & Belakang)
  for (const x of [-0.25, 0, 0.25]) {
    const df = buildDaisy(kit, 0.98);
    df.position.set(x, 0.21, 0.264);
    torso.add(df);

    const db = buildDaisy(kit, 0.92);
    db.position.set(x, 0.21, -0.264);
    db.rotation.y = Math.PI;
    torso.add(db);
  }

  // ---------------- R15 BLOCKY-BEVELED ARMS WITH PUFFED SHORT SLEEVES ----------------
  const arms: [THREE.Group, THREE.Group] = [new THREE.Group(), new THREE.Group()];
  const elbows: [THREE.Group, THREE.Group] = [new THREE.Group(), new THREE.Group()];
  const hands: [THREE.Group, THREE.Group] = [new THREE.Group(), new THREE.Group()];

  for (const idx of [0, 1] as const) {
    const s = idx === 0 ? 1 : -1;
    const arm = arms[idx];
    arm.position.set(0.715 * s, 1.03, 0);
    torso.add(arm);

    // Puffed white short sleeve matching Depan & Samping Kiri/Kanan
    const sleeveCap = kit.M(track(kit.RB(0.43, 0.29, 0.45, 0.10, 3)), BLOUSE_WHITE, {
      outline: 0.004,
      roughness: 0.78,
      bumpMap: fabricBump,
      bumpScale: 0.005,
    });
    sleeveCap.position.set(0.01 * s, -0.135, 0);
    arm.add(sleeveCap);

    const sleeveCuff = kit.M(track(kit.RB(0.42, 0.048, 0.44, 0.018, 2)), 0xf7ecf1, {
      roughness: 0.78,
    });
    sleeveCuff.position.set(0.01 * s, -0.285, 0);
    arm.add(sleeveCuff);

    const upperArm = kit.M(track(kit.RB(0.37, 0.48, 0.39, 0.036, 2)), SKIN, {
      outline: 0.005,
      roughness: 0.72,
    });
    upperArm.position.y = -0.26;
    arm.add(upperArm);

    const elbow = elbows[idx];
    elbow.position.set(0, -0.51, 0);
    arm.add(elbow);

    const forearm = kit.M(track(kit.RB(0.365, 0.42, 0.385, 0.036, 2)), SKIN, {
      outline: 0.005,
      roughness: 0.72,
    });
    forearm.position.y = -0.21;
    elbow.add(forearm);

    const hand = hands[idx];
    hand.position.set(0, -0.435, 0);
    elbow.add(hand);

    const handBlock = kit.M(track(kit.RB(0.355, 0.23, 0.375, 0.042, 2)), SKIN, {
      outline: 0.005,
      roughness: 0.72,
    });
    handBlock.position.y = -0.11;
    hand.add(handBlock);

    const thumb = kit.M(track(kit.RB(0.105, 0.135, 0.125, 0.028, 2)), SKIN, {
      roughness: 0.72,
    });
    thumb.position.set(-0.135 * s, -0.068, 0.135);
    hand.add(thumb);
  }

  // ---------------- R15 PROPORTIONAL HEAD (tanpa leher, menyentuh torso, pivot tetap aktif) ----------------
  const head = new THREE.Group();
  head.position.y = 1.005;
  torso.add(head);

  // Note: Lumi's original outfit & skin meshes remain intact; track them so non-Lumi characters/outfits can swap cleanly
  const lumiOriginalParts: THREE.Object3D[] = [skirt, torsoMesh];
  torso.children.forEach((c) => {
    if (c !== head && c !== arms[0] && c !== arms[1] && c !== torsoMesh) lumiOriginalParts.push(c);
  });
  for (const idx of [0, 1] as const) {
    lumiOriginalParts.push(...arms[idx].children.filter((c) => c !== elbows[idx]));
    lumiOriginalParts.push(...elbows[idx].children.filter((c) => c !== hands[idx]));
    lumiOriginalParts.push(...hands[idx].children);
    lumiOriginalParts.push(...legs[idx].children.filter((c) => c !== knees[idx]));
    lumiOriginalParts.push(...knees[idx].children.filter((c) => c !== feet[idx]));
    lumiOriginalParts.push(...feet[idx].children);
  }

  const faceCanvas = document.createElement('canvas');
  faceCanvas.width = faceCanvas.height = 1024;
  const faceTex = track(new THREE.CanvasTexture(faceCanvas));
  faceTex.colorSpace = THREE.SRGBColorSpace;
  faceTex.anisotropy = 8;

  const skinMat = track(new THREE.MeshStandardMaterial({ color: SKIN, roughness: 0.72, metalness: 0.02 }));
  const faceMat = kit.softStandard(0xffffff, 0.72, 0.02, faceTex);
  let activeHeadGeo: THREE.BufferGeometry = createHeadGeometry(DEFAULT_HEAD_CONFIG);
  const initialMetrics = getHeadMetrics(DEFAULT_HEAD_CONFIG);
  const headMesh = new THREE.Mesh(activeHeadGeo, [
    skinMat,
    skinMat,
    skinMat,
    skinMat,
    faceMat,
    skinMat,
  ]);
  headMesh.position.y = initialMetrics.centerY;
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  head.add(headMesh);

  // Comic expression accent sprite beside upper-right head (Terkejut / Bingung / Marah / Panik / Takut)
  const accentCanvas = document.createElement('canvas');
  accentCanvas.width = accentCanvas.height = 128;
  const accentTex = track(new THREE.CanvasTexture(accentCanvas));
  accentTex.colorSpace = THREE.SRGBColorSpace;
  const accentMat = track(
    new THREE.SpriteMaterial({
      map: accentTex,
      transparent: true,
      depthTest: true,
    })
  );
  const accentSprite = new THREE.Sprite(accentMat);
  accentSprite.position.set(0.62, 0.76, 0.34);
  accentSprite.scale.set(0.32, 0.32, 1);
  accentSprite.visible = false;
  head.add(accentSprite);

  let currentFaceStyle: FaceStyleId = DEFAULT_FACE_STYLE;
  let currentEyeConfig: EyeCustomConfig = sanitizeEyeCustomConfig(DEFAULT_EYE_CUSTOM_CONFIG);
  let currentExpressionKey: ExpressionKey = 'netral';
  let isSpeaking = false;
  let autoBlinkEnabled = true;
  let userGazeX = 0;
  let userGazeY = 0;
  let blinkPhase = -1; // -1 inactive, 0..1 active blink cycle
  let nextBlinkTimer = 2.8;

  const currentAnim: FaceAnimState = cloneAnimState(getExpressionPreset('netral').target);
  const targetAnim: FaceAnimState = cloneAnimState(getExpressionPreset('netral').target);
  const renderAnim: FaceAnimState = cloneAnimState(currentAnim);

  let activeBodyConfig: BodyConfig = { ...DEFAULT_BODY_CONFIG };
  let activeOutfitParts: BuiltOutfitParts | null = null;

  const renderFaceNow = (state: FaceAnimState) => {
    const ctx = faceCanvas.getContext('2d');
    const effEye = currentEyeConfig.skinColor
      ? currentEyeConfig
      : { ...currentEyeConfig, skinColor: activeBodyConfig.skinColor };
    if (ctx) drawLumiFaceFromState(ctx, currentFaceStyle, state, effEye);
    faceTex.needsUpdate = true;
  };

  const applyAccent = (accent: FaceParams['accent']) => {
    const acc = accent ?? 'none';
    if (acc !== 'none') {
      const actx = accentCanvas.getContext('2d');
      if (actx) drawExpressionAccent(actx, acc);
      accentTex.needsUpdate = true;
      accentSprite.visible = true;
    } else {
      accentSprite.visible = false;
    }
  };

  const composeRenderState = (elapsedSec: number) => {
    Object.assign(renderAnim, currentAnim);

    // Apply user gaze offset combined smoothly with expression gaze
    renderAnim.gazeX = Math.max(-1, Math.min(1, currentAnim.gazeX + userGazeX));
    renderAnim.gazeY = Math.max(-1, Math.min(1, currentAnim.gazeY + userGazeY));

    // Apply natural blink closure preserving active eye design
    if (blinkPhase >= 0 && blinkPhase <= 1 && currentAnim.lidOpen > 0.14) {
      const blinkWave = Math.sin(blinkPhase * Math.PI); // smooth 0 -> 1 -> 0
      renderAnim.lidOpen = currentAnim.lidOpen * (1 - blinkWave * 0.96);
      renderAnim.closedCurve = currentAnim.closedCurve * (1 - blinkWave * 0.5);
    }

    // Apply lip-sync mouth syllable rhythm when Berbicara is active
    if (isSpeaking) {
      const syll1 = Math.max(0, Math.sin(elapsedSec * 12.5));
      const syll2 = Math.max(0, Math.sin(elapsedSec * 7.8 + 1.1));
      const vowel = 0.20 + syll1 * 0.58 + syll2 * 0.22;
      renderAnim.mouthOpen = Math.min(0.95, vowel);
      renderAnim.mouthO = Math.max(0, Math.sin(elapsedSec * 4.4)) * 0.32;
      renderAnim.mouthSmile = 0.35 + Math.sin(elapsedSec * 3.1) * 0.22;
    }
  };

  const setExpressionPreset = (key: ExpressionKey, immediate = false) => {
    const preset = getExpressionPreset(key);
    currentExpressionKey = preset.key;
    isSpeaking = Boolean(preset.speaking);
    Object.assign(targetAnim, preset.target);
    applyAccent(preset.accent);
    if (immediate) {
      Object.assign(currentAnim, preset.target);
      composeRenderState(0);
      renderFaceNow(renderAnim);
    }
  };

  const setFace = (opts: FaceParams = {}) => {
    if (opts.faceStyle) {
      currentFaceStyle = sanitizeFaceStyle(opts.faceStyle);
    }
    const next = faceParamsToAnimState(opts);
    isSpeaking = opts.mouth === 'talk';
    Object.assign(targetAnim, next);
    Object.assign(currentAnim, next);
    applyAccent(opts.accent ?? 'none');
    composeRenderState(0);
    renderFaceNow(renderAnim);
  };

  const setFaceStyle = (style: FaceStyleId) => {
    currentFaceStyle = sanitizeFaceStyle(style);
    composeRenderState(0);
    renderFaceNow(renderAnim);
  };

  const setFaceConfig = (style: FaceStyleId, custom: EyeCustomConfig) => {
    currentFaceStyle = sanitizeFaceStyle(style);
    currentEyeConfig = sanitizeEyeCustomConfig(custom);
    composeRenderState(0);
    renderFaceNow(renderAnim);
  };

  const setGaze = (gx: number, gy: number) => {
    userGazeX = Math.max(-1, Math.min(1, gx));
    userGazeY = Math.max(-1, Math.min(1, gy));
    composeRenderState(0);
    renderFaceNow(renderAnim);
  };

  const triggerBlink = () => {
    if (blinkPhase < 0 && targetAnim.lidOpen > 0.14) {
      blinkPhase = 0;
    }
  };

  const setAutoBlink = (enabled: boolean) => {
    autoBlinkEnabled = enabled;
    if (!enabled) blinkPhase = -1;
  };

  const ANIM_KEYS: Array<keyof FaceAnimState> = [
    'lidOpen', 'closedCurve', 'upperDroop', 'lowerSquint',
    'irisScale', 'pupilScale', 'tearAmount',
    'browHeight', 'browTilt', 'browAsym',
    'blushLevel', 'blushLines',
    'mouthSmile', 'mouthOpen', 'mouthO', 'mouthWavy', 'mouthFlat',
    'gazeX', 'gazeY',
  ];

  const updateFace = (dt: number, elapsedSec: number): boolean => {
    const safeDt = Math.min(0.08, Math.max(0.001, dt));
    let settling = false;

    for (const k of ANIM_KEYS) {
      const cur = currentAnim[k];
      const tgt = targetAnim[k];
      const diff = Math.abs(tgt - cur);
      if (diff > 0.003) {
        currentAnim[k] = THREE.MathUtils.damp(cur, tgt, 14, safeDt);
        settling = true;
      } else if (diff > 0) {
        currentAnim[k] = tgt;
      }
    }

    if (autoBlinkEnabled && targetAnim.lidOpen > 0.14) {
      if (blinkPhase < 0) {
        nextBlinkTimer -= safeDt;
        if (nextBlinkTimer <= 0) {
          blinkPhase = 0;
          nextBlinkTimer = 3.2 + (Math.sin(elapsedSec * 1.7) * 0.5 + 0.5) * 2.4;
        }
      }
    }

    let blinking = false;
    if (blinkPhase >= 0) {
      blinkPhase += safeDt / 0.19;
      if (blinkPhase >= 1) {
        blinkPhase = -1;
      } else {
        blinking = true;
      }
    }

    const active = settling || blinking || isSpeaking;
    if (active) {
      composeRenderState(elapsedSec);
      renderFaceNow(renderAnim);
    }
    return active;
  };

  // Initialize crisp 1024x1024 default face immediately
  setExpressionPreset(currentExpressionKey);
  Object.assign(currentAnim, targetAnim);
  composeRenderState(0);
  renderFaceNow(renderAnim);

  // ---------------- DYNAMIC HEAD, EXTERNAL GLB HAIR ONLY & OPTIONAL ACCESSORIES ----------------
  const hairAnchor = new THREE.Group();
  head.add(hairAnchor);

  const braids: [THREE.Group, THREE.Group] = [new THREE.Group(), new THREE.Group()];
  let currentHeadConfig: HeadConfig = sanitizeHeadConfig(DEFAULT_HEAD_CONFIG);
  let currentAccessories: BuiltAccessoriesResult | null = null;
  let mountedExternalInstance: LoadedExternalHairAsset | null = null;
  let lastPose: PoseParams = {};
  let outlineVisible = false;

  const applyOutlineState = () => {
    root.traverse((obj) => {
      if (obj.userData?.ol) {
        obj.visible = outlineVisible;
      }
    });
  };

  const setAppearance = (
    headCfg: HeadConfig = DEFAULT_HEAD_CONFIG,
    accCfg: AccessoryConfig = DEFAULT_ACCESSORY_CONFIG,
    external?: { asset: LoadedExternalHairAsset | null; config: ExternalHairConfig }
  ) => {
    const nextHead = sanitizeHeadConfig(headCfg);
    const nextAcc = sanitizeAccessoryConfig(accCfg);

    // 1. Rebuild head geometry only if HeadConfig changed
    if (
      nextHead.shape !== currentHeadConfig.shape ||
      nextHead.width !== currentHeadConfig.width ||
      nextHead.height !== currentHeadConfig.height ||
      nextHead.depth !== currentHeadConfig.depth ||
      nextHead.topCurve !== currentHeadConfig.topCurve ||
      nextHead.cornerRadius !== currentHeadConfig.cornerRadius
    ) {
      const nextGeo = createHeadGeometry(nextHead);
      headMesh.geometry = nextGeo;
      activeHeadGeo.dispose();
      activeHeadGeo = nextGeo;
      currentHeadConfig = nextHead;
    }

    const metrics = getHeadMetrics(nextHead);
    headMesh.position.y = metrics.centerY;
    accentSprite.position.set(metrics.halfW + 0.20, metrics.centerY + metrics.halfH, metrics.halfD * 0.9);

    // 2. Cleanly detach & dispose previous per-rig GLB hair instance & accessories
    if (mountedExternalInstance) {
      hairAnchor.remove(mountedExternalInstance.rootGroup);
      mountedExternalInstance.dispose();
      mountedExternalInstance = null;
    }
    if (currentAccessories) {
      hairAnchor.remove(currentAccessories.accessoryGroup);
      currentAccessories.dispose();
      currentAccessories = null;
    }
    while (hairAnchor.children.length > 0) {
      hairAnchor.remove(hairAnchor.children[0]);
    }

    // 3. GLB Hair Only: mount an independent per-rig clone on Head Group (hairAnchor)
    const useExternal = Boolean(external?.config.enabled && external.asset);
    if (useExternal && external?.asset) {
      const instance = cloneExternalHairInstance(external.asset);
      applyExternalHairTransform(instance, external.config, nextHead);
      hairAnchor.add(instance.rootGroup);
      mountedExternalInstance = instance;
    }

    // 4. Optional head accessories adapted to active HeadConfig
    const builtAcc = buildHeadAccessories(
      kit,
      fabricBump,
      nextHead,
      nextAcc,
      useExternal ? external?.config : null
    );
    hairAnchor.add(builtAcc.accessoryGroup);
    currentAccessories = builtAcc;

    applyOutlineState();
    pose(lastPose);
  };

  const setBodyAndOutfit = (
    rawBody: BodyConfig,
    rawOutfit: OutfitConfig,
    customGlbAsset?: LoadedCustomOutfitGlb | null
  ) => {
    const nextBody = sanitizeBodyConfig(rawBody);
    const nextOutfit = sanitizeOutfitConfig(rawOutfit, LUMI_DEFAULT_OUTFIT_CONFIG);
    activeBodyConfig = nextBody;

    // Sync head skin color on non-face sides
    skinMat.color.set(nextBody.skinColor);
    // Keep face canvas background synced if eyeConfig doesn't override it
    if (currentEyeConfig.skinColor !== nextBody.skinColor) {
      currentEyeConfig = sanitizeEyeCustomConfig({
        ...currentEyeConfig,
        skinColor: nextBody.skinColor,
      });
      composeRenderState(0);
      renderFaceNow(renderAnim);
    }

    // Apply height & body proportions cleanly without detaching head or floating feet
    const hFactor = nextBody.heightCm / LUMI_BASE_HEIGHT_CM;
    root.scale.set(
      nextBody.bodyScale.x * hFactor,
      nextBody.bodyScale.y * hFactor,
      nextBody.bodyScale.z * hFactor
    );
    torso.scale.set(
      nextBody.shoulderWidth,
      nextBody.torsoScale,
      nextBody.torsoScale * 0.45 + 0.55
    );
    head.scale.set(
      1 / Math.max(0.5, torso.scale.x),
      1 / Math.max(0.5, torso.scale.y),
      1 / Math.max(0.5, torso.scale.z)
    );
    for (const idx of [0, 1] as const) {
      arms[idx].scale.set(
        nextBody.armThickness / Math.max(0.5, torso.scale.x),
        1,
        nextBody.armThickness / Math.max(0.5, torso.scale.z)
      );
      legs[idx].scale.set(nextBody.armThickness, nextBody.legLength, nextBody.armThickness);
    }

    // Dispose any previous procedural outfit
    if (activeOutfitParts) {
      activeOutfitParts.dispose();
      activeOutfitParts = null;
    }

    const useOriginalLumiOutfit =
      nextOutfit.fullSetStyle === 'lumi_pastel_default' &&
      nextBody.skinColor.toLowerCase() === SKIN_HEX.toLowerCase() &&
      !nextOutfit.customTexture &&
      !nextOutfit.customGlb;

    lumiOriginalParts.forEach((obj) => {
      obj.visible = useOriginalLumiOutfit;
    });

    if (!useOriginalLumiOutfit) {
      activeOutfitParts = buildProceduralR15Outfit({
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
        outfit: nextOutfit,
        body: nextBody,
        customGlbAsset,
      });
    }

    applyOutlineState();
    pose(lastPose);
  };

  // ---------------- RIG POSE & EXPRESSION CONTROLLER ----------------
  const pose = (p: PoseParams = {}) => {
    lastPose = p;
    hips.position.y = (p.hipsY ?? 1.16) * activeBodyConfig.legLength + (p.y ?? 0);
    torso.rotation.set(p.tx ?? 0, p.ty ?? 0, p.tz ?? 0);
    head.rotation.set(p.hx ?? 0, p.hy ?? 0, p.hz ?? 0);

    arms[0].rotation.set(p.aLx ?? 0, p.aLy ?? 0, p.aLz ?? 0.075);
    arms[1].rotation.set(p.aRx ?? 0, p.aRy ?? 0, -(p.aRz ?? 0.075));
    elbows[0].rotation.set(p.eLx ?? 0, 0, 0);
    elbows[1].rotation.set(p.eRx ?? 0, 0, 0);

    legs[0].rotation.set(p.lL ?? 0, 0, p.lLz ?? 0);
    legs[1].rotation.set(p.lR ?? 0, 0, -(p.lRz ?? 0));
    knees[0].rotation.set(p.kL ?? 0, 0, 0);
    knees[1].rotation.set(p.kR ?? 0, 0, 0);

    if (braids[0]) braids[0].rotation.set(p.braidLx ?? 0, 0, p.braidLz ?? 0.02);
    if (braids[1]) braids[1].rotation.set(p.braidRx ?? 0, 0, -(p.braidRz ?? 0.02));
    skirt.rotation.z = p.skirtSway ?? 0;
  };

  // ---------------- REAL-TIME SECONDARY MOTION & RIG ANIMATION TEST ----------------
  const updateMotion = (dt: number, mode: MotionTestMode, elapsedSec: number) => {
    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    let targetPose: PoseParams = {};

    if (mode === 'turn_head') {
      targetPose = {
        hy: Math.sin(elapsedSec * 2.1) * 0.42,
        hx: Math.sin(elapsedSec * 1.4) * 0.08,
        hz: Math.sin(elapsedSec * 2.1) * 0.05,
        ty: Math.sin(elapsedSec * 2.1) * 0.08,
      };
    } else if (mode === 'nod') {
      targetPose = {
        hx: 0.22 + Math.sin(elapsedSec * 2.6) * 0.18,
        tx: 0.05,
      };
    } else if (mode === 'sit') {
      targetPose = {
        hipsY: 0.64,
        y: Math.sin(elapsedSec * 1.8) * 0.008,
        tx: -0.04,
        hx: Math.sin(elapsedSec * 1.2) * 0.04,
        aLx: -0.32,
        aRx: -0.32,
        aLz: 0.14,
        aRz: 0.14,
        eLx: -0.38,
        eRx: -0.38,
        lL: -1.46,
        lR: -1.46,
        kL: 1.46,
        kR: 1.46,
      };
    } else if (mode === 'sleep') {
      const breath = Math.sin(elapsedSec * 1.6) * 0.015;
      targetPose = {
        hipsY: 0.34,
        y: breath,
        tx: -Math.PI * 0.47,
        hx: 0.10,
        hz: Math.sin(elapsedSec * 0.8) * 0.04,
        aLx: -0.14,
        aRx: -0.14,
        aLz: 0.22,
        aRz: 0.22,
        lL: -Math.PI * 0.46,
        lR: -Math.PI * 0.46,
        kL: 0.08,
        kR: 0.08,
      };
    } else if (mode === 'wake') {
      const w = (Math.sin(elapsedSec * 1.35 - Math.PI * 0.5) + 1) * 0.5;
      targetPose = {
        hipsY: THREE.MathUtils.lerp(0.34, 1.16, w),
        tx: THREE.MathUtils.lerp(-Math.PI * 0.47, 0.02, w),
        hx: THREE.MathUtils.lerp(0.18, -0.04, w),
        aLx: THREE.MathUtils.lerp(-0.22, -0.45 * Math.sin(w * Math.PI), 1),
        aRx: THREE.MathUtils.lerp(-0.22, -0.45 * Math.sin(w * Math.PI), 1),
        aLz: THREE.MathUtils.lerp(0.22, 0.08, w),
        aRz: THREE.MathUtils.lerp(0.22, 0.08, w),
        lL: THREE.MathUtils.lerp(-Math.PI * 0.46, 0, w),
        lR: THREE.MathUtils.lerp(-Math.PI * 0.46, 0, w),
        kL: THREE.MathUtils.lerp(0.08, 0, w),
        kR: THREE.MathUtils.lerp(0.08, 0, w),
      };
    } else if (mode === 'walk') {
      const w = elapsedSec * 5.4;
      const s = Math.sin(w);
      targetPose = {
        y: Math.abs(Math.cos(w)) * 0.045,
        tx: 0.04,
        ty: s * 0.06,
        hy: -s * 0.04,
        aLx: s * 0.36,
        aRx: -s * 0.36,
        eLx: -0.18 + Math.max(0, -s) * 0.12,
        eRx: -0.18 + Math.max(0, s) * 0.12,
        lL: -s * 0.42,
        lR: s * 0.42,
        kL: Math.max(0, s) * 0.45,
        kR: Math.max(0, -s) * 0.45,
        skirtSway: s * 0.03,
      };
    } else if (mode === 'run') {
      const r = elapsedSec * 9.2;
      const s = Math.sin(r);
      targetPose = {
        y: Math.abs(Math.cos(r)) * 0.11,
        tx: 0.14,
        ty: s * 0.10,
        hx: -0.06,
        aLx: s * 0.68,
        aRx: -s * 0.68,
        eLx: -0.78,
        eRx: -0.78,
        lL: -s * 0.72,
        lR: s * 0.72,
        kL: Math.max(0, s) * 0.85,
        kR: Math.max(0, -s) * 0.85,
        skirtSway: s * 0.05,
      };
    } else if (mode === 'jump') {
      const cycle = (elapsedSec * 1.35) % 1;
      const airArc = Math.max(0, Math.sin(cycle * Math.PI));
      const crouch = cycle > 0.86 ? (cycle - 0.86) / 0.14 : 0;
      targetPose = {
        y: airArc * 0.56 - crouch * 0.08,
        tx: 0.05 - airArc * 0.04,
        aLx: -airArc * 0.55,
        aRx: -airArc * 0.55,
        aLz: 0.08 + airArc * 0.42,
        aRz: 0.08 + airArc * 0.42,
        lL: -airArc * 0.18 + crouch * 0.25,
        lR: -airArc * 0.12 + crouch * 0.25,
        kL: airArc * 0.42 + crouch * 0.45,
        kR: airArc * 0.35 + crouch * 0.45,
      };
    } else {
      // Gentle breathing idle
      targetPose = {
        y: Math.sin(elapsedSec * 2.0) * 0.012,
        hx: Math.sin(elapsedSec * 1.1) * 0.02,
      };
    }

    pose(targetPose);
  };

  // Initialize cleanly without any built-in hair (GLB Hair Only)
  setAppearance(DEFAULT_HEAD_CONFIG, DEFAULT_ACCESSORY_CONFIG);

  return {
    name: 'Lumi',
    root,
    hips,
    torso,
    head,
    arms,
    elbows,
    hands,
    legs,
    knees,
    feet,
    braids,
    skirt,
    pose,
    face: setFace,
    setFaceStyle,
    setFaceConfig,
    setExpressionPreset,
    setGaze,
    triggerBlink,
    setAutoBlink,
    updateFace,
    setAppearance,
    setBodyAndOutfit,
    updateMotion,
    setOutline: (visible: boolean) => {
      outlineVisible = visible;
      kit.setOutlineVisible(visible);
      applyOutlineState();
    },
    dispose: () => {
      if (activeOutfitParts) {
        activeOutfitParts.dispose();
        activeOutfitParts = null;
      }
      if (mountedExternalInstance) {
        hairAnchor.remove(mountedExternalInstance.rootGroup);
        mountedExternalInstance.dispose();
        mountedExternalInstance = null;
      }
      if (currentAccessories) {
        currentAccessories.dispose();
        currentAccessories = null;
      }
      activeHeadGeo.dispose();
      disposables.forEach((d) => d.dispose());
    },
  };
}
