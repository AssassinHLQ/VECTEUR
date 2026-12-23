import * as THREE from 'three';
import { CORBUSIER, type CorbusierMaterialKit } from './materials';
import { sampleTrailPoints } from './simulation';
import type {
  AnchoredTail,
  ArcDeck,
  ArchitecturalTheme,
  LevelDef,
  PolarityGroup,
  SimState,
  SlopeDeck,
  WallBox,
} from './types';

function isAct4Theme(theme: ArchitecturalTheme): boolean {
  return (
    theme === 'early_christian' ||
    theme === 'roman' ||
    theme === 'romanesque' ||
    theme === 'byzantine'
  );
}

function isAct5Theme(theme: ArchitecturalTheme): boolean {
  return theme === 'greek' || theme === 'egyptian' || theme === 'ancient_rome';
}

function isElevatedEra(theme: ArchitecturalTheme): boolean {
  return isAct4Theme(theme) || isAct5Theme(theme);
}

function addInkEdges(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  lineMat: THREE.LineBasicMaterial,
  thresholdAngle = 18,
): THREE.LineSegments {
  const edgesGeo = new THREE.EdgesGeometry(geometry, thresholdAngle);
  const lines = new THREE.LineSegments(edgesGeo, lineMat);
  parent.add(lines);
  return lines;
}

/**
 * Build the Vector Arrow protagonist (→) as a crisp sculptural architectural prism.
 */
export function buildVectorArrowHero(kit: CorbusierMaterialKit): {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  dispose: () => void;
} {
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const shape = new THREE.Shape();
  shape.moveTo(0.82, 0);
  shape.lineTo(-0.18, 0.56);
  shape.lineTo(-0.04, 0.23);
  shape.lineTo(-0.56, 0.21);
  shape.lineTo(-0.42, 0);
  shape.lineTo(-0.56, -0.21);
  shape.lineTo(-0.04, -0.23);
  shape.lineTo(-0.18, -0.56);
  shape.closePath();

  const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 1,
  });
  extrudeGeo.rotateX(Math.PI / 2);
  extrudeGeo.translate(0, 0.14, 0);

  const bodyMesh = new THREE.Mesh(extrudeGeo, kit.arrowBodyMat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  bodyGroup.add(bodyMesh);

  const bodyEdges = addInkEdges(bodyGroup, extrudeGeo, kit.inkLine, 22);

  const spineGeo = new THREE.BoxGeometry(0.92, 0.055, 0.085);
  const spineMesh = new THREE.Mesh(spineGeo, kit.arrowSpineMat);
  spineMesh.position.set(0.12, 0.18, 0);
  bodyGroup.add(spineMesh);
  const spineEdges = addInkEdges(spineMesh, spineGeo, kit.inkLine, 25);

  const notchGeo = new THREE.BoxGeometry(0.14, 0.15, 0.34);
  const notchMesh = new THREE.Mesh(notchGeo, kit.arrowNotchMat);
  notchMesh.position.set(-0.32, 0.06, 0);
  bodyGroup.add(notchMesh);
  const notchEdges = addInkEdges(notchMesh, notchGeo, kit.inkLine, 25);

  const shadowGeo = new THREE.CircleGeometry(0.68, 24);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMesh = new THREE.Mesh(shadowGeo, kit.shadowDiscMat);
  shadowMesh.position.y = 0.03;
  group.add(shadowMesh);

  return {
    group,
    bodyGroup,
    dispose: () => {
      extrudeGeo.dispose();
      bodyEdges.geometry.dispose();
      spineGeo.dispose();
      spineEdges.geometry.dispose();
      notchGeo.dispose();
      notchEdges.geometry.dispose();
      shadowGeo.dispose();
    },
  };
}

const TRAIL_SEGMENTS = 56;
const ANCHOR_SAMPLES = 22;
const MAX_ANCHORED_VISUALS = 6;

/**
 * Dynamic cel-shaded ribbon trail following the vector arrow with crisp architectural ink borders.
 */
export class DynamicVectorTrail {
  public readonly group = new THREE.Group();
  private readonly ribbonGeo: THREE.BufferGeometry;
  private readonly ribbonPositions: Float32Array;
  private readonly leftLineGeo: THREE.BufferGeometry;
  private readonly rightLineGeo: THREE.BufferGeometry;
  private readonly leftLinePos: Float32Array;
  private readonly rightLinePos: Float32Array;
  private readonly tickMesh: THREE.InstancedMesh;
  private readonly tickGeo: THREE.BoxGeometry;
  private readonly maxTicks = 28;
  private readonly _mat4 = new THREE.Matrix4();
  private readonly _pos = new THREE.Vector3();
  private readonly _quat = new THREE.Quaternion();
  private readonly _scale = new THREE.Vector3();
  private readonly _up = new THREE.Vector3(0, 1, 0);

  constructor(kit: CorbusierMaterialKit) {
    const vertCount = TRAIL_SEGMENTS * 2;
    this.ribbonPositions = new Float32Array(vertCount * 3);
    const normals = new Float32Array(vertCount * 3);
    for (let i = 0; i < vertCount; i++) {
      normals[i * 3 + 1] = 1;
    }

    const indices: number[] = [];
    for (let i = 0; i < TRAIL_SEGMENTS - 1; i++) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, c, b, b, c, d);
    }

    this.ribbonGeo = new THREE.BufferGeometry();
    this.ribbonGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(this.ribbonPositions, 3),
    );
    this.ribbonGeo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    this.ribbonGeo.setIndex(indices);

    const ribbonMesh = new THREE.Mesh(this.ribbonGeo, kit.trailRibbonMat);
    ribbonMesh.frustumCulled = false;
    ribbonMesh.renderOrder = 1;
    this.group.add(ribbonMesh);

    this.leftLinePos = new Float32Array(TRAIL_SEGMENTS * 3);
    this.rightLinePos = new Float32Array(TRAIL_SEGMENTS * 3);

    this.leftLineGeo = new THREE.BufferGeometry();
    this.leftLineGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(this.leftLinePos, 3),
    );
    this.rightLineGeo = new THREE.BufferGeometry();
    this.rightLineGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(this.rightLinePos, 3),
    );

    const leftLine = new THREE.Line(this.leftLineGeo, kit.trailOutlineMat);
    const rightLine = new THREE.Line(this.rightLineGeo, kit.trailOutlineMat);
    leftLine.frustumCulled = false;
    rightLine.frustumCulled = false;
    leftLine.renderOrder = 3;
    rightLine.renderOrder = 3;
    this.group.add(leftLine, rightLine);

    this.tickGeo = new THREE.BoxGeometry(0.06, 0.03, 0.24);
    this.tickMesh = new THREE.InstancedMesh(
      this.tickGeo,
      kit.trailTickMat,
      this.maxTicks,
    );
    this.tickMesh.frustumCulled = false;
    this.tickMesh.renderOrder = 2;
    this.group.add(this.tickMesh);
  }

  public update(state: SimState, elapsed: number): void {
    const pts = sampleTrailPoints(state, TRAIL_SEGMENTS);
    if (pts.length < 2) return;

    const fallOffset = state.falling ? state.fallY * 0.85 : 0;
    const pulseWave = state.growthPulse;

    for (let i = 0; i < TRAIL_SEGMENTS; i++) {
      const p = pts[i];
      const prev = pts[Math.max(0, i - 1)];
      const next = pts[Math.min(TRAIL_SEGMENTS - 1, i + 1)];
      let tx = prev.x - next.x;
      let tz = prev.z - next.z;
      const len = Math.hypot(tx, tz);
      if (len > 1e-5) {
        tx /= len;
        tz /= len;
      } else {
        tx = Math.cos(state.angle);
        tz = Math.sin(state.angle);
      }

      const nx = -tz;
      const nz = tx;

      const t = i / (TRAIL_SEGMENTS - 1);
      const pulseBoost =
        pulseWave > 0.01
          ? Math.max(0, 1 - Math.abs(t - (1 - pulseWave)) * 3.5) * 0.09
          : 0;
      const halfW = Math.max(0.02, 0.195 * (1 - t * 0.84) + pulseBoost);

      const y =
        p.y + 0.25 + fallOffset - t * 0.035 + Math.sin(elapsed * 3.2 - t * 4.5) * 0.012;
      const lx = p.x + nx * halfW;
      const lz = p.z + nz * halfW;
      const rx = p.x - nx * halfW;
      const rz = p.z - nz * halfW;

      const vIdx = i * 6;
      this.ribbonPositions[vIdx] = lx;
      this.ribbonPositions[vIdx + 1] = y;
      this.ribbonPositions[vIdx + 2] = lz;
      this.ribbonPositions[vIdx + 3] = rx;
      this.ribbonPositions[vIdx + 4] = y;
      this.ribbonPositions[vIdx + 5] = rz;

      const lIdx = i * 3;
      this.leftLinePos[lIdx] = lx;
      this.leftLinePos[lIdx + 1] = y + 0.01;
      this.leftLinePos[lIdx + 2] = lz;

      this.rightLinePos[lIdx] = rx;
      this.rightLinePos[lIdx + 1] = y + 0.01;
      this.rightLinePos[lIdx + 2] = rz;
    }

    (this.ribbonGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (this.leftLineGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (this.rightLineGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;

    const tickCount = Math.min(
      this.maxTicks,
      Math.max(2, Math.floor(state.trailLength / 0.85)),
    );
    this.tickMesh.count = tickCount;
    for (let k = 0; k < tickCount; k++) {
      const frac = (k + 0.5) / (tickCount + 0.4);
      const idx = Math.min(
        TRAIL_SEGMENTS - 2,
        Math.max(1, Math.floor(frac * (TRAIL_SEGMENTS - 1))),
      );
      const p = pts[idx];
      const pNext = pts[idx + 1];
      const ang = Math.atan2(p.z - pNext.z, p.x - pNext.x);

      const scaleW = Math.max(0.22, 1 - frac * 0.78);
      this._pos.set(p.x, p.y + 0.265 + fallOffset - frac * 0.03, p.z);
      this._quat.setFromAxisAngle(this._up, -ang);
      this._scale.set(1, 1, scaleW);
      this._mat4.compose(this._pos, this._quat, this._scale);
      this.tickMesh.setMatrixAt(k, this._mat4);
    }
    this.tickMesh.instanceMatrix.needsUpdate = true;
  }

  public dispose(): void {
    this.ribbonGeo.dispose();
    this.leftLineGeo.dispose();
    this.rightLineGeo.dispose();
    this.tickGeo.dispose();
  }
}

interface AnchoredVisualSlot {
  group: THREE.Group;
  ribbonGeo: THREE.BufferGeometry;
  ribbonPositions: Float32Array;
  leftLineGeo: THREE.BufferGeometry;
  rightLineGeo: THREE.BufferGeometry;
  leftLinePos: Float32Array;
  rightLinePos: Float32Array;
  pinGroup: THREE.Group;
}

/**
 * Renders severed tails left anchored on the floor (gilded architectural ribbon + brass anchor pin).
 */
export class AnchoredTailRenderer {
  public readonly group = new THREE.Group();
  private readonly slots: AnchoredVisualSlot[] = [];
  private readonly sharedGeos: THREE.BufferGeometry[] = [];

  constructor(kit: CorbusierMaterialKit) {
    const pinBaseGeo = new THREE.CylinderGeometry(0.22, 0.28, 0.14, 8);
    pinBaseGeo.translate(0, 0.07, 0);
    const pinSpikeGeo = new THREE.OctahedronGeometry(0.18, 0);
    pinSpikeGeo.translate(0, 0.36, 0);
    this.sharedGeos.push(pinBaseGeo, pinSpikeGeo);

    const indices: number[] = [];
    for (let i = 0; i < ANCHOR_SAMPLES - 1; i++) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, c, b, b, c, d);
    }

    for (let s = 0; s < MAX_ANCHORED_VISUALS; s++) {
      const slotGroup = new THREE.Group();
      slotGroup.visible = false;

      const ribbonPositions = new Float32Array(ANCHOR_SAMPLES * 2 * 3);
      const normals = new Float32Array(ANCHOR_SAMPLES * 2 * 3);
      for (let i = 0; i < ANCHOR_SAMPLES * 2; i++) normals[i * 3 + 1] = 1;

      const ribbonGeo = new THREE.BufferGeometry();
      ribbonGeo.setAttribute(
        'position',
        new THREE.BufferAttribute(ribbonPositions, 3),
      );
      ribbonGeo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
      ribbonGeo.setIndex(indices);

      const ribbonMesh = new THREE.Mesh(ribbonGeo, kit.anchoredRibbonMat);
      ribbonMesh.frustumCulled = false;
      ribbonMesh.renderOrder = 1;
      slotGroup.add(ribbonMesh);

      const leftLinePos = new Float32Array(ANCHOR_SAMPLES * 3);
      const rightLinePos = new Float32Array(ANCHOR_SAMPLES * 3);
      const leftLineGeo = new THREE.BufferGeometry();
      leftLineGeo.setAttribute('position', new THREE.BufferAttribute(leftLinePos, 3));
      const rightLineGeo = new THREE.BufferGeometry();
      rightLineGeo.setAttribute('position', new THREE.BufferAttribute(rightLinePos, 3));

      const leftLine = new THREE.Line(leftLineGeo, kit.trailOutlineMat);
      const rightLine = new THREE.Line(rightLineGeo, kit.trailOutlineMat);
      leftLine.frustumCulled = false;
      rightLine.frustumCulled = false;
      leftLine.renderOrder = 3;
      rightLine.renderOrder = 3;
      slotGroup.add(leftLine, rightLine);

      const pinGroup = new THREE.Group();
      const pinBase = new THREE.Mesh(pinBaseGeo, kit.wallMaterials.white);
      const pinSpike = new THREE.Mesh(pinSpikeGeo, kit.arrowSpineMat);
      const bEdge = addInkEdges(pinGroup, pinBaseGeo, kit.inkLine, 20);
      const sEdge = addInkEdges(pinSpike, pinSpikeGeo, kit.inkLine, 20);
      this.sharedGeos.push(bEdge.geometry, sEdge.geometry);
      pinGroup.add(pinBase, pinSpike);
      slotGroup.add(pinGroup);

      this.group.add(slotGroup);
      this.slots.push({
        group: slotGroup,
        ribbonGeo,
        ribbonPositions,
        leftLineGeo,
        rightLineGeo,
        leftLinePos,
        rightLinePos,
        pinGroup,
      });
    }
  }

  public update(anchoredTails: AnchoredTail[], elapsed: number): void {
    for (let s = 0; s < this.slots.length; s++) {
      const slot = this.slots[s];
      const anc = anchoredTails[s];
      if (!anc || anc.points.length < 2) {
        slot.group.visible = false;
        continue;
      }

      slot.group.visible = true;
      const pts = anc.points;
      const n = Math.min(ANCHOR_SAMPLES, pts.length);

      for (let i = 0; i < ANCHOR_SAMPLES; i++) {
        const idx = Math.min(n - 1, i);
        const p = pts[idx];
        const prev = pts[Math.max(0, idx - 1)];
        const next = pts[Math.min(n - 1, idx + 1)];
        let tx = prev.x - next.x;
        let tz = prev.z - next.z;
        const len = Math.hypot(tx, tz);
        if (len > 1e-5) {
          tx /= len;
          tz /= len;
        } else {
          tx = 1;
          tz = 0;
        }
        const nx = -tz;
        const nz = tx;
        const t = i / (ANCHOR_SAMPLES - 1);
        const halfW = Math.max(0.06, 0.21 * (1 - t * 0.45));
        const y = p.y + 0.145;

        const lx = p.x + nx * halfW;
        const lz = p.z + nz * halfW;
        const rx = p.x - nx * halfW;
        const rz = p.z - nz * halfW;

        const vIdx = i * 6;
        slot.ribbonPositions[vIdx] = lx;
        slot.ribbonPositions[vIdx + 1] = y;
        slot.ribbonPositions[vIdx + 2] = lz;
        slot.ribbonPositions[vIdx + 3] = rx;
        slot.ribbonPositions[vIdx + 4] = y;
        slot.ribbonPositions[vIdx + 5] = rz;

        const lIdx = i * 3;
        slot.leftLinePos[lIdx] = lx;
        slot.leftLinePos[lIdx + 1] = y + 0.01;
        slot.leftLinePos[lIdx + 2] = lz;

        slot.rightLinePos[lIdx] = rx;
        slot.rightLinePos[lIdx + 1] = y + 0.01;
        slot.rightLinePos[lIdx + 2] = rz;
      }

      (slot.ribbonGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      (slot.leftLineGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      (slot.rightLineGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;

      slot.pinGroup.position.set(anc.anchorPos.x, anc.anchorPos.y + 0.06, anc.anchorPos.z);
      slot.pinGroup.rotation.y = elapsed * 1.1 + s;
    }
  }

  public dispose(): void {
    for (const slot of this.slots) {
      slot.ribbonGeo.dispose();
      slot.leftLineGeo.dispose();
      slot.rightLineGeo.dispose();
    }
    for (const g of this.sharedGeos) g.dispose();
  }
}

/** Instanced geometric particle bursts */
interface ParticleItem {
  active: boolean;
  x: number;
  y: number;
  z: number;
  floorY: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  rot: number;
  scale: number;
}

export class ArchitecturalParticles {
  public readonly mesh: THREE.InstancedMesh;
  private readonly geo: THREE.OctahedronGeometry;
  private readonly mat: THREE.MeshBasicMaterial;
  private readonly pool: ParticleItem[] = [];
  private readonly maxCount = 96;
  private readonly _mat4 = new THREE.Matrix4();
  private readonly _pos = new THREE.Vector3();
  private readonly _quat = new THREE.Quaternion();
  private readonly _scale = new THREE.Vector3();
  private readonly _euler = new THREE.Euler();
  private readonly _color = new THREE.Color();

  constructor() {
    this.geo = new THREE.OctahedronGeometry(0.14, 0);
    this.mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.mesh = new THREE.InstancedMesh(this.geo, this.mat, this.maxCount);
    this.mesh.frustumCulled = false;

    for (let i = 0; i < this.maxCount; i++) {
      this.pool.push({
        active: false,
        x: 0,
        y: -50,
        z: 0,
        floorY: 0.05,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        rot: 0,
        scale: 0,
      });
      this._mat4.makeTranslation(0, -50, 0);
      this.mesh.setMatrixAt(i, this._mat4);
      this.mesh.setColorAt(i, this._color.setHex(CORBUSIER.ochreBright));
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  public burst(x: number, z: number, count: number, colorHex: number, baseY = 0): void {
    let spawned = 0;
    this._color.setHex(colorHex);
    for (let i = 0; i < this.maxCount && spawned < count; i++) {
      const p = this.pool[i];
      if (!p.active) {
        const ang = (spawned / count) * Math.PI * 2 + Math.random() * 0.4;
        const spd = 1.8 + Math.random() * 2.8;
        p.active = true;
        p.x = x;
        p.y = baseY + 0.48;
        p.z = z;
        p.floorY = baseY + 0.05;
        p.vx = Math.cos(ang) * spd;
        p.vy = 2.6 + Math.random() * 2.4;
        p.vz = Math.sin(ang) * spd;
        p.life = 0;
        p.maxLife = 0.45 + Math.random() * 0.35;
        p.rot = Math.random() * Math.PI;
        p.scale = 0.7 + Math.random() * 0.7;
        this.mesh.setColorAt(i, this._color);
        spawned++;
      }
    }
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  public update(dt: number): void {
    let anyChanged = false;
    for (let i = 0; i < this.maxCount; i++) {
      const p = this.pool[i];
      if (!p.active) continue;
      anyChanged = true;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        this._mat4.makeTranslation(0, -50, 0);
        this.mesh.setMatrixAt(i, this._mat4);
        continue;
      }
      p.vy -= 7.8 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.rot += dt * 5.2;

      const s = p.scale * (1 - p.life / p.maxLife);
      this._pos.set(p.x, Math.max(p.floorY, p.y), p.z);
      this._euler.set(p.rot, p.rot * 0.7, 0);
      this._quat.setFromEuler(this._euler);
      this._scale.setScalar(Math.max(0.001, s));
      this._mat4.compose(this._pos, this._quat, this._scale);
      this.mesh.setMatrixAt(i, this._mat4);
    }
    if (anyChanged) {
      this.mesh.instanceMatrix.needsUpdate = true;
    }
  }

  public dispose(): void {
    this.geo.dispose();
    this.mat.dispose();
  }
}

export interface BridgeVisual {
  mechanismId?: string;
  polarityGroup?: PolarityGroup;
  group: THREE.Group;
  guideLine: THREE.Object3D;
  raisedY: number;
  submergedY: number;
}

export interface GateVisual {
  mechanismId?: string;
  polarityGroup?: PolarityGroup;
  group: THREE.Group;
  basePos: THREE.Vector3;
  slideOffset: THREE.Vector3;
}

export interface PlateVisual {
  id: string;
  mechanismId: string;
  isGold: boolean;
  isHold: boolean;
  coreMesh: THREE.Mesh;
  chargeRing: THREE.Mesh;
  baseY: number;
}

export interface CollectibleVisual {
  id: string;
  group: THREE.Group;
  prismCore: THREE.Mesh;
  outerRing: THREE.Mesh;
  baseY: number;
}

export interface SwitchVisual {
  id: string;
  dialGroup: THREE.Group;
}

export interface PortalVisual {
  id: string;
  mirrorRing: THREE.Mesh;
  mirrorDisc: THREE.Mesh;
}

export interface IntroRiseItem {
  group: THREE.Object3D;
  targetY: number;
  startY: number;
  delay: number;
  duration: number;
}

export interface BuiltLevelScene {
  root: THREE.Group;
  bridges: BridgeVisual[];
  gates: GateVisual[];
  plates: PlateVisual[];
  switches: SwitchVisual[];
  portals: PortalVisual[];
  collectibles: Map<string, CollectibleVisual>;
  introItems: IntroRiseItem[];
  sanctuaryRing: THREE.Mesh;
  sanctuaryBeam: THREE.Mesh;
  dispose: () => void;
}

/** Build an exact extruded curved circular-arc stone road slab for Act III Gothic Skyways */
function buildArcSlabGeometry(arc: ArcDeck, thickness: number): THREE.ExtrudeGeometry {
  const outerR = arc.radius + arc.width * 0.5;
  const innerR = Math.max(0.2, arc.radius - arc.width * 0.5);
  const sweep = arc.endAngle - arc.startAngle;
  const isFullCircle = sweep >= Math.PI * 2 - 1e-4;
  const segs = Math.max(18, Math.round((Math.abs(sweep) / Math.PI) * 32));

  const shape = new THREE.Shape();
  if (isFullCircle) {
    shape.absarc(0, 0, outerR, 0, Math.PI * 2, false);
    const hole = new THREE.Path();
    hole.absarc(0, 0, innerR, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  } else {
    // Note: rotateX(Math.PI / 2) maps shape (x, y) -> world (x, z), matching Math.atan2(z, x)!
    const sx = Math.cos(arc.startAngle);
    const sz = Math.sin(arc.startAngle);
    const ex = Math.cos(arc.endAngle);
    const ez = Math.sin(arc.endAngle);
    shape.moveTo(sx * innerR, sz * innerR);
    shape.lineTo(sx * outerR, sz * outerR);
    shape.absarc(0, 0, outerR, arc.startAngle, arc.endAngle, false);
    shape.lineTo(ex * innerR, ez * innerR);
    shape.absarc(0, 0, innerR, arc.endAngle, arc.startAngle, true);
    shape.closePath();
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false,
    curveSegments: segs,
  });
  // Rotate so shape XY lies in XZ plane and extrusion extends downward (y in [-thickness, 0])
  geo.rotateX(Math.PI / 2);
  return geo;
}

/** Build luminous gilded edge lines tracing the inner & outer curbs of a curved arc skyway */
function buildArcCurbLines(
  arc: ArcDeck,
  yOffset: number,
  mat: THREE.LineBasicMaterial,
  geosToDispose: THREE.BufferGeometry[],
): THREE.Group {
  const g = new THREE.Group();
  const outerR = arc.radius + arc.width * 0.5 - 0.04;
  const innerR = Math.max(0.24, arc.radius - arc.width * 0.5 + 0.04);
  const sweep = arc.endAngle - arc.startAngle;
  const steps = Math.max(20, Math.round((Math.abs(sweep) / Math.PI) * 36));

  for (const r of [innerR, outerR]) {
    const pts: number[] = [];
    for (let i = 0; i <= steps; i++) {
      const a = arc.startAngle + (sweep * i) / steps;
      pts.push(Math.cos(a) * r, yOffset, Math.sin(a) * r);
    }
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    geosToDispose.push(lineGeo);
    g.add(new THREE.Line(lineGeo, mat));
  }
  return g;
}

/** Build an exact inclined stone ramp slab connecting slope.yLow to slope.yHigh along ascendDir */
function buildSlopeSlabGeometry(slope: SlopeDeck, thickness: number): THREE.ExtrudeGeometry {
  const rise = slope.yHigh - slope.yLow;
  const isX = slope.ascendDir === '+x' || slope.ascendDir === '-x';
  const span = isX ? slope.w : slope.d;
  const cross = isX ? slope.d : slope.w;
  const halfSpan = span * 0.5;
  const yNeg = slope.ascendDir === '+x' || slope.ascendDir === '+z' ? 0 : rise;
  const yPos = slope.ascendDir === '+x' || slope.ascendDir === '+z' ? rise : 0;

  const shape = new THREE.Shape();
  shape.moveTo(-halfSpan, yNeg);
  shape.lineTo(halfSpan, yPos);
  shape.lineTo(halfSpan, yPos - thickness);
  shape.lineTo(-halfSpan, yNeg - thickness);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: cross,
    bevelEnabled: false,
  });
  geo.translate(0, 0, -cross * 0.5);
  if (!isX) {
    // Maps shape X -> world Z, extruded Z -> world -X
    geo.rotateY(-Math.PI / 2);
  }
  return geo;
}

/** Build golden architectural edge rails & ascent chevron ribs along a 3D SlopeDeck */
function buildSlopeDecorLines(
  slope: SlopeDeck,
  mat: THREE.LineBasicMaterial,
  geosToDispose: THREE.BufferGeometry[],
): THREE.LineSegments {
  const rise = slope.yHigh - slope.yLow;
  const hw = slope.w * 0.5 - 0.08;
  const hd = slope.d * 0.5 - 0.08;
  const lift = 0.028;

  const yAt = (lx: number, lz: number): number => {
    let t = 0;
    if (slope.ascendDir === '+x') t = (lx + slope.w * 0.5) / slope.w;
    else if (slope.ascendDir === '-x') t = (slope.w * 0.5 - lx) / slope.w;
    else if (slope.ascendDir === '+z') t = (lz + slope.d * 0.5) / slope.d;
    else t = (slope.d * 0.5 - lz) / slope.d;
    return Math.max(0, Math.min(1, t)) * rise + lift;
  };

  const pts: number[] = [];
  const isX = slope.ascendDir === '+x' || slope.ascendDir === '-x';

  // Two side rails along the ascending direction
  if (isX) {
    for (const sz of [-hd, hd]) {
      pts.push(-hw, yAt(-hw, sz), sz, hw, yAt(hw, sz), sz);
    }
    // Stepped stone tread lines across the ramp to telegraph elevation climb
    const treads = Math.max(3, Math.floor(slope.w / 0.85));
    for (let i = 1; i < treads; i++) {
      const tx = -hw + (i / treads) * (hw * 2);
      const ty = yAt(tx, 0);
      pts.push(tx, ty, -hd * 0.85, tx, ty, hd * 0.85);
    }
  } else {
    for (const sx of [-hw, hw]) {
      pts.push(sx, yAt(sx, -hd), -hd, sx, yAt(sx, hd), hd);
    }
    const treads = Math.max(3, Math.floor(slope.d / 0.85));
    for (let i = 1; i < treads; i++) {
      const tz = -hd + (i / treads) * (hd * 2);
      const ty = yAt(0, tz);
      pts.push(-hw * 0.85, ty, tz, hw * 0.85, ty, tz);
    }
  }

  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  geosToDispose.push(lineGeo);
  return new THREE.LineSegments(lineGeo, mat);
}

/** Build a Gothic pointed ogival arch Shape (lancet profile!) */
function createPointedArchShape(halfW: number, legH: number, apexH: number): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-halfW, 0);
  s.lineTo(halfW, 0);
  s.lineTo(halfW, legH);
  s.quadraticCurveTo(halfW * 0.82, legH + apexH * 0.72, 0, legH + apexH);
  s.quadraticCurveTo(-halfW * 0.82, legH + apexH * 0.72, -halfW, legH);
  s.closePath();
  return s;
}

/** Build a pointed Gothic stained-glass lancet panel with normalized [0..1] UVs + carved stone frame */
function buildStainedGlassLancetPanel(
  halfW: number,
  legH: number,
  apexH: number,
  kit: CorbusierMaterialKit,
  geosToDispose: THREE.BufferGeometry[],
): THREE.Group {
  const g = new THREE.Group();
  const totalH = legH + apexH;

  // Dark carved stone frame slightly larger behind the glowing stained glass
  const frameShape = createPointedArchShape(halfW + 0.08, legH, apexH + 0.09);
  const frameGeo = new THREE.ExtrudeGeometry(frameShape, {
    depth: 0.09,
    bevelEnabled: false,
    curveSegments: 12,
  });
  geosToDispose.push(frameGeo);
  const frameMesh = new THREE.Mesh(frameGeo, kit.wallMaterials.concrete);
  g.add(frameMesh);
  const fe = addInkEdges(g, frameGeo, kit.inkLine, 24);
  geosToDispose.push(fe.geometry);

  // Luminous jewel-toned stained-glass lancet pane with exact [0..1] UVs
  const glassShape = createPointedArchShape(halfW, legH, apexH);
  const glassGeo = new THREE.ShapeGeometry(glassShape, 12);
  const pos = glassGeo.attributes.position;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uvs[i * 2] = (x + halfW) / (halfW * 2);
    uvs[i * 2 + 1] = y / Math.max(0.01, totalH);
  }
  glassGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geosToDispose.push(glassGeo);

  const glassMesh = new THREE.Mesh(glassGeo, kit.stainedGlassLancetMat);
  glassMesh.position.z = 0.105;
  g.add(glassMesh);

  return g;
}

