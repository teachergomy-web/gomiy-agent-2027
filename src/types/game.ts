/**
 * Core game state and extensible architecture contracts for
 * 「終極特務｜最高機密行動（TOP SECRET OPERATION）」.
 */

export type MissionId =
  | 'mission-01'
  | 'mission-02'
  | 'mission-03'
  | 'mission-04'
  | 'mission-05';

export type MissionScreen =
  | 'MISSION_01'
  | 'MISSION_02'
  | 'MISSION_03'
  | 'MISSION_04'
  | 'MISSION_05';

/** Active screens across current implementation stages. */
export type ActiveScreen =
  | 'HOME'
  | 'PROLOGUE'
  | 'GRADE_SELECT'
  | 'MISSION_HUB'
  | MissionScreen;

/**
 * Reserved screen identifiers for future mission execution stages.
 * Later stages can add corresponding views to the screen router without
 * refactoring core state management.
 */
export type ReservedMissionScreen =
  | 'MISSION_BRIEFING'
  | 'MISSION_PLAY'
  | 'MISSION_DEBRIEF';

export type GameScreen = ActiveScreen | ReservedMissionScreen;

export type GradeLevel = 'basic' | 'advanced';

export interface GradeOption {
  id: GradeLevel;
  label: string;
  codename: string;
  englishCode: string;
  rankTier: 1 | 2 | 3;
}

/**
 * Mission entry contract for the five-mission briefing hub and dedicated mission pages.
 */
export interface MissionDefinition {
  id: MissionId;
  screen: MissionScreen;
  code: string;
  order: number;
  title: string;
  englishSubtitle: string;
  supportedGrades: GradeLevel[];
}

/**
 * Eight structured identification traits for MISSION 01 agents.
 */
export interface Mission01AgentTraits {
  gender: '男' | '女';
  hairstyle: string;
  hairColor: string;
  eyeColor: string;
  glasses: string;
  earrings: string;
  necklace: string;
  topFeature: string;
}

export interface Mission01Agent {
  code: string;
  image: string;
  traits: Mission01AgentTraits;
}

export interface Mission01Condition {
  step: number;
  phaseTitle: string;
  prompt: string;
}

export interface Mission01Dataset {
  difficulty: GradeLevel;
  agents: readonly Mission01Agent[];
  conditions: readonly Mission01Condition[];
  answerCode: string;
}

/**
 * Preserved raw clues collected across missions (e.g., MISSION 01 retains raw letter 'C'
 * until MISSION 05 performs alphanumeric decoding).
 */
export interface MissionClues {
  mission01Letter: string | null;
}

export interface GameSessionState {
  currentScreen: ActiveScreen;
  selectedGrade: GradeLevel | null;
  soundEnabled: boolean;
  /** Reserved for future mission completion tracking. */
  completedMissionIds: string[];
  clues: MissionClues;
}
