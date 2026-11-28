import type { GradeLevel } from '../types/game';
import { withBaseUrl } from '../utils/assetUrl';

/**
 * MISSION 05｜高米研究基地核心門 (Stage 3: Passcode Validation, Alarm & Success State)
 * Verified asset paths matching exact filenames on disk under /public/assets/aistudio/.
 * Note: "Centred Cyan Sci\u2011Fi Security Panel.png" intentionally uses U+2011 (non-breaking hyphen)
 * to match the exact uploaded filename on disk.
 */
export const MISSION_05_ASSETS = {
  /** 16:9 closed metallic core door full-scene background (1672x941) */
  coreDoorClosed: withBaseUrl('assets/aistudio/未來實驗室金屬艙門.png'),
  /** Transparent RGBA wall-mounted keypad panel placed on the right wall of the core door (1536x1024) */
  wallKeypadPanel: withBaseUrl('assets/aistudio/Futuristic Cyan Face-Scan Access Panel.png'),
  /** Dedicated 16:9 zoomed-in security keypad background (1672x941) */
  keypadZoomScene: withBaseUrl('assets/aistudio/Centred Cyan Sci\u2011Fi Security Panel.png'),
  /** Transparent RGBA hand-held torn-edge blank lined paper note (1146x1373) */
  handheldHintNote: withBaseUrl('assets/aistudio/手持撕邊空白筆記紙PNG.png'),
  /** Official GOMY Top Secret Intelligence ID Card template (1536x1024) */
  idCardTemplate: withBaseUrl('assets/aistudio/GOMY Top Secret Intelligence ID Card.png'),
  /** 16:9 futuristic holographic research lab interior background (1671x941, zero door frame/leaves) */
  researchLabInterior: withBaseUrl('assets/aistudio/Futuristic Holographic Research Lab.png'),
  /** Local browser-only MediaPipe WASM runtime directory (zero external CDN or cloud uploads) */
  mediapipeWasmBase: withBaseUrl('mediapipe/wasm'),
  /** Local browser-only MediaPipe FaceLandmarker float16 task model */
  mediapipeFaceLandmarkerModel: withBaseUrl('mediapipe/face_landmarker.task'),
} as const;

/**
 * Explicit Mission 05 Stage 6 core door opening & finale states:
 * - doorUnlock: 0.0s - 1.5s sequential frame lights shifting cyan -> warm gold/white
 * - mechanicalRelease: 1.5s - 2.5s brightening center seam + subtle mechanical lock-release tremor
 * - doorOpening: 2.5s - 6.0s independent left & right door leaf smooth horizontal slide
 * - doorOpened: 6.0s - 7.0s leaves fully stopped open + lab interior & central energy core ignite
 * - cameraPushIn: 7.0s - 10.0s smooth forward camera dolly centered on holographic energy core
 * - missionComplete: >= 10.0s stopped camera + centered 4-line MISSION COMPLETE plaque + student ID card (holds permanently)
 */
export type Mission05DoorSequenceScene =
  | 'doorUnlock'
  | 'mechanicalRelease'
  | 'doorOpening'
  | 'doorOpened'
  | 'cameraPushIn'
  | 'missionComplete';

/**
 * Explicit Mission 05 state machine states:
 * - fullScene: closed core door + hand-held hint note
 * - keypadZoom: interactive 4-digit keypad input
 * - wrongPassword: 5-second red alarm lock before fading back to fullScene
 * - passwordSuccess: locked bright blue/cyan authorized state + identity scan prep notice
 * - cameraRequest: requesting browser camera permission (with error / retry / back handling)
 * - cameraPreview: large mirrored live preview beside static left mini face-scan screen + capture CTA (no pre-capture scan)
 * - identityScan: frozen normal-orientation photo -> full-frame horizontal scan (top->down) -> vertical scan (left->right)
 * - photoProcessing: automatic local browser eye-landmark detection + black spy sunglasses & ID card compositing
 * - photoComposeFailed: clear failure screen showing only 「重新拍攝」 returning directly to cameraPreview
 * - idCardShowcase: complete GOMY ID card ejection, manual PNG download button, holds until player clicks stage to open door
 * - doorUnlock .. missionComplete: 10-second core door opening & permanent finale
 */