/** Build a glowing cathedral stained-glass Gothic Rose Window medallion */
function buildRoseWindowGroup(
  radius: number,
  kit: CorbusierMaterialKit,
  geosToDispose: THREE.BufferGeometry[],
): THREE.Group {
  const rose = new THREE.Group();

  const outerFrameGeo = new THREE.TorusGeometry(radius, radius * 0.13, 10, 28);
  const gildedRimGeo = new THREE.TorusGeometry(radius * 0.9, radius * 0.04, 8, 28);
  const glassDiscGeo = new THREE.CircleGeometry(radius * 0.92, 28);
  geosToDispose.push(outerFrameGeo, gildedRimGeo, glassDiscGeo);

  const frame = new THREE.Mesh(outerFrameGeo, kit.wallMaterials.concrete);
  const frameEdge = addInkEdges(frame, outerFrameGeo, kit.inkLine, 28);
  geosToDispose.push(frameEdge.geometry);

  const gildedRim = new THREE.Mesh(gildedRimGeo, kit.arrowSpineMat);
  gildedRim.position.z = 0.04;

  const glassDisc = new THREE.Mesh(glassDiscGeo, kit.stainedGlassRoseMat);
  glassDisc.position.z = 0.03;

  rose.add(frame, glassDisc, gildedRim);
  return rose;
}

