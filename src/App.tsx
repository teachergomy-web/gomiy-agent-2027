import { useCallback, useEffect, useState } from 'react';
import { CommandStage } from './components/CommandStage';
import { GradeSelectScreen } from './components/GradeSelectScreen';
import { HomeScreen } from './components/HomeScreen';
import { MissionHubScreen } from './components/MissionHubScreen';
import { Mission01Page } from './components/missions/Mission01Page';
import { Mission02Page } from './components/missions/Mission02Page';
import { Mission03Page } from './components/missions/Mission03Page';
import { Mission04Page } from './components/missions/Mission04Page';
import { Mission05Page } from './components/missions/Mission05Page';
import { MissionBriefingGate } from './components/story/MissionBriefingGate';
import { PrologueScreen } from './components/story/PrologueScreen';
import { warmPreloadComicImages } from './components/story/StoryComicPlayer';
import { MISSION_REGISTRY } from './config/gameConfig';
import type {
  ActiveScreen,
  GradeLevel,
  MissionClues,
  MissionId,
} from './types/game';
import { soundEngine } from './utils/soundEngine';

/**
 * Root game controller managing screen transitions, selected agent tier
 * (初階特務 / 進階特務), selected mission, preserved mission clues, and audio state.
 */
export default function App() {
  const [currentScreen, setCurrentScreen] = useState<ActiveScreen>('HOME');
  const [selectedGrade, setSelectedGrade] = useState<GradeLevel | null>(null);
  const [selectedMissionId, setSelectedMissionId] = useState<MissionId | null>(
    null,
  );
  const [missionClues, setMissionClues] = useState<MissionClues>({
    mission01Letter: null,
  });
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  useEffect(() => {
    warmPreloadComicImages();
  }, []);

  const handleStartMission = useCallback(() => {
    soundEngine.playStartMission();
    setCurrentScreen('PROLOGUE');
  }, []);

  const handleCompletePrologue = useCallback(() => {
    setCurrentScreen('GRADE_SELECT');
  }, []);

  const handleSelectGrade = useCallback((grade: GradeLevel) => {
    soundEngine.playSelectGrade();
    setSelectedGrade(grade);
  }, []);

  const handleConfirmGrade = useCallback(() => {
    if (!selectedGrade) return;
    soundEngine.playStartMission();
    setCurrentScreen('MISSION_HUB');
  }, [selectedGrade]);

  const handleSelectMission = useCallback((missionId: MissionId) => {
    soundEngine.playSelectGrade();
    setSelectedMissionId(missionId);
  }, []);

  const handleStartSelectedMission = useCallback(() => {
    if (!selectedMissionId) return;
    const targetMission = MISSION_REGISTRY.find(
      (mission) => mission.id === selectedMissionId,
    );
    if (!targetMission) return;
    soundEngine.playStartMission();
    setCurrentScreen(targetMission.screen);
  }, [selectedMissionId]);

  const handleMission01Complete = useCallback((letterCode: string) => {
    setMissionClues((prev) => ({
      ...prev,
      mission01Letter: letterCode,
    }));
  }, []);

  const handleBackToMissionHub = useCallback(() => {
    soundEngine.playNavigateBack();
    setCurrentScreen('MISSION_HUB');
  }, []);

  const handleBackToGradeSelect = useCallback(() => {
    soundEngine.playNavigateBack();
    setCurrentScreen('GRADE_SELECT');
  }, []);

  const handleBackHome = useCallback(() => {
    soundEngine.playNavigateBack();
    setCurrentScreen('HOME');
  }, []);

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      soundEngine.setEnabled(next);
      if (next) {
        soundEngine.playToggleOn();
      }
      return next;
    });
  }, []);

  return (
    <CommandStage
      currentScreen={currentScreen}
      soundEnabled={soundEnabled}
      onToggleSound={handleToggleSound}
    >
      {currentScreen === 'HOME' && (
        <HomeScreen onStartMission={handleStartMission} />
      )}
      {currentScreen === 'PROLOGUE' && (
        <PrologueScreen
          onComplete={handleCompletePrologue}
          onBackHome={handleBackHome}
        />
      )}
      {currentScreen === 'GRADE_SELECT' && (
        <GradeSelectScreen
          selectedGrade={selectedGrade}
          onSelectGrade={handleSelectGrade}
          onConfirmMission={handleConfirmGrade}
          onBackHome={handleBackHome}
        />
      )}
      {currentScreen === 'MISSION_HUB' && (
        <MissionHubScreen
          selectedGrade={selectedGrade}
          selectedMissionId={selectedMissionId}
          onSelectMission={handleSelectMission}
          onStartSelectedMission={handleStartSelectedMission}
          onBackToGradeSelect={handleBackToGradeSelect}
          onBackHome={handleBackHome}
        />
      )}
      {currentScreen === 'MISSION_01' && (
        <MissionBriefingGate
          key="mission-01"
          missionId="mission-01"
          selectedGrade={selectedGrade}
          onBackToMissionHub={handleBackToMissionHub}
        >
          <Mission01Page
            selectedGrade={selectedGrade}
            onMissionComplete={handleMission01Complete}
            onBackToMissionHub={handleBackToMissionHub}
            onBackHome={handleBackHome}
          />
        </MissionBriefingGate>
      )}
      {currentScreen === 'MISSION_02' && (
        <MissionBriefingGate
          key="mission-02"
          missionId="mission-02"
          selectedGrade={selectedGrade}
          onBackToMissionHub={handleBackToMissionHub}
        >
          <Mission02Page
            selectedGrade={selectedGrade}
            onBackToMissionHub={handleBackToMissionHub}
            onBackHome={handleBackHome}
          />
        </MissionBriefingGate>
      )}
      {currentScreen === 'MISSION_03' && (
        <MissionBriefingGate
          key="mission-03"
          missionId="mission-03"
          selectedGrade={selectedGrade}
          onBackToMissionHub={handleBackToMissionHub}
        >
          <Mission03Page
            selectedGrade={selectedGrade}
            onBackToMissionHub={handleBackToMissionHub}
            onBackHome={handleBackHome}
          />
        </MissionBriefingGate>
      )}
      {currentScreen === 'MISSION_04' && (
        <MissionBriefingGate
          key="mission-04"
          missionId="mission-04"
          selectedGrade={selectedGrade}
          onBackToMissionHub={handleBackToMissionHub}
        >
          <Mission04Page
            selectedGrade={selectedGrade}
            onBackToMissionHub={handleBackToMissionHub}
            onBackHome={handleBackHome}
          />
        </MissionBriefingGate>
      )}
      {currentScreen === 'MISSION_05' && (
        <Mission05Page
          selectedGrade={selectedGrade}
          onBackToMissionHub={handleBackToMissionHub}
          onBackHome={handleBackHome}
        />
      )}
    </CommandStage>
  );
}