export type Mission05Scene =
  | 'fullScene'
  | 'keypadZoom'
  | 'wrongPassword'
  | 'passwordSuccess'
  | 'cameraRequest'
  | 'cameraPreview'
  | 'identityScan'
  | 'photoProcessing'
  | 'photoComposeFailed'
  | 'idCardShowcase'
  | Mission05DoorSequenceScene;

export function isMission05DoorSequenceScene(
  scene: Mission05Scene,
): scene is Mission05DoorSequenceScene {
  return (
    scene === 'doorUnlock' ||
    scene === 'mechanicalRelease' ||
    scene === 'doorOpening' ||
    scene === 'doorOpened' ||
    scene === 'cameraPushIn' ||
    scene === 'missionComplete'
  );
}

/**
 * In-memory temporary agent photo captured during Stage 4.
 * Strictly kept in React session state ONLY (never persisted to localStorage or uploaded).
 */
export interface Mission05CapturedPhoto {
  readonly dataUrl: string;
  readonly width: number;
  readonly height: number;
  readonly capturedAt: number;
}

/**
 * Unified core door passcode shared across BOTH Basic ('basic') and Advanced ('advanced') tiers.
 * Single source of truth for Mission 05 passcode validation.
 */
export const MISSION_05_PASSCODE = '3582' as const;
export const MISSION_05_CODE_LENGTH = MISSION_05_PASSCODE.length;

/** Duration (ms) that the wrong-password red alarm remains active before fading back to fullScene */
export const MISSION_05_WRONG_ALARM_MS = 5000;

/** Delay (ms) before revealing the secondary "啟動身分辨識程序" prompt after "密碼驗證成功" */
export const MISSION_05_SUCCESS_SUBTEXT_DELAY_MS = 650;

/** Delay (ms) after entering passwordSuccess before requesting camera permission */
export const MISSION_05_SUCCESS_TO_CAMERA_MS = 1650;

/** Stage 4 visual scan phase durations (ms) */
export const MISSION_05_SCAN_LENS_MS = 650;
export const MISSION_05_SCAN_HORIZONTAL_MS = 1900;
export const MISSION_05_SCAN_VERTICAL_MS = 1900;
export const MISSION_05_SCAN_COMPLETE_HOLD_MS = 1150;

/** Stage 5 full GOMY ID card showcase duration (ms), fade-out handoff & official download filename */
export const MISSION_05_ID_CARD_SHOWCASE_MS = 5000;
export const MISSION_05_ID_CARD_FADEOUT_MS = 480;
export const MISSION_05_ID_CARD_DOWNLOAD_NAME = 'GOMY-Agent-2027-007.png' as const;

/**
 * Stage 6 exact 10.0-second core door opening animation timeline (milliseconds):
 *   Phase 1 (0.0s - 1.5s):  doorUnlock (electronic sequential frame lights)
 *   Phase 2 (1.5s - 2.5s):  mechanicalRelease (seam light fissure + lock tremor)
 *   Phase 3 (2.5s - 6.0s):  doorOpening (left & right door leaves slide independently)
 *   Phase 4 (6.0s - 7.0s):  doorOpened (leaves fully stopped + central energy core ignites)
 *   Phase 5 (7.0s - 10.0s): cameraPushIn (smooth dolly forward toward central energy core)
 *   Finale  (>= 10.0s):     missionComplete (stopped camera + permanent completion plaque)
 */
export const MISSION_05_DOOR_TIMELINE = {
  unlockStartMs: 0,
  unlockEndMs: 1500,
  mechanicalEndMs: 2500,
  openingEndMs: 6000,
  openedEndMs: 7000,
  pushInEndMs: 10000,
  totalDurationMs: 10000,
} as const;

