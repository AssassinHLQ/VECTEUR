export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

export type ArchitecturalTheme =
  | 'corbusier'
  | 'renaissance'
  | 'gothic'
  | 'early_christian'
  | 'roman'
  | 'romanesque'
  | 'byzantine'
  | 'greek'
  | 'egyptian'
  | 'ancient_rome';
export type DeckStyle = 'plaster' | 'concrete' | 'terrace' | 'bridge';
export type WallAccent = 'white' | 'concrete' | 'vermilion' | 'cerulean' | 'ochre' | 'sage';
export type PolarityGroup = 'A' | 'B';
export type SlopeAscendDir = '+x' | '-x' | '+z' | '-z';

export interface Vec2 {
  x: number;
  z: number;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface DeckRect {
  id: string;
  x: number; // center X
  z: number; // center Z
  w: number; // width along X
  d: number; // depth along Z
  y?: number; // top surface Y (supports multi-tier elevations in Act IV & V!)
  thickness?: number;
  style?: DeckStyle;
  /** If defined, deck only becomes walkable when mechanismId is open */
  mechanismId?: string;
  /** If defined, deck is raised/walkable only when togglePolarity matches ('A'=0, 'B'=1) */
  polarityGroup?: PolarityGroup;
}

/** Curved circular-arc skyway road (used extensively in Act III Gothic Heights, Act IV & V) */
export interface ArcDeck {
  id: string;
  cx: number;
  cz: number;
  radius: number;
  width: number;
  /** Start angle in radians in XZ plane (0 = +X, PI/2 = +Z) */
  startAngle: number;
  /** End angle in radians (must be > startAngle; e.g. startAngle + Math.PI) */
  endAngle: number;
  y?: number;
  thickness?: number;
  style?: DeckStyle;
  mechanismId?: string;
  polarityGroup?: PolarityGroup;
}

/** Inclined 3D architectural ramp creating true elevation changes between tiers (Act IV & V!) */
export interface SlopeDeck {
  id: string;
  x: number; // center X
  z: number; // center Z
  w: number; // width along X
  d: number; // depth along Z
  ascendDir: SlopeAscendDir;
  yLow: number;
  yHigh: number;
  thickness?: number;
  style?: DeckStyle;
  mechanismId?: string;
  polarityGroup?: PolarityGroup;
}

export interface WallBox {
  id: string;
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  /** Optional base elevation Y for multi-tier walls (default 0) */
  baseY?: number;
  accent?: WallAccent;
  /** Le Corbusier horizontal ribbon window */
  ribbonWindow?: boolean;
  /** Le Corbusier vertical brise-soleil louvers */
  briseSoleil?: boolean;
  /** Unité rooftop chimney / sculpture */
  rooftopSculpture?: boolean;
  /** Renaissance semicircular colonnade arch decoration */
  renaissanceArch?: boolean;
  /** Brunelleschi ribbed octagonal terracotta dome cupola */
  domeCupola?: boolean;
  /** Gothic pointed spire & pinnacles crowning the tower */
  gothicSpire?: boolean;
  /** Gothic stone flying buttresses plunging down into the abyss */
  flyingButtress?: boolean;
  /** Gothic glowing stained-glass rose window medallion */
  roseWindow?: boolean;
  /** Byzantine Hagia-Sophia-style gilded pendentive dome & windowed drum */
  byzantineDome?: boolean;
  /** Romanesque stout round-arched blind arcade masonry */
  romanesqueArcade?: boolean;
  /** Early Christian / Romanesque tall square Campanile bell tower */
  campanile?: boolean;
  /** Ancient Greek Parthenon Doric fluted colonnade & triangular sculpted pediment */
  greekTemple?: boolean;
  /** Ancient Egyptian stepped/smooth Giza sandstone Pyramid with gilded pyramidion */
  egyptianPyramid?: boolean;
  /** Ancient Egyptian tapering sandstone Obelisk with gleaming gilded apex */
  egyptianObelisk?: boolean;
  /** Ancient Egyptian battered monumental Pylon temple gateway with winged sun lintel */
  egyptianPylon?: boolean;
  /** Ancient Imperial Roman double-tier Colosseum arched travertine facade */
  colosseumArc?: boolean;
  /** Ancient Imperial Roman monumental Triumphal Arch with attic inscription */
  triumphalArch?: boolean;
  /** If linked to a mechanism, wall slides open when mechanism opens */
  mechanismId?: string;
  /** If linked to a polarity group, wall slides open when polarity matches */
  polarityGroup?: PolarityGroup;
  slideOffset?: { x: number; y: number; z: number };
}

export interface PillarProp {
  x: number;
  z: number;
  y?: number;
  radius: number;
  height: number;
  solid?: boolean;
  accent?: WallAccent;
}

export interface CollectibleDef {
  id: string;
  x: number;
  z: number;
  y?: number;
  label?: string;
}

export interface ResonancePlateDef {
  id: string;
  x: number;
  z: number;
  y?: number;
  radius: number;
  mechanismId: string;
  colorHex?: string;
  /** Square Hold Plate (requires continuous weight / severed tail) */
  holdPlate?: boolean;
}

export interface MechanismDef {
  id: string;
  chargeSeconds: number;
  /** true = permanently latches open; false = stays open only while plates are weighted (Hold) */
  latchOnComplete: boolean;
  label: string;
}

export interface ToggleSwitchDef {
  id: string;
  x: number;
  z: number;
  y?: number;
  radius: number;
  label?: string;
}

export interface PortalDef {
  id: string;
  targetId: string;
  x: number;
  z: number;
  y?: number;
  radius: number;
  /** Direction arrow faces when emerging from this portal */
  exitAngle: number;
  /** Offset from portal center where arrow emerges */
  exitOffset: Vec2;
  colorHex?: string;
}

export interface LevelDef {
  id: string;
  index: number;
  act: 1 | 2 | 3 | 4 | 5;
  theme: ArchitecturalTheme;
  roman: string;
  titleZh: string;
  subtitleFr: string;
  hintZh: string;
  /** Enables the Sever Tail & Recall Tail mechanic/buttons in this chapter */
  allowSever?: boolean;
  /** Enables open abyssal edges: stepping off active decks or curved arcs drops into the void! */
  voidFall?: boolean;
  /** Enables the 3x Time-Slow Clockwork button (Act III: 10s duration, 30s cooldown) */
  allowTimeSlow?: boolean;
  spawn: Vec2 & { y?: number };
  spawnAngle: number;
  goal: Vec2 & { y?: number; radius: number };
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  cameraFocusCenter: Vec2;
  decks: DeckRect[];
  arcs?: ArcDeck[];
  slopes?: SlopeDeck[];
  walls: WallBox[];
  pillars: PillarProp[];
  collectibles: CollectibleDef[];
  plates: ResonancePlateDef[];
  mechanisms: MechanismDef[];
  switches?: ToggleSwitchDef[];
  portals?: PortalDef[];
}

export interface TrailSample {
  x: number;
  y: number;
  z: number;
  dist: number;
}

export interface AnchoredTail {
  id: string;
  points: Vec3[];
  anchorPos: Vec3;
  nodesCost: number;
}

export interface MechanismState {
  id: string;
  progress: number; // 0..1
  latched: boolean;
  activePlates: number;
  totalPlates: number;
}

export interface PlateState {
  id: string;
  mechanismId: string;
  pressed: boolean;
}

export type SimEventType =
  | 'collect'
  | 'plate_on'
  | 'plate_off'
  | 'mechanism_open'
  | 'mechanism_close'
  | 'tail_sever'
  | 'tail_recall'
  | 'switch_toggle'
  | 'portal_warp'
  | 'void_fall'
  | 'void_respawn'
  | 'time_slow_on'
  | 'time_slow_off'
  | 'level_clear';

export interface SimEvent {
  type: SimEventType;
  x: number;
  y?: number;
  z: number;
  count?: number;
  total?: number;
  mechanismId?: string;
  polarity?: 0 | 1;
}

export interface SimState {
  levelIndex: number;
  elapsed: number;
  x: number;
  y: number;
  z: number;
  angle: number;
  pitchAngle: number;
  speed: number;
  bankAngle: number;
  /** Number of collected prism segments currently attached to the arrow */
  attachedNodes: number;
  trailLength: number;
  targetTrailLength: number;
  growthPulse: number;
  history: TrailSample[];
  totalDistance: number;
  collectedIds: Set<string>;
  anchoredTails: AnchoredTail[];
  plates: Map<string, PlateState>;
  mechanisms: Map<string, MechanismState>;
  /** 0 = Polarity A (Ochre), 1 = Polarity B (Cerulean) */
  togglePolarity: 0 | 1;
  switchCooldowns: Map<string, number>;
  portalCooldown: number;
  /** Act III 3x Time-Slow state (real-time seconds) */
  timeSlowRemaining: number;
  timeSlowCooldown: number;
  /** Void-fall state for Act III Gothic heights */
  falling: boolean;
  fallTimer: number;
  fallY: number;
  falls: number;
  cleared: boolean;
  hitstop: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  act: 1 | 2 | 3 | 4 | 5;
  theme: ArchitecturalTheme;
  levelIndex: number;
  roman: string;
  titleZh: string;
  subtitleFr: string;
  allowSever: boolean;
  voidFall: boolean;
  allowTimeSlow: boolean;
  timeSlowActive: boolean;
  timeSlowRemaining: number;
  timeSlowCooldown: number;
  falls: number;
  collected: number;
  totalCollectibles: number;
  attachedNodes: number;
  anchoredCount: number;
  trailLength: number;
  targetTrailLength: number;
  maxTrailLength: number;
  togglePolarity: 0 | 1;
  hasSwitches: boolean;
  mechanismsOpen: number;
  mechanismsTotal: number;
  elapsedSeconds: number;
  cleared: boolean;
  isFinalLevel: boolean;
}

export interface ProgressStore {
  unlockedIndices: number[];
  bestTimes: Record<string, number>;
}
