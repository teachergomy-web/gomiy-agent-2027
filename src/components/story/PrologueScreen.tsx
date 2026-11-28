import { PROLOGUE_COMIC_STORY } from '../../config/storyComicData';
import { StoryComicPlayer } from './StoryComicPlayer';

interface PrologueScreenProps {
  onComplete: () => void;
  onBackHome: () => void;
}

/**
 * Prologue Story Comic Screen:
 * Plays strictly after clicking START on HomeScreen and before entering GradeSelectScreen.
 * Uses a locked 16:9 horizontal stage container so tablet & projector proportions stay identical.
 */
export function PrologueScreen({
  onComplete,
  onBackHome,
}: PrologueScreenProps) {
  return (
    <div
      data-screen="PROLOGUE"
      className="relative flex h-full w-full items-center justify-center"
      style={{ containerType: 'size' }}
    >
      <div
        className="relative overflow-hidden"
        style={{
          width: 'min(100cqw, calc(100cqh * 16 / 9))',
          height: 'min(100cqh, calc(100cqw * 9 / 16))',
          containerType: 'size',
        }}
      >
        <StoryComicPlayer
          story={PROLOGUE_COMIC_STORY}
          onComplete={onComplete}
          onBack={onBackHome}
          backLabel="返回首頁"
        />
      </div>
    </div>
  );
}
