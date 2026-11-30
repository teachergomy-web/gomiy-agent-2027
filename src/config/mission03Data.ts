import type { GradeLevel } from '../types/game';

/**
 * Complete standard Taiwan Zhuyin (Bopomofo) symbol groups:
 * 21 initials (聲母) + 3 medials (介音) + 13 finals (韻母) + 4 tone marks (聲調) = 41 symbols.
 */
export const ZHUYIN_GROUPS = {
  initials: [
    'ㄅ',
    'ㄆ',
    'ㄇ',
    'ㄈ',
    'ㄉ',
    'ㄊ',
    'ㄋ',
    'ㄌ',
    'ㄍ',
    'ㄎ',
    'ㄏ',
    'ㄐ',
    'ㄑ',
    'ㄒ',
    'ㄓ',
    'ㄔ',
    'ㄕ',
    'ㄖ',
    'ㄗ',
    'ㄘ',
    'ㄙ',
  ] as const,
  medials: ['ㄧ', 'ㄨ', 'ㄩ'] as const,
  finals: [
    'ㄚ',
    'ㄛ',
    'ㄜ',
    'ㄝ',
    'ㄞ',
    'ㄟ',
    'ㄠ',
    'ㄡ',
    'ㄢ',
    'ㄣ',
    'ㄤ',
    'ㄥ',
    'ㄦ',
  ] as const,
  tones: ['ˊ', 'ˇ', 'ˋ', '˙'] as const,
} as const;

/**
 * Unified 37 standard Taiwan Zhuyin (Bopomofo) symbols in canonical order (excluding tone marks).
 */
export const ZHUYIN_ALL_37: readonly string[] = [
  ...ZHUYIN_GROUPS.initials,
  ...ZHUYIN_GROUPS.medials,
  ...ZHUYIN_GROUPS.finals,
];

export const ZHUYIN_TONE_LABELS: Record<string, string> = {
  'ˊ': '二聲',
  'ˇ': '三聲',
  'ˋ': '四聲',
  '˙': '輕聲',
};

const TONE_CHAR_SET = new Set<string>(ZHUYIN_GROUPS.tones);

export type ZhuyinToken =
  | { type: 'static'; char: string }
  | { type: 'blank'; blankIndex: number; expected: string };

export interface ZhuyinSyllable {
  /** All original tokens in sequence */
  tokens: readonly ZhuyinToken[];
  /** Vertical phonetic stack (聲母 / 介音 / 韻母 / clickable □ blanks), rendered top-to-bottom */
  phoneticTokens: readonly ZhuyinToken[];
  /** Tone mark (ˊ / ˇ / ˋ rendered to the right of phoneticTokens; neutral tone ˙ rendered centered above) */
  toneChar: string | null;
  /** Whether extra inter-word spacing should follow this syllable */
  hasWordBreakAfter: boolean;
}

export interface Mission03Sentence {
  id: string;
  order: number;
  label: string;
  rawZhuyin: string;
  answerText: string;
  expectedBlanks: readonly string[];
  syllables: readonly ZhuyinSyllable[];
}

interface RawMission03Sentence {
  id: string;
  order: number;
  label: string;
  rawZhuyin: string;
  answerText: string;
  expectedBlanks: readonly string[];
  /** Syllable indices after which a Chinese phrase/word ends for clearer classroom reading */
  wordBreaks: readonly number[];
}

/**
 * Parses a full-width-space-separated Zhuyin prompt string into structured vertical
 * syllable blocks, preserving exact blank order and separating right-side tone marks.
 */
function buildSentence(raw: RawMission03Sentence): Mission03Sentence {
  const parts = raw.rawZhuyin.split('　');
  const wordBreakSet = new Set(raw.wordBreaks);
  let blankCursor = 0;

  const syllables: ZhuyinSyllable[] = parts.map((syllableStr, sylIdx) => {
    const tokens: ZhuyinToken[] = [];
    const phoneticTokens: ZhuyinToken[] = [];
    let toneChar: string | null = null;

    for (const ch of Array.from(syllableStr)) {
      if (ch === '□') {
        const expected = raw.expectedBlanks[blankCursor];
        if (!expected) {
          throw new Error(
            `Mission 03 sentence ${raw.id} missing expected symbol for blank #${blankCursor}`,
          );
        }
        const token: ZhuyinToken = {
          type: 'blank',
          blankIndex: blankCursor,
          expected,
        };
        tokens.push(token);
        phoneticTokens.push(token);
        blankCursor += 1;
      } else if (TONE_CHAR_SET.has(ch)) {
        const token: ZhuyinToken = { type: 'static', char: ch };
        tokens.push(token);
        toneChar = ch;
      } else {
        const token: ZhuyinToken = { type: 'static', char: ch };
        tokens.push(token);
        phoneticTokens.push(token);
      }
    }

    return {
      tokens,
      phoneticTokens,
      toneChar,
      hasWordBreakAfter: wordBreakSet.has(sylIdx),
    };
  });

  if (blankCursor !== raw.expectedBlanks.length) {
    throw new Error(
      `Mission 03 sentence ${raw.id} blank count mismatch: parsed ${blankCursor}, expected ${raw.expectedBlanks.length}`,
    );
  }

  return {
    id: raw.id,
    order: raw.order,
    label: raw.label,
    rawZhuyin: raw.rawZhuyin,
    answerText: raw.answerText,
    expectedBlanks: raw.expectedBlanks,
    syllables,
  };
}

