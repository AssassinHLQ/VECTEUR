import React, { useCallback, useEffect, useRef, useState } from 'react';

interface FixedJoystickProps {
  onVectorChange: (x: number, y: number) => void;
  getKeyboardVector: () => { x: number; y: number };
  active: boolean;
  clockMode?: boolean;
}

const OUTER_RADIUS = 56;
const MAX_TRAVEL = 36;

// Lowercase Roman numerals ("罗马小数字") arranged clockwise starting from 12 o'clock
const ROMAN_HOURS = [
  'xii',
  'i',
  'ii',
  'iii',
  'iv',
  'v',
  'vi',
  'vii',
  'viii',
  'ix',
  'x',
  'xi',
] as const;

// Deterministic polygonal fracture shards emitted when the joystick shatters into the Gothic clock
const SHATTER_SHARDS = [
  { id: 0, points: '56,56 42,10 64,6', dx: -4, dy: -46, rot: -38 },
  { id: 1, points: '56,56 64,6 92,22', dx: 26, dy: -38, rot: 42 },
  { id: 2, points: '56,56 92,22 108,52', dx: 46, dy: -16, rot: 54 },
  { id: 3, points: '56,56 108,52 98,86', dx: 44, dy: 18, rot: -46 },
  { id: 4, points: '56,56 98,86 70,106', dx: 24, dy: 42, rot: 36 },
  { id: 5, points: '56,56 70,106 38,104', dx: -4, dy: 48, rot: -34 },
  { id: 6, points: '56,56 38,104 14,84', dx: -30, dy: 34, rot: 48 },
  { id: 7, points: '56,56 14,84 4,52', dx: -46, dy: 12, rot: -52 },
  { id: 8, points: '56,56 4,52 18,22', dx: -42, dy: -20, rot: 34 },
  { id: 9, points: '56,56 18,22 42,10', dx: -24, dy: -40, rot: -40 },
];

function lerpAngleDeg(current: number, target: number, alpha: number): number {
  let diff = ((target - current + 540) % 360) - 180;
  if (Math.abs(diff) < 0.05) return target;
  return current + diff * alpha;
}

