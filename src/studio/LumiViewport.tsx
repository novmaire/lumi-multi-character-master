import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  type CharacterRig,
  type FaceParams,
  type MotionTestMode,
  createPlainStudioEnvironment,
  createStudioKit,
  detectSoftwareGl,
} from './engine';
import { createLumiRig } from './lumi';
import { type HeadConfig, DEFAULT_HEAD_CONFIG } from './headEngine';
import { type AccessoryConfig, DEFAULT_ACCESSORY_CONFIG } from './accessoriesEngine';
import {
  type ExternalHairConfig,
  type LoadedExternalHairAsset,
  DEFAULT_EXTERNAL_HAIR_CONFIG,
} from './gltfHairLoader';
import {
  type ExpressionKey,
  type EyeCustomConfig,
  type FaceStyleId,
  DEFAULT_EYE_CUSTOM_CONFIG,
  DEFAULT_FACE_STYLE,
} from './faceEngine';
import {
  type BodyConfig,
  type OutfitConfig,
  DEFAULT_BODY_CONFIG,
  LUMI_DEFAULT_OUTFIT_CONFIG,
} from './characterTypes';
import type { LoadedCustomOutfitGlb } from './clothingEngine';

export interface PresetViewOptions {
  polarRad?: number;
  distance?: number;
  target?: [number, number, number];
}

export interface ViewportActorSpec {
  actorId: string;
  characterId: string;
  x: number;
  y: number;
  z: number;
  rotYDeg: number;
  head: HeadConfig;
  accessories: AccessoryConfig;
  faceStyle: FaceStyleId;
  eyeConfig: EyeCustomConfig;
  expression: ExpressionKey;
  gaze: { x: number; y: number };
  autoBlink: boolean;
  motionMode: MotionTestMode;
  body: BodyConfig;
  outfit: OutfitConfig;
  customOutfitGlbAsset?: LoadedCustomOutfitGlb | null;
  externalHair: { asset: LoadedExternalHairAsset | null; config: ExternalHairConfig };
}

export interface LumiViewportHandle {
  resetCamera: () => void;
  orbitBy: (deltaAzimuthRad: number) => void;
  setPresetView: (azimuthRad: number, options?: PresetViewOptions) => void;
  zoomBy: (scale: number) => void;
  setExpression: (face: FaceParams) => void;
  setExpressionPreset: (key: ExpressionKey) => void;
  setFaceStyle: (style: FaceStyleId) => void;
  setFaceConfig: (style: FaceStyleId, custom: EyeCustomConfig) => void;
  setGaze: (gx: number, gy: number) => void;
  triggerBlink: () => void;
  setAutoBlink: (enabled: boolean) => void;
  setAppearance: (
    head: HeadConfig,
    accessories: AccessoryConfig,
    external?: { asset: LoadedExternalHairAsset | null; config: ExternalHairConfig }
  ) => void;
  setBodyAndOutfit: (
    body: BodyConfig,
    outfit: OutfitConfig,
    customGlbAsset?: LoadedCustomOutfitGlb | null
  ) => void;
  setStageActors: (actors: ViewportActorSpec[] | null) => void;
  setMotionMode: (mode: MotionTestMode) => void;
  setOutline: (visible: boolean) => void;
  captureSnapshot: () => string | null;
  startVideoRecording: () => Promise<void>;
  stopVideoRecording: () => Promise<Blob | null>;
  getCameraPose: () => { pos: [number, number, number]; target: [number, number, number] } | null;
  setCameraPose: (pos: [number, number, number], target: [number, number, number]) => void;
}

interface LumiViewportProps {
  initialHead?: HeadConfig;
  initialAccessories?: AccessoryConfig;
  initialFaceStyle?: FaceStyleId;
  initialFaceConfig?: EyeCustomConfig;
  initialExpression?: ExpressionKey;
  initialGaze?: { x: number; y: number };
  initialAutoBlink?: boolean;
  initialMotionMode?: MotionTestMode;
  initialOutline?: boolean;
  initialBody?: BodyConfig;
  initialOutfit?: OutfitConfig;
  initialCustomOutfitGlb?: LoadedCustomOutfitGlb | null;
  initialExternal?: { asset: LoadedExternalHairAsset | null; config: ExternalHairConfig };
  initialStageActors?: ViewportActorSpec[] | null;
  initialCamera?: { pos: [number, number, number]; target: [number, number, number] };
  onReady?: () => void;
  onCameraChange?: (azimuthDeg: number, distance: number) => void;
  onCameraPoseChange?: (
    pos: [number, number, number],
    target: [number, number, number],
    isUserAdjustment?: boolean
  ) => void;
}

