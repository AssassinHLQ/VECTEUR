import React from 'react';
import type { HudSnapshot } from '../game/types';

interface StatusModalProps {
  mode: 'paused' | 'gameover';
  hud: HudSnapshot;
  sfxMuted: boolean;
  musicMuted: boolean;
  bestTimeSeconds?: number;
  onResume: () => void;
  onRestart: () => void;
  onNextLevel: () => void;
  onSelectLevel: (idx: number) => void;
  onReturnTitle: () => void;
  onToggleSfxMute: () => void;
  onToggleMusicMute: () => void;
}

function formatTime(sec: number): string {
  const whole = Math.max(0, Math.round(sec));
  const m = Math.floor(whole / 60);
  const s = whole % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/** Refined architectural Play Triangle icon (styled from user's triangle sketch) */
const PlayTriangleIcon: React.FC<{ className?: string }> = ({ className = 'h-7 w-7' }) => (
  <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
    <polygon
      points="7.5,4.5 23,14 7.5,23.5"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinejoin="miter"
    />
    <polygon
      points="11,9.8 17.6,14 11,18.2"
      fill="currentColor"
      fillOpacity="0.22"
    />
  </svg>
);

/** Refined architectural Return-to-Title Card icon (styled from user's framed 3-dot + 3-line sketch) */
const TitleCardIcon: React.FC<{ className?: string }> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
    {/* Outer architectural drafting frame */}
    <rect
      x="3.5"
      y="3.5"
      width="21"
      height="21"
      stroke="currentColor"
      strokeWidth="1.9"
    />
    {/* Top-left 3 geometric header marks */}
    <rect x="6.5" y="6.8" width="2.2" height="2.2" fill="currentColor" />
    <rect x="10.4" y="6.8" width="2.2" height="2.2" fill="currentColor" />
    <rect x="14.3" y="6.8" width="2.2" height="2.2" fill="currentColor" />
    {/* Three proportioned architectural title/menu lines */}
    <line x1="7" y1="13" x2="21" y2="13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="square" />
    <line x1="10.5" y1="16.8" x2="21" y2="16.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square" />
    <line x1="9" y1="20.6" x2="18.5" y2="20.6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square" />
  </svg>
);

/** Refined architectural circular Reset icon */
const ResetChapterIcon: React.FC<{ className?: string }> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
    <path
      d="M7.2 10.6A8.5 8.5 0 1 1 6.1 17.2"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="square"
    />
    <polyline
      points="6.2,5.6 6.8,11.2 12.4,10.6"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="square"
      strokeLinejoin="miter"
    />
  </svg>
);

/** Refined architectural Speaker icon for SFX toggle */
const SfxSpeakerIcon: React.FC<{ muted: boolean; className?: string }> = ({
  muted,
  className = 'h-6 w-6',
}) => (
  <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
    <path
      d="M5 11.2H9.2L15 6.4V21.6L9.2 16.8H5V11.2Z"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinejoin="miter"
    />
    {muted ? (
      <path
        d="M18.8 11L24 16.2M24 11L18.8 16.2"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="square"
      />
    ) : (
      <>
        <path
          d="M18.6 10.6A4.8 4.8 0 0 1 18.6 17.4"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="square"
        />
        <path
          d="M21.4 8.2A8.1 8.1 0 0 1 21.4 19.8"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="square"
        />
      </>
    )}
  </svg>
);

/** Refined architectural Eighth-Note icon for Music toggle */
const MusicNoteIcon: React.FC<{ muted: boolean; className?: string }> = ({
  muted,
  className = 'h-6 w-6',
}) => (
  <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
    <ellipse
      cx="11.2"
      cy="19.8"
      rx="3.7"
      ry="2.7"
      transform="rotate(-18 11.2 19.8)"
      stroke="currentColor"
      strokeWidth="1.9"
      fill="currentColor"
      fillOpacity="0.18"
    />
    <path
      d="M14.5 19V6.2L22.2 8.4V12.6L14.5 10.4"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="square"
      strokeLinejoin="miter"
    />
    {muted && (
      <line
        x1="5.5"
        y1="22.5"
        x2="22.5"
        y2="5.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="square"
      />
    )}
  </svg>
);

