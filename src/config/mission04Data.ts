import type { GradeLevel } from '../types/game';
import { withBaseUrl } from '../utils/assetUrl';

/**
 * MISSION 04 clue letter revealed upon completing all 3 questions.
 */
export const MISSION_04_CLUE_LETTER: string = 'B';

/**
 * User-provided clean 16:9 underground spy communication room scene background
 * (contains fixed left Morse code board, blank right intel board, and clean wooden desk).
 */
export const MISSION_04_BUNKER_BACKDROP = withBaseUrl(
  'assets/aistudio/Steampunk_Morse_Code_Workshop_22080747.png',
);

/**
 * User-provided vintage leather TOP SECRET journal asset (transparent RGBA PNG)
 * used as the evidence photo reveal entrance for Basic Q1.
 */
export const MISSION_04_BASIC_Q1_JOURNAL_IMAGE = withBaseUrl(
  'assets/aistudio/Top_Secret_Leather_Journal_59005c7f.png',
);

export type BasicPictogramId =
  | 'RED'
  | 'BOX'
  | 'GOLD'
  | 'KEY'
  | 'BED'
  | 'FOX'
  | 'BLUE'
  | 'COIN'
  | 'ROOM'
  | 'CLOCK'
  | 'TABLE'
  | 'GLUE'
  | 'CABLE'
  | 'GREEN'
  | 'CHAIR'
  | 'BLACK'
  | 'BOOK'
  | 'IN'
  | 'BLANK'
  | 'COOK'
  | 'ON';

export interface BasicGlossaryWord {
  readonly word: string;
  readonly pictogramId: BasicPictogramId;
  readonly isAnswerWord: boolean;
}

export interface AdvancedGlossaryWord {
  readonly word: string;
  readonly chinese: string;
  readonly isAnswerWord: boolean;
}

export interface Mission04ImageOption {
  readonly id: string;
  readonly imageUrl: string;
  readonly alt: string;
  readonly isCorrect: boolean;
}

export interface Mission04BasicQuestion {
  readonly id: string;
  readonly order: number;
  readonly difficulty: 'basic';
  readonly title: string;
  readonly frequencyLabel: string;
  readonly correctWords: readonly [string, string, string, string];
  readonly distractorWords: readonly [string, string, string, string];
  /** Always 8 entries (4 correct + 4 distractors), English + picture only, NO Chinese */
  readonly glossary: readonly BasicGlossaryWord[];
  readonly options: readonly [
    Mission04ImageOption,
    Mission04ImageOption,
    Mission04ImageOption,
  ];
}

export interface Mission04AdvancedQuestion {
  readonly id: string;
  readonly order: number;
  readonly difficulty: 'advanced';
  readonly title: string;
  readonly frequencyLabel: string;
  readonly correctWords: readonly [string, string, string, string];
  readonly distractorWords: readonly [string, string, string, string];
  /** Always 8 entries (4 correct + 4 distractors), English + Chinese only, NO images */
  readonly glossary: readonly AdvancedGlossaryWord[];
  readonly options: readonly [
    Mission04ImageOption,
    Mission04ImageOption,
    Mission04ImageOption,
  ];
}

export type Mission04Question = Mission04BasicQuestion | Mission04AdvancedQuestion;

/**
 * Separated Mission 04 datasets for Basic (初階特務) and Advanced (進階特務).
 * Each tier has 3 independent questions with 4 Morse words + 4 distractors
 * and 3 custom-rendered espionage intelligence photos.
 */