export const LumiViewport = forwardRef<LumiViewportHandle, LumiViewportProps>(function LumiViewport(
  {
    initialHead,
    initialAccessories,
    initialFaceStyle,
    initialFaceConfig,
    initialExpression,
    initialGaze,
    initialAutoBlink,
    initialMotionMode,
    initialOutline,
    initialBody,
    initialOutfit,
    initialCustomOutfitGlb,
    initialExternal,
    initialStageActors,
    initialCamera,
    onReady,
    onCameraChange,
    onCameraPoseChange,
  },
  ref
) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  const initialHeadRef = useRef(initialHead ?? DEFAULT_HEAD_CONFIG);
  const initialAccRef = useRef(initialAccessories ?? DEFAULT_ACCESSORY_CONFIG);
  const initialFaceStyleRef = useRef(initialFaceStyle ?? DEFAULT_FACE_STYLE);
  const initialFaceConfigRef = useRef(initialFaceConfig ?? DEFAULT_EYE_CUSTOM_CONFIG);
  const initialExpressionRef = useRef<ExpressionKey>(initialExpression ?? 'netral');
  const initialGazeRef = useRef(initialGaze ?? { x: 0, y: 0 });
  const initialAutoBlinkRef = useRef(initialAutoBlink ?? true);
  const initialMotionModeRef = useRef<MotionTestMode>(initialMotionMode ?? 'idle');
  const initialOutlineRef = useRef(initialOutline ?? false);
  const initialBodyRef = useRef(initialBody ?? DEFAULT_BODY_CONFIG);
  const initialOutfitRef = useRef(initialOutfit ?? LUMI_DEFAULT_OUTFIT_CONFIG);
  const initialCustomOutfitGlbRef = useRef(initialCustomOutfitGlb ?? null);
  const initialExternalRef = useRef(
    initialExternal ?? { asset: null, config: DEFAULT_EXTERNAL_HAIR_CONFIG }
  );
  const initialStageActorsRef = useRef<ViewportActorSpec[] | null>(initialStageActors ?? null);
  const initialCameraRef = useRef(initialCamera ?? null);
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;
  const onCameraChangeRef = useRef(onCameraChange);
  onCameraChangeRef.current = onCameraChange;
  const onCameraPoseChangeRef = useRef(onCameraPoseChange);
  onCameraPoseChangeRef.current = onCameraPoseChange;

  const actionsRef = useRef<{
    resetCamera: () => void;
    orbitBy: (deltaAzimuthRad: number) => void;
    setPresetView: (azimuthRad: number, options?: PresetViewOptions) => void;
    zoomBy: (scale: number) => void;
    setExpression: (face: FaceParams) => void;
    setExpressionPreset: (key: ExpressionKey) => void;
    setFaceStyle: (style: FaceStyleId) => void;
    setFaceConfig: (style: FaceStyleId, custom: EyeCustomConfig) => void;
    setGaze: (gx: number, gy: number) => void;
    triggerBlink: () => void;
    setAutoBlink: (enabled: boolean) => void;
    setAppearance: (
      head: HeadConfig,
      accessories: AccessoryConfig,
      external?: { asset: LoadedExternalHairAsset | null; config: ExternalHairConfig }
    ) => void;
    setBodyAndOutfit: (
      body: BodyConfig,
      outfit: OutfitConfig,
      customGlbAsset?: LoadedCustomOutfitGlb | null
    ) => void;
    setStageActors: (actors: ViewportActorSpec[] | null) => void;
    setMotionMode: (mode: MotionTestMode) => void;
    setOutline: (visible: boolean) => void;
    captureSnapshot: () => string | null;
    startVideoRecording: () => Promise<void>;
    stopVideoRecording: () => Promise<Blob | null>;
    getCameraPose: () => { pos: [number, number, number]; target: [number, number, number] } | null;
    setCameraPose: (pos: [number, number, number], target: [number, number, number]) => void;
  } | null>(null);

  useImperativeHandle(ref, () => ({
    resetCamera: () => actionsRef.current?.resetCamera(),
    orbitBy: (delta) => actionsRef.current?.orbitBy(delta),
    setPresetView: (az, opts) => actionsRef.current?.setPresetView(az, opts),
    zoomBy: (scale) => actionsRef.current?.zoomBy(scale),
    setExpression: (face) => actionsRef.current?.setExpression(face),
    setExpressionPreset: (key) => actionsRef.current?.setExpressionPreset(key),
    setFaceStyle: (style) => actionsRef.current?.setFaceStyle(style),
    setFaceConfig: (style, custom) => actionsRef.current?.setFaceConfig(style, custom),
    setGaze: (gx, gy) => actionsRef.current?.setGaze(gx, gy),
    triggerBlink: () => actionsRef.current?.triggerBlink(),
    setAutoBlink: (enabled) => actionsRef.current?.setAutoBlink(enabled),
    setAppearance: (head, acc, ext) => actionsRef.current?.setAppearance(head, acc, ext),
    setBodyAndOutfit: (body, outfit, glb) => actionsRef.current?.setBodyAndOutfit(body, outfit, glb),
    setStageActors: (actors) => actionsRef.current?.setStageActors(actors),
    setMotionMode: (mode) => actionsRef.current?.setMotionMode(mode),
    setOutline: (visible) => actionsRef.current?.setOutline(visible),
    captureSnapshot: () => actionsRef.current?.captureSnapshot() ?? null,
    startVideoRecording: () => actionsRef.current?.startVideoRecording() ?? Promise.resolve(),
    stopVideoRecording: () => actionsRef.current?.stopVideoRecording() ?? Promise.resolve(null),
    getCameraPose: () => actionsRef.current?.getCameraPose() ?? null,
    setCameraPose: (pos, target) => actionsRef.current?.setCameraPose(pos, target),
  }));

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        preserveDrawingBuffer: true,
        powerPreference: 'high-performance',
      });
    } catch (err) {
      setWebglError(err instanceof Error ? err.message : 'WebGL renderer could not be initialized.');
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.96;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const aspect = width / height;
    const camera = new THREE.PerspectiveCamera(36, aspect, 0.1, 100);

    const getDefaultDistance = (asp: number) => (asp < 0.72 ? 6.6 : 5.85);
    const defaultTarget = new THREE.Vector3(0, 1.56, 0);
    const initialDist = getDefaultDistance(aspect);
    const restoredCam = initialCameraRef.current;
    if (restoredCam) {
      camera.position.set(restoredCam.pos[0], restoredCam.pos[1], restoredCam.pos[2]);
    } else {
      camera.position.set(0, 1.64, initialDist);
    }

    const disposeStudioEnv = createPlainStudioEnvironment(scene, renderer, isSoftwareGl);
    const kit = createStudioKit(renderer);

    // Primary solo rig (used in Karakter tab & single-character Preview)
    const lumi: CharacterRig = createLumiRig(kit);
    lumi.pose();
    lumi.setFaceConfig?.(initialFaceStyleRef.current, initialFaceConfigRef.current);
    lumi.setExpressionPreset?.(initialExpressionRef.current, true);
    lumi.setGaze?.(initialGazeRef.current.x, initialGazeRef.current.y);
    lumi.setAutoBlink?.(initialAutoBlinkRef.current);
    lumi.setAppearance?.(
      initialHeadRef.current,
      initialAccRef.current,
      initialExternalRef.current
    );
    lumi.setBodyAndOutfit?.(
      initialBodyRef.current,
      initialOutfitRef.current,
      initialCustomOutfitGlbRef.current
    );
    lumi.setOutline(initialOutlineRef.current);
    scene.add(lumi.root);

    // Multi-cast actor rigs map (shared WebGLRenderer & Scene — zero parallel render loops!)
    const multiRigs = new Map<
      string,
      { rig: CharacterRig; motionMode: MotionTestMode }
    >();
    let multiModeActive = false;

    const applyStageActorsList = (actors: ViewportActorSpec[] | null) => {
      if (!actors || actors.length === 0) {
        multiModeActive = false;
        lumi.root.visible = true;
        multiRigs.forEach((entry) => {
          scene.remove(entry.rig.root);
          entry.rig.dispose();
        });
        multiRigs.clear();
        return;
      }

      multiModeActive = true;
      lumi.root.visible = false;
      const incomingIds = new Set(actors.map((a) => a.actorId));

      for (const [actorId, entry] of multiRigs.entries()) {
        if (!incomingIds.has(actorId)) {
          scene.remove(entry.rig.root);
          entry.rig.dispose();
          multiRigs.delete(actorId);
        }
      }

      for (const spec of actors) {
        let entry = multiRigs.get(spec.actorId);
        if (!entry) {
          const rig = createLumiRig(kit);
          scene.add(rig.root);
          entry = { rig, motionMode: spec.motionMode };
          multiRigs.set(spec.actorId, entry);
        }
        entry.motionMode = spec.motionMode;
        const { rig } = entry;
        rig.root.position.set(spec.x, spec.y, spec.z);
        rig.root.rotation.y = THREE.MathUtils.degToRad(spec.rotYDeg);
        rig.setFaceConfig?.(spec.faceStyle, spec.eyeConfig);
        rig.setExpressionPreset?.(spec.expression, true);
        rig.setGaze?.(spec.gaze.x, spec.gaze.y);
        rig.setAutoBlink?.(spec.autoBlink);
        rig.setAppearance?.(spec.head, spec.accessories, spec.externalHair);
        rig.setBodyAndOutfit?.(spec.body, spec.outfit, spec.customOutfitGlbAsset);
        rig.setOutline(initialOutlineRef.current);
        rig.pose();
      }
    };

    if (initialStageActorsRef.current && initialStageActorsRef.current.length > 0) {
      applyStageActorsList(initialStageActorsRef.current);
    }

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const controls = new OrbitControls(camera, renderer.domElement);
    if (restoredCam) {
      controls.target.set(restoredCam.target[0], restoredCam.target[1], restoredCam.target[2]);
    } else {
      controls.target.copy(defaultTarget);
    }
    controls.enablePan = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.rotateSpeed = 0.85;
    controls.zoomSpeed = 0.9;
    controls.minDistance = 1.15;
    controls.maxDistance = 12.5;
    controls.minAzimuthAngle = -Infinity;
    controls.maxAzimuthAngle = Infinity;
    controls.minPolarAngle = 0.22;
    controls.maxPolarAngle = Math.PI * 0.495;
    controls.update();

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;

    let activeRecorder: MediaRecorder | null = null;
    let recordedChunks: Blob[] = [];
    let recordingStopResolve: ((blob: Blob | null) => void) | null = null;

    let transition: {
      active: boolean;
      goalPos: THREE.Vector3;
      goalTarget: THREE.Vector3;
    } = {
      active: false,
      goalPos: camera.position.clone(),
      goalTarget: controls.target.clone(),
    };

    const roundPose = (posVec: THREE.Vector3, targetVec: THREE.Vector3) => {
      const p: [number, number, number] = [
        Number(posVec.x.toFixed(4)),
        Number(posVec.y.toFixed(4)),
        Number(posVec.z.toFixed(4)),
      ];
      const t: [number, number, number] = [
        Number(targetVec.x.toFixed(4)),
        Number(targetVec.y.toFixed(4)),
        Number(targetVec.z.toFixed(4)),
      ];
      return { p, t, key: `${p.join(',')}|${t.join(',')}` };
    };

    let lastEmittedCamKey = roundPose(camera.position, controls.target).key;
    let scriptedMoveActive = false;
    let userCameraInputActive = false;
    let mountSettling = true;

    const emitCameraPose = (
      posVec: THREE.Vector3 = camera.position,
      targetVec: THREE.Vector3 = controls.target,
      isUserAdjustment = false
    ) => {
      const { p, t, key } = roundPose(posVec, targetVec);
      if (key === lastEmittedCamKey) return;
      lastEmittedCamKey = key;
      onCameraPoseChangeRef.current?.(p, t, isUserAdjustment);
    };

    const emitCameraStats = () => {
      const offset = camera.position.clone().sub(controls.target);
      const dist = offset.length();
      let az = (Math.atan2(offset.x, offset.z) * 180) / Math.PI;
      if (az < 0) az += 360;
      onCameraChangeRef.current?.(Math.round(az), Number(dist.toFixed(2)));
    };

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    let lastClock = performance.now();
    let motionMode: MotionTestMode = initialMotionModeRef.current;
    let motionElapsed = 0;
    let faceElapsed = 0;
    let camEmitTimer = 0;

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = window.requestAnimationFrame((now) => {
        if (disposed) return;
        renderDirty = false;
        const dt = Math.min(0.08, Math.max(0.001, (now - lastClock) / 1000));
        lastClock = now;
        faceElapsed += dt;

        if (multiModeActive) {
          motionElapsed += dt;
          multiRigs.forEach((entry) => {
            if (entry.rig.updateFace?.(dt, faceElapsed)) {
              renderDirty = true;
            }
            if (entry.motionMode !== 'idle') {
              entry.rig.updateMotion?.(dt, entry.motionMode, motionElapsed);
              renderDirty = true;
            } else {
              entry.rig.updateMotion?.(dt, 'idle', faceElapsed);
            }
          });
          if (activeRecorder && activeRecorder.state === 'recording') {
            renderDirty = true;
          }
        } else {
          if (lumi.updateFace?.(dt, faceElapsed)) {
            renderDirty = true;
          }
          if (motionMode !== 'idle') {
            motionElapsed += dt;
            lumi.updateMotion?.(dt, motionMode, motionElapsed);
            renderDirty = true;
          }
          if (activeRecorder && activeRecorder.state === 'recording') {
            renderDirty = true;
          }
        }

        if (transition.active) {
          if (isSoftwareGl) {
            camera.position.copy(transition.goalPos);
            controls.target.copy(transition.goalTarget);
            transition.active = false;
            emitCameraPose(camera.position, controls.target, false);
          } else {
            const alpha = 1 - Math.exp(-10 * dt);
            camera.position.lerp(transition.goalPos, alpha);
            controls.target.lerp(transition.goalTarget, alpha);
            if (
              camera.position.distanceTo(transition.goalPos) < 0.01 &&
              controls.target.distanceTo(transition.goalTarget) < 0.01
            ) {
              camera.position.copy(transition.goalPos);
              controls.target.copy(transition.goalTarget);
              transition.active = false;
              emitCameraPose(camera.position, controls.target, false);
            } else {
              renderDirty = true;
            }
          }
        }

        const changed = controls.update();
        if (mountSettling) {
          mountSettling = false;
          if (!userCameraInputActive && !transition.active) {
            lastEmittedCamKey = roundPose(camera.position, controls.target).key;
          }
        }
        if (changed && !isSoftwareGl) {
          renderDirty = true;
        }

        renderer.render(scene, camera);
        emitCameraStats();

        const done = () => {
          renderBusy = false;
          if (renderDirty && !disposed) {
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    const handleControlStart = () => {
      transition.active = false;
      scriptedMoveActive = false;
      userCameraInputActive = true;
      mountSettling = false;
    };
    const handleControlChange = () => {
      requestRender();
      if (!mountSettling && userCameraInputActive && !transition.active && !scriptedMoveActive) {
        window.clearTimeout(camEmitTimer);
        camEmitTimer = window.setTimeout(() => {
          if (!disposed) emitCameraPose(camera.position, controls.target, true);
        }, 120);
      }
    };
    const handleControlEnd = () => {
      window.clearTimeout(camEmitTimer);
      if (!mountSettling && userCameraInputActive && !transition.active && !scriptedMoveActive) {
        emitCameraPose(camera.position, controls.target, true);
      }
    };
    controls.addEventListener('start', handleControlStart);
    controls.addEventListener('change', handleControlChange);
    controls.addEventListener('end', handleControlEnd);

    const handleResize = () => {
      if (!container || disposed) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('WebGL context lost. Reload or reset to restore the 3D studio.');
    };
    const handleContextRestored = () => {
      setWebglError(null);
      requestRender();
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const spherical = new THREE.Spherical();
    actionsRef.current = {
      resetCamera: () => {
        const dist = getDefaultDistance(camera.aspect);
        const goalPos = new THREE.Vector3(0, 1.64, dist);
        const goalTarget = defaultTarget.clone();
        scriptedMoveActive = true;
        transition = {
          active: true,
          goalPos,
          goalTarget,
        };
        emitCameraPose(goalPos, goalTarget, false);
        requestRender();
      },
      orbitBy: (deltaAzimuthRad: number) => {
        const offset = camera.position.clone().sub(controls.target);
        spherical.setFromVector3(offset);
        spherical.theta += deltaAzimuthRad;
        const nextPos = new THREE.Vector3().setFromSpherical(spherical).add(controls.target);
        const goalTarget = controls.target.clone();
        scriptedMoveActive = true;
        transition = {
          active: true,
          goalPos: nextPos,
          goalTarget,
        };
        emitCameraPose(nextPos, goalTarget, false);
        requestRender();
      },
      setPresetView: (azimuthRad: number, options: PresetViewOptions = {}) => {
        const nextTarget = options.target
          ? new THREE.Vector3(...options.target)
          : defaultTarget.clone();
        const nextRadius = options.distance ?? getDefaultDistance(camera.aspect);
        const polarRad = options.polarRad ?? Math.PI * 0.485;
        spherical.radius = Math.max(controls.minDistance, Math.min(controls.maxDistance, nextRadius));
        spherical.theta = azimuthRad;
        spherical.phi = Math.max(controls.minPolarAngle, Math.min(controls.maxPolarAngle, polarRad));
        const nextPos = new THREE.Vector3().setFromSpherical(spherical).add(nextTarget);
        scriptedMoveActive = true;
        transition = {
          active: true,
          goalPos: nextPos,
          goalTarget: nextTarget,
        };
        emitCameraPose(nextPos, nextTarget, false);
        requestRender();
      },
      zoomBy: (scale: number) => {
        const offset = camera.position.clone().sub(controls.target);
        spherical.setFromVector3(offset);
        spherical.radius = Math.max(
          controls.minDistance,
          Math.min(controls.maxDistance, spherical.radius * scale)
        );
        const nextPos = new THREE.Vector3().setFromSpherical(spherical).add(controls.target);
        const goalTarget = controls.target.clone();
        scriptedMoveActive = true;
        transition = {
          active: true,
          goalPos: nextPos,
          goalTarget,
        };
        emitCameraPose(nextPos, goalTarget, false);
        requestRender();
      },
      setExpression: (face: FaceParams) => {
        lumi.face(face);
        requestRender();
      },
      setExpressionPreset: (key: ExpressionKey) => {
        lumi.setExpressionPreset?.(key);
        requestRender();
      },
      setFaceStyle: (style: FaceStyleId) => {
        lumi.setFaceStyle?.(style);
        requestRender();
      },
      setFaceConfig: (style: FaceStyleId, custom: EyeCustomConfig) => {
        lumi.setFaceConfig?.(style, custom);
        requestRender();
      },
      setGaze: (gx: number, gy: number) => {
        lumi.setGaze?.(gx, gy);
        requestRender();
      },
      triggerBlink: () => {
        lumi.triggerBlink?.();
        multiRigs.forEach((e) => e.rig.triggerBlink?.());
        requestRender();
      },
      setAutoBlink: (enabled: boolean) => {
        lumi.setAutoBlink?.(enabled);
        requestRender();
      },
      setAppearance: (head, accessories, external) => {
        lumi.setAppearance?.(head, accessories, external);
        requestRender();
      },
      setBodyAndOutfit: (body, outfit, customGlbAsset) => {
        lumi.setBodyAndOutfit?.(body, outfit, customGlbAsset);
        requestRender();
      },
      setStageActors: (actors) => {
        applyStageActorsList(actors);
        requestRender();
      },
      setMotionMode: (mode: MotionTestMode) => {
        motionMode = mode;
        if (mode === 'idle') {
          motionElapsed = 0;
          lumi.pose();
          lumi.updateMotion?.(0.016, 'idle', 0);
        }
        requestRender();
      },
      setOutline: (visible: boolean) => {
        lumi.setOutline(visible);
        multiRigs.forEach((e) => e.rig.setOutline(visible));
        requestRender();
      },
      captureSnapshot: () => {
        renderer.render(scene, camera);
        return renderer.domElement.toDataURL('image/png');
      },
      startVideoRecording: async () => {
        if (
          typeof MediaRecorder === 'undefined' ||
          typeof renderer.domElement.captureStream !== 'function'
        ) {
          throw new Error(
            'Browser/iframe saat ini belum mendukung MediaRecorder captureStream() untuk ekspor video.'
          );
        }
        if (activeRecorder && activeRecorder.state === 'recording') return;
        recordedChunks = [];
        const stream = renderer.domElement.captureStream(30);
        const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
          ? 'video/webm;codecs=vp9'
          : MediaRecorder.isTypeSupported('video/webm')
          ? 'video/webm'
          : '';
        const recorder = mime
          ? new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 4_500_000 })
          : new MediaRecorder(stream);
        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) recordedChunks.push(ev.data);
        };
        recorder.onstop = () => {
          const outBlob =
            recordedChunks.length > 0
              ? new Blob(recordedChunks, { type: mime || 'video/webm' })
              : null;
          recordedChunks = [];
          activeRecorder = null;
          const resolver = recordingStopResolve;
          recordingStopResolve = null;
          resolver?.(outBlob);
        };
        activeRecorder = recorder;
        recorder.start(150);
        requestRender();
      },
      stopVideoRecording: async () => {
        if (!activeRecorder || activeRecorder.state !== 'recording') return null;
        return new Promise<Blob | null>((resolve) => {
          recordingStopResolve = resolve;
          activeRecorder?.stop();
        });
      },
      getCameraPose: () => {
        const posVec = transition.active ? transition.goalPos : camera.position;
        const targetVec = transition.active ? transition.goalTarget : controls.target;
        return {
          pos: [
            Number(posVec.x.toFixed(4)),
            Number(posVec.y.toFixed(4)),
            Number(posVec.z.toFixed(4)),
          ],
          target: [
            Number(targetVec.x.toFixed(4)),
            Number(targetVec.y.toFixed(4)),
            Number(targetVec.z.toFixed(4)),
          ],
        };
      },
      setCameraPose: (pos: [number, number, number], target: [number, number, number]) => {
        const goalPos = new THREE.Vector3(pos[0], pos[1], pos[2]);
        const goalTarget = new THREE.Vector3(target[0], target[1], target[2]);
        scriptedMoveActive = true;
        transition = {
          active: true,
          goalPos,
          goalTarget,
        };
        emitCameraPose(goalPos, goalTarget, false);
        requestRender();
      },
    };

    let autoBlinkInterval = 0;
    if (!isSoftwareGl) {
      autoBlinkInterval = window.setInterval(() => {
        if (!disposed) {
          lumi.triggerBlink?.();
          multiRigs.forEach((e) => e.rig.triggerBlink?.());
          requestRender();
        }
      }, 4200);
    }

    requestRender();
    onReadyRef.current?.();

    return () => {
      disposed = true;
      window.clearInterval(autoBlinkInterval);
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.clearTimeout(camEmitTimer);
      if (activeRecorder && activeRecorder.state === 'recording') {
        try {
          activeRecorder.stop();
        } catch {
          // ignore
        }
      }
      resizeObserver.disconnect();
      controls.removeEventListener('start', handleControlStart);
      controls.removeEventListener('change', handleControlChange);
      controls.removeEventListener('end', handleControlEnd);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      multiRigs.forEach((entry) => {
        scene.remove(entry.rig.root);
        entry.rig.dispose();
      });
      multiRigs.clear();
      lumi.dispose();
      kit.dispose();
      disposeStudioEnv();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      actionsRef.current = null;
    };
  }, []);

  if (webglError) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-[#0D0D10] text-white p-6 text-center">
        <p className="text-sm font-semibold text-rose-400">3D Viewport Unavailable</p>
        <p className="text-xs text-zinc-400 mt-1 max-w-sm">{webglError}</p>
      </div>
    );
  }

  return <div ref={mountRef} className="w-full h-full select-none cursor-grab active:cursor-grabbing" />;
});
