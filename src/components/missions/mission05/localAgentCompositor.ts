import {
  FaceLandmarker,
  FilesetResolver,
  type NormalizedLandmark,
} from '@mediapipe/tasks-vision';
import {
  MISSION_05_ASSETS,
  type Mission05CapturedPhoto,
} from '../../../config/mission05Data';

/**
 * Pure browser-local HTML5 Canvas + on-device MediaPipe FaceLandmarker compositor for Mission 05.
 *
 * Strict photo integrity & privacy guarantees:
 * - 100% on-device execution using local `/mediapipe/wasm` & `/mediapipe/face_landmarker.task`.
 * - ZERO Gemini API, ZERO paid APIs, ZERO external photo uploads, ZERO localStorage persistence.
 * - Preserves the student's original photo 100% untouched: NO color grading, NO brightness/contrast/
 *   saturation adjustment, NO background replacement, NO skin smoothing/beautification, NO suit overlay,
 *   NO facial reshaping. ONLY sleek formal black spy sunglasses aligned automatically to both eyes.
 * - Strict multi-factor validation (eye detection, inter-eye distance, roll angle, yaw symmetry,
 *   nose/mouth clearance, portrait bounds). Never fabricates a broken composite when detection fails.
 */

/** Exact portrait output canvas matching 2x resolution of the GOMY ID card photo window (446x553) */
export const PORTRAIT_OUTPUT_WIDTH = 892;
export const PORTRAIT_OUTPUT_HEIGHT = 1106;

/** Pixel-measured photo window bounds inside the 1536x1024 GOMY ID Card template */
export const ID_CARD_WIDTH = 1536;
export const ID_CARD_HEIGHT = 1024;
export const ID_CARD_PHOTO_WINDOW = {
  x: 94,
  y: 270,
  width: 450,
  height: 556,
} as const;

export type SunglassesComposeFailureReason =
  | 'detector-unavailable'
  | 'no-face'
  | 'eyes-not-detected'
  | 'angle-unsuitable'
  | 'out-of-bounds'
  | 'canvas-error';

export interface AutoSunglassesMetrics {
  readonly eyeDistancePx: number;
  readonly rollDeg: number;
  readonly glassesWidthPx: number;
  readonly glassesHeightPx: number;
}

export type AutoSunglassesResult =
  | {
      readonly ok: true;
      readonly portrait: Mission05CapturedPhoto;
      readonly metrics: AutoSunglassesMetrics;
    }
  | {
      readonly ok: false;
      readonly reason: SunglassesComposeFailureReason;
    };

export interface ComposedIdCardResult {
  readonly blobUrl: string;
  readonly width: number;
  readonly height: number;
  readonly hasTransparentExterior: boolean;
}

interface Point2D {
  readonly x: number;
  readonly y: number;
}

interface ComputedSunglassesPlacement {
  readonly centerX: number;
  readonly centerY: number;
  readonly width: number;
  readonly height: number;
  readonly rollRad: number;
  readonly eyeDistance: number;
}

interface PortraitCropRect {
  readonly sx: number;
  readonly sy: number;
  readonly sw: number;
  readonly sh: number;
}

let faceLandmarkerPromise: Promise<FaceLandmarker> | null = null;

/**
 * Lazily initializes and caches the local on-device MediaPipe FaceLandmarker singleton.
 * Attempts GPU delegate first and gracefully falls back to CPU delegate for older devices.
 */
async function getLocalFaceLandmarker(): Promise<FaceLandmarker> {
  if (!faceLandmarkerPromise) {
    faceLandmarkerPromise = (async () => {
      const vision = await FilesetResolver.forVisionTasks(
        MISSION_05_ASSETS.mediapipeWasmBase,
      );

      const createWithDelegate = (delegate: 'GPU' | 'CPU') =>
        FaceLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: MISSION_05_ASSETS.mediapipeFaceLandmarkerModel,
            delegate,
          },
          runningMode: 'IMAGE',
          numFaces: 3,
          minFaceDetectionConfidence: 0.5,
          minFacePresenceConfidence: 0.5,
          minTrackingConfidence: 0.5,
          outputFaceBlendshapes: false,
          outputFacialTransformationMatrixes: false,
        });

      try {
        return await createWithDelegate('GPU');
      } catch {
        return await createWithDelegate('CPU');
      }
    })().catch((err) => {
      // Allow clean retry on subsequent calls if initialization failed transiently
      faceLandmarkerPromise = null;
      throw err;
    });
  }
  return faceLandmarkerPromise;
}

