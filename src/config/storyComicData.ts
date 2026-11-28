import type { GradeLevel, MissionId } from '../types/game';
import { withBaseUrl } from '../utils/assetUrl';

/**
 * Logical image slot identifiers for the Prologue and all 5 Mission story comics.
 * Each scene reserves 4 independent image slots (24 slots total).
 *
 * Asset placement guide:
 * Place finalized comic artwork files under `/public/assets/comics/` matching the paths in
 * `COMIC_IMAGE_ASSETS` (or update the path values in `COMIC_IMAGE_ASSETS` to match your filenames).
 * Until an image file is present at its configured path, the comic player automatically displays
 * a clean neutral layout placeholder without breaking layout or generating temporary characters.
 */
export type BriefingMissionId = Exclude<MissionId, 'mission-05'>;

export type ComicImageSlotId =
  | 'prologue_01'
  | 'prologue_02'
  | 'prologue_03'
  | 'mission01_01'
  | 'mission01_02'
  | 'mission01_03'
  | 'mission02_01'
  | 'mission02_02'
  | 'mission02_03'
  | 'mission03_01'
  | 'mission03_02'
  | 'mission03_03'
  | 'mission04_01'
  | 'mission04_02'
  | 'mission04_03';

export type ComicSlantDirection = 'right' | 'left';

/**
 * Centralized comic image asset path registry.
 * Update only this map whenever final artwork filenames or extensions change.
 */
export const COMIC_IMAGE_ASSETS: Readonly<Record<ComicImageSlotId, string>> = {
  prologue_01: withBaseUrl('assets/aistudio/Chibi_Spy_Trainee_s_Triumphant_Fist_Pump_c0269f6e.png'),
  prologue_02: withBaseUrl('assets/aistudio/Chibi_Agent_with_Sealed_Envelope_dc7ba5c1.png'),
  prologue_03: withBaseUrl('assets/aistudio/Chibi_Agent_Reads_Secret_Exam_Letter_d29588bb.png'),
  mission01_01: withBaseUrl('assets/aistudio/Neon_Spy_Command_Centre_36a0089c.png'),
  mission01_02: withBaseUrl('assets/aistudio/Overhead_Spy_Command_Desk_80c6775b.png'),
  mission01_03: withBaseUrl('assets/aistudio/Confident_Chibi_Suit_Hero_Pointing_Forward_b3f8acda.png'),
  mission02_01: withBaseUrl('assets/aistudio/Neon_Laser_Mirror_Training_Chamber_295628c6.png'),
  mission02_02: withBaseUrl('assets/aistudio/Neon_Mirror_Laser_Lab_89d2b919.png'),
  mission02_03: withBaseUrl('assets/aistudio/Chibi_Spy_s_Laser_Puzzle_Victory_e787ceb4.png'),
  mission03_01: withBaseUrl('assets/aistudio/Chibi_Agent_with_Emblem_Folder_a32f2b2e.png'),
  mission03_02: withBaseUrl('assets/aistudio/Neon_Zhuyin_Agent_in_Thought_81f665a9.png'),
  mission03_03: withBaseUrl('assets/aistudio/Chibi_Spy_Agent_with_Files_and_Radio_b5c7db0a.png'),
  mission04_01: withBaseUrl('assets/aistudio/Vintage_Radio_Station_in_Amber_Light_17dc6491.png'),
  mission04_02: withBaseUrl('assets/aistudio/Chibi_Spy_Operator_at_the_Console_5fff701d.png'),
  mission04_03: withBaseUrl('assets/aistudio/Chibi_Agent_s_Red-Hot_Evidence_35ddd4f6.png'),
};

export interface ComicPanelSpec {
  readonly slotId: ComicImageSlotId;
  readonly panelNumber: 1 | 2 | 3 | 4;
  readonly slant: ComicSlantDirection;
  readonly sceneTitle: string;
  readonly subtitle: string;
  /** Optional difficulty-specific subtitle override (e.g., Mission 01 basic=3 vs advanced=4 clues). */
  readonly subtitleByGrade?: Partial<Record<GradeLevel, string>>;
  readonly alt: string;
  /** Optional focal point override (e.g. '50% 35%') so character face is never cropped */
  readonly objectPosition?: string;
}

export interface ComicStoryConfig {
  readonly id: 'prologue' | BriefingMissionId;
  readonly chapterCode: string;
  readonly title: string;
  readonly nextButtonLabel: string;
  /** When true, clicking the comic completion button enters gameplay directly without showing the guide page. */
  readonly skipBriefingGuide?: boolean;
  readonly panels: readonly ComicPanelSpec[];
}

export interface MissionBriefingGuide {
  readonly missionId: BriefingMissionId;
  readonly missionCode: string;
  readonly displayName: string;
  readonly howToPlay: string;
  readonly successGoal: string;
  /** Optional dedicated single-block briefing layout (e.g., 「挑戰說明」) */
  readonly customHeading?: string;
  readonly customDescription?: string;
  readonly startButtonLabel?: string;
}