export const FixedJoystick: React.FC<FixedJoystickProps> = ({
  onVectorChange,
  getKeyboardVector,
  active,
  clockMode = false,
}) => {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const puckRef = useRef<HTMLDivElement | null>(null);
  const arrowRef = useRef<SVGSVGElement | null>(null);
  const hourHandRef = useRef<SVGGElement | null>(null);
  const minuteHandRef = useRef<SVGGElement | null>(null);
  const secondHandRef = useRef<SVGGElement | null>(null);
  const shardGroupRef = useRef<SVGGElement | null>(null);
  const clockDialRef = useRef<SVGSVGElement | null>(null);

  const draggingPointerId = useRef<number | null>(null);
  const dragVec = useRef({ x: 0, y: 0 });

  // Shatter animation state driven cleanly via rAF + brief React visibility toggle
  const [showShards, setShowShards] = useState(false);
  const shatterStartRef = useRef<number | null>(null);
  const prevClockModeRef = useRef(false);

  // Mutable clockwork hand state (updated inside rAF at 60Hz with zero React re-renders)
  const clockStateRef = useRef({
    hourDeg: 310,
    hourTarget: 45,
    minDeg: 65,
    minTarget: 225,
    secDeg: 0,
    secIdleTarget: 140,
    nextRetargetAt: 0,
    lastFrameMs: 0,
  });

  useEffect(() => {
    if (clockMode && !prevClockModeRef.current) {
      shatterStartRef.current = performance.now();
      setShowShards(true);
      // Seed lively random targets immediately on shatter -> clock bloom
      const cs = clockStateRef.current;
      cs.hourTarget = Math.random() * 360;
      cs.minTarget = Math.random() * 360;
      cs.secIdleTarget = Math.random() * 360;
      cs.nextRetargetAt = performance.now() + 900 + Math.random() * 800;

      const timer = setTimeout(() => {
        setShowShards(false);
        shatterStartRef.current = null;
      }, 620);
      prevClockModeRef.current = true;
      return () => clearTimeout(timer);
    }
    if (!clockMode) {
      prevClockModeRef.current = false;
      shatterStartRef.current = null;
      setShowShards(false);
    }
  }, [clockMode]);

  const applyPuckVisual = useCallback((nx: number, ny: number) => {
    const puck = puckRef.current;
    if (!puck) return;
    const dx = nx * MAX_TRAVEL;
    const dy = ny * MAX_TRAVEL;
    puck.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;

    const arrow = arrowRef.current;
    if (arrow) {
      const mag = Math.hypot(nx, ny);
      if (mag > 0.08) {
        const deg = (Math.atan2(ny, nx) * 180) / Math.PI;
        arrow.style.transform = `rotate(${deg.toFixed(1)}deg)`;
      }
    }
  }, []);

  // Unified 60Hz rAF loop: syncs keyboard deflections AND drives clockwork hands + shatter shards
  useEffect(() => {
    if (!active) {
      dragVec.current = { x: 0, y: 0 };
      applyPuckVisual(0, 0);
      return;
    }

    let raf = 0;
    const sync = (nowMs: number) => {
      const kv =
        draggingPointerId.current !== null ? dragVec.current : getKeyboardVector();

      if (!clockMode) {
        if (draggingPointerId.current === null) {
          applyPuckVisual(kv.x, kv.y);
        }
      } else {
        const cs = clockStateRef.current;
        const dt =
          cs.lastFrameMs > 0 ? Math.min(0.05, (nowMs - cs.lastFrameMs) / 1000) : 1 / 60;
        cs.lastFrameMs = nowMs;

        // Periodically pick fresh random clock times so hour & minute hands constantly wander
        if (nowMs >= cs.nextRetargetAt) {
          cs.hourTarget = (cs.hourDeg + 65 + Math.random() * 230) % 360;
          cs.minTarget = (cs.minDeg + 95 + Math.random() * 240) % 360;
          cs.secIdleTarget = (cs.secDeg + 50 + Math.random() * 260) % 360;
          cs.nextRetargetAt = nowMs + 950 + Math.random() * 1150;
        }

        // Smooth continuous sweep for hour & minute hands
        cs.hourDeg = lerpAngleDeg(cs.hourDeg, cs.hourTarget, Math.min(1, dt * 2.6));
        cs.minDeg = lerpAngleDeg(cs.minDeg, cs.minTarget, Math.min(1, dt * 4.2));

        // Second hand: points directly along player movement direction when moving; wanders randomly when idle!
        const mag = Math.hypot(kv.x, kv.y);
        if (mag > 0.08) {
          // SVG 12-o'clock is -90° in atan2 space, so add +90° to align upward needle with movement vector
          const targetMoveDeg = (Math.atan2(kv.y, kv.x) * 180) / Math.PI + 90;
          cs.secDeg = lerpAngleDeg(cs.secDeg, targetMoveDeg, Math.min(1, dt * 18));
        } else {
          cs.secDeg = lerpAngleDeg(cs.secDeg, cs.secIdleTarget, Math.min(1, dt * 3.8));
        }

        if (hourHandRef.current) {
          hourHandRef.current.setAttribute(
            'transform',
            `rotate(${cs.hourDeg.toFixed(1)} 56 56)`,
          );
        }
        if (minuteHandRef.current) {
          minuteHandRef.current.setAttribute(
            'transform',
            `rotate(${cs.minDeg.toFixed(1)} 56 56)`,
          );
        }
        if (secondHandRef.current) {
          secondHandRef.current.setAttribute(
            'transform',
            `rotate(${cs.secDeg.toFixed(1)} 56 56)`,
          );
        }

        // Animate flying shatter shards & emerging clock bloom during first 580ms
        if (shatterStartRef.current !== null) {
          const p = Math.min(1, (nowMs - shatterStartRef.current) / 560);
          const easeOut = 1 - Math.pow(1 - p, 3);
          if (shardGroupRef.current) {
            const children = shardGroupRef.current.children;
            for (let i = 0; i < children.length && i < SHATTER_SHARDS.length; i++) {
              const s = SHATTER_SHARDS[i];
              const el = children[i] as SVGGElement;
              const tx = s.dx * easeOut;
              const ty = s.dy * easeOut;
              const rot = s.rot * easeOut;
              const scale = 1 - 0.55 * easeOut;
              el.setAttribute(
                'transform',
                `translate(${tx.toFixed(1)} ${ty.toFixed(1)}) rotate(${rot.toFixed(1)} 56 56) scale(${scale.toFixed(2)})`,
              );
              el.style.opacity = `${Math.max(0, 1 - p * 1.15).toFixed(2)}`;
            }
          }
          if (clockDialRef.current) {
            const bloom = 0.52 + 0.48 * easeOut;
            clockDialRef.current.style.transform = `scale(${bloom.toFixed(3)})`;
            clockDialRef.current.style.opacity = `${Math.min(1, p * 2.2).toFixed(2)}`;
          }
        } else if (clockDialRef.current) {
          clockDialRef.current.style.transform = 'scale(1)';
          clockDialRef.current.style.opacity = '1';
        }
      }

      raf = requestAnimationFrame(sync);
    };
    raf = requestAnimationFrame(sync);
    return () => cancelAnimationFrame(raf);
  }, [active, applyPuckVisual, clockMode, getKeyboardVector]);

  const updateFromClientPoint = useCallback(
    (clientX: number, clientY: number) => {
      const base = baseRef.current;
      if (!base) return;
      const rect = base.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const dx = clientX - cx;
      const dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      const clampedDist = Math.min(dist, MAX_TRAVEL);
      const nx = dist > 1e-4 ? (dx / dist) * (clampedDist / MAX_TRAVEL) : 0;
      const ny = dist > 1e-4 ? (dy / dist) * (clampedDist / MAX_TRAVEL) : 0;
      dragVec.current = { x: nx, y: ny };
      if (!clockMode) {
        applyPuckVisual(nx, ny);
      }
      onVectorChange(nx, ny);
    },
    [applyPuckVisual, clockMode, onVectorChange],
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!active) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    draggingPointerId.current = e.pointerId;
    updateFromClientPoint(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingPointerId.current !== e.pointerId) return;
    e.preventDefault();
    updateFromClientPoint(e.clientX, e.clientY);
  };

  const handlePointerRelease = (e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingPointerId.current !== e.pointerId) return;
    e.preventDefault();
    draggingPointerId.current = null;
    dragVec.current = { x: 0, y: 0 };
    if (!clockMode) {
      applyPuckVisual(0, 0);
    }
    onVectorChange(0, 0);
  };

  return (
    <div
      ref={baseRef}
      data-testid="fixed-joystick"
      data-clock-mode={clockMode ? 'true' : 'false'}
      role="application"
      aria-label={clockMode ? '缓时罗马时钟摇杆' : '固定万向摇杆'}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerRelease}
      onPointerCancel={handlePointerRelease}
      style={{
        width: OUTER_RADIUS * 2,
        height: OUTER_RADIUS * 2,
        touchAction: 'none',
        backgroundColor: clockMode
          ? 'rgba(19, 23, 38, 0.94)'
          : 'rgba(239, 236, 228, 0.84)',
        boxShadow: clockMode
          ? '0 0 0 2px rgba(237, 184, 71, 0.55), 0 8px 26px rgba(10, 12, 24, 0.52)'
          : '0 6px 20px rgba(31, 36, 41, 0.14)',
      }}
      className={`pointer-events-auto relative flex items-center justify-center rounded-full border-2 cursor-grab active:cursor-grabbing select-none transition-colors duration-200 ${
        clockMode ? 'border-[#edb847]' : 'border-[#1f2429]/80'
      }`}
    >
      {/* Shattering joystick shell shards emitted on Time-Slow activation */}
      {showShards && (
        <svg
          width={OUTER_RADIUS * 2}
          height={OUTER_RADIUS * 2}
          viewBox="0 0 112 112"
          className="pointer-events-none absolute inset-0 overflow-visible z-20"
          aria-hidden="true"
        >
          <g ref={shardGroupRef}>
            {SHATTER_SHARDS.map((shard) => (
              <g key={shard.id}>
                <polygon
                  points={shard.points}
                  fill="#efece4"
                  stroke="#1f2429"
                  strokeWidth="1.4"
                />
              </g>
            ))}
          </g>
        </svg>
      )}

      {clockMode ? (
        /* Gothic Roman-Numeral Clockwork Dial (NO red arrow puck; crimson Second Hand steers!) */
        <svg
          ref={clockDialRef}
          data-testid="clockwork-dial"
          width={OUTER_RADIUS * 2}
          height={OUTER_RADIUS * 2}
          viewBox="0 0 112 112"
          className="pointer-events-none absolute inset-0"
          aria-hidden="true"
        >
          {/* Outer cathedral clock bezel & minute chapter ring */}
          <circle
            cx="56"
            cy="56"
            r="51"
            fill="none"
            stroke="#edb847"
            strokeOpacity="0.65"
            strokeWidth="1.2"
          />
          <circle
            cx="56"
            cy="56"
            r="35"
            fill="none"
            stroke="#edb847"
            strokeOpacity="0.28"
            strokeWidth="0.9"
            strokeDasharray="2 3"
          />
          {/* Gothic quatrefoil inner filigree */}
          <circle cx="56" cy="56" r="18" fill="none" stroke="#edb847" strokeOpacity="0.22" strokeWidth="0.8" />
          <path
            d="M56 36 L60 52 L76 56 L60 60 L56 76 L52 60 L36 56 L52 52 Z"
            fill="#edb847"
            fillOpacity="0.10"
            stroke="#edb847"
            strokeOpacity="0.30"
            strokeWidth="0.8"
          />

          {/* 12 Lowercase Roman Numerals (xii, i, ii ... xi) */}
          {ROMAN_HOURS.map((numeral, idx) => {
            const rad = ((idx * 30 - 90) * Math.PI) / 180;
            const r = 42.5;
            const x = 56 + Math.cos(rad) * r;
            const y = 56 + Math.sin(rad) * r + 2.6;
            const tx1 = 56 + Math.cos(rad) * 48.5;
            const ty1 = 56 + Math.sin(rad) * 48.5;
            const tx2 = 56 + Math.cos(rad) * 51;
            const ty2 = 56 + Math.sin(rad) * 51;
            return (
              <g key={numeral}>
                <line
                  x1={tx1.toFixed(1)}
                  y1={ty1.toFixed(1)}
                  x2={tx2.toFixed(1)}
                  y2={ty2.toFixed(1)}
                  stroke="#edb847"
                  strokeOpacity="0.8"
                  strokeWidth={idx % 3 === 0 ? '1.6' : '0.9'}
                />
                <text
                  x={x.toFixed(1)}
                  y={y.toFixed(1)}
                  textAnchor="middle"
                  fill={idx % 3 === 0 ? '#f6d174' : '#d8dfee'}
                  fontFamily="Georgia, 'Times New Roman', serif"
                  fontSize={idx % 3 === 0 ? '7.6' : '6.6'}
                  fontWeight={idx % 3 === 0 ? '700' : '500'}
                  letterSpacing="-0.3"
                >
                  {numeral}
                </text>
              </g>
            );
          })}

          {/* Hour Hand (randomly sweeping gothic spade needle) */}
          <g ref={hourHandRef} transform="rotate(310 56 56)">
            <polygon
              points="56,31 59.2,44 57.5,58 54.5,58 52.8,44"
              fill="#edb847"
              stroke="#0b0e16"
              strokeWidth="0.9"
            />
          </g>

          {/* Minute Hand (randomly sweeping slender gilded lancet) */}
          <g ref={minuteHandRef} transform="rotate(65 56 56)">
            <polygon
              points="56,19 58,42 57,59 55,59 54,42"
              fill="#eef2fa"
              stroke="#0b0e16"
              strokeWidth="0.85"
            />
          </g>

          {/* Crimson Second Hand: replaces the red arrow puck — tracks player movement or drifts when idle */}
          <g ref={secondHandRef} data-testid="clock-second-hand" transform="rotate(0 56 56)">
            <line
              x1="56"
              y1="67"
              x2="56"
              y2="16"
              stroke="#e3444e"
              strokeWidth="2.1"
              strokeLinecap="round"
            />
            <polygon points="56,11.5 59.2,19 52.8,19" fill="#e3444e" />
            <circle cx="56" cy="67" r="2.2" fill="#e3444e" />
          </g>

          {/* Center Horological Pivot Pin */}
          <circle cx="56" cy="56" r="4.2" fill="#171c2d" stroke="#edb847" strokeWidth="1.6" />
          <circle cx="56" cy="56" r="1.5" fill="#e3444e" />
        </svg>
      ) : (
        <>
          {/* Architectural drafting compass reticle */}
          <svg
            width={OUTER_RADIUS * 2}
            height={OUTER_RADIUS * 2}
            viewBox="0 0 112 112"
            className="pointer-events-none absolute inset-0"
            aria-hidden="true"
          >
            <circle
              cx="56"
              cy="56"
              r="46"
              fill="none"
              stroke="#1f2429"
              strokeOpacity="0.22"
              strokeWidth="1"
              strokeDasharray="3 4"
            />
            <line x1="56" y1="7" x2="56" y2="17" stroke="#1f2429" strokeOpacity="0.55" strokeWidth="1.2" />
            <line x1="56" y1="95" x2="56" y2="105" stroke="#1f2429" strokeOpacity="0.55" strokeWidth="1.2" />
            <line x1="7" y1="56" x2="17" y2="56" stroke="#1f2429" strokeOpacity="0.55" strokeWidth="1.2" />
            <line x1="95" y1="56" x2="105" y2="56" stroke="#1f2429" strokeOpacity="0.55" strokeWidth="1.2" />
            <circle cx="56" cy="56" r="3.5" fill="none" stroke="#1f2429" strokeOpacity="0.35" strokeWidth="1" />
          </svg>

          {/* Movable Vermilion Vector Arrow Puck (Removed completely in Clock Mode) */}
          <div
            ref={puckRef}
            data-testid="joystick-puck"
            style={{
              backgroundColor: '#c84630',
              boxShadow: '0 3px 10px rgba(31, 36, 41, 0.28)',
            }}
            className="pointer-events-none flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#1f2429] will-change-transform"
          >
            <svg
              ref={arrowRef}
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              style={{ transform: 'rotate(-90deg)' }}
            >
              <path
                d="M4 12H18M18 12L12.5 6.5M18 12L12.5 17.5"
                stroke="#f4f0e6"
                strokeWidth="2.4"
                strokeLinecap="square"
                strokeLinejoin="miter"
              />
            </svg>
          </div>
        </>
      )}
    </div>
  );
};