export const MISSION_04_BASIC_QUESTIONS: readonly Mission04BasicQuestion[] = [
  {
    id: 'm4-basic-q1',
    order: 1,
    difficulty: 'basic',
    title: '情報訊號 01',
    frequencyLabel: 'CH-01 · 142.8 MHz',
    correctWords: ['RED', 'BOX', 'GOLD', 'KEY'],
    distractorWords: ['BED', 'FOX', 'BLUE', 'COIN'],
    glossary: [
      { word: 'RED', pictogramId: 'RED', isAnswerWord: true },
      { word: 'BED', pictogramId: 'BED', isAnswerWord: false },
      { word: 'BOX', pictogramId: 'BOX', isAnswerWord: true },
      { word: 'FOX', pictogramId: 'FOX', isAnswerWord: false },
      { word: 'BLUE', pictogramId: 'BLUE', isAnswerWord: false },
      { word: 'GOLD', pictogramId: 'GOLD', isAnswerWord: true },
      { word: 'COIN', pictogramId: 'COIN', isAnswerWord: false },
      { word: 'KEY', pictogramId: 'KEY', isAnswerWord: true },
    ],
    options: [
      {
        id: 'm4-b1-a-goldbox-goldkey',
        imageUrl: withBaseUrl(
          'assets/aistudio/Vintage_Golden_Key_in_Ornate_Velvet_Box-1_c0bb5969.png',
        ),
        alt: '情報照片 A：金色盒子與金色鑰匙',
        isCorrect: false,
      },
      {
        id: 'm4-b1-b-redbox-goldkey',
        imageUrl: withBaseUrl(
          'assets/aistudio/Vintage_Red_Box_with_Ornate_Key-2_c39c94a7.png',
        ),
        alt: '情報照片 B：紅色盒子與金色鑰匙',
        isCorrect: true,
      },
      {
        id: 'm4-b1-c-redbox-redkey',
        imageUrl: withBaseUrl(
          'assets/aistudio/Vintage_Red_Box_with_Ornate_Key-3_1835981f.png',
        ),
        alt: '情報照片 C：紅色盒子與紅色鑰匙',
        isCorrect: false,
      },
    ],
  },
  {
    id: 'm4-basic-q2',
    order: 2,
    difficulty: 'basic',
    title: '情報訊號 02',
    frequencyLabel: 'CH-02 · 156.4 MHz',
    correctWords: ['BLUE', 'ROOM', 'CLOCK', 'TABLE'],
    distractorWords: ['GLUE', 'CABLE', 'GREEN', 'CHAIR'],
    glossary: [
      { word: 'BLUE', pictogramId: 'BLUE', isAnswerWord: true },
      { word: 'GLUE', pictogramId: 'GLUE', isAnswerWord: false },
      { word: 'GREEN', pictogramId: 'GREEN', isAnswerWord: false },
      { word: 'ROOM', pictogramId: 'ROOM', isAnswerWord: true },
      { word: 'CHAIR', pictogramId: 'CHAIR', isAnswerWord: false },
      { word: 'CLOCK', pictogramId: 'CLOCK', isAnswerWord: true },
      { word: 'CABLE', pictogramId: 'CABLE', isAnswerWord: false },
      { word: 'TABLE', pictogramId: 'TABLE', isAnswerWord: true },
    ],
    options: [
      {
        id: 'm4-b2-a-office-clock',
        imageUrl: withBaseUrl(
          'assets/aistudio/Vintage_Sunlit_Detective_Office-1_49ffae4e.png',
        ),
        alt: '情報照片 A：淺色辦公室，牆上有時鐘與凌亂的辦公桌',
        isCorrect: false,
      },
      {
        id: 'm4-b2-b-blueroom-clock-table',
        imageUrl: withBaseUrl(
          'assets/aistudio/Worn_Vintage_Snapshot_of_a_Moody_Dinner_Table-2_cba9f638.png',
        ),
        alt: '情報照片 B：藍色公寓晚間，牆上有時鐘與中心餐桌',
        isCorrect: true,
      },
      {
        id: 'm4-b2-c-blueclassroom-noclock',
        imageUrl: withBaseUrl(
          'assets/aistudio/Vintage_Empty_Classroom_Photo-3_9015f931.png',
        ),
        alt: '情報照片 C：藍色教室白天，有課桌椅且沒有時鐘',
        isCorrect: false,
      },
    ],
  },
  {
    id: 'm4-basic-q3',
    order: 3,
    difficulty: 'basic',
    title: '情報訊號 03',
    frequencyLabel: 'CH-03 · 168.2 MHz',
    correctWords: ['BLACK', 'BOOK', 'IN', 'BOX'],
    distractorWords: ['BLANK', 'COOK', 'RED', 'ON'],
    glossary: [
      { word: 'BLACK', pictogramId: 'BLACK', isAnswerWord: true },
      { word: 'BLANK', pictogramId: 'BLANK', isAnswerWord: false },
      { word: 'RED', pictogramId: 'RED', isAnswerWord: false },
      { word: 'BOOK', pictogramId: 'BOOK', isAnswerWord: true },
      { word: 'COOK', pictogramId: 'COOK', isAnswerWord: false },
      { word: 'IN', pictogramId: 'IN', isAnswerWord: true },
      { word: 'ON', pictogramId: 'ON', isAnswerWord: false },
      { word: 'BOX', pictogramId: 'BOX', isAnswerWord: true },
    ],
    options: [
      {
        id: 'm4-b3-a-warehouse-blackbook',
        imageUrl: withBaseUrl(
          'assets/aistudio/Dusty_Ledger_on_a_Rusted_Shelf-1_9b156e47.png',
        ),
        alt: '情報照片 A：陳舊倉庫架上打開的紙盒內有一本黑色的書',
        isCorrect: true,
      },
      {
        id: 'm4-b3-b-library-blackbook',
        imageUrl: withBaseUrl(
          'assets/aistudio/Sunlit_Library_with_Vintage_Frame-2_d76f7038.png',
        ),
        alt: '情報照片 B：白天圖書館桌上有一本黑色的書',
        isCorrect: false,
      },
      {
        id: 'm4-b3-c-bedroom-greybook',
        imageUrl: withBaseUrl(
          'assets/aistudio/Vintage_Boy_s_Bedroom_Treasure_Box-3_2076c628.png',
        ),
        alt: '情報照片 C：男孩房間床鋪下打開的盒子內有一本灰色的書',
        isCorrect: false,
      },
    ],
  },
] as const;