/** Duration (ms) each comic panel holds before advancing to the next panel (within 2-3s range) */
export const COMIC_PANEL_DWELL_MS = 2600;

/** Prologue 3-panel story: 加入高米情報局 */
export const PROLOGUE_COMIC_STORY: ComicStoryConfig = {
  id: 'prologue',
  chapterCode: 'PROLOGUE',
  title: '序章｜加入高米情報局',
  nextButtonLabel: '下一步',
  panels: [
    {
      slotId: 'prologue_01',
      panelNumber: 1,
      slant: 'right',
      sceneTitle: '特務實習生',
      subtitle: '你是一位能力出眾的特務實習生。',
      alt: '主角是一位能力出眾的特務實習生',
      objectPosition: '50% 18%',
    },
    {
      slotId: 'prologue_02',
      panelNumber: 2,
      slant: 'left',
      sceneTitle: '收到邀請函',
      subtitle: '某天，你收到來自神祕情報局的邀請函。',
      alt: '主角收到來自神祕情報局的邀請函',
      objectPosition: '50% 25%',
    },
    {
      slotId: 'prologue_03',
      panelNumber: 3,
      slant: 'right',
      sceneTitle: '閱讀邀請函',
      subtitle: '要加入情報局，你必須通過四項特務考核……',
      alt: '主角從側身後方閱讀邀請函內容',
      objectPosition: '50% 20%',
    },
  ],
};

/** Missions 1–4 background comics sharing the exact same staggered trapezoidal player */
export const MISSION_COMIC_STORIES: Readonly<
  Record<BriefingMissionId, ComicStoryConfig>
> = {
  'mission-01': {
    id: 'mission-01',
    chapterCode: 'MISSION 01',
    title: '任務1｜機密身分辨識',
    nextButtonLabel: '下一步',
    panels: [
      {
        slotId: 'mission01_01',
        panelNumber: 1,
        slant: 'right',
        sceneTitle: '情報局混入間諜',
        subtitle: '情報局內部混入了間諜！',
        alt: '情報局內部混入了可疑間諜',
        objectPosition: '50% 35%',
      },
      {
        slotId: 'mission01_02',
        panelNumber: 2,
        slant: 'left',
        sceneTitle: '特徵線索',
        subtitle: '我們已經有三條關於間諜特徵的線索。',
        subtitleByGrade: {
          basic: '我們已經有三條關於間諜特徵的線索。',
          advanced: '我們已經有四條關於間諜特徵的線索。',
        },
        alt: '主角背對觀眾俯視桌面小螢幕，螢幕顯示髮型、眼鏡與耳環三個方形圖示',
        objectPosition: '50% 42%',
      },
      {
        slotId: 'mission01_03',
        panelNumber: 3,
        slant: 'right',
        sceneTitle: '揪出唯一間諜',
        subtitle: '揪出符合所有條件的唯一間諜吧！',
        alt: '主角正面自信地指向前方，準備指認間諜',
        objectPosition: '50% 20%',
      },
    ],
  },
  'mission-02': {
    id: 'mission-02',
    chapterCode: 'MISSION 02',
    title: '任務2｜雷射防禦破解',
    nextButtonLabel: '下一步',
    panels: [
      {
        slotId: 'mission02_01',
        panelNumber: 1,
        slant: 'right',
        sceneTitle: '雷射訓練室',
        subtitle: '為了成為頂尖特務，你必須通過雷射訓練室！',
        alt: '深藍色科技雷射訓練室中，紅色雷射經過多面可旋轉反射鏡折射至不同方向',
        objectPosition: '50% 45%',
      },
      {
        slotId: 'mission02_02',
        panelNumber: 2,
        slant: 'left',
        sceneTitle: '旋轉反射鏡',
        subtitle: '房間裡的鏡子能夠反射雷射光！',
        alt: '主角站在鏡子後方轉動鏡面，白色手套游標點擊鏡面並顯示點擊光效與旋轉箭頭',
        objectPosition: '50% 45%',
      },
      {
        slotId: 'mission02_03',
        panelNumber: 3,
        slant: 'right',
        sceneTitle: '成功照射終點',
        subtitle: '旋轉鏡子，讓雷射成功照射指定終點！',
        alt: '主角在雷射訓練室正面握拳慶祝，背景紅色雷射成功照射指定終點',
        objectPosition: '50% 42%',
      },
    ],
  },
  'mission-03': {
    id: 'mission-03',
    chapterCode: 'MISSION 03',
    title: '任務3｜加密訊息修復',
    nextButtonLabel: '下一步',
    panels: [
      {
        slotId: 'mission03_01',
        panelNumber: 1,
        slant: 'right',
        sceneTitle: '發現神祕情報',
        subtitle: '情報局收到了一份神祕的機密情報。',
        alt: '主角在深藍背景前手持棕色文件夾，發現一份神祕機密情報',
        objectPosition: '50% 28%',
      },
      {
        slotId: 'mission03_02',
        panelNumber: 2,
        slant: 'left',
        sceneTitle: '發現注音密碼',
        subtitle: '訊息被轉換成注音符號，必須找出正確的注音才能還原內容。',
        alt: '主角正面單手撐下巴思考，背景是綠色垂直注音符號數據碼',
        objectPosition: '50% 35%',
      },
      {
        slotId: 'mission03_03',
        panelNumber: 3,
        slant: 'right',
        sceneTitle: '成功解開密碼',
        subtitle: '解開注音密碼，修復完整情報，完成特務考核！',
        alt: '主角拿著解碼完成的文件夾與通訊電話興奮彙報正確訊息',
        objectPosition: '50% 28%',
      },
    ],
  },
  'mission-04': {
    id: 'mission-04',
    chapterCode: 'MISSION 04',
    title: '任務4｜摩斯密碼解密',
    nextButtonLabel: '下一步',
    panels: [
      {
        slotId: 'mission04_01',
        panelNumber: 1,
        slant: 'right',
        sceneTitle: '截獲無線電訊號',
        subtitle: '情報局擷取到敵方的無線電訊號！',
        alt: '地下情報室桌上的大型無線電接收設備顯示綠色訊號波形，後方有摩斯密碼與證物單字提示板',
        objectPosition: '50% 48%',
      },
      {
        slotId: 'mission04_02',
        panelNumber: 2,
        slant: 'left',
        sceneTitle: '仔細聆聽訊號',
        subtitle: '訊號裡隱藏著正確的證物地點。',
        alt: '主角戴著耳機坐在桌前專心聆聽無線電訊號並拿筆記錄於筆記本上',
        objectPosition: '50% 25%',
      },
      {
        slotId: 'mission04_03',
        panelNumber: 3,
        slant: 'right',
        sceneTitle: '確認證物地點',
        subtitle: '必須仔細聆聽，才能解讀真正的訊息！',
        alt: '主角自信地拿著紅色調的金屬手提箱證物照片並指向照片中的證物',
        objectPosition: '50% 22%',
      },
    ],
  },
};