/** Build an architectural wall with era-authentic details: Corbusier, Renaissance, Gothic, or Romanesque/Byzantine */
function buildArchitecturalWall(
  wall: WallBox,
  theme: LevelDef['theme'],
  kit: CorbusierMaterialKit,
  geosToDispose: THREE.BufferGeometry[],
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(wall.x, wall.baseY ?? 0, wall.z);

  const wallGeo = new THREE.BoxGeometry(wall.w, wall.h, wall.d);
  wallGeo.translate(0, wall.h * 0.5, 0);
  geosToDispose.push(wallGeo);

  const accent = wall.polarityGroup
    ? wall.polarityGroup === 'A'
      ? 'ochre'
      : 'cerulean'
    : (wall.accent ?? 'white');
  const useStripedByz =
    isElevatedEra(theme) &&
    !wall.polarityGroup &&
    !wall.mechanismId &&
    (accent === 'white' ||
      accent === 'concrete' ||
      wall.campanile ||
      wall.romanesqueArcade ||
      wall.greekTemple ||
      wall.egyptianPylon ||
      wall.colosseumArc ||
      wall.triumphalArch);
  const mesh = new THREE.Mesh(
    wallGeo,
    useStripedByz ? kit.byzantineWallMat : kit.wallMaterials[accent],
  );
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);

  const edges = addInkEdges(group, wallGeo, kit.inkLine, 20);
  geosToDispose.push(edges.geometry);

  const isLongZ = wall.d > wall.w;

  // Era-specific wall crowns & horizontal moldings
  if (theme === 'early_christian') {
    // Early Christian basilica rose-terracotta timber eaves + pale marble frieze band
    const bandGeo = new THREE.BoxGeometry(wall.w + 0.05, 0.16, wall.d + 0.05);
    bandGeo.translate(0, wall.h * 0.84, 0);
    geosToDispose.push(bandGeo);
    group.add(new THREE.Mesh(bandGeo, kit.wallMaterials.white));

    const capGeo = new THREE.BoxGeometry(wall.w + 0.26, 0.18, wall.d + 0.26);
    capGeo.translate(0, wall.h + 0.09, 0);
    geosToDispose.push(capGeo);
    const capMesh = new THREE.Mesh(capGeo, kit.domeTileMat);
    capMesh.castShadow = true;
    group.add(capMesh);
    const capEdge = addInkEdges(group, capGeo, kit.inkLine, 20);
    geosToDispose.push(capEdge.geometry);
  } else if (theme === 'roman') {
    // Classical Roman imperial crimson frieze band + broad projecting travertine molded cornice
    const bandGeo = new THREE.BoxGeometry(wall.w + 0.06, 0.22, wall.d + 0.06);
    bandGeo.translate(0, wall.h * 0.82, 0);
    geosToDispose.push(bandGeo);
    group.add(new THREE.Mesh(bandGeo, kit.byzantinePorphyryMat));

    const capGeo = new THREE.BoxGeometry(wall.w + 0.3, 0.22, wall.d + 0.3);
    capGeo.translate(0, wall.h + 0.11, 0);
    geosToDispose.push(capGeo);
    const capMesh = new THREE.Mesh(capGeo, kit.wallMaterials.white);
    capMesh.castShadow = true;
    group.add(capMesh);
    const capEdge = addInkEdges(group, capGeo, kit.inkLine, 20);
    geosToDispose.push(capEdge.geometry);
  } else if (theme === 'romanesque') {
    // Romanesque fortress heavy stone stringcourse + dark charcoal-slate battlement parapet cap
    const bandGeo = new THREE.BoxGeometry(wall.w + 0.08, 0.18, wall.d + 0.08);
    bandGeo.translate(0, wall.h * 0.78, 0);
    geosToDispose.push(bandGeo);
    group.add(new THREE.Mesh(bandGeo, kit.wallMaterials.concrete));

    const capGeo = new THREE.BoxGeometry(wall.w + 0.22, 0.22, wall.d + 0.22);
    capGeo.translate(0, wall.h + 0.11, 0);
    geosToDispose.push(capGeo);
    const capMesh = new THREE.Mesh(capGeo, kit.abyssTowerMat);
    capMesh.castShadow = true;
    group.add(capMesh);
    const capEdge = addInkEdges(group, capGeo, kit.inkLine, 20);
    geosToDispose.push(capEdge.geometry);
  } else if (theme === 'byzantine') {
    // Imperial porphyry cornice band + warm terracotta tiled cornice cap
    const bandGeo = new THREE.BoxGeometry(wall.w + 0.06, 0.2, wall.d + 0.06);
    bandGeo.translate(0, wall.h * 0.82, 0);
    geosToDispose.push(bandGeo);
    group.add(new THREE.Mesh(bandGeo, kit.byzantinePorphyryMat));

    const capGeo = new THREE.BoxGeometry(wall.w + 0.24, 0.2, wall.d + 0.24);
    capGeo.translate(0, wall.h + 0.1, 0);
    geosToDispose.push(capGeo);
    const capMesh = new THREE.Mesh(capGeo, kit.domeTileMat);
    capMesh.castShadow = true;
    group.add(capMesh);
    const capEdge = addInkEdges(group, capGeo, kit.inkLine, 20);
    geosToDispose.push(capEdge.geometry);
  } else if (theme === 'greek') {
    // Ancient Greek Aegean-blue frieze band + crisp projecting Pentelic marble cornice
    const bandGeo = new THREE.BoxGeometry(wall.w + 0.06, 0.2, wall.d + 0.06);
    bandGeo.translate(0, wall.h * 0.84, 0);
    geosToDispose.push(bandGeo);
    group.add(new THREE.Mesh(bandGeo, kit.pratoBandMat));

    const capGeo = new THREE.BoxGeometry(wall.w + 0.3, 0.2, wall.d + 0.3);
    capGeo.translate(0, wall.h + 0.1, 0);
    geosToDispose.push(capGeo);
    const capMesh = new THREE.Mesh(capGeo, kit.wallMaterials.white);
    capMesh.castShadow = true;
    group.add(capMesh);
    const capEdge = addInkEdges(group, capGeo, kit.inkLine, 20);
    geosToDispose.push(capEdge.geometry);
  } else if (theme === 'egyptian') {
    // Ancient Egyptian flared cavetto cornice + lapis-lazuli & gilded torus molding
    const bandGeo = new THREE.BoxGeometry(wall.w + 0.08, 0.22, wall.d + 0.08);
    bandGeo.translate(0, wall.h * 0.84, 0);
    geosToDispose.push(bandGeo);
    group.add(new THREE.Mesh(bandGeo, kit.pratoBandMat));

    const capGeo = new THREE.BoxGeometry(wall.w + 0.34, 0.24, wall.d + 0.34);
    capGeo.translate(0, wall.h + 0.12, 0);
    geosToDispose.push(capGeo);
    const capMesh = new THREE.Mesh(capGeo, kit.wallMaterials.white);
    capMesh.castShadow = true;
    group.add(capMesh);
    const capEdge = addInkEdges(group, capGeo, kit.inkLine, 20);
    geosToDispose.push(capEdge.geometry);
  } else if (theme === 'ancient_rome') {
    // Imperial Roman Forum crimson-porphyry entablature + projecting travertine cornice
    const bandGeo = new THREE.BoxGeometry(wall.w + 0.07, 0.24, wall.d + 0.07);
    bandGeo.translate(0, wall.h * 0.82, 0);
    geosToDispose.push(bandGeo);
    group.add(new THREE.Mesh(bandGeo, kit.byzantinePorphyryMat));

    const capGeo = new THREE.BoxGeometry(wall.w + 0.34, 0.22, wall.d + 0.34);
    capGeo.translate(0, wall.h + 0.11, 0);
    geosToDispose.push(capGeo);
    const capMesh = new THREE.Mesh(capGeo, kit.wallMaterials.white);
    capMesh.castShadow = true;
    group.add(capMesh);
    const capEdge = addInkEdges(group, capGeo, kit.inkLine, 20);
    geosToDispose.push(capEdge.geometry);
  } else if (theme === 'renaissance') {
    // Florentine Prato-green marble horizontal inlay band + warm terracotta tiled cornice roof!
    const bandGeo = new THREE.BoxGeometry(wall.w + 0.05, 0.22, wall.d + 0.05);
    bandGeo.translate(0, wall.h * 0.78, 0);
    geosToDispose.push(bandGeo);
    const bandMesh = new THREE.Mesh(bandGeo, kit.pratoBandMat);
    group.add(bandMesh);

    const roofGeo = new THREE.BoxGeometry(wall.w + 0.28, 0.22, wall.d + 0.28);
    roofGeo.translate(0, wall.h + 0.11, 0);
    geosToDispose.push(roofGeo);
    const roofMesh = new THREE.Mesh(roofGeo, kit.domeTileMat);
    roofMesh.castShadow = true;
    group.add(roofMesh);
    const roofEdges = addInkEdges(group, roofGeo, kit.inkLine, 20);
    geosToDispose.push(roofEdges.geometry);
  } else if (theme === 'gothic') {
    // Stepped Gothic stone crenellated parapet + carved pointed lancet arches along the wall
    const capGeo = new THREE.BoxGeometry(wall.w + 0.2, 0.2, wall.d + 0.2);
    capGeo.translate(0, wall.h + 0.1, 0);
    geosToDispose.push(capGeo);
    const capMesh = new THREE.Mesh(capGeo, kit.wallMaterials.concrete);
    group.add(capMesh);
    const capEdge = addInkEdges(group, capGeo, kit.inkLine, 20);
    geosToDispose.push(capEdge.geometry);

    // Glowing pointed Gothic stained-glass lancet windows on BOTH camera-facing faces (+Z and +X)!
    if (!wall.mechanismId && !wall.polarityGroup && wall.h >= 2.2) {
      const hasRose = Boolean(wall.roseWindow);
      const legH = hasRose ? wall.h * 0.24 : wall.h * 0.4;
      const apexH = hasRose ? wall.h * 0.18 : wall.h * 0.3;

      // +Z face (front toward camera)
      if (wall.w >= 1.2) {
        const countZ = Math.max(1, Math.min(3, Math.floor(wall.w / 1.35)));
        const stepZ = (wall.w * 0.84) / countZ;
        const halfW = Math.min(0.46, Math.max(0.26, stepZ * 0.34));
        for (let i = 0; i < countZ; i++) {
          const cx = -wall.w * 0.42 + (i + 0.5) * stepZ;
          const panel = buildStainedGlassLancetPanel(halfW, legH, apexH, kit, geosToDispose);
          panel.position.set(cx, 0.18, wall.d * 0.5 + 0.02);
          group.add(panel);
        }
      }

      // +X face (right side toward camera)
      if (wall.d >= 1.2) {
        const countX = Math.max(1, Math.min(3, Math.floor(wall.d / 1.35)));
        const stepX = (wall.d * 0.84) / countX;
        const halfW = Math.min(0.46, Math.max(0.26, stepX * 0.34));
        for (let i = 0; i < countX; i++) {
          const cz = -wall.d * 0.42 + (i + 0.5) * stepX;
          const panel = buildStainedGlassLancetPanel(halfW, legH, apexH, kit, geosToDispose);
          panel.rotation.y = Math.PI / 2;
          panel.position.set(wall.w * 0.5 + 0.02, 0.18, cz);
          group.add(panel);
        }
      }
    }

    // Deep plunging abyssal stone foundation beneath every static Gothic tower/wall (no floating towers!)
    if (!wall.mechanismId && !wall.polarityGroup) {
      const baseH = 16.0;
      const baseGeo = new THREE.BoxGeometry(wall.w * 0.96, baseH, wall.d * 0.96);
      baseGeo.translate(0, -baseH * 0.5, 0);
      geosToDispose.push(baseGeo);
      const baseMesh = new THREE.Mesh(baseGeo, kit.abyssTowerMat);
      group.add(baseMesh);
      const baseEdge = addInkEdges(group, baseGeo, kit.inkLineFaint, 22);
      geosToDispose.push(baseEdge.geometry);
    }
  } else {
    // Act I Corbusier crisp razor-flat cantilevered coping
    const capGeo = new THREE.BoxGeometry(wall.w + 0.12, 0.1, wall.d + 0.12);
    capGeo.translate(0, wall.h + 0.05, 0);
    geosToDispose.push(capGeo);
    const capMesh = new THREE.Mesh(capGeo, kit.wallMaterials.white);
    group.add(capMesh);
    const capEdges = addInkEdges(group, capGeo, kit.inkLine, 20);
    geosToDispose.push(capEdges.geometry);
  }

  // Corbusier Horizontal Ribbon Window (fenêtre en longueur)
  if (wall.ribbonWindow) {
    const winW = isLongZ ? wall.w + 0.08 : wall.w * 0.84;
    const winD = isLongZ ? wall.d * 0.84 : wall.d + 0.08;
    const winH = Math.min(0.66, wall.h * 0.34);
    const winGeo = new THREE.BoxGeometry(winW, winH, winD);
    winGeo.translate(0, wall.h * 0.62, 0);
    geosToDispose.push(winGeo);
    const winMesh = new THREE.Mesh(winGeo, kit.windowGlassMat);
    group.add(winMesh);

    const mullionCount = Math.max(2, Math.floor((isLongZ ? winD : winW) / 1.1));
    const mullionGeo = new THREE.BoxGeometry(
      isLongZ ? winW + 0.03 : 0.07,
      winH + 0.02,
      isLongZ ? 0.07 : winD + 0.03,
    );
    geosToDispose.push(mullionGeo);
    for (let i = 1; i < mullionCount; i++) {
      const frac = i / mullionCount - 0.5;
      const m = new THREE.Mesh(mullionGeo, kit.wallMaterials.white);
      m.position.set(
        isLongZ ? 0 : frac * winW,
        wall.h * 0.62,
        isLongZ ? frac * winD : 0,
      );
      group.add(m);
    }
  }

  // Corbusier Vertical Brise-Soleil Concrete Louvers
  if (wall.briseSoleil) {
    const span = isLongZ ? wall.d : wall.w;
    const count = Math.max(3, Math.floor(span / 0.72));
    const finGeo = new THREE.BoxGeometry(
      isLongZ ? wall.w + 0.3 : 0.1,
      wall.h * 0.86,
      isLongZ ? 0.1 : wall.d + 0.3,
    );
    geosToDispose.push(finGeo);
    for (let i = 0; i < count; i++) {
      const offset = -span * 0.42 + (i / Math.max(1, count - 1)) * (span * 0.84);
      const fin = new THREE.Mesh(finGeo, kit.wallMaterials.concrete);
      fin.position.set(isLongZ ? 0 : offset, wall.h * 0.48, isLongZ ? offset : 0);
      fin.castShadow = true;
      group.add(fin);
      const finEdge = addInkEdges(fin, finGeo, kit.inkLine, 25);
      geosToDispose.push(finEdge.geometry);
    }
  }

  // Corbusier Unité Rooftop Solarium / Windbreak Sculpture
  if (wall.rooftopSculpture) {
    const scGeo = new THREE.CylinderGeometry(0.42, 0.52, 0.88, 12);
    scGeo.translate(0, wall.h + 0.52, 0);
    geosToDispose.push(scGeo);
    const sc = new THREE.Mesh(scGeo, kit.wallMaterials.vermilion);
    sc.castShadow = true;
    group.add(sc);
    const scEdge = addInkEdges(group, scGeo, kit.inkLine, 25);
    geosToDispose.push(scEdge.geometry);
  }

  // Renaissance Semicircular Arched Loggia Colonnade
  if (wall.renaissanceArch) {
    const span = isLongZ ? wall.d : wall.w;
    const bayCount = Math.max(2, Math.floor(span / 2.2));
    const bayStep = (span * 0.84) / bayCount;
    const archR = Math.min(0.52, bayStep * 0.32);

    const archLegH = wall.h * 0.42;
    const archDepth = isLongZ ? wall.w + 0.08 : wall.d + 0.08;
    const archShape = new THREE.Shape();
    archShape.moveTo(-archR * 0.92, 0);
    archShape.lineTo(archR * 0.92, 0);
    archShape.lineTo(archR * 0.92, archLegH);
    archShape.absarc(0, archLegH, archR * 0.92, 0, Math.PI, false);
    archShape.closePath();

    const archGeo = new THREE.ExtrudeGeometry(archShape, {
      depth: archDepth,
      bevelEnabled: false,
      curveSegments: 16,
    });
    archGeo.translate(0, 0, -archDepth * 0.5);
    if (isLongZ) {
      archGeo.rotateY(Math.PI / 2);
    }

    const pilasterGeo = new THREE.BoxGeometry(
      isLongZ ? wall.w + 0.22 : 0.24,
      wall.h * 0.98,
      isLongZ ? 0.24 : wall.d + 0.22,
    );
    geosToDispose.push(archGeo, pilasterGeo);

    for (let i = 0; i < bayCount; i++) {
      const center = -span * 0.42 + (i + 0.5) * bayStep;
      const bayMesh = new THREE.Mesh(archGeo, kit.archRecessMat);
      bayMesh.position.set(isLongZ ? 0 : center, 0.04, isLongZ ? center : 0);
      group.add(bayMesh);
    }

    for (let i = 0; i <= bayCount; i++) {
      const pPos = -span * 0.42 + i * bayStep;
      const pilaster = new THREE.Mesh(pilasterGeo, kit.wallMaterials.white);
      pilaster.position.set(isLongZ ? 0 : pPos, wall.h * 0.49, isLongZ ? pPos : 0);
      group.add(pilaster);
      const pEdge = addInkEdges(pilaster, pilasterGeo, kit.inkLine, 22);
      geosToDispose.push(pEdge.geometry);
    }
  }

  // Renaissance Brunelleschi Ribbed Octagonal Terracotta Dome Cupola
  if (wall.domeCupola) {
    const baseR = Math.min(1.5, Math.max(0.92, Math.min(wall.w, wall.d) * 0.48 + 0.36));

    const drumGeo = new THREE.CylinderGeometry(baseR * 0.96, baseR, 0.82, 8);
    drumGeo.translate(0, wall.h + 0.52, 0);
    geosToDispose.push(drumGeo);
    const drum = new THREE.Mesh(drumGeo, kit.wallMaterials.white);
    drum.castShadow = true;
    group.add(drum);
    const drumEdge = addInkEdges(group, drumGeo, kit.inkLine, 20);
    geosToDispose.push(drumEdge.geometry);

    const domeGeo = new THREE.SphereGeometry(baseR * 0.98, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.5);
    domeGeo.scale(1, 1.24, 1);
    domeGeo.translate(0, wall.h + 0.92, 0);
    geosToDispose.push(domeGeo);
    const dome = new THREE.Mesh(domeGeo, kit.domeTileMat);
    dome.castShadow = true;
    group.add(dome);
    const domeEdge = addInkEdges(group, domeGeo, kit.inkLine, 14);
    geosToDispose.push(domeEdge.geometry);

    const lanternGeo = new THREE.CylinderGeometry(baseR * 0.24, baseR * 0.32, 0.64, 8);
    lanternGeo.translate(0, wall.h + 0.92 + baseR * 1.24 + 0.24, 0);
    geosToDispose.push(lanternGeo);
    const lantern = new THREE.Mesh(lanternGeo, kit.wallMaterials.white);
    group.add(lantern);
    const lEdge = addInkEdges(group, lanternGeo, kit.inkLine, 20);
    geosToDispose.push(lEdge.geometry);

    const orbGeo = new THREE.OctahedronGeometry(0.2, 0);
    orbGeo.translate(0, wall.h + 0.92 + baseR * 1.24 + 0.68, 0);
    geosToDispose.push(orbGeo);
    const orb = new THREE.Mesh(orbGeo, kit.arrowSpineMat);
    group.add(orb);
  }

  // Gothic Cathedral Needle Spire + 4 Corner Pinnacles
  if (wall.gothicSpire) {
    const spireBase = Math.min(1.15, Math.max(0.65, Math.min(wall.w, wall.d) * 0.48));
    const spireH = 3.6;
    const spireGeo = new THREE.ConeGeometry(spireBase, spireH, 4);
    spireGeo.rotateY(Math.PI / 4);
    spireGeo.translate(0, wall.h + 0.2 + spireH * 0.5, 0);
    geosToDispose.push(spireGeo);
    const spireMesh = new THREE.Mesh(spireGeo, kit.wallMaterials.concrete);
    spireMesh.castShadow = true;
    group.add(spireMesh);
    const spEdge = addInkEdges(group, spireGeo, kit.inkLine, 15);
    geosToDispose.push(spEdge.geometry);

    // Finial cross-orb at tip
    const tipGeo = new THREE.OctahedronGeometry(0.16, 0);
    tipGeo.translate(0, wall.h + 0.2 + spireH + 0.14, 0);
    geosToDispose.push(tipGeo);
    group.add(new THREE.Mesh(tipGeo, kit.arrowSpineMat));

    // 4 Corner Pinnacles
    const pinGeo = new THREE.ConeGeometry(0.2, 1.35, 4);
    pinGeo.rotateY(Math.PI / 4);
    geosToDispose.push(pinGeo);
    const dx = Math.max(0.35, wall.w * 0.42);
    const dz = Math.max(0.35, wall.d * 0.42);
    for (const sx of [-dx, dx]) {
      for (const sz of [-dz, dz]) {
        const p = new THREE.Mesh(pinGeo, kit.wallMaterials.white);
        p.position.set(sx, wall.h + 0.82, sz);
        group.add(p);
        const pe = addInkEdges(p, pinGeo, kit.inkLine, 18);
        geosToDispose.push(pe.geometry);
      }
    }
  }

  // Gothic Flying Buttresses plunging into the abyss
  if (wall.flyingButtress) {
    const legGeo = new THREE.BoxGeometry(0.32, 3.2, 0.42);
    const pierGeo = new THREE.BoxGeometry(0.55, 11.0, 0.55);
    geosToDispose.push(legGeo, pierGeo);
    const sideOffset = (isLongZ ? wall.w : wall.d) * 0.5 + 1.05;
    for (const dir of [-1, 1]) {
      const strut = new THREE.Mesh(legGeo, kit.wallMaterials.concrete);
      const pier = new THREE.Mesh(pierGeo, kit.abyssTowerMat);
      if (isLongZ) {
        strut.position.set(dir * (wall.w * 0.5 + 0.55), wall.h * 0.35, 0);
        strut.rotation.z = dir * 0.55;
        pier.position.set(dir * sideOffset, -4.6, 0);
      } else {
        strut.position.set(0, wall.h * 0.35, dir * (wall.d * 0.5 + 0.55));
        strut.rotation.x = -dir * 0.55;
        pier.position.set(0, -4.6, dir * sideOffset);
      }
      group.add(strut, pier);
      const se = addInkEdges(strut, legGeo, kit.inkLine, 20);
      geosToDispose.push(se.geometry);
    }
  }

  // Gothic Glowing Stained-Glass Rose Window (mounted proudly on BOTH camera-facing faces!)
  if (wall.roseWindow) {
    const roseY = wall.h * 0.72;
    if (wall.w >= 1.5) {
      const roseR = Math.min(1.12, wall.w * 0.34, wall.h * 0.27);
      const roseFront = buildRoseWindowGroup(roseR, kit, geosToDispose);
      roseFront.position.set(0, roseY, wall.d * 0.5 + 0.09);
      group.add(roseFront);
    }
    if (wall.d >= 1.5) {
      const roseR = Math.min(1.02, wall.d * 0.34, wall.h * 0.27);
      const roseSide = buildRoseWindowGroup(roseR, kit, geosToDispose);
      roseSide.rotation.y = Math.PI / 2;
      roseSide.position.set(wall.w * 0.5 + 0.09, roseY, 0);
      group.add(roseSide);
    }
  }

  // Romanesque Stout Blind-Arch Arcade Colonnade
  if (wall.romanesqueArcade) {
    const span = isLongZ ? wall.d : wall.w;
    const bayCount = Math.max(2, Math.floor(span / 1.8));
    const bayStep = (span * 0.84) / bayCount;
    const archR = Math.min(0.46, bayStep * 0.34);
    const archLegH = wall.h * 0.38;
    const archDepth = isLongZ ? wall.w + 0.09 : wall.d + 0.09;

    const archShape = new THREE.Shape();
    archShape.moveTo(-archR, 0);
    archShape.lineTo(archR, 0);
    archShape.lineTo(archR, archLegH);
    archShape.absarc(0, archLegH, archR, 0, Math.PI, false);
    archShape.closePath();

    const archGeo = new THREE.ExtrudeGeometry(archShape, {
      depth: archDepth,
      bevelEnabled: false,
      curveSegments: 14,
    });
    archGeo.translate(0, 0, -archDepth * 0.5);
    if (isLongZ) archGeo.rotateY(Math.PI / 2);

    const pierGeo = new THREE.CylinderGeometry(0.16, 0.19, wall.h * 0.96, 8);
    geosToDispose.push(archGeo, pierGeo);

    for (let i = 0; i < bayCount; i++) {
      const center = -span * 0.42 + (i + 0.5) * bayStep;
      const bay = new THREE.Mesh(archGeo, kit.archRecessMat);
      bay.position.set(isLongZ ? 0 : center, 0.06, isLongZ ? center : 0);
      group.add(bay);
    }
    const colMat =
      theme === 'early_christian'
        ? kit.wallMaterials.white
        : theme === 'roman' || theme === 'romanesque'
          ? kit.wallMaterials.concrete
          : kit.byzantinePorphyryMat;
    for (let i = 0; i <= bayCount; i++) {
      const pos = -span * 0.42 + i * bayStep;
      const col = new THREE.Mesh(pierGeo, colMat);
      col.position.set(isLongZ ? 0 : pos, wall.h * 0.48, isLongZ ? pos : 0);
      group.add(col);
    }
  }

  // Act IV Crowning Landmark (era-authentic across Early Christian, Roman, Romanesque, Byzantine!)
  if (wall.byzantineDome) {
    const baseR = Math.min(1.65, Math.max(0.95, Math.min(wall.w, wall.d) * 0.48 + 0.35));

    if (theme === 'early_christian') {
      // Early Christian Basilica Pitched Timber-Gable Roof + Octagonal Baptistery Drum + Golden Cross
      const gableW = Math.max(wall.w * 0.96, 2.4);
      const gableD = Math.max(wall.d * 0.96, 1.8);
      const roofH = 1.45;
      const gableShape = new THREE.Shape();
      gableShape.moveTo(-gableW * 0.5, 0);
      gableShape.lineTo(gableW * 0.5, 0);
      gableShape.lineTo(0, roofH);
      gableShape.closePath();
      const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: gableD, bevelEnabled: false });
      gableGeo.translate(0, wall.h + 0.18, -gableD * 0.5);
      geosToDispose.push(gableGeo);
      const gableMesh = new THREE.Mesh(gableGeo, kit.domeTileMat);
      gableMesh.castShadow = true;
      group.add(gableMesh);
      const ge = addInkEdges(group, gableGeo, kit.inkLine, 18);
      geosToDispose.push(ge.geometry);

      // Octagonal Ravenna-style apse lantern drum rising from the ridge
      const drumGeo = new THREE.CylinderGeometry(baseR * 0.56, baseR * 0.62, 0.95, 8);
      drumGeo.translate(0, wall.h + 0.18 + roofH * 0.65, 0);
      const coneGeo = new THREE.ConeGeometry(baseR * 0.68, 0.72, 8);
      coneGeo.translate(0, wall.h + 0.18 + roofH * 0.65 + 0.84, 0);
      geosToDispose.push(drumGeo, coneGeo);
      group.add(new THREE.Mesh(drumGeo, kit.wallMaterials.white), new THREE.Mesh(coneGeo, kit.domeTileMat));
      const de = addInkEdges(group, drumGeo, kit.inkLine, 20);
      const ce = addInkEdges(group, coneGeo, kit.inkLine, 18);
      geosToDispose.push(de.geometry, ce.geometry);

      // Golden basilica cross finial
      const vBar = new THREE.BoxGeometry(0.1, 0.68, 0.1);
      vBar.translate(0, wall.h + roofH + 1.55, 0);
      const hBar = new THREE.BoxGeometry(0.42, 0.1, 0.1);
      hBar.translate(0, wall.h + roofH + 1.7, 0);
      geosToDispose.push(vBar, hBar);
      group.add(new THREE.Mesh(vBar, kit.arrowSpineMat), new THREE.Mesh(hBar, kit.arrowSpineMat));
    } else if (theme === 'roman') {
      // Classical Roman Pantheon Stepped Travertine Rotunda Dome with Open Oculus + Triangular Pediment!
      const step1Geo = new THREE.CylinderGeometry(baseR * 1.06, baseR * 1.1, 0.36, 18);
      step1Geo.translate(0, wall.h + 0.4, 0);
      const step2Geo = new THREE.CylinderGeometry(baseR * 0.96, baseR * 1.0, 0.32, 18);
      step2Geo.translate(0, wall.h + 0.72, 0);
      const domeGeo = new THREE.SphereGeometry(baseR * 0.92, 18, 10, 0, Math.PI * 2, 0.24, Math.PI * 0.5 - 0.24);
      domeGeo.scale(1, 0.76, 1);
      domeGeo.translate(0, wall.h + 0.86, 0);
      const oculusGeo = new THREE.TorusGeometry(baseR * 0.22, 0.08, 8, 18);
      oculusGeo.rotateX(Math.PI / 2);
      oculusGeo.translate(0, wall.h + 0.86 + baseR * 0.74, 0);
      geosToDispose.push(step1Geo, step2Geo, domeGeo, oculusGeo);

      const s1 = new THREE.Mesh(step1Geo, kit.wallMaterials.white);
      const s2 = new THREE.Mesh(step2Geo, kit.wallMaterials.concrete);
      const dome = new THREE.Mesh(domeGeo, kit.byzantineGoldDomeMat);
      dome.castShadow = true;
      const oculus = new THREE.Mesh(oculusGeo, kit.arrowSpineMat);
      group.add(s1, s2, dome, oculus);
      const e1 = addInkEdges(group, step1Geo, kit.inkLine, 24);
      const e2 = addInkEdges(group, domeGeo, kit.inkLine, 22);
      geosToDispose.push(e1.geometry, e2.geometry);
    } else if (theme === 'romanesque') {
      // Romanesque Fortress Abbey Crossing Tower + Steep Charcoal-Slate Pyramidal Roof + Corner Turrets!
      const tw = Math.max(1.8, Math.min(wall.w * 0.65, 2.8));
      const td = Math.max(1.6, Math.min(wall.d * 0.95, 2.2));
      const towerH = 1.65;
      const towerGeo = new THREE.BoxGeometry(tw, towerH, td);
      towerGeo.translate(0, wall.h + 0.22 + towerH * 0.5, 0);
      const spireH = 2.05;
      const spireGeo = new THREE.ConeGeometry(Math.max(tw, td) * 0.76, spireH, 4);
      spireGeo.rotateY(Math.PI / 4);
      spireGeo.translate(0, wall.h + 0.22 + towerH + spireH * 0.5, 0);
      geosToDispose.push(towerGeo, spireGeo);

      const tower = new THREE.Mesh(towerGeo, kit.byzantineWallMat);
      tower.castShadow = true;
      const spire = new THREE.Mesh(spireGeo, kit.abyssTowerMat);
      spire.castShadow = true;
      group.add(tower, spire);
      const te = addInkEdges(group, towerGeo, kit.inkLine, 20);
      const se = addInkEdges(group, spireGeo, kit.inkLine, 16);
      geosToDispose.push(te.geometry, se.geometry);

      // Pair of stout cylindrical stone bartizan corner turrets
      if (wall.w >= 2.8) {
        const turGeo = new THREE.CylinderGeometry(0.45, 0.5, 1.3, 10);
        const capGeo = new THREE.ConeGeometry(0.55, 0.95, 10);
        geosToDispose.push(turGeo, capGeo);
        for (const sx of [-wall.w * 0.42, wall.w * 0.42]) {
          const tur = new THREE.Mesh(turGeo, kit.wallMaterials.concrete);
          tur.position.set(sx, wall.h + 0.85, 0);
          const cap = new THREE.Mesh(capGeo, kit.abyssTowerMat);
          cap.position.set(sx, wall.h + 1.95, 0);
          group.add(tur, cap);
          const ce = addInkEdges(cap, capGeo, kit.inkLine, 22);
          geosToDispose.push(ce.geometry);
        }
      }
    } else {
      // Byzantine Hagia Sophia Ribbed Gilded Dome on Windowed Drum + Flanking Semi-Domes
      const drumGeo = new THREE.CylinderGeometry(baseR * 0.94, baseR * 0.98, 0.78, 16);
      drumGeo.translate(0, wall.h + 0.54, 0);
      geosToDispose.push(drumGeo);
      const drum = new THREE.Mesh(drumGeo, kit.wallMaterials.white);
      drum.castShadow = true;
      group.add(drum);
      const dEdge = addInkEdges(group, drumGeo, kit.inkLine, 24);
      geosToDispose.push(dEdge.geometry);

      const winGeo = new THREE.BoxGeometry(0.18, 0.36, 0.08);
      geosToDispose.push(winGeo);
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2;
        const wMesh = new THREE.Mesh(winGeo, kit.archRecessMat);
        wMesh.position.set(Math.cos(a) * baseR * 0.96, wall.h + 0.56, Math.sin(a) * baseR * 0.96);
        wMesh.rotation.y = -a + Math.PI * 0.5;
        group.add(wMesh);
      }

      const domeGeo = new THREE.SphereGeometry(baseR * 0.96, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5);
      domeGeo.scale(1, 0.88, 1);
      domeGeo.translate(0, wall.h + 0.92, 0);
      geosToDispose.push(domeGeo);
      const dome = new THREE.Mesh(domeGeo, kit.byzantineGoldDomeMat);
      dome.castShadow = true;
      group.add(dome);
      const domeEdge = addInkEdges(group, domeGeo, kit.inkLine, 22);
      geosToDispose.push(domeEdge.geometry);

      const finialGeo = new THREE.CylinderGeometry(0.06, 0.08, 0.55, 8);
      finialGeo.translate(0, wall.h + 0.92 + baseR * 0.88 + 0.25, 0);
      const orbGeo = new THREE.OctahedronGeometry(0.2, 0);
      orbGeo.translate(0, wall.h + 0.92 + baseR * 0.88 + 0.56, 0);
      geosToDispose.push(finialGeo, orbGeo);
      group.add(new THREE.Mesh(finialGeo, kit.arrowSpineMat), new THREE.Mesh(orbGeo, kit.arrowSpineMat));

      if (wall.w >= 2.8) {
        const semiR = baseR * 0.56;
        const semiGeo = new THREE.SphereGeometry(semiR, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5);
        semiGeo.scale(1, 0.82, 1);
        geosToDispose.push(semiGeo);
        for (const sx of [-wall.w * 0.34, wall.w * 0.34]) {
          const semi = new THREE.Mesh(semiGeo, kit.domeTileMat);
          semi.position.set(sx, wall.h + 0.18, 0);
          group.add(semi);
          const se = addInkEdges(semi, semiGeo, kit.inkLine, 24);
          geosToDispose.push(se.geometry);
        }
      }
    }
  }

  // Act IV Tower Crown (Distinct per architectural style!)
  if (wall.campanile) {
    const bw = Math.max(1.2, Math.min(wall.w, wall.d) * 0.96);
    const belfryH = 1.45;
    const isCylindrical = theme === 'early_christian';
    const belfryGeo = isCylindrical
      ? new THREE.CylinderGeometry(bw * 0.52, bw * 0.54, belfryH, 12)
      : new THREE.BoxGeometry(bw, belfryH, bw);
    belfryGeo.translate(0, wall.h + 0.2 + belfryH * 0.5, 0);
    geosToDispose.push(belfryGeo);
    const belfry = new THREE.Mesh(belfryGeo, kit.wallMaterials.white);
    belfry.castShadow = true;
    group.add(belfry);
    const bEdge = addInkEdges(group, belfryGeo, kit.inkLine, 20);
    geosToDispose.push(bEdge.geometry);

    if (!isCylindrical) {
      const archWinGeo = new THREE.BoxGeometry(bw * 0.22, belfryH * 0.62, bw + 0.08);
      const archWinGeoX = new THREE.BoxGeometry(bw + 0.08, belfryH * 0.62, bw * 0.22);
      geosToDispose.push(archWinGeo, archWinGeoX);
      for (const off of [-bw * 0.2, bw * 0.2]) {
        const wz = new THREE.Mesh(archWinGeo, kit.archRecessMat);
        wz.position.set(off, wall.h + 0.2 + belfryH * 0.48, 0);
        const wx = new THREE.Mesh(archWinGeoX, kit.archRecessMat);
        wx.position.set(0, wall.h + 0.2 + belfryH * 0.48, off);
        group.add(wz, wx);
      }
    }

    const roofH = theme === 'romanesque' ? 2.15 : theme === 'roman' ? 0.65 : 1.55;
    const roofGeo = isCylindrical
      ? new THREE.ConeGeometry(bw * 0.66, roofH, 12)
      : theme === 'roman'
        ? new THREE.BoxGeometry(bw * 1.12, roofH, bw * 1.12)
        : new THREE.ConeGeometry(bw * 0.82, roofH, 4);
    if (!isCylindrical && theme !== 'roman') roofGeo.rotateY(Math.PI / 4);
    roofGeo.translate(0, wall.h + 0.2 + belfryH + roofH * 0.5, 0);
    geosToDispose.push(roofGeo);
    const roofMat =
      theme === 'romanesque'
        ? kit.abyssTowerMat
        : theme === 'roman'
          ? kit.wallMaterials.concrete
          : kit.domeTileMat;
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.castShadow = true;
    group.add(roof);
    const rEdge = addInkEdges(group, roofGeo, kit.inkLine, 16);
    geosToDispose.push(rEdge.geometry);

    const orbGeo = new THREE.OctahedronGeometry(0.18, 0);
    orbGeo.translate(0, wall.h + 0.2 + belfryH + roofH + 0.16, 0);
    geosToDispose.push(orbGeo);
    group.add(new THREE.Mesh(orbGeo, kit.arrowSpineMat));
  }

  // ACT V-A: Ancient Greek Parthenon Doric Colonnade & Triangular Sculpted Pediment
  if (wall.greekTemple) {
    const colCount = Math.max(3, Math.min(6, Math.round(wall.w / 1.25)));
    const colGeo = new THREE.CylinderGeometry(0.18, 0.22, wall.h * 0.84, 12);
    const abacusGeo = new THREE.BoxGeometry(0.52, 0.14, 0.52);
    geosToDispose.push(colGeo, abacusGeo);
    for (let i = 0; i < colCount; i++) {
      const frac = colCount === 1 ? 0 : i / (colCount - 1) - 0.5;
      const cx = frac * (wall.w - 0.52);
      const col = new THREE.Mesh(colGeo, kit.wallMaterials.white);
      col.position.set(cx, wall.h * 0.42, wall.d * 0.5 + 0.22);
      col.castShadow = true;
      const ab = new THREE.Mesh(abacusGeo, kit.wallMaterials.white);
      ab.position.set(cx, wall.h * 0.86, wall.d * 0.5 + 0.22);
      group.add(col, ab);
      const ce = addInkEdges(col, colGeo, kit.inkLine, 24);
      geosToDispose.push(ce.geometry);
    }

    // Crisp classical triangular Parthenon marble pediment + terracotta gable roof
    const pedW = wall.w + 0.44;
    const pedD = wall.d + 0.56;
    const pedH = Math.min(1.85, Math.max(1.05, wall.w * 0.26));
    const pedShape = new THREE.Shape();
    pedShape.moveTo(-pedW * 0.5, 0);
    pedShape.lineTo(pedW * 0.5, 0);
    pedShape.lineTo(0, pedH);
    pedShape.closePath();
    const pedGeo = new THREE.ExtrudeGeometry(pedShape, { depth: pedD, bevelEnabled: false });
    pedGeo.translate(0, wall.h + 0.2, -pedD * 0.5 + 0.12);
    geosToDispose.push(pedGeo);
    const pedMesh = new THREE.Mesh(pedGeo, kit.domeTileMat);
    pedMesh.castShadow = true;
    group.add(pedMesh);
    const pe = addInkEdges(group, pedGeo, kit.inkLine, 18);
    geosToDispose.push(pe.geometry);

    // Sculpted white marble tympanum triangle on the front face
    const tymShape = new THREE.Shape();
    tymShape.moveTo(-pedW * 0.41, 0.12);
    tymShape.lineTo(pedW * 0.41, 0.12);
    tymShape.lineTo(0, pedH * 0.82);
    tymShape.closePath();
    const tymGeo = new THREE.ShapeGeometry(tymShape);
    geosToDispose.push(tymGeo);
    const tym = new THREE.Mesh(tymGeo, kit.wallMaterials.white);
    tym.position.set(0, wall.h + 0.2, pedD * 0.5 + 0.14);
    group.add(tym);

    // Gilded bronze laurel acroterion finial at pediment apex
    const finGeo = new THREE.OctahedronGeometry(0.22, 0);
    finGeo.translate(0, wall.h + 0.2 + pedH + 0.18, 0.12);
    geosToDispose.push(finGeo);
    group.add(new THREE.Mesh(finGeo, kit.arrowSpineMat));
  }

  // ACT V-B1: Ancient Egyptian Giza Great Pyramid with Gleaming Gilded Pyramidion Tip!
  if (wall.egyptianPyramid) {
    const baseSpan = Math.max(wall.w, wall.d);
    const pyrR = baseSpan * 0.72;
    const pyrH = baseSpan * 0.88;
    const pyrGeo = new THREE.ConeGeometry(pyrR, pyrH, 4);
    pyrGeo.rotateY(Math.PI / 4);
    pyrGeo.translate(0, wall.h + 0.2 + pyrH * 0.5, 0);
    geosToDispose.push(pyrGeo);
    const pyrMesh = new THREE.Mesh(pyrGeo, kit.wallMaterials.white);
    pyrMesh.castShadow = true;
    group.add(pyrMesh);
    const pe = addInkEdges(group, pyrGeo, kit.inkLine, 14);
    geosToDispose.push(pe.geometry);

    // Shimmering gilded gold pyramidion cap crowning the apex
    const capH = pyrH * 0.26;
    const capR = pyrR * 0.27;
    const capGeo = new THREE.ConeGeometry(capR, capH, 4);
    capGeo.rotateY(Math.PI / 4);
    capGeo.translate(0, wall.h + 0.2 + pyrH - capH * 0.46, 0);
    geosToDispose.push(capGeo);
    const capMesh = new THREE.Mesh(capGeo, kit.byzantineGoldDomeMat);
    group.add(capMesh);
    const ce = addInkEdges(group, capGeo, kit.inkLine, 14);
    geosToDispose.push(ce.geometry);
  }

  // ACT V-B2: Ancient Egyptian Tapering Obelisk Monolith with Golden Pyramidion Apex!
  if (wall.egyptianObelisk) {
    const obW = Math.min(wall.w, wall.d) * 0.68;
    const obH = Math.max(3.6, wall.h * 0.92);
    const shaftGeo = new THREE.CylinderGeometry(obW * 0.52, obW * 0.85, obH, 4);
    shaftGeo.rotateY(Math.PI / 4);
    shaftGeo.translate(0, wall.h + 0.22 + obH * 0.5, 0);
    geosToDispose.push(shaftGeo);
    const shaft = new THREE.Mesh(shaftGeo, kit.wallMaterials.white);
    shaft.castShadow = true;
    group.add(shaft);
    const se = addInkEdges(group, shaftGeo, kit.inkLine, 16);
    geosToDispose.push(se.geometry);

    const tipH = 0.88;
    const tipGeo = new THREE.ConeGeometry(obW * 0.54, tipH, 4);
    tipGeo.rotateY(Math.PI / 4);
    tipGeo.translate(0, wall.h + 0.22 + obH + tipH * 0.5, 0);
    geosToDispose.push(tipGeo);
    const tip = new THREE.Mesh(tipGeo, kit.byzantineGoldDomeMat);
    group.add(tip);
    const te = addInkEdges(group, tipGeo, kit.inkLine, 16);
    geosToDispose.push(te.geometry);
  }

  // ACT V-B3: Ancient Egyptian Monumental Battered Pylon Temple Gateway + Winged Solar Disc!
  if (wall.egyptianPylon) {
    const wingW = wall.w * 0.34;
    const wingH = 1.65;
    const wingGeo = new THREE.CylinderGeometry(
      wingW * 0.64,
      wingW * 0.8,
      wingH,
      4,
    );
    wingGeo.rotateY(Math.PI / 4);
    wingGeo.scale(1.0, 1.0, Math.max(0.7, wall.d / Math.max(1.2, wingW)));
    geosToDispose.push(wingGeo);
    for (const sx of [-wall.w * 0.3, wall.w * 0.3]) {
      const pylonWing = new THREE.Mesh(wingGeo, kit.byzantineWallMat);
      pylonWing.position.set(sx, wall.h + 0.22 + wingH * 0.5, 0);
      pylonWing.castShadow = true;
      group.add(pylonWing);
      const we = addInkEdges(pylonWing, wingGeo, kit.inkLine, 18);
      geosToDispose.push(we.geometry);
    }

    // Recessed sanctuary doorway + golden solar disc of Ra above the lintel
    const doorGeo = new THREE.BoxGeometry(wall.w * 0.3, wall.h * 0.68, wall.d + 0.1);
    doorGeo.translate(0, wall.h * 0.34, 0);
    geosToDispose.push(doorGeo);
    group.add(new THREE.Mesh(doorGeo, kit.archRecessMat));

    const sunGeo = new THREE.SphereGeometry(0.42, 14, 10);
    sunGeo.translate(0, wall.h + 0.65, wall.d * 0.45);
    const wingBarGeo = new THREE.BoxGeometry(wall.w * 0.55, 0.16, 0.14);
    wingBarGeo.translate(0, wall.h + 0.65, wall.d * 0.4);
    geosToDispose.push(sunGeo, wingBarGeo);
    group.add(
      new THREE.Mesh(sunGeo, kit.byzantineGoldDomeMat),
      new THREE.Mesh(wingBarGeo, kit.pratoBandMat),
    );
  }

  // ACT V-C1: Ancient Imperial Roman Stacked Double-Tier Colosseum Arched Facade!
  if (wall.colosseumArc) {
    const span = isLongZ ? wall.d : wall.w;
    const bayCount = Math.max(2, Math.min(5, Math.floor(span / 1.55)));
    const bayStep = (span * 0.84) / bayCount;
    const archR = Math.min(0.42, bayStep * 0.33);
    const tierH = wall.h * 0.44;
    const archLegH = tierH * 0.48;
    const archDepth = isLongZ ? wall.w + 0.1 : wall.d + 0.1;

    const archShape = new THREE.Shape();
    archShape.moveTo(-archR, 0);
    archShape.lineTo(archR, 0);
    archShape.lineTo(archR, archLegH);
    archShape.absarc(0, archLegH, archR, 0, Math.PI, false);
    archShape.closePath();

    const archGeo = new THREE.ExtrudeGeometry(archShape, {
      depth: archDepth,
      bevelEnabled: false,
      curveSegments: 14,
    });
    archGeo.translate(0, 0, -archDepth * 0.5);
    if (isLongZ) archGeo.rotateY(Math.PI / 2);

    const colGeo = new THREE.CylinderGeometry(0.13, 0.15, wall.h * 0.96, 8);
    const midBandGeo = new THREE.BoxGeometry(wall.w + 0.18, 0.18, wall.d + 0.18);
    midBandGeo.translate(0, wall.h * 0.48, 0);
    geosToDispose.push(archGeo, colGeo, midBandGeo);

    // Two stacked stories of Roman arches!
    for (const baseOff of [0.08, wall.h * 0.52]) {
      for (let i = 0; i < bayCount; i++) {
        const center = -span * 0.42 + (i + 0.5) * bayStep;
        const bay = new THREE.Mesh(archGeo, kit.archRecessMat);
        bay.position.set(isLongZ ? 0 : center, baseOff, isLongZ ? center : 0);
        group.add(bay);
      }
    }
    for (let i = 0; i <= bayCount; i++) {
      const pPos = -span * 0.42 + i * bayStep;
      const col = new THREE.Mesh(colGeo, kit.wallMaterials.white);
      col.position.set(isLongZ ? 0 : pPos, wall.h * 0.48, isLongZ ? pPos : 0);
      group.add(col);
    }
    group.add(new THREE.Mesh(midBandGeo, kit.wallMaterials.white));

    // Crown attic colonnade parapet
    const atticGeo = new THREE.BoxGeometry(wall.w * 0.94, 0.72, wall.d * 0.94);
    atticGeo.translate(0, wall.h + 0.56, 0);
    geosToDispose.push(atticGeo);
    const attic = new THREE.Mesh(atticGeo, kit.wallMaterials.concrete);
    group.add(attic);
    const ae = addInkEdges(group, atticGeo, kit.inkLine, 20);
    geosToDispose.push(ae.geometry);
  }

  // ACT V-C2: Ancient Imperial Roman Triumphal Arch with Inscribed Attic & Golden Wreath!
  if (wall.triumphalArch) {
    const archR = Math.min(wall.w * 0.24, 0.92);
    const archLegH = wall.h * 0.46;
    const archDepth = wall.d + 0.12;
    const archShape = new THREE.Shape();
    archShape.moveTo(-archR, 0);
    archShape.lineTo(archR, 0);
    archShape.lineTo(archR, archLegH);
    archShape.absarc(0, archLegH, archR, 0, Math.PI, false);
    archShape.closePath();

    const archGeo = new THREE.ExtrudeGeometry(archShape, {
      depth: archDepth,
      bevelEnabled: false,
      curveSegments: 16,
    });
    archGeo.translate(0, 0.04, -archDepth * 0.5);

    const atticGeo = new THREE.BoxGeometry(wall.w * 1.04, 0.92, wall.d * 1.04);
    atticGeo.translate(0, wall.h + 0.66, 0);
    const plaqueGeo = new THREE.BoxGeometry(wall.w * 0.68, 0.38, wall.d * 1.08);
    plaqueGeo.translate(0, wall.h + 0.66, 0);
    const wreathGeo = new THREE.TorusGeometry(0.32, 0.07, 8, 18);
    wreathGeo.translate(0, wall.h + 0.66, wall.d * 0.56);
    geosToDispose.push(archGeo, atticGeo, plaqueGeo, wreathGeo);

    group.add(
      new THREE.Mesh(archGeo, kit.archRecessMat),
      new THREE.Mesh(atticGeo, kit.wallMaterials.white),
      new THREE.Mesh(plaqueGeo, kit.byzantinePorphyryMat),
      new THREE.Mesh(wreathGeo, kit.arrowSpineMat),
    );
    const ate = addInkEdges(group, atticGeo, kit.inkLine, 20);
    geosToDispose.push(ate.geometry);
  }

  return group;
}