/**
 * Silent best-effort warmup invoked while camera preview/scan is active so automatic
 * sunglasses compositing finishes almost instantaneously after photo capture.
 */
export function preloadLocalFaceLandmarker(): void {
  if (typeof window === 'undefined') return;
  void getLocalFaceLandmarker().catch(() => {
    // Handled cleanly when capture actually runs
  });
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Unable to load image asset: ${src}`));
    img.src = src;
  });
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function isValidLandmark(lm: NormalizedLandmark | undefined): lm is NormalizedLandmark {
  return (
    lm !== undefined &&
    Number.isFinite(lm.x) &&
    Number.isFinite(lm.y) &&
    lm.x >= -0.05 &&
    lm.x <= 1.05 &&
    lm.y >= -0.05 &&
    lm.y <= 1.05
  );
}

/**
 * Selects the primary foreground student face from detected faces by largest apparent face area
 * weighted gently toward the center of the camera frame.
 */
function pickPrimaryFace(
  faces: readonly NormalizedLandmark[][],
): NormalizedLandmark[] | null {
  let bestFace: NormalizedLandmark[] | null = null;
  let bestScore = -1;

  for (const landmarks of faces) {
    if (landmarks.length < 468) continue;
    const leftTemple = landmarks[234];
    const rightTemple = landmarks[454];
    const forehead = landmarks[10];
    const chin = landmarks[152];
    if (
      !isValidLandmark(leftTemple) ||
      !isValidLandmark(rightTemple) ||
      !isValidLandmark(forehead) ||
      !isValidLandmark(chin)
    ) {
      continue;
    }

    const faceW = Math.hypot(
      rightTemple.x - leftTemple.x,
      rightTemple.y - leftTemple.y,
    );
    const faceH = Math.hypot(chin.x - forehead.x, chin.y - forehead.y);
    const area = faceW * faceH;
    const cx = (leftTemple.x + rightTemple.x) * 0.5;
    const cy = (forehead.y + chin.y) * 0.5;
    const centerBias = 1 - Math.min(0.45, Math.hypot(cx - 0.5, cy - 0.45) * 0.65);
    const score = area * centerBias;

    if (score > bestScore) {
      bestScore = score;
      bestFace = landmarks;
    }
  }

  return bestFace;
}

/**
 * Computes an aspect-preserving cover-fit crop rect on the source photo centered gracefully around
 * the detected student face so head crown & shoulders stay naturally framed without any stretching.
 */
function computeFaceCenteredPortraitCrop(
  srcW: number,
  srcH: number,
  faceCenterXNorm: number,
  eyeLineYNorm: number,
): PortraitCropRect {
  const dstAspect = PORTRAIT_OUTPUT_WIDTH / PORTRAIT_OUTPUT_HEIGHT;
  const srcAspect = srcW / srcH;

  let sx = 0;
  let sy = 0;
  let sw = srcW;
  let sh = srcH;

  if (srcAspect > dstAspect) {
    // Wider camera frame (16:9 / 4:3) -> keep full height and center crop horizontally on student's face
    sw = srcH * dstAspect;
    const idealSx = faceCenterXNorm * srcW - sw * 0.5;
    sx = clamp(idealSx, 0, Math.max(0, srcW - sw));
  } else {
    // Taller frame -> keep full width and position eye line near upper ~38% so crown & shoulders stay visible
    sh = srcW / dstAspect;
    const idealSy = eyeLineYNorm * srcH - sh * 0.38;
    sy = clamp(idealSy, 0, Math.max(0, srcH - sh));
  }

  return { sx, sy, sw, sh };
}

/**
 * Extracts exact eye landmarks, validates natural pose & bounds, and calculates realistic
 * sunglasses position, size, and roll angle in portrait canvas pixel coordinates.
 */
function computeValidatedSunglassesPlacement(
  landmarks: readonly NormalizedLandmark[],
  srcW: number,
  srcH: number,
  crop: PortraitCropRect,
):
  | { readonly ok: true; readonly placement: ComputedSunglassesPlacement }
  | { readonly ok: false; readonly reason: SunglassesComposeFailureReason } {
  // Core eye & facial structure landmarks (MediaPipe FaceMesh 478 topology)
  const lOuter = landmarks[33];
  const lInner = landmarks[133];
  const lTop = landmarks[159];
  const lBot = landmarks[145];
  const rInner = landmarks[362];
  const rOuter = landmarks[263];
  const rTop = landmarks[386];
  const rBot = landmarks[374];
  const noseBridge = landmarks[6];
  const noseTip = landmarks[1];
  const upperLip = landmarks[13];
  const leftTemple = landmarks[234];
  const rightTemple = landmarks[454];

  const required = [
    lOuter,
    lInner,
    lTop,
    lBot,
    rInner,
    rOuter,
    rTop,
    rBot,
    noseBridge,
    noseTip,
    upperLip,
    leftTemple,
    rightTemple,
  ];
  if (required.some((lm) => !isValidLandmark(lm))) {
    return { ok: false, reason: 'eyes-not-detected' };
  }

  const toPortraitPt = (lm: NormalizedLandmark): Point2D => ({
    x: ((lm.x * srcW - crop.sx) / crop.sw) * PORTRAIT_OUTPUT_WIDTH,
    y: ((lm.y * srcH - crop.sy) / crop.sh) * PORTRAIT_OUTPUT_HEIGHT,
  });

  // Use iris centers (#468, #473) when refined landmarks are available, otherwise exact eyelid midpoint
  const rawLeftIris = landmarks[468];
  const rawRightIris = landmarks[473];

  const pLOuter = toPortraitPt(lOuter);
  const pLInner = toPortraitPt(lInner);
  const pLTop = toPortraitPt(lTop);
  const pLBot = toPortraitPt(lBot);
  const pRInner = toPortraitPt(rInner);
  const pROuter = toPortraitPt(rOuter);
  const pRTop = toPortraitPt(rTop);
  const pRBot = toPortraitPt(rBot);

  const eyeCenterA: Point2D = isValidLandmark(rawLeftIris)
    ? toPortraitPt(rawLeftIris)
    : {
        x: (pLOuter.x + pLInner.x) * 0.5,
        y: (pLTop.y + pLBot.y) * 0.5,
      };
  const eyeCenterB: Point2D = isValidLandmark(rawRightIris)
    ? toPortraitPt(rawRightIris)
    : {
        x: (pRInner.x + pROuter.x) * 0.5,
        y: (pRTop.y + pRBot.y) * 0.5,
      };

  // Guarantee viewer-left -> viewer-right ordering regardless of minor orientation differences
  const leftEye = eyeCenterA.x <= eyeCenterB.x ? eyeCenterA : eyeCenterB;
  const rightEye = eyeCenterA.x <= eyeCenterB.x ? eyeCenterB : eyeCenterA;
  const outerLeft = pLOuter.x <= pROuter.x ? pLOuter : pROuter;
  const outerRight = pLOuter.x <= pROuter.x ? pROuter : pLOuter;
  const templeLeft = toPortraitPt(leftTemple).x <= toPortraitPt(rightTemple).x
    ? toPortraitPt(leftTemple)
    : toPortraitPt(rightTemple);
  const templeRight = toPortraitPt(leftTemple).x <= toPortraitPt(rightTemple).x
    ? toPortraitPt(rightTemple)
    : toPortraitPt(leftTemple);

  const pBridge = toPortraitPt(noseBridge);
  const pNoseTip = toPortraitPt(noseTip);
  const pUpperLip = toPortraitPt(upperLip);

  // 1) Inter-eye distance & scale sanity check
  const dx = rightEye.x - leftEye.x;
  const dy = rightEye.y - leftEye.y;
  const eyeDist = Math.hypot(dx, dy);

  if (
    !Number.isFinite(eyeDist) ||
    eyeDist < PORTRAIT_OUTPUT_WIDTH * 0.1 ||
    eyeDist > PORTRAIT_OUTPUT_WIDTH * 0.56
  ) {
    return { ok: false, reason: 'eyes-not-detected' };
  }

  // 2) Roll tilt angle validation (<= 28 degrees so sunglasses align naturally)
  const rollRad = Math.atan2(dy, dx);
  const rollDeg = (rollRad * 180) / Math.PI;
  if (Math.abs(rollDeg) > 28) {
    return { ok: false, reason: 'angle-unsuitable' };
  }

  // Local orthonormal face axes: u = left->right along eyes, v = top->down along nose
  const ux = dx / eyeDist;
  const uy = dy / eyeDist;
  const vx = -uy;
  const vy = ux;

  // 3) Yaw / profile symmetry validation (reject severe side profiles)
  const leftHalfSpan = (pBridge.x - templeLeft.x) * ux + (pBridge.y - templeLeft.y) * uy;
  const rightHalfSpan = (templeRight.x - pBridge.x) * ux + (templeRight.y - pBridge.y) * uy;
  if (leftHalfSpan <= 0 || rightHalfSpan <= 0) {
    return { ok: false, reason: 'angle-unsuitable' };
  }
  const yawSymmetry =
    Math.min(leftHalfSpan, rightHalfSpan) / Math.max(leftHalfSpan, rightHalfSpan);

  const leftEyeWidth = Math.hypot(pLInner.x - pLOuter.x, pLInner.y - pLOuter.y);
  const rightEyeWidth = Math.hypot(pROuter.x - pRInner.x, pROuter.y - pRInner.y);
  const eyeWidthRatio =
    Math.max(leftEyeWidth, rightEyeWidth) > 0
      ? Math.min(leftEyeWidth, rightEyeWidth) / Math.max(leftEyeWidth, rightEyeWidth)
      : 0;

  if (yawSymmetry < 0.42 || eyeWidthRatio < 0.46) {
    return { ok: false, reason: 'angle-unsuitable' };
  }

  // 4) Vertical nose & mouth clearance validation
  const eyeMidX = (leftEye.x + rightEye.x) * 0.5;
  const eyeMidY = (leftEye.y + rightEye.y) * 0.5;

  const eyeToNose = (pNoseTip.x - eyeMidX) * vx + (pNoseTip.y - eyeMidY) * vy;
  const eyeToLip = (pUpperLip.x - eyeMidX) * vx + (pUpperLip.y - eyeMidY) * vy;

  if (eyeToNose < eyeDist * 0.2 || eyeToLip <= eyeToNose * 1.15) {
    return { ok: false, reason: 'angle-unsuitable' };
  }

  // 5) Compute bold, well-proportioned formal spy sunglasses fitted naturally across the eyes & temples
  const templeSpan = (templeRight.x - templeLeft.x) * ux + (templeRight.y - templeLeft.y) * uy;
  const outerEyeSpan = (outerRight.x - outerLeft.x) * ux + (outerRight.y - outerLeft.y) * uy;

  const idealWidth = Math.max(outerEyeSpan * 1.66, eyeDist * 2.58);
  const maxFitWidth = Math.min(templeSpan * 1.18, PORTRAIT_OUTPUT_WIDTH * 0.94);
  const minFitWidth = Math.min(templeSpan * 0.96, maxFitWidth);
  const width = clamp(idealWidth, minFitWidth, maxFitWidth);

  // Larger, bolder formal black lens height while ensuring bottom rim stays cleanly above nose tip & mouth
  const maxSafeHeight = Math.min(eyeToNose * 1.48, (eyeToLip - eyeDist * 0.18) * 0.92);
  const height = clamp(width * 0.40, eyeDist * 0.66, Math.max(eyeDist * 0.66, maxSafeHeight));

  // Center sunglasses precisely across eye line, resting cleanly over the nose bridge
  const bridgeNudge = eyeDist * 0.03;
  const centerX = eyeMidX + vx * bridgeNudge;
  const centerY = eyeMidY + vy * bridgeNudge;

  // 6) Verify all 4 rotated corners of the sunglasses sit cleanly inside the portrait bounds
  const halfW = width * 0.5;
  const halfH = height * 0.5;
  const corners: Point2D[] = [
    { x: centerX - ux * halfW - vx * halfH, y: centerY - uy * halfW - vy * halfH },
    { x: centerX + ux * halfW - vx * halfH, y: centerY + uy * halfW - vy * halfH },
    { x: centerX + ux * halfW + vx * halfH, y: centerY + uy * halfW + vy * halfH },
    { x: centerX - ux * halfW + vx * halfH, y: centerY - uy * halfW + vy * halfH },
  ];

  const margin = 4;
  for (const pt of corners) {
    if (
      pt.x < margin ||
      pt.x > PORTRAIT_OUTPUT_WIDTH - margin ||
      pt.y < margin ||
      pt.y > PORTRAIT_OUTPUT_HEIGHT - margin
    ) {
      return { ok: false, reason: 'out-of-bounds' };
    }
  }

  // Verify actual rendered bottom lens rim (34/76 of height) stays cleanly above the nose tip
  const bottomRimOffset = bridgeNudge + height * (34 / 76);
  if (bottomRimOffset >= eyeToNose * 1.02) {
    return { ok: false, reason: 'out-of-bounds' };
  }

  return {
    ok: true,
    placement: {
      centerX,
      centerY,
      width,
      height,
      rollRad,
      eyeDistance: eyeDist,
    },
  };
}

/**
 * Renders sleek, formal, realistic matte-black spy sunglasses directly aligned to the student's
 * detected eyes and facial tilt angle. Zero cartoon style, zero sticker outline, subtle contact
 * shadow so the frame sits naturally on the nose bridge without covering nose tip or mouth.
 */
function drawRealisticAgentSunglasses(
  ctx: CanvasRenderingContext2D,
  placement: ComputedSunglassesPlacement,
): void {
  const { centerX, centerY, width, height, rollRad } = placement;

  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate(rollRad);

  // Normalized coordinate space: x in [-120..120], y in [-38..38]
  const sx = width / 240;
  const sy = height / 76;
  ctx.scale(sx, sy);

  // 1) Subtle realistic ambient contact shadow cast onto bridge & upper cheeks
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.36)';
  ctx.shadowBlur = 9;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 4;

  // Tapered outer temple arms curving back smoothly to left/right temples
  ctx.fillStyle = '#0D1015';
  ctx.beginPath();
  ctx.moveTo(-118, -22);
  ctx.lineTo(-104, -22);
  ctx.lineTo(-104, -10);
  ctx.lineTo(-118, -12);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(118, -22);
  ctx.lineTo(104, -22);
  ctx.lineTo(104, -10);
  ctx.lineTo(118, -12);
  ctx.closePath();
  ctx.fill();

  // Formal sculpted black nose bridge (slim, crisp arch resting naturally over bridge)
  ctx.beginPath();
  ctx.moveTo(-20, -22);
  ctx.quadraticCurveTo(0, -26, 20, -22);
  ctx.lineTo(17, -12);
  ctx.quadraticCurveTo(0, -16, -17, -12);
  ctx.closePath();
  ctx.fillStyle = '#11141B';
  ctx.fill();

  // Subtle top brow bar connecting both frames smoothly
  ctx.beginPath();
  ctx.moveTo(-106, -24);
  ctx.quadraticCurveTo(0, -29, 106, -24);
  ctx.lineTo(104, -19);
  ctx.quadraticCurveTo(0, -23, -104, -19);
  ctx.closePath();
  ctx.fillStyle = '#0E1117';
  ctx.fill();

  const drawSingleLens = (side: -1 | 1) => {
    ctx.save();
    ctx.scale(side, 1);

    // Sleek formal rectangular-wayfarer matte-black outer frame (slim, natural proportions)
    ctx.beginPath();
    ctx.moveTo(14, -22);
    ctx.bezierCurveTo(38, -28, 84, -28, 108, -21);
    ctx.bezierCurveTo(113, -17, 113, 6, 100, 22);
    ctx.bezierCurveTo(86, 34, 46, 34, 26, 19);
    ctx.bezierCurveTo(14, 9, 10, -12, 14, -22);
    ctx.closePath();

    const frameGrad = ctx.createLinearGradient(14, -28, 108, 30);
    frameGrad.addColorStop(0, '#1B202A');
    frameGrad.addColorStop(0.45, '#0C0F14');
    frameGrad.addColorStop(1, '#07090D');
    ctx.fillStyle = frameGrad;
    ctx.fill();

    // Very subtle matte-gunmetal bevel specular along outer rim
    ctx.strokeStyle = 'rgba(205, 220, 238, 0.16)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Dark black polarized lens interior
    const lensGrad = ctx.createLinearGradient(20, -22, 98, 28);
    lensGrad.addColorStop(0, '#161B24');
    lensGrad.addColorStop(0.38, '#090C11');
    lensGrad.addColorStop(1, '#030406');

    ctx.beginPath();
    ctx.moveTo(19, -18);
    ctx.bezierCurveTo(40, -23, 82, -23, 102, -16);
    ctx.bezierCurveTo(106, -12, 106, 5, 95, 18);
    ctx.bezierCurveTo(83, 28, 48, 28, 30, 15);
    ctx.bezierCurveTo(20, 7, 16, -10, 19, -18);
    ctx.closePath();
    ctx.fillStyle = lensGrad;
    ctx.fill();

    // Restrained natural top-edge glass sheen (realistic, subtle, zero cartoon bars)
    ctx.save();
    ctx.clip();
    const sheenGrad = ctx.createLinearGradient(18, -22, 86, 14);
    sheenGrad.addColorStop(0, 'rgba(230, 240, 255, 0.14)');
    sheenGrad.addColorStop(0.32, 'rgba(215, 230, 250, 0.05)');
    sheenGrad.addColorStop(0.6, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = sheenGrad;
    ctx.fillRect(14, -24, 96, 56);
    ctx.restore();

    ctx.restore();
  };

  drawSingleLens(-1);
  drawSingleLens(1);
  ctx.restore();

  ctx.restore();
}

/**
 * Automatically detects the student's eyes & head angle locally in the browser and composites ONLY
 * sleek black spy sunglasses onto the untouched original normal-orientation photo.
 *
 * Returns `{ ok: false, reason }` whenever detection, angle, bounds, or Canvas processing cannot
 * reliably place the sunglasses — never faking success with a misaligned overlay.
 */
export async function autoCompositeAgentSunglasses(
  sourcePhoto: Mission05CapturedPhoto,
): Promise<AutoSunglassesResult> {
  try {
    const [landmarker, img] = await Promise.all([
      getLocalFaceLandmarker(),
      loadImageElement(sourcePhoto.dataUrl),
    ]);

    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    if (!srcW || !srcH) {
      return { ok: false, reason: 'canvas-error' };
    }

    // Step 1: Detect facial landmarks on the full normal-orientation source photo
    const detection = landmarker.detect(img);
    const faces = detection.faceLandmarks ?? [];
    if (faces.length === 0) {
      return { ok: false, reason: 'no-face' };
    }

    const primaryFace = pickPrimaryFace(faces);
    if (!primaryFace) {
      return { ok: false, reason: 'no-face' };
    }

    // Step 2: Compute face-centered aspect-preserving crop (zero stretching, retains head & shoulders)
    const faceCenterXNorm =
      (primaryFace[234].x + primaryFace[454].x) * 0.5;
    const eyeLineYNorm =
      (primaryFace[33].y + primaryFace[263].y) * 0.5;
    const crop = computeFaceCenteredPortraitCrop(
      srcW,
      srcH,
      faceCenterXNorm,
      eyeLineYNorm,
    );

    // Step 3: Validate both eyes, tilt angle, yaw symmetry, nose/mouth clearance & portrait bounds
    const validated = computeValidatedSunglassesPlacement(
      primaryFace,
      srcW,
      srcH,
      crop,
    );
    if (!validated.ok) {
      return { ok: false, reason: validated.reason };
    }

    // Step 4: Render untouched original photo onto crisp portrait canvas + ONLY black spy sunglasses
    const canvas = document.createElement('canvas');
    canvas.width = PORTRAIT_OUTPUT_WIDTH;
    canvas.height = PORTRAIT_OUTPUT_HEIGHT;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return { ok: false, reason: 'canvas-error' };
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    // Draw untouched original photo (NO CSS filter, NO color/brightness/contrast/saturation changes)
    ctx.drawImage(
      img,
      crop.sx,
      crop.sy,
      crop.sw,
      crop.sh,
      0,
      0,
      PORTRAIT_OUTPUT_WIDTH,
      PORTRAIT_OUTPUT_HEIGHT,
    );

    // Draw ONLY realistic formal black spy sunglasses aligned precisely to both eyes
    drawRealisticAgentSunglasses(ctx, validated.placement);

    const dataUrl = canvas.toDataURL('image/png');
    if (!dataUrl || !dataUrl.startsWith('data:image/png')) {
      return { ok: false, reason: 'canvas-error' };
    }

    return {
      ok: true,
      portrait: {
        dataUrl,
        width: PORTRAIT_OUTPUT_WIDTH,
        height: PORTRAIT_OUTPUT_HEIGHT,
        capturedAt: Date.now(),
      },
      metrics: {
        eyeDistancePx: Math.round(validated.placement.eyeDistance),
        rollDeg: Math.round((validated.placement.rollRad * 180) / Math.PI),
        glassesWidthPx: Math.round(validated.placement.width),
        glassesHeightPx: Math.round(validated.placement.height),
      },
    };
  } catch {
    return { ok: false, reason: 'detector-unavailable' };
  }
}

/**
 * Draws a cover-fit portrait preserving natural aspect ratio (zero stretching/squashing).
 */
function drawPortraitCoverFit(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
): void {
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  if (!srcW || !srcH) return;

  const srcAspect = srcW / srcH;
  const dstAspect = dw / dh;

  let sx = 0;
  let sy = 0;
  let sw = srcW;
  let sh = srcH;

  if (srcAspect > dstAspect) {
    sw = srcH * dstAspect;
    sx = (srcW - sw) * 0.5;
  } else {
    sh = srcW / dstAspect;
    sy = Math.max(0, (srcH - sh) * 0.2);
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

/**
 * Prepares the official GOMY ID Card template canvas:
 * - Preserves native alpha if present, or converts RGB checkerboard exterior & left photo window
 *   to true alpha = 0 while preserving 100% of the white card interior, blue borders, corner ticks,
 *   gold badge, red TOP SECRET stamp, and deep-blue GOMY-AGENT-2027-007 text.
 */
function prepareTransparentIdCardTemplate(
  templateImg: HTMLImageElement,
): HTMLCanvasElement {
  const w = templateImg.naturalWidth || ID_CARD_WIDTH;
  const h = templateImg.naturalHeight || ID_CARD_HEIGHT;

  const tempCanvas = document.createElement('canvas');
  tempCanvas.width = w;
  tempCanvas.height = h;
  const ctx = tempCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('Unable to initialize ID card template canvas');
  }

  ctx.drawImage(templateImg, 0, 0, w, h);
  const imageData = ctx.getImageData(0, 0, w, h);
  const data = imageData.data;

  const alphaAt = (x: number, y: number) => data[(y * w + x) * 4 + 3];
  const photoCenterX = Math.round(w * (318 / ID_CARD_WIDTH));
  const photoCenterY = Math.round(h * (548 / ID_CARD_HEIGHT));

  const alreadyTransparentOutside =
    alphaAt(2, 2) < 20 &&
    alphaAt(w - 3, 2) < 20 &&
    alphaAt(2, h - 3) < 20 &&
    alphaAt(w - 3, h - 3) < 20;
  const alreadyTransparentPhotoHole = alphaAt(photoCenterX, photoCenterY) < 20;

  if (alreadyTransparentOutside && alreadyTransparentPhotoHole) {
    return tempCanvas;
  }

  const isNeutralLight = (pxIdx: number) => {
    const o = pxIdx * 4;
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    return min >= 185 && max - min <= 22;
  };

  // Pass 1: Clear exterior checkerboard outside the rounded dark-blue card border
  if (!alreadyTransparentOutside) {
    const visited = new Uint8Array(w * h);
    const queue = new Int32Array(w * h);
    let head = 0;
    let tail = 0;

    const seeds: [number, number][] = [
      [0, 0],
      [w - 1, 0],
      [0, h - 1],
      [w - 1, h - 1],
    ];
    for (const [sx, sy] of seeds) {
      const idx = sy * w + sx;
      if (!visited[idx] && isNeutralLight(idx)) {
        visited[idx] = 1;
        queue[tail++] = idx;
      }
    }

    while (head < tail) {
      const idx = queue[head++];
      data[idx * 4 + 3] = 0;
      const x = idx % w;
      const y = (idx / w) | 0;

      if (x > 0) {
        const n = idx - 1;
        if (!visited[n] && isNeutralLight(n)) {
          visited[n] = 1;
          queue[tail++] = n;
        }
      }
      if (x < w - 1) {
        const n = idx + 1;
        if (!visited[n] && isNeutralLight(n)) {
          visited[n] = 1;
          queue[tail++] = n;
        }
      }
      if (y > 0) {
        const n = idx - w;
        if (!visited[n] && isNeutralLight(n)) {
          visited[n] = 1;
          queue[tail++] = n;
        }
      }
      if (y < h - 1) {
        const n = idx + w;
        if (!visited[n] && isNeutralLight(n)) {
          visited[n] = 1;
          queue[tail++] = n;
        }
      }
    }
  }

  // Pass 2: Clear interior checkerboard strictly inside the left photo cutout window
  if (!alreadyTransparentPhotoHole) {
    const minX = Math.round(w * (92 / ID_CARD_WIDTH));
    const maxX = Math.round(w * (545 / ID_CARD_WIDTH));
    const minY = Math.round(h * (268 / ID_CARD_HEIGHT));
    const maxY = Math.round(h * (828 / ID_CARD_HEIGHT));

    const visited = new Uint8Array(w * h);
    const queue = new Int32Array((maxX - minX + 1) * (maxY - minY + 1));
    let head = 0;
    let tail = 0;

    const startIdx = photoCenterY * w + photoCenterX;
    if (isNeutralLight(startIdx)) {
      visited[startIdx] = 1;
      queue[tail++] = startIdx;
    }

    while (head < tail) {
      const idx = queue[head++];
      data[idx * 4 + 3] = 0;
      const x = idx % w;
      const y = (idx / w) | 0;

      if (x > minX) {
        const n = idx - 1;
        if (!visited[n] && isNeutralLight(n)) {
          visited[n] = 1;
          queue[tail++] = n;
        }
      }
      if (x < maxX) {
        const n = idx + 1;
        if (!visited[n] && isNeutralLight(n)) {
          visited[n] = 1;
          queue[tail++] = n;
        }
      }
      if (y > minY) {
        const n = idx - w;
        if (!visited[n] && isNeutralLight(n)) {
          visited[n] = 1;
          queue[tail++] = n;
        }
      }
      if (y < maxY) {
        const n = idx + w;
        if (!visited[n] && isNeutralLight(n)) {
          visited[n] = 1;
          queue[tail++] = n;
        }
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);
  return tempCanvas;
}

/**
 * Composites the official transparent-background GOMY Agent ID Card PNG completely in the browser:
 * Layer 1: Transparent canvas exterior (alpha === 0)
 * Layer 2: Auto-composited student portrait (original photo + eye-aligned black sunglasses) in left window
 * Layer 3: Official GOMY Top Secret Intelligence ID Card template overlay (untouched white card, gold badge,
 *          red TOP SECRET stamp, deep-blue GOMY-AGENT-2027-007)
 */
export async function composeGomyIdCard(
  agentPortraitDataUrl: string,
  idCardTemplateUrl: string,
): Promise<ComposedIdCardResult> {
  const [templateImg, portraitImg] = await Promise.all([
    loadImageElement(idCardTemplateUrl),
    loadImageElement(agentPortraitDataUrl),
  ]);

  const templateCanvas = prepareTransparentIdCardTemplate(templateImg);
  const cardW = templateCanvas.width;
  const cardH = templateCanvas.height;

  const outputCanvas = document.createElement('canvas');
  outputCanvas.width = cardW;
  outputCanvas.height = cardH;

  const ctx = outputCanvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to initialize final ID card canvas');
  }

  // Layer 1: Keep outer background 100% transparent
  ctx.clearRect(0, 0, cardW, cardH);

  // Layer 2: Draw student's untouched + black-sunglasses portrait clipped strictly inside left window
  const scaleX = cardW / ID_CARD_WIDTH;
  const scaleY = cardH / ID_CARD_HEIGHT;
  const px = Math.round(ID_CARD_PHOTO_WINDOW.x * scaleX);
  const py = Math.round(ID_CARD_PHOTO_WINDOW.y * scaleY);
  const pw = Math.round(ID_CARD_PHOTO_WINDOW.width * scaleX);
  const ph = Math.round(ID_CARD_PHOTO_WINDOW.height * scaleY);
  const chamfer = Math.round(16 * scaleX);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(px + chamfer, py);
  ctx.lineTo(px + pw - chamfer, py);
  ctx.lineTo(px + pw, py + chamfer);
  ctx.lineTo(px + pw, py + ph - chamfer);
  ctx.lineTo(px + pw - chamfer, py + ph);
  ctx.lineTo(px + chamfer, py + ph);
  ctx.lineTo(px, py + ph - chamfer);
  ctx.lineTo(px, py + chamfer);
  ctx.closePath();
  ctx.clip();

  drawPortraitCoverFit(ctx, portraitImg, px, py, pw, ph);
  ctx.restore();

  // Layer 3: Official GOMY ID Card transparent overlay on top (white interior, gold badge, TOP SECRET, 007)
  ctx.drawImage(templateCanvas, 0, 0, cardW, cardH);

  const cornerAlpha = ctx.getImageData(2, 2, 1, 1).data[3];

  const blob = await new Promise<Blob>((resolve, reject) => {
    outputCanvas.toBlob(
      (result) => {
        if (result) resolve(result);
        else reject(new Error('PNG export failed'));
      },
      'image/png',
    );
  });

  return {
    blobUrl: URL.createObjectURL(blob),
    width: cardW,
    height: cardH,
    hasTransparentExterior: cornerAlpha === 0,
  };
}
