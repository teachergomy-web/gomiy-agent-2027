import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, Download, ShieldCheck } from 'lucide-react';
import {
  MISSION_05_ID_CARD_DOWNLOAD_NAME,
  MISSION_05_ID_CARD_FADEOUT_MS,
} from '../../../config/mission05Data';
import { soundEngine } from '../../../utils/soundEngine';
import type { ComposedIdCardResult } from './localAgentCompositor';

interface Mission05IdCardShowcaseProps {
  idCard: ComposedIdCardResult;
  onShowcaseComplete?: () => void;
}

/**
 * MISSION 05 Official GOMY Top Secret Intelligence ID Card Showcase:
 * - Smoothly ejects the complete composited ID card from the glowing card slot at the bottom
 *   of the security panel, glides it to dead center, and enlarges cleanly with zero clipping.
 * - Does NOT auto-download (never triggers unexpected device download prompts).
 * - Preserves the manual 「點擊下載識別證」 button (stopping event propagation so downloading
 *   never accidentally triggers the door opening sequence).
 * - Holds indefinitely until the player clicks anywhere else inside the 16:9 game stage,
 *   then smoothly fades out in place and directly triggers the 10-second core door opening ONCE.
 */
export function Mission05IdCardShowcase({
  idCard,
  onShowcaseComplete,
}: Mission05IdCardShowcaseProps) {
  const [isFadingOut, setIsFadingOut] = useState<boolean>(false);
  const [hasDownloaded, setHasDownloaded] = useState<boolean>(false);

  const hasTriggeredExitRef = useRef<boolean>(false);
  const fadeTimerRef = useRef<number | null>(null);
  const onShowcaseCompleteRef = useRef(onShowcaseComplete);
  onShowcaseCompleteRef.current = onShowcaseComplete;

  useEffect(() => {
    setIsFadingOut(false);
    setHasDownloaded(false);
    hasTriggeredExitRef.current = false;

    return () => {
      if (fadeTimerRef.current !== null && typeof window !== 'undefined') {
        window.clearTimeout(fadeTimerRef.current);
        fadeTimerRef.current = null;
      }
    };
  }, [idCard.blobUrl]);

  const handleManualDownload = useCallback(
    (e: MouseEvent<HTMLButtonElement>) => {
      // Strictly prevent clicking download button from triggering door opening
      e.stopPropagation();
      if (isFadingOut) return;

      try {
        soundEngine.playPhotoConfirm();
        const link = document.createElement('a');
        link.href = idCard.blobUrl;
        link.download = MISSION_05_ID_CARD_DOWNLOAD_NAME;
        link.rel = 'noopener';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setHasDownloaded(true);
      } catch {
        // Ignore browser download failure cleanly
      }
    },
    [idCard.blobUrl, isFadingOut],
  );

  // Clicking anywhere inside the 16:9 ID card showcase stage triggers door opening strictly ONCE
  const handleStageClick = useCallback(() => {
    if (hasTriggeredExitRef.current) return;
    hasTriggeredExitRef.current = true;
    setIsFadingOut(true);

    if (typeof window === 'undefined') {
      onShowcaseCompleteRef.current?.();
      return;
    }

    fadeTimerRef.current = window.setTimeout(() => {
      fadeTimerRef.current = null;
      onShowcaseCompleteRef.current?.();
    }, MISSION_05_ID_CARD_FADEOUT_MS);
  }, []);

  return (
    <div
      data-mission05-identity-stage="idCardShowcase"
      data-fading-out={isFadingOut ? 'true' : 'false'}
      data-manual-downloaded={hasDownloaded ? 'true' : 'false'}
      data-transparent-exterior={idCard.hasTransparentExterior ? 'true' : 'false'}
      onClick={handleStageClick}
      className={`absolute inset-0 z-30 flex flex-col items-center justify-center px-[3cqw] pb-[2.4%] pt-[2.2%] backdrop-blur-[3px] transition-colors ease-in-out ${
        isFadingOut ? '' : 'cursor-pointer'
      }`}
      style={{
        backgroundColor: isFadingOut
          ? 'rgba(5, 10, 18, 1)'
          : 'rgba(2, 10, 21, 0.68)',
        transitionDuration: `${MISSION_05_ID_CARD_FADEOUT_MS}ms`,
      }}
    >
      {/* Completion Header Copy */}
      <motion.div
        initial={{ opacity: 0, y: -14 }}
        animate={{ opacity: isFadingOut ? 0 : 1, y: 0 }}
        transition={{
          duration: isFadingOut ? MISSION_05_ID_CARD_FADEOUT_MS / 1000 : 0.6,
          delay: isFadingOut ? 0 : 0.35,
          ease: [0.22, 1, 0.36, 1],
        }}
        className="mb-[1.1cqw] flex flex-col items-center gap-[0.38cqw] text-center"
      >
        <div className="inline-flex items-center gap-[0.75cqw] border-2 border-[#5AF4FF] bg-[#04233B]/92 px-[2.2cqw] py-[0.45cqw] text-[1.75cqw] font-black tracking-[0.2em] text-[#EAFFFF] shadow-[0_0_30px_rgba(0,229,255,0.52)] whitespace-nowrap">
          <ShieldCheck
            aria-hidden="true"
            className="h-[1.9cqw] w-[1.9cqw] text-[#64F8FF]"
          />
          <span>特務識別證製作完成</span>
        </div>

        {hasDownloaded && (
          <p
            data-mission05-idcard-saved="true"
            className="inline-flex items-center gap-[0.45cqw] text-[1.32cqw] font-bold tracking-[0.2em] text-[#7DFFCA] drop-shadow-[0_2px_10px_rgba(0,217,245,0.4)]"
          >
            <CheckCircle2 aria-hidden="true" className="h-[1.4cqw] w-[1.4cqw]" />
            <span>識別證已儲存</span>
          </p>
        )}
      </motion.div>

      {/* Smooth Card Ejection -> Dead Center Full Display -> In-Place Fade-Out on Click */}
      <motion.div
        data-mission05-id-card-frame="true"
        initial={{
          x: '-12.5cqw',
          y: '22cqw',
          scale: 0.24,
          opacity: 0.15,
        }}
        animate={{
          x: '0cqw',
          y: '0cqw',
          scale: 1,
          opacity: isFadingOut ? 0 : 1,
        }}
        transition={{
          duration: isFadingOut ? MISSION_05_ID_CARD_FADEOUT_MS / 1000 : 1.35,
          ease: [0.22, 1, 0.36, 1],
        }}
        className="relative flex items-center justify-center"
        style={{
          width: '56cqw',
          aspectRatio: `${idCard.width} / ${idCard.height}`,
        }}
      >
        <img
          src={idCard.blobUrl}
          alt="GOMY 高米情報局特級特務識別證（GOMY-AGENT-2027-007）"
          data-mission05-id-card-img="true"
          draggable={false}
          className="h-full w-full object-contain"
          style={{
            filter:
              'drop-shadow(0 1.4cqw 2.6cqw rgba(0, 0, 0, 0.78)) drop-shadow(0 0 1.8cqw rgba(0, 224, 255, 0.34))',
          }}
        />
      </motion.div>

      {/* Manual Download Button (Stops Propagation so Clicking Download Does Not Start Door Opening) */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: isFadingOut ? 0 : 1, y: 0 }}
        transition={{
          duration: isFadingOut ? MISSION_05_ID_CARD_FADEOUT_MS / 1000 : 0.55,
          delay: isFadingOut ? 0 : 0.9,
          ease: [0.22, 1, 0.36, 1],
        }}
        className="mt-[1.3cqw] flex flex-col items-center gap-[0.4cqw]"
      >
        <button
          type="button"
          data-mission05-download-idcard="true"
          disabled={isFadingOut}
          onClick={handleManualDownload}
          className="inline-flex min-h-[52px] items-center gap-[0.8cqw] border-2 border-[#6CF7FF] bg-gradient-to-b from-[#0891B2]/95 to-[#065A7B]/95 px-[3.0cqw] py-[0.88cqw] text-[1.52cqw] font-black tracking-[0.16em] text-white shadow-[0_0_32px_rgba(0,229,255,0.58),inset_0_1px_0_rgba(255,255,255,0.32)] transition-all duration-150 hover:from-[#0BB1D8] hover:to-[#08739C] hover:shadow-[0_0_40px_rgba(0,238,255,0.82)] active:scale-[0.97] disabled:pointer-events-none cursor-pointer whitespace-nowrap"
        >
          <Download aria-hidden="true" className="h-[1.7cqw] w-[1.7cqw]" />
          <span>點擊下載識別證</span>
        </button>
      </motion.div>
    </div>
  );
}