/**
 * MISSION 03｜秘密通訊：注音訊息修復
 * Official clue letter revealed by teacher after all 3 transmissions are restored.
 */
export const MISSION_03_CLUE_LETTER = 'H';

export const MISSION_03_SENTENCES: Record<GradeLevel, readonly Mission03Sentence[]> = {
  basic: [
    buildSentence({
      id: 'basic-01',
      order: 1,
      label: '訊號 01',
      rawZhuyin: 'ㄑㄧ□ˊ　□ㄠˋ　ㄩㄢˊ　ㄧˇ　ㄐㄧㄥ　ㄉㄠˋ　ㄉ□ˊ　□ㄨˋ　ㄎㄡˇ　ㄈㄨˋ　ㄐㄧㄣˋ',
      answerText: '情報員已經到達入口附近。',
      expectedBlanks: ['ㄥ', 'ㄅ', 'ㄚ', 'ㄖ'],
      // 情報員 / 已經 / 到達 / 入口 / 附近
      wordBreaks: [2, 4, 6, 8],
    }),
    buildSentence({
      id: 'basic-02',
      order: 2,
      label: '訊號 02',
      rawZhuyin: 'ㄑㄧㄥˇ　ㄅㄚˇ　□ㄨㄥˊ　ㄙㄜˋ　ㄒㄧ□　ㄗ˙　ㄈㄤˋ　ㄗㄞˋ　□ㄨㄛ　ㄕㄤˋ',
      answerText: '請把紅色箱子放在桌上。',
      expectedBlanks: ['ㄏ', 'ㄤ', 'ㄓ'],
      // 請把 / 紅色 / 箱子 / 放在 / 桌上
      wordBreaks: [1, 3, 5, 7],
    }),
    buildSentence({
      id: 'basic-03',
      order: 3,
      label: '訊號 03',
      rawZhuyin: '□ㄧˋ　ㄇ□ˇ　ㄘ□ˊ　ㄗㄞˋ　ㄕㄨ　ㄅ□ˇ　ㄏㄡˋ　ㄇ□ㄢˋ',
      answerText: '密碼藏在書本後面。',
      expectedBlanks: ['ㄇ', 'ㄚ', 'ㄤ', 'ㄣ', 'ㄧ'],
      // 密碼 / 藏在 / 書本 / 後面
      wordBreaks: [1, 3, 5],
    }),
  ],
  advanced: [
    buildSentence({
      id: 'advanced-01',
      order: 1,
      label: '訊號 01',
      // 「真」固定使用 ㄓ□，不加聲調符號
      rawZhuyin: 'ㄓ□　ㄓㄥˋ　ㄉㄜ˙　□　ㄌㄧㄠˋ　ㄈㄤˋ　ㄗㄞˋ　□ㄠˇ　□ㄧ□ˇ　□ㄧㄤ　ㄌㄧˇ',
      answerText: '真正的資料放在保險箱裡。',
      expectedBlanks: ['ㄣ', 'ㄗ', 'ㄅ', 'ㄒ', 'ㄢ', 'ㄒ'],
      // 真正的 / 資料 / 放在 / 保險箱 / 裡
      wordBreaks: [2, 4, 6, 9],
    }),
    buildSentence({
      id: 'advanced-02',
      order: 2,
      label: '訊號 02',
      // 「止」標準注音為 ㄓˇ（無介音），空格置於聲母位 □ˇ -> ㄓ
      rawZhuyin: 'ㄐㄧ□　□ˋ　□ㄧˋ　ㄧˇ　ㄐㄧㄥ　□ㄧ□ˊ　□ˇ　ㄩㄣˋ　ㄗㄨㄛˋ',
      answerText: '監視器已經停止運作。',
      expectedBlanks: ['ㄢ', 'ㄕ', 'ㄑ', 'ㄊ', 'ㄥ', 'ㄓ'],
      // 監視器 / 已經 / 停止 / 運作
      wordBreaks: [2, 4, 6],
    }),
    buildSentence({
      id: 'advanced-03',
      order: 3,
      label: '訊號 03',
      rawZhuyin: 'ㄌ□ˊ　ㄎ□　ㄑㄧㄢˊ　ㄐ□ˋ　ㄉㄜˊ　ㄕ□　□ㄨˊ　ㄙㄨㄛˇ　ㄧㄡˇ　ㄐ□ˋ　□ㄨˋ',
      answerText: '離開前記得刪除所有紀錄。',
      expectedBlanks: ['ㄧ', 'ㄞ', 'ㄧ', 'ㄢ', 'ㄔ', 'ㄧ', 'ㄌ'],
      // 離開前 / 記得 / 刪除 / 所有 / 紀錄
      wordBreaks: [2, 4, 6, 8],
    }),
  ],
};