export const MISSION_04_ADVANCED_QUESTIONS: readonly Mission04AdvancedQuestion[] = [
  {
    id: 'm4-adv-q1',
    order: 1,
    difficulty: 'advanced',
    title: '隱藏的財物',
    frequencyLabel: 'CH-01 · 214.6 MHz',
    correctWords: ['COINS', 'GOLD', 'IN', 'BOX'],
    distractorWords: ['COILS', 'COLD', 'STEEL', 'OUT'],
    glossary: [
      { word: 'COINS', chinese: '硬幣', isAnswerWord: true },
      { word: 'COILS', chinese: '線圈', isAnswerWord: false },
      { word: 'GOLD', chinese: '金色', isAnswerWord: true },
      { word: 'COLD', chinese: '寒冷', isAnswerWord: false },
      { word: 'STEEL', chinese: '鋼', isAnswerWord: false },
      { word: 'IN', chinese: '裡面', isAnswerWord: true },
      { word: 'OUT', chinese: '外面', isAnswerWord: false },
      { word: 'BOX', chinese: '箱子', isAnswerWord: true },
    ],
    options: [
      {
        id: 'm4-a1-a-coin-beside-box',
        imageUrl: withBaseUrl(
          'assets/aistudio/Antique_Treasure_Chest_and_Compass_Coin-1_6b6fbedc.png',
        ),
        alt: '情報照片 A：一枚金色硬幣放在精緻的盒子旁',
        isCorrect: false,
      },
      {
        id: 'm4-a1-b-greycoins-in-toybox',
        imageUrl: withBaseUrl(
          'assets/aistudio/Vintage_Toy_Box_of_Silver_Coins-2_e70f49ee.png',
        ),
        alt: '情報照片 B：一堆灰色硬幣放在玩具盒子裡',
        isCorrect: false,
      },
      {
        id: 'm4-a1-c-goldcoins-in-chest',
        imageUrl: withBaseUrl(
          'assets/aistudio/Vintage_Treasure_Chest_of_Gold_Coins-3_3eaed31c.png',
        ),
        alt: '情報照片 C：一堆金色硬幣在古老的盒子裡',
        isCorrect: true,
      },
    ],
  },
  {
    id: 'm4-adv-q2',
    order: 2,
    difficulty: 'advanced',
    title: '辦公桌情報',
    frequencyLabel: 'CH-02 · 238.9 MHz',
    correctWords: ['BLACK', 'BAG', 'DESK', 'UNDER'],
    distractorWords: ['BLANK', 'TAG', 'WHITE', 'ABOVE'],
    glossary: [
      { word: 'BLACK', chinese: '黑色', isAnswerWord: true },
      { word: 'BLANK', chinese: '空白', isAnswerWord: false },
      { word: 'WHITE', chinese: '白色', isAnswerWord: false },
      { word: 'BAG', chinese: '包包', isAnswerWord: true },
      { word: 'TAG', chinese: '標籤', isAnswerWord: false },
      { word: 'DESK', chinese: '書桌', isAnswerWord: true },
      { word: 'UNDER', chinese: '下方', isAnswerWord: true },
      { word: 'ABOVE', chinese: '上方', isAnswerWord: false },
    ],
    options: [
      {
        id: 'm4-a2-a-briefcase-on-desk',
        imageUrl: withBaseUrl(
          'assets/aistudio/Vintage_Briefcase_Under_Lamplight-1_8d062c56.png',
        ),
        alt: '情報照片 A：黑色公事包在桌子上',
        isCorrect: false,
      },
      {
        id: 'm4-a2-b-backpack-under-desk',
        imageUrl: withBaseUrl(
          'assets/aistudio/Worn_Black_Case_Beneath_Workbench-2_ecf40637.png',
        ),
        alt: '情報照片 B：黑色背包在桌子下方',
        isCorrect: true,
      },
      {
        id: 'm4-a2-c-leatherbag-on-chair',
        imageUrl: withBaseUrl(
          'assets/aistudio/Vintage_Briefcase_on_Wooden_Chair-3_c48f7535.png',
        ),
        alt: '情報照片 C：黑色皮包在椅子上',
        isCorrect: false,
      },
    ],
  },
  {
    id: 'm4-adv-q3',
    order: 3,
    difficulty: 'advanced',
    title: '綠色木箱裡的刀子',
    frequencyLabel: 'CH-03 · 271.5 MHz',
    correctWords: ['KNIFE', 'IN', 'GREEN', 'CRATE'],
    distractorWords: ['KNOCK', 'ON', 'RED', 'CRANE'],
    glossary: [
      { word: 'KNIFE', chinese: '刀子', isAnswerWord: true },
      { word: 'KNOCK', chinese: '敲門', isAnswerWord: false },
      { word: 'IN', chinese: '裡面', isAnswerWord: true },
      { word: 'ON', chinese: '上面', isAnswerWord: false },
      { word: 'GREEN', chinese: '綠色', isAnswerWord: true },
      { word: 'RED', chinese: '紅色', isAnswerWord: false },
      { word: 'CRATE', chinese: '木箱', isAnswerWord: true },
      { word: 'CRANE', chinese: '吊車', isAnswerWord: false },
    ],
    options: [
      {
        id: 'm4-a3-a-cleaver-on-greenbox',
        imageUrl: withBaseUrl(
          'assets/aistudio/Vintage_Cleaver_on_Weathered_Green_Chest-1_a2ee9311.png',
        ),
        alt: '情報照片 A：菜刀在綠色木箱上',
        isCorrect: false,
      },
      {
        id: 'm4-a3-b-knife-in-redbox',
        imageUrl: withBaseUrl(
          'assets/aistudio/Vintage_Velvet_Dagger_Keepsake_Box-2_04a63dcc.png',
        ),
        alt: '情報照片 B：刀子在紅色木箱裡',
        isCorrect: false,
      },
      {
        id: 'm4-a3-c-knife-in-greenbox',
        imageUrl: withBaseUrl(
          'assets/aistudio/Vintage_Dagger_in_Weathered_Green_Chest-3_474bebdd.png',
        ),
        alt: '情報照片 C：刀子在綠色木箱裡',
        isCorrect: true,
      },
    ],
  },
] as const;

export const MISSION_04_QUESTIONS: Readonly<
  Record<GradeLevel, readonly Mission04Question[]>
> = {
  basic: MISSION_04_BASIC_QUESTIONS,
  advanced: MISSION_04_ADVANCED_QUESTIONS,
};

/**
 * Fisher-Yates shuffle returning a brand-new array so the 3 intelligence photos
 * appear in randomized order on each question entry or mission restart.
 * Answer validation always checks `option.isCorrect`, never index position.
 */
export function shuffleImageOptions(
  options: readonly Mission04ImageOption[],
): Mission04ImageOption[] {
  const copy = [...options];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}