/** Build dramatic era-specific horizon & abyssal landmarks! */
function buildEraHorizon(
  theme: LevelDef['theme'],
  kit: CorbusierMaterialKit,
  root: THREE.Group,
  geosToDispose: THREE.BufferGeometry[],
): void {
  if (theme === 'corbusier') {
    // 1. Crisp Mediterranean Azure Reflecting Pool + Architectural Drafting Grid
    const waterGeo = new THREE.PlaneGeometry(170, 170);
    waterGeo.rotateX(-Math.PI / 2);
    geosToDispose.push(waterGeo);
    const waterMesh = new THREE.Mesh(waterGeo, kit.waterMat);
    waterMesh.position.y = -1.15;
    waterMesh.receiveShadow = true;
    root.add(waterMesh);

    const gridPoints: number[] = [];
    for (let g = -44; g <= 44; g += 4) {
      gridPoints.push(-44, -1.12, g, 44, -1.12, g);
      gridPoints.push(g, -1.12, -44, g, -1.12, 44);
    }
    const gridGeo = new THREE.BufferGeometry();
    gridGeo.setAttribute('position', new THREE.Float32BufferAttribute(gridPoints, 3));
    geosToDispose.push(gridGeo);
    root.add(new THREE.LineSegments(gridGeo, kit.inkLineFaint));

    // Floating white modernist Villa Savoye slabs on tall pilotis stilts + cerulean ribbon windows
    const slabs = [
      { x: -17.5, z: -4.0, w: 3.6, d: 8.8, h: 3.4, accent: 'white' as const },
      { x: 17.8, z: 3.2, w: 3.8, d: 9.2, h: 3.6, accent: 'white' as const },
      { x: -16.2, z: 10.5, w: 5.2, d: 2.2, h: 2.6, accent: 'cerulean' as const },
      { x: 16.4, z: -10.5, w: 4.8, d: 2.4, h: 2.8, accent: 'ochre' as const },
      { x: -23.0, z: 2.5, w: 2.8, d: 11.0, h: 4.2, accent: 'white' as const },
      { x: 23.0, z: -3.5, w: 2.8, d: 11.0, h: 4.0, accent: 'white' as const },
    ];
    for (const s of slabs) {
      const g = new THREE.Group();
      g.position.set(s.x, -1.15, s.z);

      const boxGeo = new THREE.BoxGeometry(s.w, s.h * 0.56, s.d);
      boxGeo.translate(0, s.h * 0.72, 0);
      geosToDispose.push(boxGeo);
      g.add(new THREE.Mesh(boxGeo, kit.wallMaterials[s.accent]));
      const e = addInkEdges(g, boxGeo, kit.inkLineFaint, 22);
      geosToDispose.push(e.geometry);

      // Tall slender pilotis stilts
      const legGeo = new THREE.CylinderGeometry(0.18, 0.18, s.h * 0.45, 10);
      geosToDispose.push(legGeo);
      for (const dx of [-s.w * 0.34, s.w * 0.34]) {
        for (const dz of [-s.d * 0.34, s.d * 0.34]) {
          const leg = new THREE.Mesh(legGeo, kit.wallMaterials.white);
          leg.position.set(dx, s.h * 0.22, dz);
          g.add(leg);
        }
      }
      root.add(g);
    }
  } else if (theme === 'renaissance') {
    // 2. Warm Tuscan Sunlit Golden-Ochre Piazza Plateau (NO blue water!)
    const piazzaGeo = new THREE.PlaneGeometry(170, 170);
    piazzaGeo.rotateX(-Math.PI / 2);
    geosToDispose.push(piazzaGeo);
    const piazzaMesh = new THREE.Mesh(piazzaGeo, kit.waterMat);
    piazzaMesh.position.y = -0.82;
    piazzaMesh.receiveShadow = true;
    root.add(piazzaMesh);

    const gridPoints: number[] = [];
    for (let g = -44; g <= 44; g += 5) {
      gridPoints.push(-44, -0.79, g, 44, -0.79, g);
      gridPoints.push(g, -0.79, -44, g, -0.79, 44);
    }
    const gridGeo = new THREE.BufferGeometry();
    gridGeo.setAttribute('position', new THREE.Float32BufferAttribute(gridPoints, 3));
    geosToDispose.push(gridGeo);
    root.add(new THREE.LineSegments(gridGeo, kit.inkLineFaint));

    // Distant Florentine Palazzi with ribbed terracotta domes & Tuscan cypress trees!
    const palazzi = [
      { x: -17.5, z: -4.5, w: 4.4, d: 7.5, h: 4.4, dome: true },
      { x: 17.5, z: 3.5, w: 4.8, d: 8.2, h: 4.8, dome: true },
      { x: -16.5, z: 10.0, w: 5.0, d: 3.2, h: 3.2, dome: false },
      { x: 16.5, z: -10.5, w: 4.8, d: 3.6, h: 3.8, dome: true },
    ];
    const cypressTrunkGeo = new THREE.CylinderGeometry(0.14, 0.18, 0.8, 6);
    const cypressCrownGeo = new THREE.ConeGeometry(0.62, 3.6, 8);
    geosToDispose.push(cypressTrunkGeo, cypressCrownGeo);

    for (const p of palazzi) {
      const g = new THREE.Group();
      g.position.set(p.x, -0.82, p.z);

      const baseGeo = new THREE.BoxGeometry(p.w, p.h, p.d);
      baseGeo.translate(0, p.h * 0.5, 0);
      geosToDispose.push(baseGeo);
      g.add(new THREE.Mesh(baseGeo, kit.wallMaterials.white));
      const e = addInkEdges(g, baseGeo, kit.inkLineFaint, 22);
      geosToDispose.push(e.geometry);

      const roofGeo = new THREE.BoxGeometry(p.w + 0.35, 0.32, p.d + 0.35);
      roofGeo.translate(0, p.h + 0.16, 0);
      geosToDispose.push(roofGeo);
      g.add(new THREE.Mesh(roofGeo, kit.domeTileMat));

      if (p.dome) {
        const dGeo = new THREE.SphereGeometry(1.65, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.5);
        dGeo.scale(1, 1.25, 1);
        dGeo.translate(0, p.h + 0.32, 0);
        geosToDispose.push(dGeo);
        g.add(new THREE.Mesh(dGeo, kit.domeTileMat));
        const de = addInkEdges(g, dGeo, kit.inkLineFaint, 16);
        geosToDispose.push(de.geometry);
      }

      // Tuscan cypress flanking each palazzo
      for (const dz of [-p.d * 0.65, p.d * 0.65]) {
        const cTrunk = new THREE.Mesh(cypressTrunkGeo, kit.wallMaterials.concrete);
        cTrunk.position.set(p.w * 0.65, 0.4, dz);
        const cCrown = new THREE.Mesh(cypressCrownGeo, kit.wallMaterials.sage);
        cCrown.position.set(p.w * 0.65, 2.4, dz);
        g.add(cTrunk, cCrown);
      }

      root.add(g);
    }
  } else if (theme === 'gothic') {
    // 3. ACT III GOTHIC HEIGHTS: NO FLOOR! Bottomless twilight abyss + soaring cathedral spires rising from the chasm!
    const spires = [
      { x: -15.5, z: -8.5, w: 3.2, h: 24, spireH: 7.5, hasRose: true },
      { x: 16.0, z: -6.0, w: 3.4, h: 25, spireH: 8.2, hasRose: true },
      { x: -15.0, z: 6.5, w: 2.8, h: 21, spireH: 6.4, hasRose: false },
      { x: 15.5, z: 7.5, w: 3.0, h: 22, spireH: 7.0, hasRose: false },
      { x: -21.5, z: -1.5, w: 3.8, h: 26, spireH: 9.0, hasRose: true },
      { x: 21.5, z: 0.5, w: 3.8, h: 26, spireH: 8.6, hasRose: true },
      { x: 0, z: -18.5, w: 4.4, h: 27, spireH: 9.8, hasRose: true },
      { x: -9.5, z: -16.0, w: 2.6, h: 22, spireH: 6.8, hasRose: false },
      { x: 9.5, z: -16.0, w: 2.6, h: 22, spireH: 6.8, hasRose: false },
    ];

    for (const t of spires) {
      const g = new THREE.Group();
      // Towers rise from deep chasm (-22) up to near/above deck horizon
      const topY = -22 + t.h;
      g.position.set(t.x, -22, t.z);

      const bodyGeo = new THREE.BoxGeometry(t.w, t.h, t.w);
      bodyGeo.translate(0, t.h * 0.5, 0);
      geosToDispose.push(bodyGeo);
      g.add(new THREE.Mesh(bodyGeo, kit.abyssTowerMat));
      const be = addInkEdges(g, bodyGeo, kit.inkLineFaint, 22);
      geosToDispose.push(be.geometry);

      // Tall needle Gothic spire
      const coneGeo = new THREE.ConeGeometry(t.w * 0.58, t.spireH, 4);
      coneGeo.rotateY(Math.PI / 4);
      coneGeo.translate(0, t.h + t.spireH * 0.5, 0);
      geosToDispose.push(coneGeo);
      g.add(new THREE.Mesh(coneGeo, kit.wallMaterials.concrete));
      const ce = addInkEdges(g, coneGeo, kit.inkLineFaint, 16);
      geosToDispose.push(ce.geometry);

      // Glowing pointed stained-glass cathedral lancets on BOTH camera-facing sides
      for (const ox of [-t.w * 0.23, t.w * 0.23]) {
        const winFront = buildStainedGlassLancetPanel(0.36, 1.85, 0.95, kit, geosToDispose);
        winFront.position.set(ox, t.h - 3.6, t.w * 0.5 + 0.02);
        g.add(winFront);

        const winSide = buildStainedGlassLancetPanel(0.36, 1.85, 0.95, kit, geosToDispose);
        winSide.rotation.y = Math.PI / 2;
        winSide.position.set(t.w * 0.5 + 0.02, t.h - 3.6, ox);
        g.add(winSide);
      }

      if (t.hasRose && topY > -2) {
        const roseFront = buildRoseWindowGroup(t.w * 0.34, kit, geosToDispose);
        roseFront.position.set(0, t.h - 5.8, t.w * 0.5 + 0.08);
        g.add(roseFront);

        const roseSide = buildRoseWindowGroup(t.w * 0.34, kit, geosToDispose);
        roseSide.rotation.y = Math.PI / 2;
        roseSide.position.set(t.w * 0.5 + 0.08, t.h - 5.8, 0);
        g.add(roseSide);
      }

      root.add(g);
    }

    // Deep abyssal vaulted cathedral ribs criss-crossing far below (-12m) to heighten vertigo!
    const deepPierGeo = new THREE.BoxGeometry(1.1, 20, 1.1);
    geosToDispose.push(deepPierGeo);
    const deepCoords: Array<[number, number]> = [
      [-6.5, -5.5],
      [6.5, -5.5],
      [-6.5, 5.5],
      [6.5, 5.5],
      [0, 0],
    ];
    for (const [px, pz] of deepCoords) {
      const p = new THREE.Mesh(deepPierGeo, kit.abyssTowerMat);
      p.position.set(px, -16.5, pz);
      root.add(p);
      const pe = addInkEdges(p, deepPierGeo, kit.inkLineFaint, 22);
      geosToDispose.push(pe.geometry);
    }
  }

  if (isAct4Theme(theme)) {
    // 4. ACT IV — 4 DISTINCT ARCHITECTURAL HORIZONS!
    const seaGeo = new THREE.PlaneGeometry(180, 180);
    seaGeo.rotateX(-Math.PI / 2);
    geosToDispose.push(seaGeo);
    const seaMesh = new THREE.Mesh(seaGeo, kit.waterMat);
    seaMesh.position.y = -1.15;
    seaMesh.receiveShadow = true;
    root.add(seaMesh);

    const gridPoints: number[] = [];
    for (let g = -44; g <= 44; g += 4) {
      gridPoints.push(-44, -1.12, g, 44, -1.12, g);
      gridPoints.push(g, -1.12, -44, g, -1.12, 44);
    }
    const gridGeo = new THREE.BufferGeometry();
    gridGeo.setAttribute('position', new THREE.Float32BufferAttribute(gridPoints, 3));
    geosToDispose.push(gridGeo);
    root.add(new THREE.LineSegments(gridGeo, kit.inkLineFaint));

    if (theme === 'early_christian') {
      // 4A. Early Christian: Pitched-gable basilica halls & octagonal Ravenna baptisteries over olive-slate basin
      const halls = [
        { x: -17.5, z: -4.5, w: 4.8, d: 8.6, h: 4.4, baptistery: false },
        { x: 17.8, z: 3.0, w: 5.0, d: 9.0, h: 4.6, baptistery: false },
        { x: -16.5, z: 9.8, w: 3.6, d: 3.6, h: 5.2, baptistery: true },
        { x: 16.5, z: -10.2, w: 3.8, d: 3.8, h: 5.4, baptistery: true },
        { x: 0, z: -20.0, w: 6.2, d: 5.4, h: 5.0, baptistery: false },
      ];
      for (const b of halls) {
        const g = new THREE.Group();
        g.position.set(b.x, -1.15, b.z);
        if (b.baptistery) {
          const octGeo = new THREE.CylinderGeometry(b.w * 0.56, b.w * 0.6, b.h, 8);
          octGeo.translate(0, b.h * 0.5, 0);
          const capGeo = new THREE.ConeGeometry(b.w * 0.66, 2.0, 8);
          capGeo.translate(0, b.h + 1.0, 0);
          geosToDispose.push(octGeo, capGeo);
          g.add(new THREE.Mesh(octGeo, kit.byzantineWallMat), new THREE.Mesh(capGeo, kit.domeTileMat));
          const e = addInkEdges(g, octGeo, kit.inkLineFaint, 22);
          geosToDispose.push(e.geometry);
        } else {
          const boxGeo = new THREE.BoxGeometry(b.w, b.h, b.d);
          boxGeo.translate(0, b.h * 0.5, 0);
          const roofShape = new THREE.Shape();
          roofShape.moveTo(-b.w * 0.55, 0);
          roofShape.lineTo(b.w * 0.55, 0);
          roofShape.lineTo(0, 1.9);
          roofShape.closePath();
          const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: b.d + 0.4, bevelEnabled: false });
          roofGeo.translate(0, b.h, -(b.d + 0.4) * 0.5);
          geosToDispose.push(boxGeo, roofGeo);
          g.add(new THREE.Mesh(boxGeo, kit.byzantineWallMat), new THREE.Mesh(roofGeo, kit.domeTileMat));
          const e = addInkEdges(g, boxGeo, kit.inkLineFaint, 22);
          geosToDispose.push(e.geometry);
        }
        root.add(g);
      }
    } else if (theme === 'roman') {
      // 4B. Classical Roman: Sunlit Mediterranean azure sea + towering multi-arch Roman Aqueducts & Pantheon rotundas!
      const pierGeo = new THREE.BoxGeometry(1.15, 6.2, 1.45);
      const lintelGeo = new THREE.BoxGeometry(1.6, 1.35, 19.5);
      geosToDispose.push(pierGeo, lintelGeo);
      for (const ax of [-17.5, 17.5]) {
        const aq = new THREE.Group();
        aq.position.set(ax, -1.15, -1.5);
        for (let k = -3; k <= 3; k++) {
          const pier = new THREE.Mesh(pierGeo, kit.byzantineWallMat);
          pier.position.set(0, 3.1, k * 2.9);
          aq.add(pier);
          const pe = addInkEdges(pier, pierGeo, kit.inkLineFaint, 22);
          geosToDispose.push(pe.geometry);
        }
        const topDeck = new THREE.Mesh(lintelGeo, kit.wallMaterials.white);
        topDeck.position.set(0, 6.85, 0);
        aq.add(topDeck);
        const te = addInkEdges(topDeck, lintelGeo, kit.inkLineFaint, 22);
        geosToDispose.push(te.geometry);
        root.add(aq);
      }

      // Distant Pantheon Rotunda Temple on the North horizon
      const rotG = new THREE.Group();
      rotG.position.set(0, -1.15, -20.5);
      const rotCyl = new THREE.CylinderGeometry(3.8, 4.0, 4.8, 18);
      rotCyl.translate(0, 2.4, 0);
      const rotDome = new THREE.SphereGeometry(3.75, 18, 10, 0, Math.PI * 2, 0.2, Math.PI * 0.5 - 0.2);
      rotDome.scale(1, 0.72, 1);
      rotDome.translate(0, 4.8, 0);
      geosToDispose.push(rotCyl, rotDome);
      rotG.add(new THREE.Mesh(rotCyl, kit.byzantineWallMat), new THREE.Mesh(rotDome, kit.byzantineGoldDomeMat));
      const re = addInkEdges(rotG, rotCyl, kit.inkLineFaint, 24);
      geosToDispose.push(re.geometry);
      root.add(rotG);
    } else if (theme === 'romanesque') {
      // 4C. Romanesque: Weathered stone fortress keeps & steep charcoal-slate pyramidal abbey towers over misty moat!
      const keeps = [
        { x: -17.5, z: -5.0, w: 4.8, d: 6.4, h: 6.2, spire: 3.4 },
        { x: 18.0, z: 2.8, w: 5.0, d: 6.8, h: 6.6, spire: 3.6 },
        { x: -16.2, z: 9.5, w: 3.2, d: 3.2, h: 8.4, spire: 4.0 },
        { x: 16.6, z: -10.2, w: 3.2, d: 3.2, h: 8.8, spire: 4.2 },
        { x: 0, z: -20.5, w: 6.4, d: 4.6, h: 6.8, spire: 3.8 },
      ];
      for (const k of keeps) {
        const g = new THREE.Group();
        g.position.set(k.x, -1.15, k.z);
        const boxGeo = new THREE.BoxGeometry(k.w, k.h, k.d);
        boxGeo.translate(0, k.h * 0.5, 0);
        const roofGeo = new THREE.ConeGeometry(Math.max(k.w, k.d) * 0.74, k.spire, 4);
        roofGeo.rotateY(Math.PI / 4);
        roofGeo.translate(0, k.h + k.spire * 0.5, 0);
        geosToDispose.push(boxGeo, roofGeo);
        g.add(new THREE.Mesh(boxGeo, kit.byzantineWallMat), new THREE.Mesh(roofGeo, kit.abyssTowerMat));
        const e1 = addInkEdges(g, boxGeo, kit.inkLineFaint, 22);
        const e2 = addInkEdges(g, roofGeo, kit.inkLineFaint, 18);
        geosToDispose.push(e1.geometry, e2.geometry);
        root.add(g);
      }
    } else {
      // 4D. Byzantine: Deep Aegean-teal sea + distant Constantinople gilded-dome basilicas & striped Campaniles!
      const basilicas = [
        { x: -17.5, z: -5.5, w: 5.2, d: 7.4, h: 4.8, isTower: false },
        { x: 18.0, z: 2.5, w: 5.6, d: 8.0, h: 5.2, isTower: false },
        { x: -16.5, z: 9.5, w: 2.6, d: 2.6, h: 8.8, isTower: true },
        { x: 17.0, z: -10.5, w: 2.6, d: 2.6, h: 9.4, isTower: true },
        { x: 0, z: -20.5, w: 6.4, d: 5.4, h: 5.8, isTower: false },
      ];
      for (const b of basilicas) {
        const g = new THREE.Group();
        g.position.set(b.x, -1.15, b.z);

        const boxGeo = new THREE.BoxGeometry(b.w, b.h, b.d);
        boxGeo.translate(0, b.h * 0.5, 0);
        geosToDispose.push(boxGeo);
        g.add(new THREE.Mesh(boxGeo, kit.byzantineWallMat));
        const e = addInkEdges(g, boxGeo, kit.inkLineFaint, 22);
        geosToDispose.push(e.geometry);

        if (b.isTower) {
          const capGeo = new THREE.ConeGeometry(b.w * 0.82, 2.2, 4);
          capGeo.rotateY(Math.PI / 4);
          capGeo.translate(0, b.h + 1.1, 0);
          geosToDispose.push(capGeo);
          g.add(new THREE.Mesh(capGeo, kit.domeTileMat));
        } else {
          const domeGeo = new THREE.SphereGeometry(
            Math.min(b.w, b.d) * 0.48,
            14,
            8,
            0,
            Math.PI * 2,
            0,
            Math.PI * 0.5,
          );
          domeGeo.scale(1, 0.85, 1);
          domeGeo.translate(0, b.h, 0);
          geosToDispose.push(domeGeo);
          g.add(new THREE.Mesh(domeGeo, kit.byzantineGoldDomeMat));
        }
        root.add(g);
      }
    }
  }

  if (isAct5Theme(theme)) {
    // 5. ACT V — 3 MONUMENTAL ANCIENT WONDER HORIZONS (Extended 240x240 for grand northward climbs!)
    const floorY = theme === 'egyptian' ? -0.95 : -1.15;
    const baseGeo = new THREE.PlaneGeometry(240, 240);
    baseGeo.rotateX(-Math.PI / 2);
    geosToDispose.push(baseGeo);
    const baseMesh = new THREE.Mesh(baseGeo, kit.waterMat);
    baseMesh.position.set(0, floorY, -10);
    baseMesh.receiveShadow = true;
    root.add(baseMesh);

    const gridPoints: number[] = [];
    for (let g = -60; g <= 60; g += 5) {
      gridPoints.push(-60, floorY + 0.03, g - 10, 60, floorY + 0.03, g - 10);
      gridPoints.push(g, floorY + 0.03, -70, g, floorY + 0.03, 50);
    }
    const gridGeo = new THREE.BufferGeometry();
    gridGeo.setAttribute('position', new THREE.Float32BufferAttribute(gridPoints, 3));
    geosToDispose.push(gridGeo);
    root.add(new THREE.LineSegments(gridGeo, kit.inkLineFaint));

    if (theme === 'greek') {
      // 5A. Ancient Greek Aegean Sea + Distant White Marble Acropolis Parthenon Temples framing the entire ascent!
      const temples = [
        { x: -20.5, z: 8.0, w: 5.4, d: 8.6, h: 4.8 },
        { x: 20.5, z: 6.0, w: 5.4, d: 8.6, h: 4.8 },
        { x: -21.5, z: -8.0, w: 5.8, d: 9.2, h: 5.8 },
        { x: 21.5, z: -10.0, w: 5.8, d: 9.2, h: 5.8 },
        { x: -20.0, z: -26.0, w: 6.2, d: 8.4, h: 7.4 },
        { x: 20.0, z: -26.0, w: 6.2, d: 8.4, h: 7.4 },
        { x: 0, z: -40.0, w: 9.6, d: 6.4, h: 8.6 },
      ];
      for (const t of temples) {
        const g = new THREE.Group();
        g.position.set(t.x, floorY, t.z);

        const bodyGeo = new THREE.BoxGeometry(t.w, t.h, t.d);
        bodyGeo.translate(0, t.h * 0.5, 0);
        const pedShape = new THREE.Shape();
        pedShape.moveTo(-t.w * 0.56, 0);
        pedShape.lineTo(t.w * 0.56, 0);
        pedShape.lineTo(0, 2.2);
        pedShape.closePath();
        const pedGeo = new THREE.ExtrudeGeometry(pedShape, { depth: t.d + 0.5, bevelEnabled: false });
        pedGeo.translate(0, t.h, -(t.d + 0.5) * 0.5);
        geosToDispose.push(bodyGeo, pedGeo);

        g.add(new THREE.Mesh(bodyGeo, kit.wallMaterials.white), new THREE.Mesh(pedGeo, kit.domeTileMat));
        const e1 = addInkEdges(g, bodyGeo, kit.inkLineFaint, 22);
        const e2 = addInkEdges(g, pedGeo, kit.inkLineFaint, 20);
        geosToDispose.push(e1.geometry, e2.geometry);
        root.add(g);
      }
    } else if (theme === 'egyptian') {
      // 5B. Ancient Egyptian Sahara Desert Plateau + Turquoise Nile Ribbons + Colossal Giza Pyramids & Obelisks!
      const nileGeo = new THREE.PlaneGeometry(3.2, 130);
      nileGeo.rotateX(-Math.PI / 2);
      geosToDispose.push(nileGeo);
      for (const nx of [-17.2, 17.2]) {
        const nile = new THREE.Mesh(nileGeo, kit.sanctuaryAccentMat);
        nile.position.set(nx, floorY + 0.02, -10);
        root.add(nile);
      }

      const pyramids = [
        { x: -23.5, z: 6.0, r: 5.8, h: 7.4 },
        { x: 23.5, z: 4.0, r: 5.6, h: 7.2 },
        { x: -24.5, z: -12.0, r: 6.8, h: 8.8 },
        { x: 24.5, z: -14.0, r: 6.8, h: 8.8 },
        { x: -22.5, z: -30.0, r: 7.6, h: 10.2 },
        { x: 22.5, z: -30.0, r: 7.6, h: 10.2 },
        { x: 0, z: -42.0, r: 9.8, h: 13.4 },
      ];
      for (const p of pyramids) {
        const g = new THREE.Group();
        g.position.set(p.x, floorY, p.z);

        const coneGeo = new THREE.ConeGeometry(p.r, p.h, 4);
        coneGeo.rotateY(Math.PI / 4);
        coneGeo.translate(0, p.h * 0.5, 0);
        const tipGeo = new THREE.ConeGeometry(p.r * 0.24, p.h * 0.24, 4);
        tipGeo.rotateY(Math.PI / 4);
        tipGeo.translate(0, p.h - p.h * 0.11, 0);
        geosToDispose.push(coneGeo, tipGeo);

        g.add(new THREE.Mesh(coneGeo, kit.wallMaterials.white), new THREE.Mesh(tipGeo, kit.byzantineGoldDomeMat));
        const e = addInkEdges(g, coneGeo, kit.inkLineFaint, 16);
        geosToDispose.push(e.geometry);
        root.add(g);
      }
    } else {
      // 5C. Ancient Imperial Roman Sunset Forum + Twin Aqueducts + Distant Colosseum & Pantheon!
      const pierGeo = new THREE.BoxGeometry(1.3, 8.2, 1.6);
      const deckGeo = new THREE.BoxGeometry(1.8, 1.5, 48.0);
      geosToDispose.push(pierGeo, deckGeo);
      for (const ax of [-20.5, 20.5]) {
        const aq = new THREE.Group();
        aq.position.set(ax, floorY, -9.0);
        for (let k = -7; k <= 7; k++) {
          const pier = new THREE.Mesh(pierGeo, kit.byzantineWallMat);
          pier.position.set(0, 4.1, k * 3.2);
          aq.add(pier);
          const pe = addInkEdges(pier, pierGeo, kit.inkLineFaint, 22);
          geosToDispose.push(pe.geometry);
        }
        const topDeck = new THREE.Mesh(deckGeo, kit.wallMaterials.white);
        topDeck.position.set(0, 8.85, 0);
        aq.add(topDeck);
        const te = addInkEdges(topDeck, deckGeo, kit.inkLineFaint, 22);
        geosToDispose.push(te.geometry);
        root.add(aq);
      }

      // Towering Distant Pantheon Rotunda + Flanking Colosseum Drums on the Northern Horizon
      const northG = new THREE.Group();
      northG.position.set(0, floorY, -42.5);
      const cylGeo = new THREE.CylinderGeometry(5.6, 5.8, 7.6, 20);
      cylGeo.translate(0, 3.8, 0);
      const domeGeo = new THREE.SphereGeometry(5.5, 20, 10, 0, Math.PI * 2, 0.18, Math.PI * 0.5 - 0.18);
      domeGeo.scale(1, 0.74, 1);
      domeGeo.translate(0, 7.6, 0);
      geosToDispose.push(cylGeo, domeGeo);
      northG.add(new THREE.Mesh(cylGeo, kit.byzantineWallMat), new THREE.Mesh(domeGeo, kit.byzantineGoldDomeMat));
      const ne = addInkEdges(northG, cylGeo, kit.inkLineFaint, 24);
      geosToDispose.push(ne.geometry);
      root.add(northG);
    }
  }
}

