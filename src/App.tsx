import { useCallback, useEffect, useRef, useState } from 'react';
import { Clock, Scissors, Undo2 } from 'lucide-react';
import { FixedJoystick } from './components/FixedJoystick';
import { HudOverlay } from './components/HudOverlay';
import { StatusModal } from './components/StatusModal';
import { TitleOverlay } from './components/TitleOverlay';
import { VecteurGameEngine } from './game/GameEngine';
import { ACT_META, INITIAL_TRAIL_LENGTH, LEVELS } from './game/levels';
import { getMaxTrailLengthForLevel } from './game/simulation';
import type { GamePhase, HudSnapshot, ProgressStore } from './game/types';

const STORAGE_KEY = 'vecteur_corbusier_progress_v4';
const LEGACY_STORAGE_KEYS = [
  'vecteur_corbusier_progress_v3',
  'vecteur_corbusier_progress_v2',
  'vecteur_corbusier_progress_v1',
];

/** Unlock Act I (0), Act II (4), Act III (11), Act IV (17), and all 3 Act V styles (Greek 27, Egypt 29, Rome 31) */
const DEFAULT_UNLOCKED = [
  ACT_META[1].startIndex,
  ACT_META[2].startIndex,
  ACT_META[3].startIndex,
  ACT_META[4].startIndex,
  ACT_META[5].startIndex,
  ACT_META[5].startIndex + 2,
  ACT_META[5].startIndex + 4,
];

function normalizeUnlocked(list: number[]): number[] {
  const set = new Set<number>(DEFAULT_UNLOCKED);
  for (const idx of list) {
    if (Number.isInteger(idx) && idx >= 0 && idx < LEVELS.length) {
      set.add(idx);
    }
  }
  return Array.from(set).sort((a, b) => a - b);
}

function loadProgress(): ProgressStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ProgressStore>;
      return {
        unlockedIndices: normalizeUnlocked(
          Array.isArray(parsed.unlockedIndices) ? parsed.unlockedIndices : [],
        ),
        bestTimes:
          parsed.bestTimes && typeof parsed.bestTimes === 'object'
            ? parsed.bestTimes
            : {},
      };
    }

    for (const legacyKey of LEGACY_STORAGE_KEYS) {
      const legacyRaw = localStorage.getItem(legacyKey);
      if (!legacyRaw) continue;
      const legacy = JSON.parse(legacyRaw) as {
        unlockedIndices?: number[];
        highestUnlocked?: number;
        bestTimes?: Record<string, number>;
      };
      const migrated: number[] = Array.isArray(legacy.unlockedIndices)
        ? [...legacy.unlockedIndices]
        : [];
      if (typeof legacy.highestUnlocked === 'number') {
        const highest = Math.max(0, Math.min(LEVELS.length - 1, legacy.highestUnlocked));
        for (let i = 0; i <= highest; i++) migrated.push(i);
      }
      return {
        unlockedIndices: normalizeUnlocked(migrated),
        bestTimes:
          legacy.bestTimes && typeof legacy.bestTimes === 'object'
            ? legacy.bestTimes
            : {},
      };
    }

    return { unlockedIndices: [...DEFAULT_UNLOCKED], bestTimes: {} };
  } catch {
    return { unlockedIndices: [...DEFAULT_UNLOCKED], bestTimes: {} };
  }
}

function saveProgress(store: ProgressStore): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota / private mode failures
  }
}

function makeInitialHud(phase: GamePhase, levelIndex = 0): HudSnapshot {
  const lvl = LEVELS[levelIndex] ?? LEVELS[0];
  return {
    phase,
    act: lvl.act,
    theme: lvl.theme,
    levelIndex,
    roman: lvl.roman,
    titleZh: lvl.titleZh,
    subtitleFr: lvl.subtitleFr,
    allowSever: Boolean(lvl.allowSever),
    allowTimeSlow: Boolean(lvl.allowTimeSlow),
    voidFall: Boolean(lvl.voidFall),
    falls: 0,
    collected: 0,
    totalCollectibles: lvl.collectibles.length,
    attachedNodes: 0,
    anchoredCount: 0,
    trailLength: INITIAL_TRAIL_LENGTH,
    targetTrailLength: INITIAL_TRAIL_LENGTH,
    maxTrailLength: getMaxTrailLengthForLevel(lvl),
    togglePolarity: 0,
    hasSwitches: Boolean(lvl.switches && lvl.switches.length > 0),
    mechanismsOpen: 0,
    mechanismsTotal: lvl.mechanisms.length,
    timeSlowActive: false,
    timeSlowRemaining: 0,
    timeSlowCooldown: 0,
    elapsedSeconds: 0,
    cleared: false,
    isFinalLevel: levelIndex >= LEVELS.length - 1,
  };
}