/**
 * Pixel-verified geometry of `未來實驗室金屬艙門.png` (1672x941) & `Futuristic Holographic Research Lab.png` (1671x941).
 * Every aperture vertex & center seam lies directly on the original pure-black mechanical door seam pixels,
 * enabling zero-artifact independent left/right door leaf separation while preserving 100% original artwork.
 */
export const MISSION_05_DOOR_GEOMETRY = {
  imageWidth: 1672,
  imageHeight: 941,
  /** Exact vertical center seam between left & right door leaves (x = 861px / 1672px) */
  centerSeamXPct: 51.5,
  centerSeamPx: 861,
  /** Horizontal span of each door leaf (% of 1672px viewport width) */
  leftLeafWidthPct: 26.86,
  rightLeafWidthPct: 26.07,
  /** Full slide travel distances (% of 1672px viewport width) ensuring leaves fully retract behind bulkhead pockets */
  leftLeafSlideTravelPct: 27.3,
  rightLeafSlideTravelPct: 26.6,
  /** Exact 8-vertex octagonal doorway aperture polygon in 1672x941 pixel coordinates */
  apertureSvgPoints:
    '480,188 1234,188 1295,250 1297,676 1247,724 461,724 412,676 412,250',
  /** Matching CSS clip-path polygon in percentage coordinates */
  apertureCssPolygon:
    'polygon(28.71% 19.98%, 73.80% 19.98%, 77.45% 26.57%, 77.57% 71.84%, 74.58% 76.94%, 27.57% 76.94%, 24.64% 71.84%, 24.64% 26.57%)',
  /** Doorway center anchor for outward parallax expansion during camera push-in */
  doorwayCenterPct: { x: 51.1, y: 48.5 },
  /** Pixel-measured center of the glowing blue holographic energy cube in Futuristic Holographic Research Lab.png */
  labEnergyCorePct: { x: 50.0, y: 44.87 },
} as const;

/** Helper validating a submitted passcode uniformly across Basic & Advanced difficulties */
export function verifyMission05Passcode(code: string): boolean {
  return code === MISSION_05_PASSCODE;
}

export interface Mission05HintNoteContent {
  readonly difficulty: GradeLevel;
  readonly lines: readonly string[];
}

/**
 * Password hint note lines rendered dynamically as an HTML dark-ink layer on top of the blank paper PNG.
 * Strictly switches based on the global selectedGrade ('basic' | 'advanced').
 * Intentionally contains NO heading or decorative title.
 */
export const MISSION_05_HINT_NOTES: Readonly<
  Record<GradeLevel, Mission05HintNoteContent>
> = {
  basic: {
    difficulty: 'basic',
    lines: ['A = 1', 'D = 4', 'F = 6'],
  },
  advanced: {
    difficulty: 'advanced',
    lines: [
      'C = 18 ÷ 3 − 3',
      'E = 24 ÷ 4 + 2 − 3',
      'H = 36 ÷ 3 − 4',
      'B = 15 − 24 ÷ 3 − 5',
    ],
  },
};

export interface KeypadBoxRect {
  readonly leftPct: number;
  readonly topPct: number;
  readonly widthPct: number;
  readonly heightPct: number;
}

export type KeypadActionKey =
  | '0'
  | '1'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | 'delete'
  | 'confirm';

export interface KeypadButtonSpec extends KeypadBoxRect {
  readonly key: KeypadActionKey;
  readonly ariaLabel: string;
}

/** Pixel-measured outer security panel frame bounds (% of 1672x941 zoomed panel image) */
export const MISSION_05_PANEL_FRAME: KeypadBoxRect = {
  leftPct: 21.35,
  topPct: 6.91,
  widthPct: 57.48,
  heightPct: 78.43,
} as const;

/** Pixel-measured camera lens bounds (% of 1672x941 zoomed panel image, center 37.44%, 22.16%) */
export const MISSION_05_CAMERA_LENS: KeypadBoxRect = {
  leftPct: 32.95,
  topPct: 17.0,
  widthPct: 8.97,
  heightPct: 10.31,
} as const;

