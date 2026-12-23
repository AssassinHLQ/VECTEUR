import React from 'react';
import { ACT_META, LEVELS } from '../game/levels';

interface TitleOverlayProps {
  selectedLevel: number;
  unlockedIndices: number[];
  onSelectLevel: (idx: number) => void;
  onStart: () => void;
}

const ACT_SHORT_LABELS: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: '一 · 柯布西耶',
  2: '二 · 文艺复兴',
  3: '三 · 哥特尖塔',
  4: '四 · 罗曼拜占庭',
  5: '五 · 古代奇观（希腊 · 埃及 · 罗马）',
};

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  selectedLevel,
  unlockedIndices,
  onSelectLevel,
  onStart,
}) => {
  const activeLevel = LEVELS[selectedLevel] ?? LEVELS[0];
  const activeAct = activeLevel.act;
  const unlockedSet = new Set(unlockedIndices);
  const actLevels = LEVELS.filter((lvl) => lvl.act === activeAct);

  const isRenaissance = activeLevel.theme === 'renaissance';
  const isGothic = activeLevel.theme === 'gothic';
  const isEarlyChristian = activeLevel.theme === 'early_christian';
  const isRoman = activeLevel.theme === 'roman';
  const isRomanesque = activeLevel.theme === 'romanesque';
  const isByzantine = activeLevel.theme === 'byzantine';
  const isGreek = activeLevel.theme === 'greek';
  const isEgyptian = activeLevel.theme === 'egyptian';
  const isAncientRome = activeLevel.theme === 'ancient_rome';
  const isAct4 = isEarlyChristian || isRoman || isRomanesque || isByzantine;
  const isAct5 = isGreek || isEgyptian || isAncientRome;

  const surfaceBg = isGothic
    ? 'rgba(20, 24, 39, 0.92)'
    : isGreek
      ? 'rgba(249, 250, 252, 0.93)'
      : isEgyptian
        ? 'rgba(249, 238, 209, 0.93)'
        : isAncientRome
          ? 'rgba(247, 235, 219, 0.93)'
          : isByzantine
            ? 'rgba(242, 228, 202, 0.93)'
            : isEarlyChristian
              ? 'rgba(246, 242, 232, 0.93)'
              : isRoman
                ? 'rgba(248, 241, 228, 0.93)'
                : isRomanesque
                  ? 'rgba(232, 235, 239, 0.93)'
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
            ? 'border-[#7c293a]/85'
            : isRoman
              ? 'border-[#a43a2a]/85'
              : isRomanesque
                ? 'border-[#323942]/85'
                : 'border-[#1f2429]/85';
  const inkPrimary = isGothic
    ? '#edf0f7'
    : isGreek
      ? '#162a40'
      : isEgyptian
        ? '#332211'
        : isAncientRome
          ? '#291714'
          : isByzantine
            ? '#2b1f1c'
            : '#1f2429';
  const inkSecondary = isGothic
    ? '#aab4ca'
    : isGreek
      ? '#3e6284'
      : isEgyptian
        ? '#7a5228'
        : isAncientRome
          ? '#6f4238'
          : isByzantine
            ? '#6c5244'
            : '#454d55';
  const accentHex = isGothic
    ? '#edb847'
    : isGreek
      ? '#1f5d99'
      : isEgyptian
        ? '#b6482b'
        : isAncientRome
          ? '#8f262a'
          : isByzantine
            ? '#7c293a'
            : isRoman
              ? '#a83c2b'
              : isEarlyChristian
                ? '#b86246'
                : isRomanesque
                  ? '#3c4d61'
                  : isRenaissance
                    ? '#c44e30'
                    : '#d23f2b';

  const ctaStyle = isGothic
    ? 'border-[#edb847] bg-[#c93544] text-[#f8f5ee] shadow-[4px_4px_0px_#0b0e16]'
    : isGreek
      ? 'border-[#162a40] bg-[#1f5d99] text-[#fbfaf6] shadow-[4px_4px_0px_#162a40]'
      : isEgyptian
        ? 'border-[#332211] bg-[#b6482b] text-[#fcf3dc] shadow-[4px_4px_0px_#332211]'
        : isAncientRome
          ? 'border-[#291714] bg-[#8f262a] text-[#fbf2e4] shadow-[4px_4px_0px_#291714]'
          : isByzantine
            ? 'border-[#2b1f1c] bg-[#7c293a] text-[#f8eedb] shadow-[4px_4px_0px_#2b1f1c]'
            : isRoman
              ? 'border-[#2a1d17] bg-[#a83c2b] text-[#faf3e6] shadow-[4px_4px_0px_#2a1d17]'
              : isEarlyChristian
                ? 'border-[#2b2621] bg-[#b86246] text-[#faf6ed] shadow-[4px_4px_0px_#2b2621]'
                : isRomanesque
                  ? 'border-[#1e2329] bg-[#3b4b5e] text-[#f2f4f7] shadow-[4px_4px_0px_#1e2329]'
                  : isRenaissance
                    ? 'border-[#2c1e16] bg-[#c44e30] text-[#f8e8ca] shadow-[4px_4px_0px_#2c1e16]'
                    : 'border-[#1a222b] bg-[#d23f2b] text-[#faf9f5] shadow-[4px_4px_0px_#1a222b]';

  const handleSwitchAct = (act: 1 | 2 | 3 | 4 | 5) => {
    if (act === activeAct) return;
    const candidates = LEVELS.filter((lvl) => lvl.act === act);
    const firstUnlocked = candidates.find((lvl) => unlockedSet.has(lvl.index));
    onSelectLevel(firstUnlocked ? firstUnlocked.index : ACT_META[act].startIndex);
  };

  const chapterGridLayout =
    actLevels.length > 7
      ? 'grid grid-cols-5 w-full max-w-[344px] gap-1'
      : 'flex items-center justify-center gap-1 max-w-full';

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between px-4 py-5 sm:px-6 sm:py-8">
      {/* Upper calm negative-space lockup: custom architectural SVG emblem */}
      <div className="flex flex-col items-center text-center">
        <div
          style={{ backgroundColor: surfaceBg }}
          className={`border ${borderClass} px-5 py-4 shadow-[0_10px_28px_rgba(12,16,28,0.22)]`}
        >
          <svg
            width="272"
            height="86"
            viewBox="0 0 272 86"
            fill="none"
            role="img"
            aria-label="模度 VECTEUR"
            className="mx-auto block max-w-full"
          >
            {/* Architectural drafting frame hairlines */}
            <line x1="0" y1="10" x2="272" y2="10" stroke={inkPrimary} strokeOpacity="0.24" strokeWidth="1" />
            <line x1="0" y1="76" x2="272" y2="76" stroke={inkPrimary} strokeOpacity="0.24" strokeWidth="1" />
            <line x1="164" y1="4" x2="164" y2="82" stroke={inkPrimary} strokeOpacity="0.18" strokeWidth="1" />

            {/* Era-accented geometric vector arrow mark */}
            <rect
              x="8"
              y="25"
              width="38"
              height="34"
              fill={
                isGothic
                  ? '#23293a'
                  : isGreek
                    ? '#e7f1fa'
                    : isEgyptian
                      ? '#f2deb0'
                      : isAncientRome
                        ? '#eddac2'
                        : isByzantine
                          ? '#e7d2ab'
                          : isRenaissance
                            ? '#edd5ae'
                            : '#eef1f2'
              }
              stroke={
                isGothic
                  ? '#edb847'
                  : isGreek
                    ? '#1f5d99'
                    : isEgyptian
                      ? '#8f5b22'
                      : isAncientRome
                        ? '#8f262a'
                        : isByzantine
                          ? '#7c293a'
                          : '#1f2429'
              }
              strokeWidth="1.5"
            />
            {isRenaissance && (
              <path
                d="M12 59V42A15 15 0 0 1 42 42V59"
                stroke="#2c1e16"
                strokeOpacity="0.25"
                strokeWidth="1.2"
              />
            )}
            {isGothic && (
              <path
                d="M12 59V43Q27 25 42 43V59"
                stroke="#edb847"
                strokeOpacity="0.45"
                strokeWidth="1.2"
              />
            )}
            {isByzantine && (
              <>
                {/* Hagia Sophia gilded cupola silhouette inside architectural frame */}
                <path
                  d="M12 58V46C12 34 42 34 42 46V58"
                  stroke="#d49a2a"
                  strokeOpacity="0.65"
                  strokeWidth="1.4"
                />
                <line x1="27" y1="30" x2="27" y2="36" stroke="#7c293a" strokeOpacity="0.7" strokeWidth="1.2" />
                <line x1="24.5" y1="32.5" x2="29.5" y2="32.5" stroke="#7c293a" strokeOpacity="0.7" strokeWidth="1.2" />
              </>
            )}
            {isGreek && (
              <>
                {/* Parthenon triangular pediment silhouette */}
                <polygon
                  points="11,35 27,27 43,35"
                  stroke="#1f5d99"
                  strokeOpacity="0.45"
                  strokeWidth="1.2"
                />
                <line x1="15" y1="35" x2="15" y2="58" stroke="#1f5d99" strokeOpacity="0.3" strokeWidth="1.2" />
                <line x1="39" y1="35" x2="39" y2="58" stroke="#1f5d99" strokeOpacity="0.3" strokeWidth="1.2" />
              </>
            )}
            {isEgyptian && (
              <>
                {/* Giza Pyramid + Solar Ra Disc silhouette */}
                <polygon
                  points="11,58 27,31 43,58"
                  stroke="#8f5b22"
                  strokeOpacity="0.48"
                  strokeWidth="1.3"
                />
                <circle cx="27" cy="29.5" r="2.2" fill="#d9a12b" fillOpacity="0.75" />
              </>
            )}
            {isAncientRome && (
              <>
                {/* Imperial Triumphal Arch silhouette */}
                <path
                  d="M12 58V34H42V58M19 58V46A8 8 0 0 1 35 46V58"
                  stroke="#8f262a"
                  strokeOpacity="0.42"
                  strokeWidth="1.3"
                />
              </>
            )}
            <path d="M15 42H37" stroke={accentHex} strokeWidth="3.2" strokeLinecap="square" />
            <path
              d="M29.5 34.5L38 42L29.5 49.5"
              stroke={accentHex}
              strokeWidth="3.2"
              strokeLinecap="square"
              strokeLinejoin="miter"
            />
            <rect
              x="40"
              y="25"
              width="6"
              height="6"
              fill={
                isGothic
                  ? '#c93544'
                  : isGreek
                    ? '#c65b3d'
                    : isEgyptian
                      ? '#d9a12b'
                      : isAncientRome
                        ? '#c89b32'
                        : isByzantine
                          ? '#d49a2a'
                          : '#d99b26'
              }
            />

            {/* Display typography */}
            <text
              x="62"
              y="47"
              fill={inkPrimary}
              fontFamily="'Noto Sans SC', 'DM Sans', sans-serif"
              fontSize="28"
              fontWeight="700"
              letterSpacing="5"
            >
              模度
            </text>
            <text
              x="176"
              y="45"
              fill={inkPrimary}
              fontFamily="'DM Sans', sans-serif"
              fontSize="14"
              fontWeight="700"
              letterSpacing="3"
            >
              VECTEUR
            </text>
            <text
              x="62"
              y="66"
              fill={inkSecondary}
              fontFamily="'IBM Plex Mono', monospace"
              fontSize="9.2"
              letterSpacing="1.0"
            >
              {isGothic
                ? 'CATHÉDRALE GOTHIQUE · ABÎME'
                : isGreek
                  ? 'ANCIENT GREECE · ACROPOLIS'
                  : isEgyptian
                    ? 'ANCIENT EGYPT · GIZA PYRAMIDS'
                    : isAncientRome
                      ? 'IMPERIAL ROME · COLOSSEUM'
                      : isEarlyChristian
                        ? 'EARLY CHRISTIAN · BASILICA'
                        : isRoman
                          ? 'CLASSICAL ROMAN · AQUEDUCT'
                          : isRomanesque
                            ? 'ROMANESQUE · FORTRESS'
                            : isByzantine
                              ? 'BYZANTIUM · HAGIA SOPHIA'
                              : isRenaissance
                                ? 'RINASCIMENTO · ARCHITETTURA'
                                : 'PROMENADE ARCHITECTURALE'}
            </text>
          </svg>
        </div>
      </div>

      {/* Lower CTA, 5-Act Switcher & Chapter Selection */}
      <div className="flex flex-col items-center gap-2.5">
        {/* 5-Act Switcher (2x2 grid for Acts I-IV + full-width Act V grand synthesis tab) */}
        <div
          style={{ backgroundColor: surfaceBg }}
          className={`pointer-events-auto grid w-full max-w-[344px] grid-cols-2 border ${borderClass} p-1 gap-1`}
          role="tablist"
          aria-label="大章选择"
        >
          {([1, 2, 3, 4, 5] as const).map((actNum) => {
            const selected = activeAct === actNum;
            const spanClass = actNum === 5 ? 'col-span-2' : '';
            return (
              <button
                key={actNum}
                type="button"
                role="tab"
                data-testid={`tab-act-${actNum}`}
                aria-selected={selected}
                onClick={() => handleSwitchAct(actNum)}
                className={`${spanClass} min-h-[36px] px-2 py-1.5 text-xs font-bold tracking-wide transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selected
                    ? isGothic
                      ? 'bg-[#edb847] text-[#141827]'
                      : isGreek
                        ? 'bg-[#1f5d99] text-[#fbfaf6]'
                        : isEgyptian
                          ? 'bg-[#b6482b] text-[#fcf3dc]'
                          : isAncientRome
                            ? 'bg-[#8f262a] text-[#fbf2e4]'
                            : isByzantine
                              ? 'bg-[#7c293a] text-[#f8eedb]'
                              : 'bg-[#1f2429] text-[#f4f0e6]'
                    : isGothic
                      ? 'text-[#dce2ee] hover:bg-[#2a314a]'
                      : isGreek
                        ? 'text-[#162a40] hover:bg-[#dfecf7]'
                        : isEgyptian
                          ? 'text-[#332211] hover:bg-[#ebd4a6]'
                          : isAncientRome
                            ? 'text-[#291714] hover:bg-[#e5ceb2]'
                            : isByzantine
                              ? 'text-[#2b1f1c] hover:bg-[#e2cea9]'
                              : 'text-[#1f2429] hover:bg-[#ddd4c3]'
                }`}
              >
                {ACT_SHORT_LABELS[actNum]}
              </button>
            );
          })}
        </div>

        {/* Chapter selector tabs for active Act */}
        <div
          style={{ backgroundColor: surfaceBg }}
          className={`pointer-events-auto ${chapterGridLayout} border ${borderClass} p-1`}
          role="tablist"
          aria-label="章节选择"
        >
          {actLevels.map((lvl) => {
            const unlocked = unlockedSet.has(lvl.index);
            const isSelected = lvl.index === selectedLevel;
            return (
              <button
                key={lvl.id}
                type="button"
                role="tab"
                data-testid={`tab-level-${lvl.index}`}
                aria-selected={isSelected}
                disabled={!unlocked}
                onClick={() => onSelectLevel(lvl.index)}
                className={`min-h-[36px] ${
                  actLevels.length > 7
                    ? 'px-1'
                    : actLevels.length >= 6
                      ? 'min-w-[44px] px-2'
                      : 'min-w-[46px] px-3'
                } py-1.5 font-mono-arch text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed ${
                  isSelected
                    ? isGothic
                      ? 'bg-[#edb847] text-[#141827]'
                      : isGreek
                        ? 'bg-[#1f5d99] text-[#fbfaf6]'
                        : isEgyptian
                          ? 'bg-[#b6482b] text-[#fcf3dc]'
                          : isAncientRome
                            ? 'bg-[#8f262a] text-[#fbf2e4]'
                            : isByzantine
                              ? 'bg-[#7c293a] text-[#f8eedb]'
                              : 'bg-[#1f2429] text-[#f4f0e6]'
                    : unlocked
                      ? isGothic
                        ? 'text-[#edf0f7] hover:bg-[#2a314a]'
                        : isGreek
                          ? 'text-[#162a40] hover:bg-[#dfecf7]'
                          : isEgyptian
                            ? 'text-[#332211] hover:bg-[#ebd4a6]'
                            : isAncientRome
                              ? 'text-[#291714] hover:bg-[#e5ceb2]'
                              : isByzantine
                                ? 'text-[#2b1f1c] hover:bg-[#e2cea9]'
                                : 'text-[#1f2429] hover:bg-[#ddd7ca]'
                      : isGothic
                        ? 'text-[#edf0f7]/25'
                        : isByzantine || isAct5
                          ? 'text-[#2b1f1c]/28'
                          : 'text-[#1f2429]/30'
                }`}
              >
                {lvl.roman}
              </button>
            );
          })}
        </div>

        {/* Selected chapter caption */}
        <div
          style={{ backgroundColor: surfaceBg }}
          className={`px-3.5 py-1 text-center text-xs font-medium tracking-wide ${
            isGothic
              ? 'text-[#edf0f7]'
              : isGreek
                ? 'text-[#162a40]'
                : isEgyptian
                  ? 'text-[#332211]'
                  : isAncientRome
                    ? 'text-[#291714]'
                    : isByzantine
                      ? 'text-[#2b1f1c]'
                      : 'text-[#1f2429]'
          }`}
        >
          <span>
            {activeLevel.roman} · {activeLevel.titleZh}
          </span>
          <span
            className={`mx-2 ${isGothic ? 'text-[#edf0f7]/35' : 'text-[#1f2429]/40'}`}
          >
            /
          </span>
          <span
            className={
              isGothic
                ? 'text-[#aab4ca]'
                : isGreek
                  ? 'text-[#3e6284]'
                  : isEgyptian
                    ? 'text-[#7a5228]'
                    : isAncientRome
                      ? 'text-[#6f4238]'
                      : isByzantine
                        ? 'text-[#6c5244]'
                        : 'text-[#454d55]'
            }
          >
            {activeLevel.subtitleFr}
          </span>
        </div>

        {/* Primary Start CTA */}
        <button
          type="button"
          data-start="true"
          onClick={onStart}
          className={`pointer-events-auto group flex min-h-[48px] items-center gap-3 border-2 ${ctaStyle} px-8 py-3 text-sm font-bold tracking-[0.2em] transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0.5 cursor-pointer whitespace-nowrap shrink-0`}
        >
          <span>开始探索</span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M4 12H19M19 12L13 6M19 12L13 18"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="square"
            />
          </svg>
        </button>

        {/* Minimal single flat control-key line */}
        <p
          style={{ backgroundColor: surfaceBg }}
          className={`px-3 py-0.5 text-center text-[11px] font-medium tracking-wide ${
            isGothic
              ? 'text-[#cfd6e6]/90'
              : isGreek
                ? 'text-[#162a40]/90'
                : isEgyptian
                  ? 'text-[#332211]/90'
                  : isAncientRome
                    ? 'text-[#291714]/90'
                    : isByzantine
                      ? 'text-[#2b1f1c]/90'
                      : isAct4 || isAct5
                        ? 'text-[#1f2429]/90'
                        : 'text-[#1f2429]/85'
          }`}
        >
          {activeAct === 1
            ? '摇杆 / WASD 移动 · P 暂停'
            : activeAct >= 3
              ? '摇杆 / WASD 移动 · Space 断尾 · Q 召回 · Shift 缓时 · P 暂停'
              : '摇杆 / WASD 移动 · Space 断尾 · Q 召回 · P 暂停'}
        </p>
      </div>
    </div>
  );
};