function parseInitialParams(): { autostart: boolean; initialLevel: number } {
  if (typeof window === 'undefined') {
    return { autostart: false, initialLevel: 0 };
  }
  const params = new URLSearchParams(window.location.search);
  const autostart = params.get('autostart') === '1';
  const rawLevel = params.get('level');
  let initialLevel = 0;
  if (rawLevel !== null) {
    const parsed = Number.parseInt(rawLevel, 10);
    if (!Number.isNaN(parsed) && parsed >= 0 && parsed < LEVELS.length) {
      initialLevel = parsed;
    }
  }
  return { autostart, initialLevel };
}

export default function App() {
  const { autostart, initialLevel } = parseInitialParams();
  const initialPhase: GamePhase = autostart ? 'playing' : 'title';

  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<VecteurGameEngine | null>(null);

  const [progress, setProgress] = useState<ProgressStore>(() => loadProgress());
  const [selectedTitleLevel, setSelectedTitleLevel] = useState(initialLevel);
  const [phase, setPhase] = useState<GamePhase>(initialPhase);
  const [hud, setHud] = useState<HudSnapshot>(() =>
    makeInitialHud(initialPhase, initialLevel),
  );
  const [sfxMuted, setSfxMuted] = useState(false);
  const [musicMuted, setMusicMuted] = useState(false);

  const phaseRef = useRef<GamePhase>(phase);
  phaseRef.current = phase;

  const selectedLevelRef = useRef(selectedTitleLevel);
  selectedLevelRef.current = selectedTitleLevel;

  useEffect(() => {
    document.body.dataset.state = phase;
  }, [phase]);

  const handleLevelClear = useCallback((levelIdx: number, elapsedSec: number) => {
    const lvlId = LEVELS[levelIdx]?.id;
    setPhase('gameover');
    setProgress((prev) => {
      const nextUnlockTarget = Math.min(LEVELS.length - 1, levelIdx + 1);
      const nextUnlocked = normalizeUnlocked([
        ...prev.unlockedIndices,
        levelIdx,
        nextUnlockTarget,
      ]);
      const prevBest = lvlId ? prev.bestTimes[lvlId] : undefined;
      const nextBestTimes = { ...prev.bestTimes };
      if (lvlId && (prevBest === undefined || elapsedSec < prevBest)) {
        nextBestTimes[lvlId] = elapsedSec;
      }
      const next: ProgressStore = {
        unlockedIndices: nextUnlocked,
        bestTimes: nextBestTimes,
      };
      saveProgress(next);
      return next;
    });
  }, []);

  const callbacksRef = useRef({
    onHudUpdate: (snap: HudSnapshot) => {
      setHud(snap);
    },
    onLevelClear: handleLevelClear,
  });
  callbacksRef.current.onLevelClear = handleLevelClear;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new VecteurGameEngine(container, initialLevel, initialPhase, {
      onHudUpdate: (snap) => callbacksRef.current.onHudUpdate(snap),
      onLevelClear: (idx, sec) => callbacksRef.current.onLevelClear(idx, sec),
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [initialLevel, initialPhase]);

  const startPlay = useCallback((levelIdx?: number) => {
    const targetIdx = levelIdx ?? selectedLevelRef.current;
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    document.body.dataset.state = 'playing';
    setPhase('playing');
    engineRef.current?.playUiClick();
    engineRef.current?.loadLevel(targetIdx, 'playing');
  }, []);

  const handleSelectTitleLevel = useCallback((idx: number) => {
    setSelectedTitleLevel(idx);
    engineRef.current?.playUiClick();
    engineRef.current?.loadLevel(idx, 'title');
  }, []);

  const handlePauseToggle = useCallback(() => {
    if (phaseRef.current === 'playing') {
      document.body.dataset.state = 'paused';
      setPhase('paused');
      engineRef.current?.setPhase('paused');
    } else if (phaseRef.current === 'paused') {
      document.body.dataset.state = 'playing';
      setPhase('playing');
      engineRef.current?.setPhase('playing');
    }
  }, []);

  const handleRestart = useCallback(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    document.body.dataset.state = 'playing';
    setPhase('playing');
    engineRef.current?.playUiClick();
    engineRef.current?.restartLevel();
  }, []);

  const handleNextLevel = useCallback(() => {
    const nextIdx = Math.min(LEVELS.length - 1, hud.levelIndex + 1);
    setSelectedTitleLevel(nextIdx);
    startPlay(nextIdx);
  }, [hud.levelIndex, startPlay]);

  const handleReturnTitle = useCallback(() => {
    document.body.dataset.state = 'title';
    setPhase('title');
    engineRef.current?.playUiClick();
    engineRef.current?.setPhase('title');
  }, []);

  const handleToggleSfxMute = useCallback(() => {
    const nextMuted = engineRef.current?.toggleSfxMute() ?? false;
    setSfxMuted(nextMuted);
  }, []);

  const handleToggleMusicMute = useCallback(() => {
    const nextMuted = engineRef.current?.toggleMusicMute() ?? false;
    setMusicMuted(nextMuted);
  }, []);

  const handleSeverTail = useCallback(() => {
    engineRef.current?.triggerSeverTail();
  }, []);

  const handleRecallTails = useCallback(() => {
    engineRef.current?.triggerRecallTails();
  }, []);

  const handleTimeSlow = useCallback(() => {
    engineRef.current?.triggerTimeSlow();
  }, []);

  const handleJoystickVector = useCallback((x: number, y: number) => {
    engineRef.current?.setJoystickVector(x, y);
  }, []);

  const getKeyboardVector = useCallback(() => {
    return engineRef.current?.getVisualJoystickVector() ?? { x: 0, y: 0 };
  }, []);

  useEffect(() => {
    const moveKeys = new Set([
      'KeyW',
      'KeyA',
      'KeyS',
      'KeyD',
      'ArrowUp',
      'ArrowDown',
      'ArrowLeft',
      'ArrowRight',
    ]);

    const onKeyDown = (e: KeyboardEvent) => {
      if (moveKeys.has(e.code)) {
        e.preventDefault();
        engineRef.current?.setKeyState(e.code, true);
        return;
      }

      if (e.repeat) return;

      if (phaseRef.current === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        startPlay();
        return;
      }

      if (phaseRef.current === 'playing' && (e.code === 'Space' || e.code === 'KeyE')) {
        e.preventDefault();
        handleSeverTail();
        return;
      }

      if (phaseRef.current === 'playing' && e.code === 'KeyQ') {
        e.preventDefault();
        handleRecallTails();
        return;
      }

      if (
        phaseRef.current === 'playing' &&
        (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyT')
      ) {
        e.preventDefault();
        handleTimeSlow();
        return;
      }

      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (phaseRef.current === 'playing' || phaseRef.current === 'paused') {
          e.preventDefault();
          handlePauseToggle();
        }
        return;
      }

      if (e.code === 'KeyR' && phaseRef.current === 'playing') {
        e.preventDefault();
        handleRestart();
        return;
      }

      if (e.code === 'KeyM') {
        e.preventDefault();
        handleToggleSfxMute();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (moveKeys.has(e.code)) {
        engineRef.current?.setKeyState(e.code, false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [
    handlePauseToggle,
    handleRecallTails,
    handleRestart,
    handleSeverTail,
    handleTimeSlow,
    handleToggleSfxMute,
    startPlay,
  ]);

  const currentLevelId = LEVELS[hud.levelIndex]?.id;
  const bestTime = currentLevelId ? progress.bestTimes[currentLevelId] : undefined;
  const canSever = phase === 'playing' && hud.allowSever && hud.attachedNodes > 0;
  const canRecall = phase === 'playing' && hud.allowSever && hud.anchoredCount > 0;
  const canTimeSlow =
    phase === 'playing' &&
    hud.allowTimeSlow &&
    !hud.timeSlowActive &&
    hud.timeSlowCooldown <= 0.01;
  const isGothic = hud.theme === 'gothic';
  const isAct4 =
    hud.theme === 'early_christian' ||
    hud.theme === 'roman' ||
    hud.theme === 'romanesque' ||
    hud.theme === 'byzantine';
  const isGreek = hud.theme === 'greek';
  const isEgyptian = hud.theme === 'egyptian';
  const isAncientRome = hud.theme === 'ancient_rome';
  const isAct5 = isGreek || isEgyptian || isAncientRome;

  const mainBg =
    hud.theme === 'gothic'
      ? '#141827'
      : hud.theme === 'greek'
        ? '#d5ebf8'
        : hud.theme === 'egyptian'
          ? '#f3dbaa'
          : hud.theme === 'ancient_rome'
            ? '#e9c8ad'
            : hud.theme === 'early_christian'
              ? '#e4dfd3'
              : hud.theme === 'roman'
                ? '#cde2f2'
                : hud.theme === 'romanesque'
                  ? '#cbd2d9'
                  : hud.theme === 'byzantine'
                    ? '#d9cbb4'
                    : hud.theme === 'renaissance'
                      ? '#efd8b4'
                      : '#dbeaf0';

  const showSideActions = hud.allowSever || hud.allowTimeSlow;

  return (
    <main
      style={{ backgroundColor: mainBg }}
      className="relative h-dvh w-screen overflow-hidden"
    >
      {/* Full-bleed WebGL viewport */}
      <div
        ref={mountRef}
        data-testid="game-canvas-mount"
        className="fixed inset-0 h-full w-full"
      />

      {/* Centered 9:16 Portrait Stage Overlay */}
      <div className="pointer-events-none relative z-10 flex h-full w-full items-center justify-center">
        <div className="portrait-stage-frame relative flex flex-col justify-between">
          {/* Subtle architectural 9:16 framing hairlines on desktop */}
          <div
            aria-hidden="true"
            className={`pointer-events-none hidden md:block absolute inset-y-4 -left-px w-px ${
              isGothic
                ? 'bg-[#edb847]/18'
                : isGreek
                  ? 'bg-[#1f5d99]/20'
                  : isEgyptian
                    ? 'bg-[#8f5b22]/22'
                    : isAncientRome
                      ? 'bg-[#8f262a]/20'
                      : isAct4
                        ? 'bg-[#7c293a]/16'
                        : 'bg-[#1f2429]/12'
            }`}
          />
          <div
            aria-hidden="true"
            className={`pointer-events-none hidden md:block absolute inset-y-4 -right-px w-px ${
              isGothic
                ? 'bg-[#edb847]/18'
                : isGreek
                  ? 'bg-[#1f5d99]/20'
                  : isEgyptian
                    ? 'bg-[#8f5b22]/22'
                    : isAncientRome
                      ? 'bg-[#8f262a]/20'
                      : isAct4
                        ? 'bg-[#7c293a]/16'
                        : 'bg-[#1f2429]/12'
            }`}
          />

          {/* Title Screen */}
          {phase === 'title' && (
            <TitleOverlay
              selectedLevel={selectedTitleLevel}
              unlockedIndices={progress.unlockedIndices}
              onSelectLevel={handleSelectTitleLevel}
              onStart={() => startPlay()}
            />
          )}

          {/* Playing HUD (Pause icon only) + Fixed Joystick / Clockwork & Action Buttons */}
          {phase !== 'title' && (
            <>
              <HudOverlay theme={hud.theme} onPause={handlePauseToggle} />

              {showSideActions ? (
                <div className="pointer-events-none mt-auto flex items-end justify-between px-5 pb-6 sm:px-6 sm:pb-8">
                  <FixedJoystick
                    active={phase === 'playing'}
                    clockMode={hud.timeSlowActive}
                    onVectorChange={handleJoystickVector}
                    getKeyboardVector={getKeyboardVector}
                  />

                  <div className="pointer-events-auto flex flex-col gap-2 pb-1">
                    {/* 3x Time-Slow Button (10s duration / 30s cooldown — permanently active in Act III & Act IV!) */}
                    {hud.allowTimeSlow && (
                      <button
                        type="button"
                        tabIndex={-1}
                        data-testid="btn-time-slow"
                        disabled={!canTimeSlow}
                        onClick={(e) => {
                          e.currentTarget.blur();
                          handleTimeSlow();
                        }}
                        title="时间减缓三倍 [Shift]"
                        className={`flex min-h-[46px] min-w-[108px] items-center justify-between gap-2 border-2 px-3 py-2 text-xs font-bold tracking-wider transition-transform duration-100 whitespace-nowrap shrink-0 cursor-pointer active:translate-y-0.5 disabled:cursor-not-allowed disabled:active:translate-y-0 ${
                          hud.timeSlowActive
                            ? 'border-[#f6d174] bg-[#edb847] text-[#141827] shadow-[0_0_14px_rgba(237,184,71,0.5)]'
                            : canTimeSlow
                              ? isGothic
                                ? 'border-[#edb847] bg-[#222940] text-[#f6d174] shadow-[3px_3px_0px_#0b0e16] hover:bg-[#2c3554]'
                                : 'border-[#2b1f1c] bg-[#c9962b] text-[#1f1914] shadow-[3px_3px_0px_#2b1f1c] hover:bg-[#b58420]'
                              : isGothic
                                ? 'border-[#edb847]/30 bg-[#171c2d]/88 text-[#edf0f7]/40 shadow-[2px_2px_0px_rgba(11,14,22,0.5)]'
                                : 'border-[#2b1f1c]/35 bg-[#e6dfd1]/90 text-[#2b1f1c]/40 shadow-[2px_2px_0px_rgba(43,31,28,0.18)]'
                        }`}
                      >
                        <span className="flex items-center gap-1.5">
                          <Clock className="h-4 w-4 shrink-0" />
                          <span>
                            {hud.timeSlowActive
                              ? '缓时中'
                              : hud.timeSlowCooldown > 0.01
                                ? '冷却'
                                : '缓时'}
                          </span>
                        </span>
                        <span className="font-mono-arch text-[11px]">
                          {hud.timeSlowActive
                            ? `${Math.ceil(hud.timeSlowRemaining)}s`
                            : hud.timeSlowCooldown > 0.01
                              ? `${Math.ceil(hud.timeSlowCooldown)}s`
                              : '3×'}
                        </span>
                      </button>
                    )}

                    {hud.allowSever && (
                      <>
                        <button
                          type="button"
                          tabIndex={-1}
                          data-testid="btn-sever"
                          disabled={!canSever}
                          onClick={(e) => {
                            e.currentTarget.blur();
                            handleSeverTail();
                          }}
                          title="断尾 [Space]"
                          className={`flex min-h-[46px] min-w-[108px] items-center justify-between gap-2 border-2 px-3 py-2 text-xs font-bold tracking-wider transition-transform duration-100 whitespace-nowrap shrink-0 cursor-pointer active:translate-y-0.5 disabled:cursor-not-allowed disabled:active:translate-y-0 ${
                            canSever
                              ? isGothic
                                ? 'border-[#edb847] bg-[#c93544] text-[#f8f5ee] shadow-[3px_3px_0px_#0b0e16] hover:bg-[#b52c3a]'
                                : isGreek
                                  ? 'border-[#162a40] bg-[#c65b3d] text-[#fbfaf6] shadow-[3px_3px_0px_#162a40] hover:bg-[#ad4c30]'
                                  : isEgyptian
                                    ? 'border-[#332211] bg-[#b6482b] text-[#fcf3dc] shadow-[3px_3px_0px_#332211] hover:bg-[#9b3b22]'
                                    : isAncientRome
                                      ? 'border-[#291714] bg-[#8f262a] text-[#fbf2e4] shadow-[3px_3px_0px_#291714] hover:bg-[#761d21]'
                                      : isAct4
                                        ? 'border-[#2b1f1c] bg-[#7c293a] text-[#f8eedb] shadow-[3px_3px_0px_#2b1f1c] hover:bg-[#66202e]'
                                        : 'border-[#1f2429] bg-[#c44e30] text-[#f6eedf] shadow-[3px_3px_0px_#1f2429] hover:bg-[#a94025]'
                              : isGothic
                                ? 'border-[#edb847]/35 bg-[#171c2d]/88 text-[#edf0f7]/35 shadow-[2px_2px_0px_rgba(11,14,22,0.5)]'
                                : isAct4 || isAct5
                                  ? 'border-[#2b1f1c]/35 bg-[#efe4ce]/90 text-[#2b1f1c]/38 shadow-[2px_2px_0px_rgba(43,31,28,0.18)]'
                                  : 'border-[#1f2429]/65 bg-[#ebe4d6]/90 text-[#1f2429]/40 shadow-[2px_2px_0px_rgba(31,36,41,0.2)]'
                          }`}
                        >
                          <span className="flex items-center gap-1.5">
                            <Scissors className="h-4 w-4 shrink-0" />
                            <span>断尾</span>
                          </span>
                          <span className="font-mono-arch text-[11px]">
                            ×{hud.attachedNodes}
                          </span>
                        </button>

                        <button
                          type="button"
                          tabIndex={-1}
                          data-testid="btn-recall"
                          disabled={!canRecall}
                          onClick={(e) => {
                            e.currentTarget.blur();
                            handleRecallTails();
                          }}
                          title="召回 [Q]"
                          className={`flex min-h-[46px] min-w-[108px] items-center justify-between gap-2 border-2 px-3 py-2 text-xs font-bold tracking-wider transition-transform duration-100 whitespace-nowrap shrink-0 cursor-pointer active:translate-y-0.5 disabled:cursor-not-allowed disabled:active:translate-y-0 ${
                            canRecall
                              ? isGothic
                                ? 'border-[#edb847] bg-[#3772c9] text-[#f8f5ee] shadow-[3px_3px_0px_#0b0e16] hover:bg-[#2c5fa8]'
                                : isGreek
                                  ? 'border-[#162a40] bg-[#1f5d99] text-[#fbfaf6] shadow-[3px_3px_0px_#162a40] hover:bg-[#174b7d]'
                                  : isEgyptian
                                    ? 'border-[#332211] bg-[#1e5f74] text-[#fcf3dc] shadow-[3px_3px_0px_#332211] hover:bg-[#164b5c]'
                                    : isAncientRome
                                      ? 'border-[#291714] bg-[#2a547e] text-[#fbf2e4] shadow-[3px_3px_0px_#291714] hover:bg-[#204264]'
                                      : isAct4
                                        ? 'border-[#2b1f1c] bg-[#2f6f7e] text-[#f8eedb] shadow-[3px_3px_0px_#2b1f1c] hover:bg-[#255966]'
                                        : 'border-[#1f2429] bg-[#264e82] text-[#f6eedf] shadow-[3px_3px_0px_#1f2429] hover:bg-[#1e406b]'
                              : isGothic
                                ? 'border-[#edb847]/35 bg-[#171c2d]/88 text-[#edf0f7]/35 shadow-[2px_2px_0px_rgba(11,14,22,0.5)]'
                                : isAct4 || isAct5
                                  ? 'border-[#2b1f1c]/35 bg-[#efe4ce]/90 text-[#2b1f1c]/38 shadow-[2px_2px_0px_rgba(43,31,28,0.18)]'
                                  : 'border-[#1f2429]/65 bg-[#ebe4d6]/90 text-[#1f2429]/40 shadow-[2px_2px_0px_rgba(31,36,41,0.2)]'
                          }`}
                        >
                          <span className="flex items-center gap-1.5">
                            <Undo2 className="h-4 w-4 shrink-0" />
                            <span>召回</span>
                          </span>
                          <span className="font-mono-arch text-[11px]">
                            ×{hud.anchoredCount}
                          </span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ) : (
                <div className="pointer-events-none mt-auto flex flex-col items-center pb-6 sm:pb-8">
                  <FixedJoystick
                    active={phase === 'playing'}
                    clockMode={hud.timeSlowActive}
                    onVectorChange={handleJoystickVector}
                    getKeyboardVector={getKeyboardVector}
                  />
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Full-viewport Pause / Chapter Clear Modals */}
      {(phase === 'paused' || phase === 'gameover') && (
        <StatusModal
          mode={phase}
          hud={hud}
          sfxMuted={sfxMuted}
          musicMuted={musicMuted}
          bestTimeSeconds={bestTime}
          onResume={handlePauseToggle}
          onRestart={handleRestart}
          onNextLevel={handleNextLevel}
          onSelectLevel={(idx) => {
            setSelectedTitleLevel(idx);
            startPlay(idx);
          }}
          onReturnTitle={handleReturnTitle}
          onToggleSfxMute={handleToggleSfxMute}
          onToggleMusicMute={handleToggleMusicMute}
        />
      )}
    </main>
  );
}