/** Page 2 Mission Gameplay & Success Goal Briefing copy for Missions 1–4 */
export const MISSION_BRIEFING_GUIDES: Readonly<
  Record<BriefingMissionId, MissionBriefingGuide>
> = {
  'mission-01': {
    missionId: 'mission-01',
    missionCode: 'MISSION 01',
    displayName: '任務1｜機密身分辨識',
    howToPlay:
      '仔細觀察人物的外型特徵與相關線索，逐一比對資料，找出符合所有條件的正確人物。',
    successGoal: '正確辨認指定人物，完成身分調查。',
  },
  'mission-02': {
    missionId: 'mission-02',
    missionCode: 'MISSION 02',
    displayName: '任務2｜雷射防禦破解',
    howToPlay:
      '點擊場景中的反射鏡，每次旋轉90度，改變雷射光線的反射方向。觀察光線路徑，調整鏡面角度。每隊可上台挑戰，換隊可切換地圖，直到全班通關，再由老師公布本關線索。',
    successGoal: '讓雷射光線成功照射指定目標，解除防禦系統。',
  },
  'mission-03': {
    missionId: 'mission-03',
    missionCode: 'MISSION 03',
    displayName: '任務3｜加密訊息修復',
    howToPlay:
      '觀察題目中的注音符號，使用注音鍵盤輸入正確的符號，逐步還原被破壞的訊息。',
    successGoal: '正確解讀並修復完整的機密訊息。',
  },
  'mission-04': {
    missionId: 'mission-04',
    missionCode: 'MISSION 04',
    displayName: '任務4｜摩斯密碼解密',
    howToPlay:
      '仔細聆聽摩斯密碼的長音與短音，解讀出英文單字，再從提供的圖片中找出正確答案。',
    successGoal: '正確解讀全部訊號，完成三道解密題目。',
  },
};

/**
 * Resolves a mission's comic story with any grade-specific subtitle overrides
 * (e.g., Mission 01 has 3 clue conditions in basic and 4 clue conditions in advanced).
 */
export function getMissionComicStory(
  missionId: BriefingMissionId,
  selectedGrade: GradeLevel | null,
): ComicStoryConfig {
  const baseStory = MISSION_COMIC_STORIES[missionId];
  const difficulty: GradeLevel = selectedGrade ?? 'basic';
  const hasOverride = baseStory.panels.some(
    (panel) => panel.subtitleByGrade?.[difficulty],
  );
  if (!hasOverride) return baseStory;

  return {
    ...baseStory,
    panels: baseStory.panels.map((panel) => ({
      ...panel,
      subtitle: panel.subtitleByGrade?.[difficulty] ?? panel.subtitle,
    })),
  };
}