export const StatusModal: React.FC<StatusModalProps> = ({
  mode,
  hud,
  sfxMuted,
  musicMuted,
  bestTimeSeconds,
  onResume,
  onRestart,
  onNextLevel,
  onSelectLevel,
  onReturnTitle,
  onToggleSfxMute,
  onToggleMusicMute,
}) => {
  const isVictory = mode === 'gameover';
  const isEnteringActTwo = isVictory && hud.levelIndex === 3;
  const isEnteringActThree = isVictory && hud.levelIndex === 10;
  const isEnteringActFour = isVictory && hud.levelIndex === 16;
  const isEnteringActFive = isVictory && hud.levelIndex === 26;
  const isRenaissance = hud.theme === 'renaissance';
  const isGothic = hud.theme === 'gothic';
  const isEarlyChristian = hud.theme === 'early_christian';
  const isRoman = hud.theme === 'roman';
  const isRomanesque = hud.theme === 'romanesque';
  const isByzantine = hud.theme === 'byzantine';
  const isGreek = hud.theme === 'greek';
  const isEgyptian = hud.theme === 'egyptian';
  const isAncientRome = hud.theme === 'ancient_rome';

  const cardBg = isGothic
    ? '#171c2d'
    : isGreek
      ? '#f7f9fc'
      : isEgyptian
        ? '#f7ebd0'
        : isAncientRome
          ? '#f5e8d6'
          : isByzantine
            ? '#f3e5cb'
            : isEarlyChristian
              ? '#f5f1e7'
              : isRoman
                ? '#f6efe2'
                : isRomanesque
                  ? '#e7eaee'
                  : isRenaissance
                    ? '#f7e6c4'
                    : '#f8f7f3';
  const borderColor = isGothic
    ? 'border-[#edb847]'
    : isGreek
      ? 'border-[#1f5d99]'
      : isEgyptian
        ? 'border-[#8f5b22]'
        : isAncientRome
          ? 'border-[#8f262a]'
          : isByzantine
            ? 'border-[#7c293a]'
            : isRoman
              ? 'border-[#a83c2b]'
              : isRomanesque
                ? 'border-[#333a44]'
                : 'border-[#1f2429]';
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
  const textMuted = isGothic
    ? 'text-[#9aa6c0]'
    : isGreek
      ? 'text-[#3e6284]'
      : isEgyptian
        ? 'text-[#7a5228]'
        : isAncientRome
          ? 'text-[#6f4238]'
          : isByzantine
            ? 'text-[#6c5244]'
            : 'text-[#454d55]';
  const divider = isGothic
    ? 'border-[#edf0f7]/15'
    : isGreek
      ? 'border-[#1f5d99]/22'
      : isEgyptian
        ? 'border-[#8f5b22]/25'
        : isAncientRome
          ? 'border-[#8f262a]/25'
          : isByzantine
            ? 'border-[#7c293a]/25'
            : 'border-[#1f2429]/20';
  const accentColor = isGothic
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
                  ? '#3b4b5e'
                  : '#c44e30';

  const iconBtnBase = isGothic
    ? 'border-[#edb847]/65 bg-[#22283c] text-[#edf0f7] hover:bg-[#2d3550]'
    : isGreek
      ? 'border-[#1f5d99]/75 bg-[#e8f1fa] text-[#162a40] hover:bg-[#d8e7f6]'
      : isEgyptian
        ? 'border-[#8f5b22]/75 bg-[#efe0be] text-[#332211] hover:bg-[#e4cea0]'
        : isAncientRome
          ? 'border-[#8f262a]/75 bg-[#ecdcc7] text-[#291714] hover:bg-[#e1cbb0]'
          : isByzantine
            ? 'border-[#7c293a]/75 bg-[#ead7b5] text-[#2b1f1c] hover:bg-[#dfc79f]'
            : 'border-[#1f2429]/80 bg-[#efece4] text-[#1f2429] hover:bg-[#e1dbce]';

  const iconBtnMuted = isGothic
    ? 'border-[#edf0f7]/25 bg-[#1b2032] text-[#edf0f7]/45 hover:bg-[#252c42]'
    : isGreek
      ? 'border-[#1f5d99]/35 bg-[#e8f1fa]/65 text-[#162a40]/40 hover:bg-[#d8e7f6]'
      : isEgyptian
        ? 'border-[#8f5b22]/35 bg-[#efe0be]/65 text-[#332211]/40 hover:bg-[#e4cea0]'
        : isAncientRome
          ? 'border-[#8f262a]/35 bg-[#ecdcc7]/65 text-[#291714]/40 hover:bg-[#e1cbb0]'
          : isByzantine
            ? 'border-[#7c293a]/35 bg-[#e6d6b8]/65 text-[#2b1f1c]/40 hover:bg-[#dec9a4]'
            : 'border-[#1f2429]/35 bg-[#ebe7dd]/70 text-[#1f2429]/40 hover:bg-[#dfdad0]';

  const primaryPlayBtn = isGothic
    ? 'border-[#edb847] bg-[#c93544] text-[#f8f5ee] shadow-[4px_4px_0px_#0b0e16] hover:bg-[#b52c3a]'
    : isGreek
      ? 'border-[#162a40] bg-[#1f5d99] text-[#fbfaf6] shadow-[4px_4px_0px_#162a40] hover:bg-[#174b7d]'
      : isEgyptian
        ? 'border-[#332211] bg-[#b6482b] text-[#fcf3dc] shadow-[4px_4px_0px_#332211] hover:bg-[#9b3b22]'
        : isAncientRome
          ? 'border-[#291714] bg-[#8f262a] text-[#fbf2e4] shadow-[4px_4px_0px_#291714] hover:bg-[#761d21]'
          : isByzantine
            ? 'border-[#2b1f1c] bg-[#7c293a] text-[#f8eedb] shadow-[4px_4px_0px_#2b1f1c] hover:bg-[#66202e]'
            : isRomanesque
              ? 'border-[#1e2329] bg-[#3b4b5e] text-[#f2f4f7] shadow-[4px_4px_0px_#1e2329] hover:bg-[#2f3d4d]'
              : 'border-[#1f2429] bg-[#c84630] text-[#faf7f0] shadow-[4px_4px_0px_#1f2429] hover:bg-[#b23a25]';

  return (
    <div
      style={{ backgroundColor: 'rgba(12, 16, 26, 0.52)' }}
      className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isVictory ? '章节完成' : '游戏已暂停'}
    >
      {!isVictory ? (
        /* Minimalist Architectural Pause Console — Icon-only controls, ZERO stats or level grid */
        <div
          data-testid="pause-console"
          style={{ backgroundColor: cardBg }}
          className={`w-full max-w-[300px] border-2 ${borderColor} p-5 shadow-[6px_6px_0px_#0b0e16]`}
        >
          {/* Compact Architectural Chapter Stamp */}
          <div className={`border-b ${divider} pb-3 text-center`}>
            <div
              style={{ color: accentColor }}
              className="font-mono-arch text-[11px] font-semibold tracking-[0.2em]"
            >
              {hud.roman} · {hud.subtitleFr}
            </div>
            <h2 className={`mt-1 text-lg font-bold tracking-[0.14em] ${textMain}`}>
              {hud.titleZh}
            </h2>
          </div>

          {/* Primary Icon Row: Restart | Play Triangle (Resume) | Title Card (Home) */}
          <div className="mt-5 flex items-center justify-center gap-3.5">
            <button
              type="button"
              data-testid="pause-btn-restart"
              aria-label="重置本章"
              title="重置本章 [R]"
              onClick={onRestart}
              className={`flex h-14 w-14 items-center justify-center border-2 transition-transform duration-100 active:translate-y-0.5 cursor-pointer ${iconBtnBase}`}
            >
              <ResetChapterIcon className="h-6 w-6" />
            </button>

            <button
              type="button"
              data-testid="pause-btn-resume"
              aria-label="继续漫游"
              title="继续漫游 [P]"
              onClick={onResume}
              className={`flex h-16 w-16 items-center justify-center border-2 transition-transform duration-100 hover:-translate-y-0.5 active:translate-y-0.5 cursor-pointer ${primaryPlayBtn}`}
            >
              <PlayTriangleIcon className="h-8 w-8 translate-x-0.5" />
            </button>

            <button
              type="button"
              data-testid="pause-btn-title"
              aria-label="返回标题"
              title="返回标题"
              onClick={onReturnTitle}
              className={`flex h-14 w-14 items-center justify-center border-2 transition-transform duration-100 active:translate-y-0.5 cursor-pointer ${iconBtnBase}`}
            >
              <TitleCardIcon className="h-6 w-6" />
            </button>
          </div>

          {/* Audio Controls Row: SFX Speaker & Music Eighth-Note */}
          <div className={`mt-5 flex items-center justify-center gap-4 border-t ${divider} pt-4`}>
            <button
              type="button"
              data-testid="pause-btn-sfx"
              aria-label={sfxMuted ? '开启音效' : '关闭音效'}
              aria-pressed={!sfxMuted}
              title={sfxMuted ? '开启音效' : '关闭音效'}
              onClick={onToggleSfxMute}
              className={`flex h-12 w-12 items-center justify-center border-2 transition-colors cursor-pointer ${
                sfxMuted ? iconBtnMuted : iconBtnBase
              }`}
            >
              <SfxSpeakerIcon muted={sfxMuted} className="h-5 w-5" />
            </button>

            <button
              type="button"
              data-testid="pause-btn-music"
              aria-label={musicMuted ? '开启音乐' : '关闭音乐'}
              aria-pressed={!musicMuted}
              title={musicMuted ? '开启音乐' : '关闭音乐'}
              onClick={onToggleMusicMute}
              className={`flex h-12 w-12 items-center justify-center border-2 transition-colors cursor-pointer ${
                musicMuted ? iconBtnMuted : iconBtnBase
              }`}
            >
              <MusicNoteIcon muted={musicMuted} className="h-5 w-5" />
            </button>
          </div>
        </div>
      ) : (
        /* Chapter Clear / Victory Modal */
        <div
          style={{ backgroundColor: cardBg }}
          className={`w-full max-w-[332px] border-2 ${borderColor} p-5 shadow-[6px_6px_0px_#0b0e16]`}
        >
          <div className={`border-b ${divider} pb-3`}>
            <div
              style={{ color: accentColor }}
              className="font-mono-arch text-xs font-semibold tracking-wider"
            >
              {hud.roman} · {hud.subtitleFr}
            </div>
            <h2 className={`mt-1 text-xl font-bold tracking-wide ${textMain}`}>
              {hud.isFinalLevel
                ? '全五大章建筑巡礼完成'
                : `${hud.titleZh} · 已通达`}
            </h2>
          </div>

          <div className={`mt-4 grid grid-cols-3 gap-2 border-b ${divider} pb-4 text-center`}>
            <div>
              <div className={`text-[11px] ${textMuted}`}>用时</div>
              <div className={`mt-0.5 font-mono-arch text-base font-bold ${textMain}`}>
                {formatTime(hud.elapsedSeconds)}
              </div>
            </div>
            <div>
              <div className={`text-[11px] ${textMuted}`}>棱镜</div>
              <div className="mt-0.5 font-mono-arch text-base font-bold text-[#d49a2a]">
                {hud.collected}/{hud.totalCollectibles}
              </div>
            </div>
            <div>
              <div className={`text-[11px] ${textMuted}`}>
                {hud.voidFall ? '坠落' : '拖尾长度'}
              </div>
              <div
                className={`mt-0.5 font-mono-arch text-base font-bold ${
                  hud.voidFall ? 'text-[#e05660]' : 'text-[#c44e30]'
                }`}
              >
                {hud.voidFall ? `${hud.falls}` : `${hud.trailLength.toFixed(1)}m`}
              </div>
            </div>
          </div>

          {bestTimeSeconds !== undefined && (
            <div className={`mt-3 text-center font-mono-arch text-xs ${textMuted}`}>
              本章最佳用时 · {formatTime(bestTimeSeconds)}
            </div>
          )}

          <div className="mt-5 flex flex-col gap-3">
            {!hud.isFinalLevel ? (
              <button
                type="button"
                data-start="true"
                onClick={onNextLevel}
                className={`min-h-[46px] w-full border-2 px-4 py-2.5 text-sm font-bold tracking-[0.12em] cursor-pointer ${primaryPlayBtn}`}
              >
                {isEnteringActTwo
                  ? '进入第二大章 · 文艺复兴 →'
                  : isEnteringActThree
                    ? '进入第三大章 · 哥特尖塔 →'
                    : isEnteringActFour
                      ? '进入第四大章 · 罗曼拜占庭 →'
                      : isEnteringActFive
                        ? '进入第五大章 · 古代奇观 →'
                        : '进入下一章节 →'}
              </button>
            ) : (
              <button
                type="button"
                data-start="true"
                onClick={() => onSelectLevel(0)}
                className="min-h-[46px] w-full border-2 border-[#0b0e16] bg-[#3ca37c] px-4 py-2.5 text-sm font-bold tracking-[0.15em] text-[#f8f5ee] shadow-[3px_3px_0px_#0b0e16] cursor-pointer hover:bg-[#318968]"
              >
                重游全部章节
              </button>
            )}

            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                aria-label="重置本章"
                title="重置本章"
                onClick={onRestart}
                className={`flex h-11 flex-1 items-center justify-center border-2 cursor-pointer ${iconBtnBase}`}
              >
                <ResetChapterIcon className="h-5 w-5" />
              </button>
              <button
                type="button"
                aria-label="返回标题"
                title="返回标题"
                onClick={onReturnTitle}
                className={`flex h-11 flex-1 items-center justify-center border-2 cursor-pointer ${iconBtnBase}`}
              >
                <TitleCardIcon className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
