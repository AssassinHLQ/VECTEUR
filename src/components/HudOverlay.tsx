import React from 'react';
import { Pause } from 'lucide-react';
import type { ArchitecturalTheme } from '../game/types';

interface HudOverlayProps {
  theme: ArchitecturalTheme;
  onPause: () => void;
}

export const HudOverlay: React.FC<HudOverlayProps> = ({ theme, onPause }) => {
  const isGothic = theme === 'gothic';
  const isRenaissance = theme === 'renaissance';
  const isByzantine = theme === 'byzantine';
  const isEarlyChristian = theme === 'early_christian';
  const isRoman = theme === 'roman';
  const isRomanesque = theme === 'romanesque';
  const isGreek = theme === 'greek';
  const isEgyptian = theme === 'egyptian';
  const isAncientRome = theme === 'ancient_rome';

  const surfaceBg = isGothic
    ? 'rgba(22, 26, 40, 0.90)'
    : isGreek
      ? 'rgba(248, 250, 252, 0.93)'
      : isEgyptian
        ? 'rgba(248, 236, 206, 0.93)'
        : isAncientRome
          ? 'rgba(246, 234, 218, 0.93)'
          : isByzantine
            ? 'rgba(242, 228, 202, 0.92)'
            : isEarlyChristian
              ? 'rgba(246, 242, 232, 0.92)'
              : isRoman
                ? 'rgba(248, 242, 230, 0.92)'
                : isRomanesque
                  ? 'rgba(232, 235, 238, 0.92)'
                  : isRenaissance
                    ? 'rgba(248, 232, 202, 0.92)'
                    : 'rgba(250, 249, 245, 0.90)';

  const borderClass = isGothic
    ? 'border-[#edb847]/75'
    : isGreek
      ? 'border-[#1f5d99]/85'
      : isEgyptian
        ? 'border-[#8f5b22]/85'
        : isAncientRome
          ? 'border-[#8f262a]/85'
          : isByzantine
            ? 'border-[#7c293a]/80'
            : isRoman
              ? 'border-[#a43a2a]/80'
              : isRomanesque
                ? 'border-[#333a44]/85'
                : 'border-[#1f2429]/80';

  const textMain = isGothic
    ? 'text-[#edf0f7]'
    : isGreek
      ? 'text-[#162a40]'
      : isEgyptian
        ? 'text-[#332211]'
        : isAncientRome
          ? 'text-[#291714]'
          : isByzantine
            ? 'text-[#2b1f1c]'
            : 'text-[#1f2429]';

  const btnHover = isGothic
    ? 'hover:bg-[#2c334d]'
    : isGreek
      ? 'hover:bg-[#dfecf7]'
      : isEgyptian
        ? 'hover:bg-[#ebd4a6]'
        : isAncientRome
          ? 'hover:bg-[#e5ceb2]'
          : isByzantine
            ? 'hover:bg-[#e4d2b2]'
            : 'hover:bg-[#ddd7ca]';

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex justify-end px-3.5 pt-3.5 sm:px-4 sm:pt-4">
      <button
        type="button"
        tabIndex={-1}
        data-testid="btn-pause"
        aria-label="暂停游戏"
        title="暂停 [P]"
        onClick={(e) => {
          e.currentTarget.blur();
          onPause();
        }}
        style={{ backgroundColor: surfaceBg }}
        className={`pointer-events-auto flex h-11 w-11 items-center justify-center border ${borderClass} ${textMain} shadow-[2px_2px_0px_rgba(15,18,28,0.26)] transition-colors ${btnHover} cursor-pointer`}
      >
        <Pause className="h-4 w-4" />
      </button>
    </div>
  );
};
