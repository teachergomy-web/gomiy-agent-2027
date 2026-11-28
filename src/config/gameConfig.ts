import hqBackdropImage from '../assets/images/spy_hq_command_backdrop_1795529516636.jpg';
import type { GradeOption, MissionDefinition } from '../types/game';

/**
 * Visual backdrop asset generated for the spy intelligence command center.
 */
export const HQ_BACKDROP_IMAGE = hqBackdropImage;

/**
 * Two-tier agent difficulty options (初階特務 / 進階特務).
 * Selection is persisted globally and automatically drives all five missions.
 */
export const GRADE_OPTIONS: readonly GradeOption[] = [
  {
    id: 'basic',
    label: '初階特務',
    codename: '初階特務',
    englishCode: 'CLEARANCE: ALPHA',
    rankTier: 1,
  },
  {
    id: 'advanced',
    label: '進階特務',
    codename: '進階特務',
    englishCode: 'CLEARANCE: OMEGA',
    rankTier: 3,
  },
] as const;

/**
 * Five-mission registry with official operation titles and dedicated screen routes.
 */
export const MISSION_REGISTRY: readonly MissionDefinition[] = [
  {
    id: 'mission-01',
    screen: 'MISSION_01',
    code: 'MISSION 01',
    order: 1,
    title: '機密身分辨識',
    englishSubtitle: 'AGENT IDENTITY VERIFICATION',
    supportedGrades: ['basic', 'advanced'],
  },
  {
    id: 'mission-02',
    screen: 'MISSION_02',
    code: 'MISSION 02',
    order: 2,
    title: '雷射防禦破解',
    englishSubtitle: 'LASER REFLECTION BREACH',
    supportedGrades: ['basic', 'advanced'],
  },
  {
    id: 'mission-03',
    screen: 'MISSION_03',
    code: 'MISSION 03',
    order: 3,
    title: '加密訊息修復',
    englishSubtitle: 'COVERT TRANSMISSION',
    supportedGrades: ['basic', 'advanced'],
  },
  {
    id: 'mission-04',
    screen: 'MISSION_04',
    code: 'MISSION 04',
    order: 4,
    title: '摩斯密碼解密',
    englishSubtitle: 'SECRET COMMUNICATION ROOM',
    supportedGrades: ['basic', 'advanced'],
  },
  {
    id: 'mission-05',
    screen: 'MISSION_05',
    code: 'MISSION 05',
    order: 5,
    title: '終極任務',
    englishSubtitle: 'ULTIMATE OPERATION',
    supportedGrades: ['basic', 'advanced'],
  },
] as const;
