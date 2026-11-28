import { Eraser } from 'lucide-react';
import { ZHUYIN_ALL_37 } from '../../config/mission03Data';

interface ZhuyinKeyboardProps {
  activeLabel: string | null;
  currentValue: string | undefined;
  isInteractive: boolean;
  onSelectSymbol: (symbol: string) => void;
  onClearSlot: () => void;
}

/**
 * Permanently visible simplified 37-symbol standard Taiwan Zhuyin keyboard docked
 * directly beneath the single-message card. No category titles, no tone mark buttons,
 * and no close/collapse controls; uniform touch buttons in canonical order.
 */
export function ZhuyinKeyboard({
  activeLabel,
  currentValue,
  isInteractive,
  onSelectSymbol,
  onClearSlot,
}: ZhuyinKeyboardProps) {
  const canInput = isInteractive && activeLabel !== null;

  return (
    <div
      role="region"
      aria-label="注音符號鍵盤"
      className="hq-metallic-surface relative w-full max-w-[1260px] mx-auto shrink-0 border-2 border-[#00D9F5]/55 px-3 py-2 sm:px-4 sm:py-2.5 shadow-[0_-4px_24px_rgba(4,12,24,0.65),0_0_20px_rgba(0,217,245,0.14)]"
    >
      {/* Top Specular Accent Line */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-[#00D9F5] to-transparent"
      />

      {/* Compact Keyboard Header: Current Target Indicator + Clear Slot */}
      <div className="mb-1.5 sm:mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-[#00D9F5]/20 pb-1.5">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="text-xs font-bold tracking-[0.18em] text-[#00D9F5] shrink-0"
            style={{ fontFamily: 'var(--font-tech)' }}
          >
            ZHUYIN INPUT
          </span>
          <span aria-hidden="true" className="text-[#00D9F5]/40 shrink-0">
            ｜
          </span>
          {activeLabel ? (
            <span className="text-xs sm:text-sm font-bold tracking-[0.1em] text-[#FFF8E7] truncate">
              目前編輯：{activeLabel}
            </span>
          ) : (
            <span className="text-xs sm:text-sm font-medium tracking-[0.08em] text-[#8EB2CF] truncate">
              {isInteractive
                ? '請先點選上方任一缺漏空格，再點擊下方注音符號填入'
                : '本則訊息已驗證通過'}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onClearSlot}
          disabled={!canInput || !currentValue}
          className={`inline-flex min-h-[30px] sm:min-h-[32px] items-center gap-1.5 border px-2.5 py-0.5 text-xs sm:text-sm font-bold tracking-[0.08em] transition-colors whitespace-nowrap shrink-0 ${
            canInput && currentValue
              ? 'border-[#E34250]/65 bg-[#331420]/90 text-[#FFB8BF] hover:border-[#FF5B6B] hover:text-white cursor-pointer'
              : 'border-[#2B435C]/45 bg-[#09182A]/60 text-[#536D86] cursor-not-allowed'
          }`}
        >
          <Eraser aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
          <span>清除此格</span>
        </button>
      </div>

      {/* Unified 37-Symbol Grid in Canonical Taiwan Standard Order (Uniform Tablet Touch Keys) */}
      <div className="grid grid-cols-10 sm:grid-cols-13 gap-1.5">
        {ZHUYIN_ALL_37.map((symbol) => {
          const isCurrent = canInput && currentValue === symbol;
          return (
            <button
              key={symbol}
              type="button"
              disabled={!canInput}
              onClick={() => onSelectSymbol(symbol)}
              aria-pressed={isCurrent}
              className={`flex min-h-[38px] sm:min-h-[42px] lg:min-h-[46px] items-center justify-center border text-lg sm:text-xl lg:text-2xl font-bold leading-none transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6C167] ${
                !canInput
                  ? 'border-[#1E3B5A]/60 bg-[#0A1D33]/75 text-[#84A5C2] cursor-default'
                  : isCurrent
                    ? 'border-2 border-[#E6C167] bg-[#3E331B]/95 text-[#FFF8E7] shadow-[0_0_14px_rgba(230,193,103,0.48)] active:scale-[0.94] cursor-pointer'
                    : 'border-[#00D9F5]/38 bg-[#0C2440]/92 text-[#F2F8FF] hover:border-[#00D9F5] hover:bg-[#153C66] hover:text-white active:scale-[0.94] cursor-pointer'
              }`}
            >
              {symbol}
            </button>
          );
        })}
      </div>
    </div>
  );
}
