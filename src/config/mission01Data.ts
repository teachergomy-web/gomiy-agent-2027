import agentA from '../assets/images/agent_a_1795533306705.jpg';
import agentBAdv from '../assets/images/agent_b_adv_1795533275306.jpg';
import agentBBasic from '../assets/images/agent_b_basic_1795533273871.jpg';
import agentC from '../assets/images/agent_c_1795533274677.jpg';
import agentD from '../assets/images/agent_d_1795533276398.jpg';
import agentE from '../assets/images/agent_e_1795533276172.jpg';
import agentF from '../assets/images/agent_f_1795533274128.jpg';
import agentG from '../assets/images/agent_g_1795533274645.jpg';
import agentHAdv from '../assets/images/agent_h_adv_1795533275666.jpg';
import agentHBasic from '../assets/images/agent_h_basic_1795533278667.jpg';
import agentIAdv from '../assets/images/agent_i_adv_1795533367972.jpg';
import agentIBasic from '../assets/images/agent_i_basic_1795533275345.jpg';
import agentJ from '../assets/images/agent_j_1795533275216.jpg';
import agentK from '../assets/images/agent_k_1795533274093.jpg';
import agentL from '../assets/images/agent_l_1795533273867.jpg';
import agentM from '../assets/images/agent_m_1795533275921.jpg';
import agentN from '../assets/images/agent_n_1795533405072.jpg';
import agentO from '../assets/images/agent_o_1795533308122.jpg';
import type { GradeLevel, Mission01Agent, Mission01Condition, Mission01Dataset } from '../types/game';

/**
 * Generated 3D spy character portrait assets for MISSION 01 (特務身分認證).
 * Distinct variants are mapped for agents B, H, and I where Basic vs Advanced traits differ.
 */
const PORTRAITS = {
  A: agentA,
  B_BASIC: agentBBasic,
  B_ADV: agentBAdv,
  C: agentC,
  D: agentD,
  E: agentE,
  F: agentF,
  G: agentG,
  H_BASIC: agentHBasic,
  H_ADV: agentHAdv,
  I_BASIC: agentIBasic,
  I_ADV: agentIAdv,
  J: agentJ,
  K: agentK,
  L: agentL,
  M: agentM,
  N: agentN,
  O: agentO,
} as const;

const BASIC_AGENTS: readonly Mission01Agent[] = [
  {
    code: 'A',
    image: PORTRAITS.A,
    traits: {
      gender: '男',
      hairstyle: '短髮',
      hairColor: '黑',
      eyeColor: '棕',
      glasses: '圓框',
      earrings: '無',
      necklace: '無',
      topFeature: '西裝翻領',
    },
  },
  {
    code: 'B',
    image: PORTRAITS.B_BASIC,
    traits: {
      gender: '女',
      hairstyle: '長直髮',
      hairColor: '棕',
      eyeColor: '黑',
      glasses: '圓框',
      earrings: '無',
      necklace: '細鍊',
      topFeature: '立領',
    },
  },
  {
    code: 'C',
    image: PORTRAITS.F,
    traits: {
      gender: '女',
      hairstyle: '短鮑伯',
      hairColor: '金',
      eyeColor: '藍',
      glasses: '無',
      earrings: '耳釘',
      necklace: '細鍊',
      topFeature: '襯衫領',
    },
  },
  {
    code: 'D',
    image: PORTRAITS.D,
    traits: {
      gender: '女',
      hairstyle: '高馬尾',
      hairColor: '黑',
      eyeColor: '綠',
      glasses: '無',
      earrings: '圈式',
      necklace: '粗鍊',
      topFeature: '雙排扣',
    },
  },
  {
    code: 'E',
    image: PORTRAITS.E,
    traits: {
      gender: '男',
      hairstyle: '自然捲短髮',
      hairColor: '棕',
      eyeColor: '灰',
      glasses: '方框',
      earrings: '無',
      necklace: '無',
      topFeature: '肩章',
    },
  },
  {
    code: 'F',
    image: PORTRAITS.C,
    traits: {
      gender: '男',
      hairstyle: '側分短髮',
      hairColor: '灰',
      eyeColor: '藍',
      glasses: '墨鏡',
      earrings: '無',
      necklace: '吊墜',
      topFeature: '拉鍊立領',
    },
  },
  {
    code: 'G',
    image: PORTRAITS.G,
    traits: {
      gender: '男',
      hairstyle: '平頭',
      hairColor: '黑',
      eyeColor: '綠',
      glasses: '無',
      earrings: '耳釘',
      necklace: '吊墜',
      topFeature: '交叉領',
    },
  },
  {
    code: 'H',
    image: PORTRAITS.H_BASIC,
    traits: {
      gender: '女',
      hairstyle: '雙馬尾',
      hairColor: '棕',
      eyeColor: '棕',
      glasses: '圓框',
      earrings: '垂墜式',
      necklace: '粗鍊',
      topFeature: '拉鍊上衣',
    },
  },
  {
    code: 'I',
    image: PORTRAITS.I_BASIC,
    traits: {
      gender: '男',
      hairstyle: '中分短髮',
      hairColor: '棕',
      eyeColor: '棕',
      glasses: '方框',
      earrings: '圈式',
      necklace: '無',
      topFeature: '高領上衣',
    },
  },
  {
    code: 'J',
    image: PORTRAITS.J,
    traits: {
      gender: '女',
      hairstyle: '側編髮',
      hairColor: '黑',
      eyeColor: '藍',
      glasses: '墨鏡',
      earrings: '無',
      necklace: '吊墜',
      topFeature: '肩部裝飾',
    },
  },
] as const;