/** Build complete 3D-to-2D level (Act I Corbusier, Act II Renaissance, Act III Gothic, or Act IV Romanesque/Byzantine) */
export function buildLevelScene(
  level: LevelDef,
  kit: CorbusierMaterialKit,
): BuiltLevelScene {
  const root = new THREE.Group();
  const geosToDispose: THREE.BufferGeometry[] = [];
  const bridges: BridgeVisual[] = [];
  const gates: GateVisual[] = [];
  const plates: PlateVisual[] = [];
  const switches: SwitchVisual[] = [];
  const portals: PortalVisual[] = [];
  const collectibles = new Map<string, CollectibleVisual>();
  const introItems: IntroRiseItem[] = [];

  const registerIntro = (
    group: THREE.Object3D,
    targetY: number,
    worldX: number,
    worldZ: number,
    drop = 5.4,
  ): void => {
    const dist = Math.hypot(worldX - level.spawn.x, worldZ - level.spawn.z);
    const delay = Math.min(0.45, dist * (isAct5Theme(level.theme) ? 0.014 : 0.022));
    const startY = targetY - drop;
    group.position.y = startY;
    introItems.push({
      group,
      targetY,
      startY,
      delay,
      duration: 0.72,
    });
  };

  // 1. Era-Specific Ground / Reflecting Pool / Abyssal Gothic Horizon / Aegean Basin
  buildEraHorizon(level.theme, kit, root, geosToDispose);

  // 2. Walkable Rectangular Architectural Decks & Raising Sky-Bridges
  // Strict disjoint elevation & thickness ladder eliminates ALL coplanar Z-fighting:
  // Static plaster:   top  0.000, thick 0.62
  // Static terrace:   top -0.025, thick 0.58
  // Static concrete:  top -0.050, thick 0.54
  // Static bridge:    top -0.075, thick 0.48
  // Static ArcDeck:   top -0.100, thick 0.44
  // Dynamic Bridge:   top -0.130, thick 0.38
  // Dynamic ArcDeck:  top -0.160, thick 0.32
  for (const deck of level.decks) {
    const style = deck.style ?? 'plaster';
    const isDynamicBridge = Boolean(deck.mechanismId || deck.polarityGroup);
    const defaultThick = isDynamicBridge
      ? 0.38
      : style === 'bridge'
        ? 0.48
        : style === 'concrete'
          ? 0.54
          : style === 'terrace'
            ? 0.58
            : 0.62;
    const thickness = deck.thickness ?? defaultThick;
    const baseElev = deck.y ?? 0;
    const zOffset = isDynamicBridge
      ? -0.13
      : style === 'bridge'
        ? -0.075
        : style === 'concrete'
          ? -0.05
          : style === 'terrace'
            ? -0.025
            : 0;
    const topY = baseElev + zOffset;
    const deckGroup = new THREE.Group();
    deckGroup.position.set(deck.x, topY, deck.z);

    const boxGeo = new THREE.BoxGeometry(deck.w, thickness, deck.d);
    boxGeo.translate(0, -thickness * 0.5, 0);
    geosToDispose.push(boxGeo);

    const mat = deck.polarityGroup
      ? deck.polarityGroup === 'A'
        ? kit.wallMaterials.ochre
        : kit.wallMaterials.cerulean
      : kit.deckMaterials[style];
    const deckMesh = new THREE.Mesh(boxGeo, mat);
    deckMesh.receiveShadow = true;
    deckMesh.castShadow = true;
    deckGroup.add(deckMesh);

    const edges = addInkEdges(deckGroup, boxGeo, kit.inkLine, 20);
    geosToDispose.push(edges.geometry);

    // Gilded edge border on Act III narrow beams & Act IV/V elevated decks for crisp edge readability
    if (level.theme === 'gothic' || (isElevatedEra(level.theme) && baseElev > 0.4)) {
      const curbGeo = new THREE.PlaneGeometry(
        Math.max(0.2, deck.w - 0.08),
        Math.max(0.2, deck.d - 0.08),
      );
      curbGeo.rotateX(-Math.PI / 2);
      const curbEdges = new THREE.EdgesGeometry(curbGeo);
      curbGeo.dispose();
      geosToDispose.push(curbEdges);
      const curbLine = new THREE.LineSegments(curbEdges, kit.curbTrimLine);
      curbLine.position.y = 0.026;
      deckGroup.add(curbLine);
    }

    if (!isDynamicBridge) {
      if (level.theme === 'corbusier') {
        const pilotiGeo = new THREE.CylinderGeometry(0.2, 0.2, 1.15, 10);
        geosToDispose.push(pilotiGeo);
        const ox = Math.max(0.4, deck.w * 0.5 - 0.65);
        const oz = Math.max(0.4, deck.d * 0.5 - 0.65);
        const xs = deck.w > 2.4 ? [-ox, ox] : [0];
        const zs = deck.d > 2.4 ? [-oz, oz] : [0];
        for (const px of xs) {
          for (const pz of zs) {
            const p = new THREE.Mesh(pilotiGeo, kit.wallMaterials.white);
            p.position.set(px, -thickness - 0.55, pz);
            deckGroup.add(p);
          }
        }
      } else if (level.theme === 'renaissance') {
        const subGeo = new THREE.BoxGeometry(
          Math.max(0.4, deck.w - 0.3),
          0.95,
          Math.max(0.4, deck.d - 0.3),
        );
        subGeo.translate(0, -thickness - 0.47, 0);
        geosToDispose.push(subGeo);
        deckGroup.add(new THREE.Mesh(subGeo, kit.wallMaterials.concrete));
      } else if (isElevatedEra(level.theme)) {
        // Vaulted classical/Romanesque viaduct piers placed at the outer ends so central overpasses stay open underneath!
        const pierH = Math.max(1.25, topY + 1.15 - thickness + 0.12);
        const pierGeo = new THREE.BoxGeometry(0.58, pierH, 0.58);
        pierGeo.translate(0, -thickness - pierH * 0.5, 0);
        geosToDispose.push(pierGeo);

        const ox = Math.max(0.35, deck.w * 0.5 - 0.55);
        const oz = Math.max(0.35, deck.d * 0.5 - 0.55);
        const xs = deck.w >= 3.2 ? [-ox, ox] : [0];
        const zs = deck.d >= 3.2 ? [-oz, oz] : [0];
        for (const px of xs) {
          for (const pz of zs) {
            const pier = new THREE.Mesh(pierGeo, kit.byzantineWallMat);
            pier.position.set(px, 0, pz);
            deckGroup.add(pier);
            const pe = addInkEdges(pier, pierGeo, kit.inkLineFaint, 22);
            geosToDispose.push(pe.geometry);
          }
        }
      } else {
        // Gothic soaring cathedral stone piers plunging deep down into the abyss!
        const pierW = Math.min(0.85, Math.max(0.42, Math.min(deck.w, deck.d) * 0.55));
        const abyssPierGeo = new THREE.BoxGeometry(pierW, 14.0, pierW);
        abyssPierGeo.translate(0, -thickness - 7.0, 0);
        geosToDispose.push(abyssPierGeo);
        const pier = new THREE.Mesh(abyssPierGeo, kit.abyssTowerMat);
        deckGroup.add(pier);
        const pe = addInkEdges(deckGroup, abyssPierGeo, kit.inkLineFaint, 22);
        geosToDispose.push(pe.geometry);
      }

      registerIntro(deckGroup, topY, deck.x, deck.z, 5.4);
    } else {
      const inlayGeo = new THREE.PlaneGeometry(
        Math.max(0.3, deck.w - 0.45),
        Math.max(0.3, deck.d - 0.75),
      );
      inlayGeo.rotateX(-Math.PI / 2);
      const inlayEdges = new THREE.EdgesGeometry(inlayGeo);
      inlayGeo.dispose();
      const inlayLine = new THREE.LineSegments(inlayEdges, kit.inkLine);
      inlayLine.position.y = 0.026;
      geosToDispose.push(inlayEdges);
      deckGroup.add(inlayLine);

      const submergedY =
        level.theme === 'gothic'
          ? baseElev - 6.5
          : level.theme === 'corbusier' || isElevatedEra(level.theme)
            ? -1.95
            : -1.65;
      const startsRaised = deck.polarityGroup === 'A';
      deckGroup.position.y = startsRaised ? topY : submergedY;
      deckGroup.visible = level.theme === 'gothic' || startsRaised;

      const guideGeo = new THREE.PlaneGeometry(
        Math.max(0.3, deck.w - 0.14),
        Math.max(0.3, deck.d - 0.48),
      );
      guideGeo.rotateX(-Math.PI / 2);
      const guideEdges = new THREE.EdgesGeometry(guideGeo);
      guideGeo.dispose();
      geosToDispose.push(guideEdges);
      const guideLine = new THREE.LineSegments(
        guideEdges,
        level.theme === 'gothic' || isElevatedEra(level.theme)
          ? kit.curbTrimLine
          : kit.inkLine,
      );
      const guideY =
        level.theme === 'gothic'
          ? baseElev - 0.18
          : baseElev > 0.3
            ? baseElev - 0.16
            : level.theme === 'corbusier' || isElevatedEra(level.theme)
              ? -1.08
              : -0.74;
      guideLine.position.set(deck.x, guideY, deck.z);
      guideLine.visible = !startsRaised;
      root.add(guideLine);

      bridges.push({
        mechanismId: deck.mechanismId,
        polarityGroup: deck.polarityGroup,
        group: deckGroup,
        guideLine,
        raisedY: topY,
        submergedY,
      });
    }

    root.add(deckGroup);
  }

  // 2b. Curved Circular-Arc Skyway Roads (Act III Gothic, Act IV & Act V classical galleries!)
  for (const arc of level.arcs ?? []) {
    const style = arc.style ?? 'bridge';
    const isDynamic = Boolean(arc.mechanismId || arc.polarityGroup);
    const thickness = arc.thickness ?? (isDynamic ? 0.32 : 0.44);
    const baseElev = arc.y ?? 0;
    const topY = baseElev + (isDynamic ? -0.16 : -0.1);

    const arcGroup = new THREE.Group();
    arcGroup.position.set(arc.cx, topY, arc.cz);

    const arcGeo = buildArcSlabGeometry(arc, thickness);
    geosToDispose.push(arcGeo);

    const mat = arc.polarityGroup
      ? arc.polarityGroup === 'A'
        ? kit.wallMaterials.ochre
        : kit.wallMaterials.cerulean
      : kit.deckMaterials[style];
    const arcMesh = new THREE.Mesh(arcGeo, mat);
    arcMesh.receiveShadow = true;
    arcMesh.castShadow = true;
    arcGroup.add(arcMesh);

    const arcEdge = addInkEdges(arcGroup, arcGeo, kit.inkLine, 26);
    geosToDispose.push(arcEdge.geometry);

    const curbs = buildArcCurbLines(arc, 0.026, kit.curbTrimLine, geosToDispose);
    arcGroup.add(curbs);

    if (!isDynamic) {
      const pierH = isElevatedEra(level.theme) ? Math.max(1.4, topY + 1.15 - thickness + 0.1) : 13.5;
      const pierGeo = new THREE.BoxGeometry(0.48, pierH, 0.48);
      geosToDispose.push(pierGeo);
      const midA = (arc.startAngle + arc.endAngle) * 0.5;
      const sampleAngles =
        arc.endAngle - arc.startAngle > Math.PI * 1.4
          ? [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5]
          : [midA];
      for (const a of sampleAngles) {
        const pier = new THREE.Mesh(
          pierGeo,
          isElevatedEra(level.theme) ? kit.byzantineWallMat : kit.abyssTowerMat,
        );
        pier.position.set(
          Math.cos(a) * arc.radius,
          -thickness - pierH * 0.5,
          Math.sin(a) * arc.radius,
        );
        arcGroup.add(pier);
      }

      registerIntro(arcGroup, topY, arc.cx, arc.cz, 5.8);
    } else {
      const submergedY = isElevatedEra(level.theme) ? -2.1 : -6.5;
      const startsRaised = arc.polarityGroup === 'A';
      arcGroup.position.y = startsRaised ? topY : submergedY;
      arcGroup.visible = level.theme === 'gothic' || startsRaised;

      const guideGroup = buildArcCurbLines(arc, baseElev - 0.18, kit.curbTrimLine, geosToDispose);
      guideGroup.position.set(arc.cx, 0, arc.cz);
      guideGroup.visible = !startsRaised;
      root.add(guideGroup);

      bridges.push({
        mechanismId: arc.mechanismId,
        polarityGroup: arc.polarityGroup,
        group: arcGroup,
        guideLine: guideGroup,
        raisedY: topY,
        submergedY,
      });
    }

    root.add(arcGroup);
  }

  // 2c. Act IV Inclined 3D Slope Ramps (Elevation Changes, Overpasses & Dynamic Rising Ramps!)
  for (const slope of level.slopes ?? []) {
    const style = slope.style ?? 'concrete';
    const isDynamic = Boolean(slope.mechanismId || slope.polarityGroup);
    const thickness = slope.thickness ?? (isDynamic ? 0.36 : 0.44);
    // Clean -0.045m vertical inset prevents any coplanar Z-fighting at horizontal deck junctions
    const raisedY = slope.yLow - 0.045;

    const slopeGroup = new THREE.Group();
    slopeGroup.position.set(slope.x, raisedY, slope.z);

    const slopeGeo = buildSlopeSlabGeometry(slope, thickness);
    geosToDispose.push(slopeGeo);

    const mat = slope.polarityGroup
      ? slope.polarityGroup === 'A'
        ? kit.wallMaterials.ochre
        : kit.wallMaterials.cerulean
      : kit.deckMaterials[style];
    const slopeMesh = new THREE.Mesh(slopeGeo, mat);
    slopeMesh.receiveShadow = true;
    slopeMesh.castShadow = true;
    slopeGroup.add(slopeMesh);

    const slopeEdge = addInkEdges(slopeGroup, slopeGeo, kit.inkLine, 22);
    geosToDispose.push(slopeEdge.geometry);

    const decorLines = buildSlopeDecorLines(slope, kit.curbTrimLine, geosToDispose);
    slopeGroup.add(decorLines);

    if (!isDynamic) {
      // Sculptural Romanesque support pier under the HIGH end of static slopes
      const highH = Math.max(1.2, slope.yHigh + 1.15 - thickness + 0.05);
      const pierGeo = new THREE.BoxGeometry(0.56, highH, 0.56);
      geosToDispose.push(pierGeo);
      const pier = new THREE.Mesh(pierGeo, kit.byzantineWallMat);
      const rise = slope.yHigh - slope.yLow;
      const px =
        slope.ascendDir === '+x'
          ? slope.w * 0.38
          : slope.ascendDir === '-x'
            ? -slope.w * 0.38
            : 0;
      const pz =
        slope.ascendDir === '+z'
          ? slope.d * 0.38
          : slope.ascendDir === '-z'
            ? -slope.d * 0.38
            : 0;
      pier.position.set(px, rise - thickness - highH * 0.5, pz);
      slopeGroup.add(pier);

      registerIntro(slopeGroup, raisedY, slope.x, slope.z, 5.6);
    } else {
      const submergedY = -2.2 - (slope.yHigh - slope.yLow);
      const startsRaised = slope.polarityGroup === 'A';
      slopeGroup.position.y = startsRaised ? raisedY : submergedY;
      slopeGroup.visible = startsRaised;

      const guideLine = buildSlopeDecorLines(slope, kit.curbTrimLine, geosToDispose);
      guideLine.position.set(slope.x, raisedY - 0.02, slope.z);
      guideLine.visible = !startsRaised;
      root.add(guideLine);

      bridges.push({
        mechanismId: slope.mechanismId,
        polarityGroup: slope.polarityGroup,
        group: slopeGroup,
        guideLine,
        raisedY,
        submergedY,
      });
    }

    root.add(slopeGroup);
  }

  // 2d. Chapter XIV Signature Centerpiece: Monumental glowing stained-glass Rose Window in the abyss!
  if (level.id === 'gothic-rose-ring') {
    const abyssRose = buildRoseWindowGroup(3.1, kit, geosToDispose);
    abyssRose.rotation.x = -Math.PI / 2;
    abyssRose.position.set(0, -1.65, 0.8);
    registerIntro(abyssRose, -1.65, 0, 0.8, 6.2);
    root.add(abyssRose);
  }

  // 3. Architectural Walls, Arches, Domes, Gothic Spires, Byzantine Campaniles & Sliding Gates
  for (const wall of level.walls) {
    const wGroup = buildArchitecturalWall(wall, level.theme, kit, geosToDispose);
    if ((wall.mechanismId || wall.polarityGroup) && wall.slideOffset) {
      gates.push({
        mechanismId: wall.mechanismId,
        polarityGroup: wall.polarityGroup,
        group: wGroup,
        basePos: wGroup.position.clone(),
        slideOffset: new THREE.Vector3(
          wall.slideOffset.x,
          wall.slideOffset.y,
          wall.slideOffset.z,
        ),
      });
    } else {
      registerIntro(wGroup, wall.baseY ?? 0, wall.x, wall.z, 6.4);
    }
    root.add(wGroup);
  }

  // 4. Composite Columns / Pilotis / Gothic Clustered Piers / Byzantine Porphyry Columns
  for (const p of level.pillars) {
    const pGroup = new THREE.Group();
    const baseY =
      p.y !== undefined
        ? p.y
        : p.solid
          ? 0
          : level.theme === 'gothic'
            ? -12.0
            : -0.8;
    const h = p.solid || p.y !== undefined ? p.height : level.theme === 'gothic' ? p.height + 11.4 : p.height;
    pGroup.position.set(p.x, baseY, p.z);

    const segs = level.theme === 'gothic' ? 6 : level.theme === 'renaissance' ? 10 : 14;
    const shaftGeo = new THREE.CylinderGeometry(p.radius * 0.9, p.radius, h, segs);
    shaftGeo.translate(0, h * 0.5, 0);
    geosToDispose.push(shaftGeo);
    const shaft = new THREE.Mesh(shaftGeo, kit.wallMaterials[p.accent ?? 'white']);
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    pGroup.add(shaft);

    const baseGeo = new THREE.BoxGeometry(p.radius * 2.7, 0.16, p.radius * 2.7);
    baseGeo.translate(0, 0.08, 0);
    geosToDispose.push(baseGeo);
    pGroup.add(new THREE.Mesh(baseGeo, kit.wallMaterials.concrete));
    const baseEdges = addInkEdges(pGroup, baseGeo, kit.inkLine, 20);
    geosToDispose.push(baseEdges.geometry);

    if (level.theme === 'gothic') {
      const finGeo = new THREE.ConeGeometry(p.radius * 1.35, 1.15, 4);
      finGeo.rotateY(Math.PI / 4);
      finGeo.translate(0, h + 0.58, 0);
      geosToDispose.push(finGeo);
      pGroup.add(new THREE.Mesh(finGeo, kit.wallMaterials.concrete));
      const fe = addInkEdges(pGroup, finGeo, kit.inkLine, 20);
      geosToDispose.push(fe.geometry);
    } else if (isAct4Theme(level.theme)) {
      // Act IV capitals: Byzantine flared golden basket vs Roman/Early Christian/Romanesque carved stone abacus
      const capGeo =
        level.theme === 'byzantine'
          ? new THREE.CylinderGeometry(p.radius * 1.65, p.radius * 1.0, 0.28, 4)
          : new THREE.CylinderGeometry(p.radius * 1.45, p.radius * 1.02, 0.24, 8);
      if (level.theme === 'byzantine') capGeo.rotateY(Math.PI / 4);
      capGeo.translate(0, h + 0.14, 0);
      geosToDispose.push(capGeo);
      const capMesh = new THREE.Mesh(
        capGeo,
        level.theme === 'byzantine' ? kit.arrowSpineMat : kit.wallMaterials.white,
      );
      capMesh.castShadow = true;
      pGroup.add(capMesh);
      const capEdges = addInkEdges(pGroup, capGeo, kit.inkLine, 20);
      geosToDispose.push(capEdges.geometry);
    } else if (isAct5Theme(level.theme)) {
      // Act V Ancient Wonder capitals: Greek Doric echinus+abacus, Egyptian flared papyrus lotus, Roman gilded Corinthian!
      if (level.theme === 'egyptian') {
        const collarGeo = new THREE.CylinderGeometry(p.radius * 1.06, p.radius * 1.06, 0.22, 12);
        collarGeo.translate(0, h - 0.16, 0);
        const lotusGeo = new THREE.CylinderGeometry(p.radius * 1.68, p.radius * 1.02, 0.42, 12);
        lotusGeo.translate(0, h + 0.21, 0);
        geosToDispose.push(collarGeo, lotusGeo);
        pGroup.add(
          new THREE.Mesh(collarGeo, kit.pratoBandMat),
          new THREE.Mesh(lotusGeo, kit.wallMaterials.white),
        );
        const le = addInkEdges(pGroup, lotusGeo, kit.inkLine, 22);
        geosToDispose.push(le.geometry);
      } else if (level.theme === 'greek') {
        const echGeo = new THREE.CylinderGeometry(p.radius * 1.38, p.radius * 0.96, 0.18, 12);
        echGeo.translate(0, h + 0.09, 0);
        const abGeo = new THREE.BoxGeometry(p.radius * 2.85, 0.18, p.radius * 2.85);
        abGeo.translate(0, h + 0.26, 0);
        geosToDispose.push(echGeo, abGeo);
        pGroup.add(
          new THREE.Mesh(echGeo, kit.wallMaterials.white),
          new THREE.Mesh(abGeo, kit.wallMaterials.white),
        );
        const ae = addInkEdges(pGroup, abGeo, kit.inkLine, 20);
        geosToDispose.push(ae.geometry);
      } else {
        // Imperial Roman Corinthian gilded bell capital + square travertine abacus
        const corGeo = new THREE.CylinderGeometry(p.radius * 1.52, p.radius * 0.98, 0.34, 10);
        corGeo.translate(0, h + 0.17, 0);
        const abGeo = new THREE.BoxGeometry(p.radius * 2.8, 0.16, p.radius * 2.8);
        abGeo.translate(0, h + 0.42, 0);
        geosToDispose.push(corGeo, abGeo);
        pGroup.add(
          new THREE.Mesh(corGeo, kit.arrowSpineMat),
          new THREE.Mesh(abGeo, kit.wallMaterials.white),
        );
        const ae = addInkEdges(pGroup, abGeo, kit.inkLine, 20);
        geosToDispose.push(ae.geometry);
      }
    } else {
      const capGeo = new THREE.BoxGeometry(p.radius * 2.7, 0.18, p.radius * 2.7);
      capGeo.translate(0, h + 0.09, 0);
      geosToDispose.push(capGeo);
      const capMesh = new THREE.Mesh(capGeo, kit.wallMaterials.concrete);
      capMesh.castShadow = true;
      pGroup.add(capMesh);
      const capEdges = addInkEdges(pGroup, capGeo, kit.inkLine, 20);
      geosToDispose.push(capEdges.geometry);
    }

    registerIntro(pGroup, baseY, p.x, p.z, 6.0);
    root.add(pGroup);
  }

  // 5. Resonance Plates (Circular Latching vs Square Hold Plates, elevation-aware!)
  for (const plate of level.plates) {
    const pGroup = new THREE.Group();
    const plateTopY = (plate.y ?? 0) + 0.028;
    pGroup.position.set(plate.x, plateTopY, plate.z);
    const isGold = plate.colorHex?.toUpperCase() === '#D99B26';
    const isHold = Boolean(plate.holdPlate);

    if (isHold) {
      const outerGeo = new THREE.BoxGeometry(plate.radius * 2.0, 0.05, plate.radius * 2.0);
      outerGeo.translate(0, 0.015, 0);
      geosToDispose.push(outerGeo);
      pGroup.add(new THREE.Mesh(outerGeo, kit.wallMaterials.concrete));
      const outerEdge = addInkEdges(pGroup, outerGeo, kit.inkLine, 20);
      geosToDispose.push(outerEdge.geometry);

      const coreGeo = new THREE.BoxGeometry(plate.radius * 1.48, 0.09, plate.radius * 1.48);
      coreGeo.translate(0, 0.04, 0);
      geosToDispose.push(coreGeo);
      const coreMesh = new THREE.Mesh(coreGeo, kit.holdPlateIdleMat);
      pGroup.add(coreMesh);
      const coreEdge = addInkEdges(coreMesh, coreGeo, kit.inkLine, 20);
      geosToDispose.push(coreEdge.geometry);

      const chargeGeo = new THREE.RingGeometry(plate.radius * 1.05, plate.radius * 1.24, 4);
      chargeGeo.rotateX(-Math.PI / 2);
      chargeGeo.rotateY(Math.PI / 4);
      geosToDispose.push(chargeGeo);
      const chargeRing = new THREE.Mesh(chargeGeo, kit.holdPlateActiveMat);
      chargeRing.position.y = 0.025;
      chargeRing.scale.setScalar(0.01);
      pGroup.add(chargeRing);

      plates.push({
        id: plate.id,
        mechanismId: plate.mechanismId,
        isGold,
        isHold: true,
        coreMesh,
        chargeRing,
        baseY: 0.04,
      });
    } else {
      const frameGeo = new THREE.RingGeometry(plate.radius * 0.78, plate.radius, 28);
      frameGeo.rotateX(-Math.PI / 2);
      geosToDispose.push(frameGeo);
      pGroup.add(new THREE.Mesh(frameGeo, kit.wallMaterials.concrete));
      const frameEdge = addInkEdges(pGroup, frameGeo, kit.inkLine, 20);
      geosToDispose.push(frameEdge.geometry);

      const coreGeo = new THREE.CylinderGeometry(
        plate.radius * 0.72,
        plate.radius * 0.76,
        0.08,
        24,
      );
      coreGeo.translate(0, 0.03, 0);
      geosToDispose.push(coreGeo);
      const coreMesh = new THREE.Mesh(
        coreGeo,
        isGold ? kit.plateGoldIdleMat : kit.plateIdleMat,
      );
      pGroup.add(coreMesh);
      const coreEdge = addInkEdges(coreMesh, coreGeo, kit.inkLine, 25);
      geosToDispose.push(coreEdge.geometry);

      const chargeGeo = new THREE.RingGeometry(
        plate.radius * 0.96,
        plate.radius * 1.14,
        28,
      );
      chargeGeo.rotateX(-Math.PI / 2);
      geosToDispose.push(chargeGeo);
      const chargeRing = new THREE.Mesh(
        chargeGeo,
        isGold ? kit.plateGoldActiveMat : kit.plateActiveMat,
      );
      chargeRing.position.y = 0.02;
      chargeRing.scale.setScalar(0.01);
      pGroup.add(chargeRing);

      plates.push({
        id: plate.id,
        mechanismId: plate.mechanismId,
        isGold,
        isHold: false,
        coreMesh,
        chargeRing,
        baseY: 0.03,
      });
    }

    registerIntro(pGroup, plateTopY, plate.x, plate.z, 5.4);
    root.add(pGroup);
  }

  // 6. Bronze Polarity Toggle Switches (A = Ochre / B = Cerulean, elevation-aware!)
  for (const sw of level.switches ?? []) {
    const swGroup = new THREE.Group();
    const swY = (sw.y ?? 0) + 0.03;
    swGroup.position.set(sw.x, swY, sw.z);

    const baseGeo = new THREE.CylinderGeometry(sw.radius * 0.95, sw.radius * 1.05, 0.1, 8);
    baseGeo.translate(0, 0.05, 0);
    geosToDispose.push(baseGeo);
    swGroup.add(new THREE.Mesh(baseGeo, kit.wallMaterials.white));
    const bEdge = addInkEdges(swGroup, baseGeo, kit.inkLine, 20);
    geosToDispose.push(bEdge.geometry);

    const dialGroup = new THREE.Group();
    dialGroup.position.y = 0.12;

    const halfGeo = new THREE.CylinderGeometry(
      sw.radius * 0.72,
      sw.radius * 0.72,
      0.07,
      12,
      1,
      false,
      0,
      Math.PI,
    );
    geosToDispose.push(halfGeo);
    const halfA = new THREE.Mesh(halfGeo, kit.wallMaterials.ochre);
    const halfB = new THREE.Mesh(halfGeo, kit.wallMaterials.cerulean);
    halfB.rotation.y = Math.PI;
    dialGroup.add(halfA, halfB);

    const barGeo = new THREE.BoxGeometry(0.16, 0.16, sw.radius * 1.35);
    geosToDispose.push(barGeo);
    const bar = new THREE.Mesh(barGeo, kit.arrowSpineMat);
    bar.position.y = 0.06;
    dialGroup.add(bar);
    const barEdge = addInkEdges(bar, barGeo, kit.inkLine, 20);
    geosToDispose.push(barEdge.geometry);

    swGroup.add(dialGroup);
    registerIntro(swGroup, swY, sw.x, sw.z, 5.4);
    root.add(swGroup);
    switches.push({ id: sw.id, dialGroup });
  }

  // 7. Paired Portal Archways (elevation-aware!)
  for (const portal of level.portals ?? []) {
    const ptGroup = new THREE.Group();
    const ptY = portal.y ?? 0;
    ptGroup.position.set(portal.x, ptY, portal.z);
    ptGroup.rotation.y = -portal.exitAngle + Math.PI / 2;

    const plinthGeo = new THREE.CylinderGeometry(
      portal.radius * 0.92,
      portal.radius * 1.02,
      0.08,
      20,
    );
    plinthGeo.translate(0, 0.04, 0);
    geosToDispose.push(plinthGeo);
    ptGroup.add(new THREE.Mesh(plinthGeo, kit.portalArchMat));
    const plEdge = addInkEdges(ptGroup, plinthGeo, kit.inkLine, 22);
    geosToDispose.push(plEdge.geometry);

    const pierGeo = new THREE.BoxGeometry(0.24, 1.55, 0.28);
    geosToDispose.push(pierGeo);
    for (const sx of [-0.74, 0.74]) {
      const pier = new THREE.Mesh(
        pierGeo,
        level.theme === 'byzantine'
          ? kit.byzantinePorphyryMat
          : level.theme === 'romanesque'
            ? kit.wallMaterials.concrete
            : kit.wallMaterials.white,
      );
      pier.position.set(sx, 0.78, 0);
      pier.castShadow = true;
      ptGroup.add(pier);
      const pEdge = addInkEdges(pier, pierGeo, kit.inkLine, 20);
      geosToDispose.push(pEdge.geometry);
    }

    if (level.theme === 'gothic') {
      const gableGeo = new THREE.ConeGeometry(0.95, 1.05, 4);
      gableGeo.rotateY(Math.PI / 4);
      gableGeo.scale(1.0, 1.0, 0.35);
      gableGeo.translate(0, 2.02, 0);
      geosToDispose.push(gableGeo);
      ptGroup.add(new THREE.Mesh(gableGeo, kit.wallMaterials.concrete));
      const ge = addInkEdges(ptGroup, gableGeo, kit.inkLine, 20);
      geosToDispose.push(ge.geometry);
    } else {
      const archGeo = new THREE.TorusGeometry(0.74, 0.14, 8, 16, Math.PI);
      geosToDispose.push(archGeo);
      const archMesh = new THREE.Mesh(
        archGeo,
        level.theme === 'byzantine'
          ? kit.byzantineGoldDomeMat
          : level.theme === 'romanesque'
            ? kit.abyssTowerMat
            : kit.wallMaterials.white,
      );
      archMesh.position.set(0, 1.5, 0);
      ptGroup.add(archMesh);
      const aEdge = addInkEdges(archMesh, archGeo, kit.inkLine, 24);
      geosToDispose.push(aEdge.geometry);
    }

    const discGeo = new THREE.CircleGeometry(0.62, 20);
    geosToDispose.push(discGeo);
    const mirrorDisc = new THREE.Mesh(discGeo, kit.portalMirrorMat);
    mirrorDisc.position.set(0, 1.12, 0);
    ptGroup.add(mirrorDisc);

    const ringGeo = new THREE.TorusGeometry(0.52, 0.045, 8, 20);
    geosToDispose.push(ringGeo);
    const mirrorRing = new THREE.Mesh(ringGeo, kit.arrowSpineMat);
    mirrorRing.position.set(0, 1.12, 0);
    ptGroup.add(mirrorRing);

    registerIntro(ptGroup, ptY, portal.x, portal.z, 5.8);
    root.add(ptGroup);
    portals.push({ id: portal.id, mirrorRing, mirrorDisc });
  }

  // 8. Composite Modulor Golden Prisms (elevation-aware!)
  for (const node of level.collectibles) {
    const cGroup = new THREE.Group();
    const nodeY = node.y ?? 0;
    cGroup.position.set(node.x, nodeY, node.z);

    const prismGeo = new THREE.OctahedronGeometry(0.36, 0);
    geosToDispose.push(prismGeo);
    const prismCore = new THREE.Mesh(prismGeo, kit.prismCoreMat);
    prismCore.position.y = 0.72;
    prismCore.castShadow = true;
    cGroup.add(prismCore);
    const prismEdge = addInkEdges(prismCore, prismGeo, kit.inkLine, 15);
    geosToDispose.push(prismEdge.geometry);

    const ringGeo = new THREE.TorusGeometry(0.52, 0.032, 6, 4);
    geosToDispose.push(ringGeo);
    const outerRing = new THREE.Mesh(ringGeo, kit.prismRingMat);
    outerRing.position.y = 0.72;
    cGroup.add(outerRing);

    const shGeo = new THREE.CircleGeometry(0.45, 18);
    shGeo.rotateX(-Math.PI / 2);
    geosToDispose.push(shGeo);
    const sh = new THREE.Mesh(shGeo, kit.shadowDiscMat);
    sh.position.y = 0.025;
    cGroup.add(sh);

    registerIntro(cGroup, nodeY, node.x, node.z, 5.4);
    root.add(cGroup);
    collectibles.set(node.id, {
      id: node.id,
      group: cGroup,
      prismCore,
      outerRing,
      baseY: 0.72,
    });
  }

  // 9. Era-Distinct Exit Sanctuary Monument (elevation-aware!)
  const goalGroup = new THREE.Group();
  const goalY = level.goal.y ?? 0;
  goalGroup.position.set(level.goal.x, goalY, level.goal.z);

  const plinthGeo = new THREE.CylinderGeometry(
    level.goal.radius * 1.15,
    level.goal.radius * 1.25,
    0.09,
    28,
  );
  plinthGeo.translate(0, 0.045, 0);
  geosToDispose.push(plinthGeo);
  goalGroup.add(new THREE.Mesh(plinthGeo, kit.sanctuaryAccentMat));
  const plinthEdge = addInkEdges(goalGroup, plinthGeo, kit.inkLine, 22);
  geosToDispose.push(plinthEdge.geometry);

  const pierGeo = new THREE.BoxGeometry(0.32, 2.5, 0.36);
  geosToDispose.push(pierGeo);
  for (const sx of [-1.22, 1.22]) {
    const pier = new THREE.Mesh(
      pierGeo,
      level.theme === 'byzantine'
        ? kit.byzantinePorphyryMat
        : level.theme === 'romanesque'
          ? kit.wallMaterials.concrete
          : kit.wallMaterials.white,
    );
    pier.position.set(sx, 1.25, -0.35);
    pier.castShadow = true;
    goalGroup.add(pier);
    const pEdge = addInkEdges(pier, pierGeo, kit.inkLine, 20);
    geosToDispose.push(pEdge.geometry);
  }

  if (level.theme === 'early_christian') {
    // Early Christian Basilica Portal: pale marble architrave + pitched rose-terracotta timber gable + golden cross!
    const lintelGeo = new THREE.BoxGeometry(3.0, 0.28, 0.52);
    geosToDispose.push(lintelGeo);
    const lintel = new THREE.Mesh(lintelGeo, kit.wallMaterials.white);
    lintel.position.set(0, 2.58, -0.35);
    goalGroup.add(lintel);
    const le = addInkEdges(lintel, lintelGeo, kit.inkLine, 20);
    geosToDispose.push(le.geometry);

    const pedShape = new THREE.Shape();
    pedShape.moveTo(-1.62, 0);
    pedShape.lineTo(1.62, 0);
    pedShape.lineTo(0, 1.05);
    pedShape.closePath();
    const pedGeo = new THREE.ExtrudeGeometry(pedShape, { depth: 0.48, bevelEnabled: false });
    pedGeo.translate(0, 2.72, -0.59);
    geosToDispose.push(pedGeo);
    goalGroup.add(new THREE.Mesh(pedGeo, kit.domeTileMat));
    const pe = addInkEdges(goalGroup, pedGeo, kit.inkLine, 20);
    geosToDispose.push(pe.geometry);

    const vCross = new THREE.BoxGeometry(0.1, 0.62, 0.1);
    vCross.translate(0, 4.05, -0.35);
    const hCross = new THREE.BoxGeometry(0.38, 0.1, 0.1);
    hCross.translate(0, 4.2, -0.35);
    geosToDispose.push(vCross, hCross);
    goalGroup.add(new THREE.Mesh(vCross, kit.arrowSpineMat), new THREE.Mesh(hCross, kit.arrowSpineMat));
  } else if (level.theme === 'roman') {
    // Classical Roman Triumphal Arch: semicircular stone vault + monumental rectangular inscribed attic block!
    const archGeo = new THREE.TorusGeometry(1.22, 0.22, 8, 20, Math.PI);
    geosToDispose.push(archGeo);
    const archMesh = new THREE.Mesh(archGeo, kit.wallMaterials.white);
    archMesh.position.set(0, 2.25, -0.35);
    goalGroup.add(archMesh);
    const ae = addInkEdges(archMesh, archGeo, kit.inkLine, 24);
    geosToDispose.push(ae.geometry);

    const atticGeo = new THREE.BoxGeometry(3.25, 0.88, 0.62);
    atticGeo.translate(0, 3.62, -0.35);
    const friezeGeo = new THREE.BoxGeometry(2.6, 0.24, 0.66);
    friezeGeo.translate(0, 3.62, -0.35);
    geosToDispose.push(atticGeo, friezeGeo);
    goalGroup.add(new THREE.Mesh(atticGeo, kit.wallMaterials.white), new THREE.Mesh(friezeGeo, kit.byzantinePorphyryMat));
    const ate = addInkEdges(goalGroup, atticGeo, kit.inkLine, 20);
    geosToDispose.push(ate.geometry);
  } else if (level.theme === 'romanesque') {
    // Romanesque Abbey Fortress Portal: heavy recessed stone round arch + steep charcoal-slate roof gable!
    const archGeo = new THREE.TorusGeometry(1.22, 0.24, 8, 18, Math.PI);
    geosToDispose.push(archGeo);
    const archMesh = new THREE.Mesh(archGeo, kit.wallMaterials.concrete);
    archMesh.position.set(0, 2.3, -0.35);
    goalGroup.add(archMesh);
    const ae = addInkEdges(archMesh, archGeo, kit.inkLine, 24);
    geosToDispose.push(ae.geometry);

    const gableShape = new THREE.Shape();
    gableShape.moveTo(-1.6, 0);
    gableShape.lineTo(1.6, 0);
    gableShape.lineTo(0, 1.45);
    gableShape.closePath();
    const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 0.56, bevelEnabled: false });
    gableGeo.translate(0, 3.15, -0.63);
    geosToDispose.push(gableGeo);
    goalGroup.add(new THREE.Mesh(gableGeo, kit.abyssTowerMat));
    const ge = addInkEdges(goalGroup, gableGeo, kit.inkLine, 20);
    geosToDispose.push(ge.geometry);
  } else if (level.theme === 'byzantine') {
    // Imperial Byzantine Baldachin: semicircular gold-trimmed triumphal arch + gilded miniature cupola!
    const archGeo = new THREE.TorusGeometry(1.22, 0.2, 8, 20, Math.PI);
    geosToDispose.push(archGeo);
    const archMesh = new THREE.Mesh(archGeo, kit.wallMaterials.white);
    archMesh.position.set(0, 2.35, -0.35);
    goalGroup.add(archMesh);
    const ae = addInkEdges(archMesh, archGeo, kit.inkLine, 24);
    geosToDispose.push(ae.geometry);

    const cupolaGeo = new THREE.SphereGeometry(0.88, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.5);
    cupolaGeo.scale(1, 0.85, 1);
    cupolaGeo.translate(0, 3.32, -0.35);
    geosToDispose.push(cupolaGeo);
    const cupola = new THREE.Mesh(cupolaGeo, kit.byzantineGoldDomeMat);
    cupola.castShadow = true;
    goalGroup.add(cupola);
    const ce = addInkEdges(goalGroup, cupolaGeo, kit.inkLine, 22);
    geosToDispose.push(ce.geometry);

    const orbGeo = new THREE.OctahedronGeometry(0.18, 0);
    orbGeo.translate(0, 4.24, -0.35);
    geosToDispose.push(orbGeo);
    goalGroup.add(new THREE.Mesh(orbGeo, kit.arrowSpineMat));
  } else if (level.theme === 'renaissance') {
    const entGeo = new THREE.BoxGeometry(3.1, 0.32, 0.56);
    geosToDispose.push(entGeo);
    const ent = new THREE.Mesh(entGeo, kit.wallMaterials.white);
    ent.position.set(0, 2.64, -0.35);
    goalGroup.add(ent);
    const ee = addInkEdges(ent, entGeo, kit.inkLine, 20);
    geosToDispose.push(ee.geometry);

    const pedShape = new THREE.Shape();
    pedShape.moveTo(-1.68, 0);
    pedShape.lineTo(1.68, 0);
    pedShape.lineTo(0, 0.92);
    pedShape.closePath();
    const pedGeo = new THREE.ExtrudeGeometry(pedShape, { depth: 0.54, bevelEnabled: false });
    pedGeo.translate(0, 2.8, -0.62);
    geosToDispose.push(pedGeo);
    goalGroup.add(new THREE.Mesh(pedGeo, kit.domeTileMat));
    const pe = addInkEdges(goalGroup, pedGeo, kit.inkLine, 20);
    geosToDispose.push(pe.geometry);
  } else if (level.theme === 'gothic') {
    const gableShape = new THREE.Shape();
    gableShape.moveTo(-1.55, 0);
    gableShape.lineTo(1.55, 0);
    gableShape.lineTo(0, 1.85);
    gableShape.closePath();
    const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 0.44, bevelEnabled: false });
    gableGeo.translate(0, 2.45, -0.57);
    geosToDispose.push(gableGeo);
    goalGroup.add(new THREE.Mesh(gableGeo, kit.wallMaterials.concrete));
    const ge = addInkEdges(goalGroup, gableGeo, kit.inkLine, 20);
    geosToDispose.push(ge.geometry);

    const spireGeo = new THREE.ConeGeometry(0.24, 1.8, 4);
    spireGeo.rotateY(Math.PI / 4);
    geosToDispose.push(spireGeo);
    for (const sx of [-1.25, 1.25]) {
      const sp = new THREE.Mesh(spireGeo, kit.wallMaterials.white);
      sp.position.set(sx, 3.4, -0.35);
      goalGroup.add(sp);
      const spe = addInkEdges(sp, spireGeo, kit.inkLine, 18);
      geosToDispose.push(spe.geometry);
    }
    const rose = buildRoseWindowGroup(0.62, kit, geosToDispose);
    rose.position.set(0, 3.16, -0.06);
    goalGroup.add(rose);

    for (const sx of [-1.22, 1.22]) {
      const lancet = buildStainedGlassLancetPanel(0.2, 1.35, 0.55, kit, geosToDispose);
      lancet.position.set(sx, 0.25, -0.14);
      goalGroup.add(lancet);
    }
  } else if (level.theme === 'greek') {
    // Ancient Greek Doric Parthenon Sanctuary Portal: marble architrave + Aegean blue frieze + triangular pediment!
    const entGeo = new THREE.BoxGeometry(3.2, 0.36, 0.58);
    entGeo.translate(0, 2.66, -0.35);
    const friezeGeo = new THREE.BoxGeometry(3.0, 0.18, 0.62);
    friezeGeo.translate(0, 2.66, -0.35);
    geosToDispose.push(entGeo, friezeGeo);
    goalGroup.add(new THREE.Mesh(entGeo, kit.wallMaterials.white), new THREE.Mesh(friezeGeo, kit.pratoBandMat));
    const ee = addInkEdges(goalGroup, entGeo, kit.inkLine, 20);
    geosToDispose.push(ee.geometry);

    const pedShape = new THREE.Shape();
    pedShape.moveTo(-1.76, 0);
    pedShape.lineTo(1.76, 0);
    pedShape.lineTo(0, 1.05);
    pedShape.closePath();
    const pedGeo = new THREE.ExtrudeGeometry(pedShape, { depth: 0.56, bevelEnabled: false });
    pedGeo.translate(0, 2.84, -0.63);
    geosToDispose.push(pedGeo);
    goalGroup.add(new THREE.Mesh(pedGeo, kit.domeTileMat));
    const pe = addInkEdges(goalGroup, pedGeo, kit.inkLine, 20);
    geosToDispose.push(pe.geometry);

    const orbGeo = new THREE.OctahedronGeometry(0.2, 0);
    orbGeo.translate(0, 4.08, -0.35);
    geosToDispose.push(orbGeo);
    goalGroup.add(new THREE.Mesh(orbGeo, kit.arrowSpineMat));
  } else if (level.theme === 'egyptian') {
    // Ancient Egyptian Monumental Pylon Portal + Lapis Cavetto Cornice + Golden Solar Disc of Ra!
    const lintelGeo = new THREE.BoxGeometry(3.55, 0.44, 0.66);
    lintelGeo.translate(0, 2.7, -0.35);
    const lapisGeo = new THREE.BoxGeometry(3.4, 0.2, 0.7);
    lapisGeo.translate(0, 2.7, -0.35);
    const sunGeo = new THREE.SphereGeometry(0.46, 14, 10);
    sunGeo.translate(0, 3.32, -0.35);
    const wingGeo = new THREE.BoxGeometry(2.4, 0.16, 0.2);
    wingGeo.translate(0, 3.32, -0.35);
    geosToDispose.push(lintelGeo, lapisGeo, sunGeo, wingGeo);
    goalGroup.add(
      new THREE.Mesh(lintelGeo, kit.wallMaterials.white),
      new THREE.Mesh(lapisGeo, kit.pratoBandMat),
      new THREE.Mesh(sunGeo, kit.byzantineGoldDomeMat),
      new THREE.Mesh(wingGeo, kit.arrowSpineMat),
    );
    const le = addInkEdges(goalGroup, lintelGeo, kit.inkLine, 20);
    geosToDispose.push(le.geometry);
  } else if (level.theme === 'ancient_rome') {
    // Ancient Imperial Roman Triumphal Arch + Porphyry Attic + Gilded Pantheon Cupola!
    const archGeo = new THREE.TorusGeometry(1.22, 0.22, 8, 20, Math.PI);
    geosToDispose.push(archGeo);
    const archMesh = new THREE.Mesh(archGeo, kit.wallMaterials.white);
    archMesh.position.set(0, 2.28, -0.35);
    goalGroup.add(archMesh);
    const ae = addInkEdges(archMesh, archGeo, kit.inkLine, 24);
    geosToDispose.push(ae.geometry);

    const atticGeo = new THREE.BoxGeometry(3.35, 0.78, 0.64);
    atticGeo.translate(0, 3.58, -0.35);
    const friezeGeo = new THREE.BoxGeometry(2.7, 0.24, 0.68);
    friezeGeo.translate(0, 3.58, -0.35);
    const domeGeo = new THREE.SphereGeometry(0.86, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.5);
    domeGeo.scale(1, 0.76, 1);
    domeGeo.translate(0, 3.96, -0.35);
    geosToDispose.push(atticGeo, friezeGeo, domeGeo);
    goalGroup.add(
      new THREE.Mesh(atticGeo, kit.wallMaterials.white),
      new THREE.Mesh(friezeGeo, kit.byzantinePorphyryMat),
      new THREE.Mesh(domeGeo, kit.byzantineGoldDomeMat),
    );
    const ate = addInkEdges(goalGroup, atticGeo, kit.inkLine, 20);
    geosToDispose.push(ate.geometry);
  } else {
    const lintelGeo = new THREE.BoxGeometry(3.25, 0.36, 0.62);
    geosToDispose.push(lintelGeo);
    const lintel = new THREE.Mesh(lintelGeo, kit.wallMaterials.white);
    lintel.position.set(0, 2.66, -0.35);
    lintel.castShadow = true;
    goalGroup.add(lintel);
    const lEdge = addInkEdges(lintel, lintelGeo, kit.inkLine, 20);
    geosToDispose.push(lEdge.geometry);
  }

  const ringGeo = new THREE.TorusGeometry(0.55, 0.055, 10, 28);
  geosToDispose.push(ringGeo);
  const sanctuaryRing = new THREE.Mesh(ringGeo, kit.arrowSpineMat);
  sanctuaryRing.position.set(0, 1.25, -0.2);
  goalGroup.add(sanctuaryRing);

  const beamGeo = new THREE.CylinderGeometry(0.18, 0.34, 2.1, 16, 1, true);
  geosToDispose.push(beamGeo);
  const beamMat = new THREE.MeshBasicMaterial({
    color:
      level.theme === 'gothic'
        ? 0x4cc99b
        : isElevatedEra(level.theme)
          ? 0xf4c44e
          : CORBUSIER.sage,
    transparent: true,
    opacity: level.theme === 'gothic' ? 0.32 : 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const sanctuaryBeam = new THREE.Mesh(beamGeo, beamMat);
  sanctuaryBeam.position.set(0, 1.1, 0);
  goalGroup.add(sanctuaryBeam);

  registerIntro(goalGroup, goalY, level.goal.x, level.goal.z, 6.4);
  root.add(goalGroup);

  return {
    root,
    bridges,
    gates,
    plates,
    switches,
    portals,
    collectibles,
    introItems,
    sanctuaryRing,
    sanctuaryBeam,
    dispose: () => {
      beamMat.dispose();
      for (const g of geosToDispose) g.dispose();
    },
  };
}