/** Pixel-measured left face-scan mini screen bounds (% of 1672x941 zoomed panel image) */
export const MISSION_05_MINI_SCREEN: KeypadBoxRect = {
  leftPct: 31.3,
  topPct: 31.4,
  widthPct: 13.2,
  heightPct: 32.0,
} as const;

/**
 * Pixel-measured coordinates (% of the 1672x941 zoomed security panel image)
 * for the 4 cyan digit display slots. Scales in exact lockstep with the image.
 */
export const MISSION_05_DIGIT_SLOTS: readonly KeypadBoxRect[] = [
  { leftPct: 52.27, topPct: 24.12, widthPct: 3.71, heightPct: 6.59 },
  { leftPct: 56.82, topPct: 24.12, widthPct: 3.65, heightPct: 6.59 },
  { leftPct: 61.3, topPct: 24.12, widthPct: 3.71, heightPct: 6.59 },
  { leftPct: 65.79, topPct: 24.12, widthPct: 3.65, heightPct: 6.59 },
] as const;

const KEYPAD_COLS = [
  { leftPct: 52.1, widthPct: 5.18 },
  { leftPct: 58.55, widthPct: 5.14 },
  { leftPct: 64.84, widthPct: 5.34 },
] as const;

const KEYPAD_ROWS = [
  { topPct: 40.95, heightPct: 6.45 },
  { topPct: 48.95, heightPct: 6.35 },
  { topPct: 56.45, heightPct: 6.4 },
  { topPct: 64.25, heightPct: 6.55 },
] as const;

/**
 * Pixel-measured transparent interactive button hitboxes (% of the 1672x941 image)
 * aligned directly over the painted keypad buttons:
 *   Row 1: 1, 2, 3
 *   Row 2: 4, 5, 6
 *   Row 3: 7, 8, 9
 *   Row 4: 刪除, 0, 確認
 */
export const MISSION_05_KEYPAD_BUTTONS: readonly KeypadButtonSpec[] = [
  { key: '1', ariaLabel: '輸入數字 1', ...KEYPAD_COLS[0], ...KEYPAD_ROWS[0] },
  { key: '2', ariaLabel: '輸入數字 2', ...KEYPAD_COLS[1], ...KEYPAD_ROWS[0] },
  { key: '3', ariaLabel: '輸入數字 3', ...KEYPAD_COLS[2], ...KEYPAD_ROWS[0] },
  { key: '4', ariaLabel: '輸入數字 4', ...KEYPAD_COLS[0], ...KEYPAD_ROWS[1] },
  { key: '5', ariaLabel: '輸入數字 5', ...KEYPAD_COLS[1], ...KEYPAD_ROWS[1] },
  { key: '6', ariaLabel: '輸入數字 6', ...KEYPAD_COLS[2], ...KEYPAD_ROWS[1] },
  { key: '7', ariaLabel: '輸入數字 7', ...KEYPAD_COLS[0], ...KEYPAD_ROWS[2] },
  { key: '8', ariaLabel: '輸入數字 8', ...KEYPAD_COLS[1], ...KEYPAD_ROWS[2] },
  { key: '9', ariaLabel: '輸入數字 9', ...KEYPAD_COLS[2], ...KEYPAD_ROWS[2] },
  {
    key: 'delete',
    ariaLabel: '刪除最後一位數字',
    ...KEYPAD_COLS[0],
    ...KEYPAD_ROWS[3],
  },
  { key: '0', ariaLabel: '輸入數字 0', ...KEYPAD_COLS[1], ...KEYPAD_ROWS[3] },
  {
    key: 'confirm',
    ariaLabel: '確認送出密碼',
    ...KEYPAD_COLS[2],
    ...KEYPAD_ROWS[3],
  },
] as const;

/** Exact fade-to-black transition half-step timing (total ~0.43s) */
export const MISSION_05_FADE_HALF_MS = 200;
export const MISSION_05_FADE_HOLD_MS = 30;