const BASIC_CONDITIONS: readonly Mission01Condition[] = [
  {
    step: 1,
    phaseTitle: '條件一｜特徵線索',
    prompt: '請找出所有有佩戴項鍊的特務。',
  },
  {
    step: 2,
    phaseTitle: '條件二｜特徵線索',
    prompt: '找出完全沒有佩戴眼鏡（包含墨鏡）的人。',
  },
  {
    step: 3,
    phaseTitle: '條件三｜確認身分',
    prompt: '找出女性，而且戴著耳釘的人。',
  },
] as const;

const ADVANCED_AGENTS: readonly Mission01Agent[] = [
  {
    code: 'A',
    image: PORTRAITS.A,
    traits: {
      gender: '男',
      hairstyle: '短髮',
      hairColor: '黑',
      eyeColor: '棕',
      glasses: '圓框',
      earrings: '無',
      necklace: '無',
      topFeature: '西裝翻領',
    },
  },
  {
    code: 'B',
    image: PORTRAITS.C,
    traits: {
      gender: '男',
      hairstyle: '側分短髮',
      hairColor: '灰',
      eyeColor: '藍',
      glasses: '墨鏡',
      earrings: '無',
      necklace: '吊墜',
      topFeature: '拉鍊立領',
    },
  },
  {
    code: 'C',
    image: PORTRAITS.B_ADV,
    traits: {
      gender: '女',
      hairstyle: '長直髮',
      hairColor: '棕',
      eyeColor: '綠',
      glasses: '圓框',
      earrings: '耳釘',
      necklace: '細鍊',
      topFeature: '立領',
    },
  },
  {
    code: 'D',
    image: PORTRAITS.D,
    traits: {
      gender: '女',
      hairstyle: '高馬尾',
      hairColor: '黑',
      eyeColor: '綠',
      glasses: '無',
      earrings: '圈式',
      necklace: '粗鍊',
      topFeature: '雙排扣',
    },
  },
  {
    code: 'E',
    image: PORTRAITS.E,
    traits: {
      gender: '男',
      hairstyle: '自然捲短髮',
      hairColor: '棕',
      eyeColor: '灰',
      glasses: '方框',
      earrings: '無',
      necklace: '無',
      topFeature: '肩章',
    },
  },
  {
    code: 'F',
    image: PORTRAITS.F,
    traits: {
      gender: '女',
      hairstyle: '短鮑伯',
      hairColor: '金',
      eyeColor: '藍',
      glasses: '無',
      earrings: '耳釘',
      necklace: '細鍊',
      topFeature: '襯衫領',
    },
  },
  {
    code: 'G',
    image: PORTRAITS.G,
    traits: {
      gender: '男',
      hairstyle: '平頭',
      hairColor: '黑',
      eyeColor: '綠',
      glasses: '無',
      earrings: '耳釘',
      necklace: '吊墜',
      topFeature: '交叉領',
    },
  },
  {
    code: 'H',
    image: PORTRAITS.H_ADV,
    traits: {
      gender: '女',
      hairstyle: '雙馬尾',
      hairColor: '棕',
      eyeColor: '藍',
      glasses: '圓框',
      earrings: '垂墜式',
      necklace: '粗鍊',
      topFeature: '拉鍊上衣',
    },
  },
  {
    code: 'I',
    image: PORTRAITS.I_ADV,
    traits: {
      gender: '男',
      hairstyle: '中分短髮',
      hairColor: '棕',
      eyeColor: '綠',
      glasses: '方框',
      earrings: '圈式',
      necklace: '無',
      topFeature: '高領上衣',
    },
  },
  {
    code: 'J',
    image: PORTRAITS.J,
    traits: {
      gender: '女',
      hairstyle: '側編髮',
      hairColor: '黑',
      eyeColor: '藍',
      glasses: '墨鏡',
      earrings: '無',
      necklace: '吊墜',
      topFeature: '肩部裝飾',
    },
  },
  {
    code: 'K',
    image: PORTRAITS.K,
    traits: {
      gender: '男',
      hairstyle: '長短髮',
      hairColor: '黑',
      eyeColor: '黑',
      glasses: '方框',
      earrings: '無',
      necklace: '細鍊',
      topFeature: '高領上衣',
    },
  },
  {
    code: 'L',
    image: PORTRAITS.L,
    traits: {
      gender: '女',
      hairstyle: '低髮髻',
      hairColor: '棕',
      eyeColor: '綠',
      glasses: '無',
      earrings: '圈式',
      necklace: '吊墜',
      topFeature: '西裝翻領',
    },
  },
  {
    code: 'M',
    image: PORTRAITS.M,
    traits: {
      gender: '男',
      hairstyle: '自然捲',
      hairColor: '灰',
      eyeColor: '棕',
      glasses: '無',
      earrings: '無',
      necklace: '無',
      topFeature: '襯衫領',
    },
  },
  {
    code: 'N',
    image: PORTRAITS.N,
    traits: {
      gender: '女',
      hairstyle: '精靈短髮',
      hairColor: '黑',
      eyeColor: '藍',
      glasses: '無',
      earrings: '耳釘',
      necklace: '細鍊',
      topFeature: '雙排扣',
    },
  },
  {
    code: 'O',
    image: PORTRAITS.O,
    traits: {
      gender: '男',
      hairstyle: '側分短髮',
      hairColor: '棕',
      eyeColor: '綠',
      glasses: '墨鏡',
      earrings: '圈式',
      necklace: '吊墜',
      topFeature: '拉鍊立領',
    },
  },
] as const;

const ADVANCED_CONDITIONS: readonly Mission01Condition[] = [
  {
    step: 1,
    phaseTitle: '條件一｜特徵線索',
    prompt: '請找出髮色為黑色或棕色，而且沒有佩戴墨鏡的特務。',
  },
  {
    step: 2,
    phaseTitle: '條件二｜特徵線索',
    prompt: '找出有佩戴眼鏡的人（圓框或方框皆可）。',
  },
  {
    step: 3,
    phaseTitle: '條件三｜交叉比對',
    prompt: '找出瞳孔為藍色或綠色，而且有佩戴耳環的人。',
  },
  {
    step: 4,
    phaseTitle: '條件四｜確認身分',
    prompt: '找出女性，而且上衣具有立領設計的人。',
  },
] as const;

export const MISSION_01_DATASETS: Record<GradeLevel, Mission01Dataset> = {
  basic: {
    difficulty: 'basic',
    agents: BASIC_AGENTS,
    conditions: BASIC_CONDITIONS,
    answerCode: 'C',
  },
  advanced: {
    difficulty: 'advanced',
    agents: ADVANCED_AGENTS,
    conditions: ADVANCED_CONDITIONS,
    answerCode: 'C',
  },
};
