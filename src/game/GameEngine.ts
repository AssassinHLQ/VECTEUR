import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ArchitecturalAudio } from './audio';
import { LEVELS } from './levels';
import { CORBUSIER, createCorbusierMaterialKit, type CorbusierMaterialKit } from './materials';
import {
  AnchoredTailRenderer,
  ArchitecturalParticles,
  buildLevelScene,
  buildVectorArrowHero,
  DynamicVectorTrail,
  type BuiltLevelScene,
} from './sceneBuilder';
import {
  activateTimeSlow,
  createInitialSimState,
  getMaxTrailLengthForLevel,
  isPolarityActive,
  recallTails,
  severTail,
  stepSimulation,
  type InputVector,
} from './simulation';
import type { ArchitecturalTheme, GamePhase, HudSnapshot, SimState } from './types';

const CAM_OFFSET = new THREE.Vector3(11.5, 25.5, 17.5);
const VERTICAL_FRUSTUM = 24.0;

const _camForwardXZ = new THREE.Vector2(-CAM_OFFSET.x, -CAM_OFFSET.z).normalize();
const _camRightXZ = new THREE.Vector2(-_camForwardXZ.y, _camForwardXZ.x).normalize();

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onLevelClear: (levelIndex: number, elapsedSeconds: number) => void;
}

export class VecteurGameEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.OrthographicCamera;
  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private kit: CorbusierMaterialKit;
  private currentTheme: ArchitecturalTheme = 'corbusier';
  private audio = new ArchitecturalAudio();
  private callbacks: EngineCallbacks;
  private isSoftwareGl: boolean;

  private hero: ReturnType<typeof buildVectorArrowHero>;
  private trail: DynamicVectorTrail;
  private anchoredRenderer: AnchoredTailRenderer;
  private particles: ArchitecturalParticles;
  private levelScene: BuiltLevelScene | null = null;

  private phase: GamePhase = 'title';
  private sim: SimState;
  private frameId = 0;
  private disposed = false;
  private lastTime = 0;
  private clockElapsed = 0;
  private introElapsed = 0;
  private readonly introDuration = 1.25;
  private lastHudPush = 0;
  private camTrauma = 0;

  private joyScreenX = 0;
  private joyScreenY = 0;
  private keysHeld = new Set<string>();
  private screenInputOut: InputVector = { x: 0, z: 0, mag: 0 };

  private readonly _camTarget = new THREE.Vector3();
  private readonly _desiredTarget = new THREE.Vector3();
  private readonly _camPos = new THREE.Vector3();
  private readonly _resizeObserver: ResizeObserver;
  private readonly _envTexture: THREE.Texture;

  constructor(
    container: HTMLElement,
    initialLevelIndex: number,
    initialPhase: GamePhase,
    callbacks: EngineCallbacks,
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.phase = initialPhase;

    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.appendChild(this.renderer.domElement);

    const startLevel = LEVELS[Math.max(0, Math.min(LEVELS.length - 1, initialLevelIndex))];
    this.currentTheme = startLevel.theme;
    this.kit = createCorbusierMaterialKit(this.renderer, this.currentTheme);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(this.kit.skyColorHex);
    this.scene.fog = new THREE.Fog(
      this.kit.skyColorHex,
      this.kit.fogNear,
      this.kit.fogFar,
    );

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this._envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this._envTexture;
    pmrem.dispose();

    this.hemiLight = new THREE.HemisphereLight(0xf8fcff, 0xb4cad6, 0.92);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff6e5, 1.38);
    this.keyLight.position.set(16, 28, 12);
    if (!this.isSoftwareGl) {
      this.keyLight.castShadow = true;
      this.keyLight.shadow.mapSize.set(1024, 1024);
      this.keyLight.shadow.camera.near = 4;
      this.keyLight.shadow.camera.far = 75;
      this.keyLight.shadow.camera.left = -22;
      this.keyLight.shadow.camera.right = 22;
      this.keyLight.shadow.camera.top = 22;
      this.keyLight.shadow.camera.bottom = -22;
      this.keyLight.shadow.bias = -0.0005;
      this.keyLight.shadow.normalBias = 0.02;
    }
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0xd7e6f5, 0.42);
    this.rimLight.position.set(-14, 12, -16);
    this.scene.add(this.rimLight);

    this.applyThemeLighting(this.currentTheme);

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    const aspect = width / height;
    const initHeight =
      aspect < 9 / 16 ? VERTICAL_FRUSTUM * (0.62 / aspect) : VERTICAL_FRUSTUM;
    this.camera = new THREE.OrthographicCamera(
      (-initHeight * aspect) / 2,
      (initHeight * aspect) / 2,
      initHeight / 2,
      -initHeight / 2,
      0.5,
      130,
    );
    this.renderer.setSize(width, height, false);

    this.hero = buildVectorArrowHero(this.kit);
    this.trail = new DynamicVectorTrail(this.kit);
    this.anchoredRenderer = new AnchoredTailRenderer(this.kit);
    this.particles = new ArchitecturalParticles();
    this.scene.add(
      this.hero.group,
      this.trail.group,
      this.anchoredRenderer.group,
      this.particles.mesh,
    );

    this.sim = createInitialSimState(initialLevelIndex);
    this.loadLevelVisuals(initialLevelIndex);
    this._camTarget.set(this.sim.x, 0, this.sim.z);
    this.syncVisuals(0);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this._resizeObserver = new ResizeObserver(() => this.handleResize());
    this._resizeObserver.observe(this.container);

    window.addEventListener('blur', this.handleBlur);
    document.addEventListener('visibilitychange', this.handleVisibility);

    this.pushHudSnapshot(true);
    this.lastTime = performance.now();
    this.startLoop();
  }

  private applyThemeLighting(theme: ArchitecturalTheme): void {
    if (theme === 'corbusier') {
      this.hemiLight.color.setHex(0xf8fcff);
      this.hemiLight.groundColor.setHex(0x9ec0d4);
      this.hemiLight.intensity = 0.94;
      this.keyLight.color.setHex(0xffffff);
      this.keyLight.intensity = 1.35;
      this.rimLight.color.setHex(0xcbe2f5);
      this.rimLight.intensity = 0.42;
    } else if (theme === 'renaissance') {
      this.hemiLight.color.setHex(0xfff4dc);
      this.hemiLight.groundColor.setHex(0xc89a66);
      this.hemiLight.intensity = 0.96;
      this.keyLight.color.setHex(0xffe2b0);
      this.keyLight.intensity = 1.48;
      this.rimLight.color.setHex(0xf5cfa0);
      this.rimLight.intensity = 0.45;
    } else if (theme === 'early_christian') {
      // Soft morning ivory basilica sunlight + quiet olive-slate basin bounce
      this.hemiLight.color.setHex(0xfff9ee);
      this.hemiLight.groundColor.setHex(0x889990);
      this.hemiLight.intensity = 0.96;
      this.keyLight.color.setHex(0xfff2dc);
      this.keyLight.intensity = 1.38;
      this.rimLight.color.setHex(0xd6e2db);
      this.rimLight.intensity = 0.44;
    } else if (theme === 'roman') {
      // Bright Mediterranean sunlit travertine + vivid azure sky bounce
      this.hemiLight.color.setHex(0xeaf6ff);
      this.hemiLight.groundColor.setHex(0x6da4c9);
      this.hemiLight.intensity = 1.0;
      this.keyLight.color.setHex(0xfff5df);
      this.keyLight.intensity = 1.5;
      this.rimLight.color.setHex(0xbbe0fa);
      this.rimLight.intensity = 0.48;
    } else if (theme === 'romanesque') {
      // Cool overcast highland mist + crisp stone-chiseling directional light
      this.hemiLight.color.setHex(0xe4ebf2);
      this.hemiLight.groundColor.setHex(0x63707f);
      this.hemiLight.intensity = 0.9;
      this.keyLight.color.setHex(0xf7f5ef);
      this.keyLight.intensity = 1.34;
      this.rimLight.color.setHex(0xc2d0de);
      this.rimLight.intensity = 0.46;
    } else if (theme === 'byzantine') {
      // Constantinople golden-amber sunlit sky + Aegean teal sea bounce
      this.hemiLight.color.setHex(0xfff1d6);
      this.hemiLight.groundColor.setHex(0x4a7f8e);
      this.hemiLight.intensity = 0.96;
      this.keyLight.color.setHex(0xffe6b3);
      this.keyLight.intensity = 1.46;
      this.rimLight.color.setHex(0x9ed4df);
      this.rimLight.intensity = 0.48;
    } else if (theme === 'greek') {
      // Crisp Cycladic Acropolis midday sunlight + brilliant Aegean sapphire sea bounce
      this.hemiLight.color.setHex(0xf4fbff);
      this.hemiLight.groundColor.setHex(0x5b95cc);
      this.hemiLight.intensity = 1.02;
      this.keyLight.color.setHex(0xfffdf5);
      this.keyLight.intensity = 1.46;
      this.rimLight.color.setHex(0xb8e0ff);
      this.rimLight.intensity = 0.5;
    } else if (theme === 'egyptian') {
      // Blazing Sahara golden-sun zenith + warm Nubian sandstone desert bounce
      this.hemiLight.color.setHex(0xfff5db);
      this.hemiLight.groundColor.setHex(0xd4a45e);
      this.hemiLight.intensity = 0.98;
      this.keyLight.color.setHex(0xffe39e);
      this.keyLight.intensity = 1.54;
      this.rimLight.color.setHex(0x88d4cf);
      this.rimLight.intensity = 0.44;
    } else if (theme === 'ancient_rome') {
      // Imperial Roman Forum golden-hour apricot sunset + warm travertine & rose bounce
      this.hemiLight.color.setHex(0xffeeda);
      this.hemiLight.groundColor.setHex(0x9c7863);
      this.hemiLight.intensity = 0.95;
      this.keyLight.color.setHex(0xffd8ab);
      this.keyLight.intensity = 1.5;
      this.rimLight.color.setHex(0xf2b99b);
      this.rimLight.intensity = 0.5;
    } else {
      // Gothic cathedral twilight moonlight + stained-glass warm rim
      this.hemiLight.color.setHex(0xa8c0f0);
      this.hemiLight.groundColor.setHex(0x1b2136);
      this.hemiLight.intensity = 0.88;
      this.keyLight.color.setHex(0xe8f0ff);
      this.keyLight.intensity = 1.44;
      this.rimLight.color.setHex(0xffc978);
      this.rimLight.intensity = 0.56;
    }
  }

  private handleBlur = (): void => {
    this.keysHeld.clear();
    this.joyScreenX = 0;
    this.joyScreenY = 0;
  };

  private handleVisibility = (): void => {
    if (document.hidden) this.handleBlur();
  };

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    const aspect = width / height;
    const baseHeight =
      aspect < 9 / 16 ? VERTICAL_FRUSTUM * (0.62 / aspect) : VERTICAL_FRUSTUM;
    this.camera.left = (-baseHeight * aspect) / 2;
    this.camera.right = (baseHeight * aspect) / 2;
    this.camera.top = baseHeight / 2;
    this.camera.bottom = -baseHeight / 2;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  private rebuildThemeKitIfNeeded(theme: ArchitecturalTheme): void {
    if (this.currentTheme === theme) return;
    this.currentTheme = theme;

    this.scene.remove(this.hero.group, this.trail.group, this.anchoredRenderer.group);
    this.hero.dispose();
    this.trail.dispose();
    this.anchoredRenderer.dispose();
    this.kit.dispose();

    this.kit = createCorbusierMaterialKit(this.renderer, theme);
    this.scene.background = new THREE.Color(this.kit.skyColorHex);
    this.scene.fog = new THREE.Fog(
      this.kit.skyColorHex,
      this.kit.fogNear,
      this.kit.fogFar,
    );
    this.applyThemeLighting(theme);

    this.hero = buildVectorArrowHero(this.kit);
    this.trail = new DynamicVectorTrail(this.kit);
    this.anchoredRenderer = new AnchoredTailRenderer(this.kit);
    this.scene.add(this.hero.group, this.trail.group, this.anchoredRenderer.group);
  }

  private loadLevelVisuals(levelIndex: number): void {
    const level = LEVELS[levelIndex];
    if (this.levelScene) {
      this.scene.remove(this.levelScene.root);
      this.levelScene.dispose();
      this.levelScene = null;
    }

    this.rebuildThemeKitIfNeeded(level.theme);
    this.audio.setTheme(level.theme);

    this.levelScene = buildLevelScene(level, this.kit);
    this.scene.add(this.levelScene.root);
    this.introElapsed = 0;
    this._camTarget.set(level.spawn.x, (level.spawn.y ?? 0) * 0.45, level.spawn.z - 0.8);
  }

  public setPhase(phase: GamePhase): void {
    this.phase = phase;
    if (phase === 'playing') {
      this.audio.startMusic();
    } else {
      this.keysHeld.clear();
      this.joyScreenX = 0;
      this.joyScreenY = 0;
      if (phase === 'title') {
        this.audio.stopMusic();
      }
    }
    this.pushHudSnapshot(true);
  }

  public loadLevel(levelIndex: number, nextPhase?: GamePhase): void {
    const safeIdx = Math.max(0, Math.min(LEVELS.length - 1, levelIndex));
    this.sim = createInitialSimState(safeIdx);
    this.loadLevelVisuals(safeIdx);
    if (nextPhase) {
      this.phase = nextPhase;
    }
    if (this.phase === 'playing') {
      this.audio.playLevelRise();
      this.audio.startMusic();
    }
    this.keysHeld.clear();
    this.joyScreenX = 0;
    this.joyScreenY = 0;
    this.syncVisuals(0);
    this.pushHudSnapshot(true);
  }

  public restartLevel(): void {
    this.loadLevel(this.sim.levelIndex, 'playing');
  }

  public triggerSeverTail(): boolean {
    if (this.phase !== 'playing') return false;
    const ev = severTail(this.sim);
    if (!ev) return false;
    this.audio.playTailSever();
    this.camTrauma = 0.38;
    this.particles.burst(ev.x, ev.z, 16, CORBUSIER.ochreBright, ev.y ?? this.sim.y);
    this.pushHudSnapshot(true);
    return true;
  }

  public triggerRecallTails(): boolean {
    if (this.phase !== 'playing') return false;
    const ev = recallTails(this.sim);
    if (!ev) return false;
    this.audio.playTailRecall();
    this.particles.burst(ev.x, ev.z, 14, CORBUSIER.vermilionBright, ev.y ?? this.sim.y);
    this.pushHudSnapshot(true);
    return true;
  }

  public triggerTimeSlow(): boolean {
    if (this.phase !== 'playing') return false;
    const ev = activateTimeSlow(this.sim);
    if (!ev) return false;
    this.audio.playTimeSlow(true);
    this.camTrauma = 0.42;
    this.particles.burst(ev.x, ev.z, 22, 0xedb847, ev.y ?? this.sim.y);
    this.pushHudSnapshot(true);
    return true;
  }

  public setJoystickVector(screenX: number, screenY: number): void {
    this.joyScreenX = Math.max(-1, Math.min(1, screenX));
    this.joyScreenY = Math.max(-1, Math.min(1, screenY));
  }

  public setKeyState(code: string, down: boolean): void {
    if (down) this.keysHeld.add(code);
    else this.keysHeld.delete(code);
  }

  public getVisualJoystickVector(): { x: number; y: number } {
    let sx = this.joyScreenX;
    let sy = this.joyScreenY;
    if (Math.hypot(sx, sy) < 0.05) {
      let kx = 0;
      let ky = 0;
      if (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft')) kx -= 1;
      if (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight')) kx += 1;
      if (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp')) ky -= 1;
      if (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown')) ky += 1;
      const len = Math.hypot(kx, ky);
      if (len > 0) {
        sx = kx / len;
        sy = ky / len;
      }
    }
    return { x: sx, y: sy };
  }

  public toggleSfxMute(): boolean {
    const muted = this.audio.toggleSfxMute();
    if (!muted) this.audio.playUiClick();
    return muted;
  }

  public toggleMusicMute(): boolean {
    const muted = this.audio.toggleMusicMute();
    this.audio.playUiClick();
    return muted;
  }

  public toggleMute(): boolean {
    const muted = this.audio.toggleMute();
    if (!muted) this.audio.playUiClick();
    return muted;
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }

  public playUiClick(): void {
    this.audio.playUiClick();
  }

  private computeWorldInput(): InputVector {
    const vis = this.getVisualJoystickVector();
    const mag = Math.min(1, Math.hypot(vis.x, vis.y));
    if (mag < 0.08) {
      this.screenInputOut.x = 0;
      this.screenInputOut.z = 0;
      this.screenInputOut.mag = 0;
      return this.screenInputOut;
    }

    const upAmount = -vis.y;
    const rightAmount = vis.x;
    const wx = _camRightXZ.x * rightAmount + _camForwardXZ.x * upAmount;
    const wz = _camRightXZ.y * rightAmount + _camForwardXZ.y * upAmount;
    const wLen = Math.hypot(wx, wz) || 1;

    this.screenInputOut.x = wx / wLen;
    this.screenInputOut.z = wz / wLen;
    this.screenInputOut.mag = mag;
    return this.screenInputOut;
  }

  private syncVisuals(dt: number, wallDt = dt): void {
    const level = LEVELS[this.sim.levelIndex];
    const t = this.clockElapsed;

    // 0. Every-Level Floating Geometry Rise Intro Animation (real wall-clock time)
    if (this.introElapsed < this.introDuration) {
      this.introElapsed = Math.min(this.introDuration, this.introElapsed + wallDt);
    }
    const spawnIntroNorm = Math.max(0, Math.min(1, this.introElapsed / 0.72));
    const spawnIntroEased = 1 - Math.pow(1 - spawnIntroNorm, 3);
    const heroIntroOffset = -5.4 * (1 - spawnIntroEased);

    if (this.levelScene) {
      for (const item of this.levelScene.introItems) {
        const localT = Math.max(
          0,
          Math.min(1, (this.introElapsed - item.delay) / item.duration),
        );
        const eased = 1 - Math.pow(1 - localT, 3);
        item.group.position.y = item.startY + (item.targetY - item.startY) * eased;
      }
    }

    // 1. Hero Vector Arrow (3D elevation + slope pitch + Gothic void plunge tilt)
    this.hero.group.position.set(
      this.sim.x,
      (this.sim.falling ? this.sim.fallY : this.sim.y) + heroIntroOffset,
      this.sim.z,
    );
    this.hero.bodyGroup.rotation.order = 'YXZ';
    this.hero.bodyGroup.rotation.y = -this.sim.angle;
    this.hero.bodyGroup.rotation.x = this.sim.bankAngle;
    this.hero.bodyGroup.rotation.z = this.sim.falling
      ? -Math.min(1.15, this.sim.fallTimer * 2.5)
      : this.sim.pitchAngle;
    const slopeLift = Math.abs(this.sim.pitchAngle) * 0.24;
    this.hero.bodyGroup.position.y = this.sim.falling
      ? 0.25
      : 0.28 + slopeLift + Math.sin(t * 3.6) * 0.032;

    const pulseScale = 1 + this.sim.growthPulse * 0.16;
    this.hero.bodyGroup.scale.set(pulseScale, 1 + this.sim.growthPulse * 0.08, pulseScale);

    // 2. Dynamic Vector Trail + Anchored Severed Tails (synchronized with rise intro!)
    this.trail.group.position.y = heroIntroOffset;
    this.anchoredRenderer.group.position.y = heroIntroOffset;
    this.trail.update(this.sim, t);
    this.anchoredRenderer.update(this.sim.anchoredTails, t);

    // 3. Level interactive visuals
    if (this.levelScene) {
      for (const [id, cVis] of this.levelScene.collectibles) {
        const collected = this.sim.collectedIds.has(id);
        cVis.group.visible = !collected;
        if (!collected) {
          cVis.prismCore.rotation.y = t * 1.45;
          cVis.prismCore.rotation.x = Math.sin(t * 1.1) * 0.25;
          cVis.prismCore.position.y =
            cVis.baseY + Math.sin(t * 2.6 + cVis.group.position.x) * 0.1;
          cVis.outerRing.rotation.y = -t * 0.9;
          cVis.outerRing.rotation.z = Math.PI * 0.25 + Math.sin(t * 1.3) * 0.15;
          cVis.outerRing.position.y = cVis.prismCore.position.y;
        }
      }

      for (const pVis of this.levelScene.plates) {
        const pState = this.sim.plates.get(pVis.id);
        const mState = this.sim.mechanisms.get(pVis.mechanismId);
        const pressed = Boolean(pState?.pressed || mState?.latched);
        if (pVis.isHold) {
          pVis.coreMesh.material = pressed
            ? this.kit.holdPlateActiveMat
            : this.kit.holdPlateIdleMat;
        } else {
          pVis.coreMesh.material = pVis.isGold
            ? pressed
              ? this.kit.plateGoldActiveMat
              : this.kit.plateGoldIdleMat
            : pressed
              ? this.kit.plateActiveMat
              : this.kit.plateIdleMat;
        }
        pVis.coreMesh.position.y = pressed ? -0.025 : 0.0;

        const charge = mState ? (mState.latched ? 1 : mState.progress) : 0;
        const ringScale = pressed ? 0.85 + charge * 0.22 : 0.01;
        pVis.chargeRing.scale.setScalar(ringScale);
      }

      const isElevatedSea =
        level.theme === 'corbusier' ||
        level.theme === 'early_christian' ||
        level.theme === 'roman' ||
        level.theme === 'romanesque' ||
        level.theme === 'byzantine' ||
        level.theme === 'greek' ||
        level.theme === 'ancient_rome';
      const groundY = isElevatedSea
        ? -1.15
        : level.theme === 'egyptian'
          ? -0.95
          : -0.82;
      for (const bVis of this.levelScene.bridges) {
        let targetProgress = 0;
        if (bVis.polarityGroup) {
          targetProgress = isPolarityActive(this.sim, bVis.polarityGroup) ? 1 : 0;
        } else if (bVis.mechanismId) {
          const mState = this.sim.mechanisms.get(bVis.mechanismId);
          targetProgress = mState ? (mState.latched ? 1 : mState.progress) : 0;
        }
        const rawTargetY =
          bVis.submergedY + (bVis.raisedY - bVis.submergedY) * targetProgress;
        const targetY =
          targetProgress > 0.05 ? rawTargetY + heroIntroOffset : rawTargetY;
        const damp = dt > 0 ? 1 - Math.exp(-9 * dt) : 1;
        bVis.group.position.y += (targetY - bVis.group.position.y) * damp;
        if (level.theme !== 'gothic') {
          bVis.group.visible =
            targetProgress > 0.02 || bVis.group.position.y > groundY - 0.08;
        }
        bVis.guideLine.visible = targetProgress < 0.25 && spawnIntroNorm > 0.7;
      }

      for (const gVis of this.levelScene.gates) {
        let openAmt = 0;
        if (gVis.polarityGroup) {
          openAmt = isPolarityActive(this.sim, gVis.polarityGroup) ? 1 : 0;
        } else if (gVis.mechanismId) {
          const mState = this.sim.mechanisms.get(gVis.mechanismId);
          openAmt = mState ? (mState.latched ? 1 : mState.progress) : 0;
        }
        const damp = dt > 0 ? 1 - Math.exp(-8 * dt) : 1;
        // Drop vertically-retracting gates an extra 0.55m deeper so their roof cornice NEVER Z-fights with the deck!
        const effectiveSlideY =
          gVis.slideOffset.y < 0 ? gVis.slideOffset.y - 0.55 : gVis.slideOffset.y;
        const tx = gVis.basePos.x + gVis.slideOffset.x * openAmt;
        const ty = gVis.basePos.y + effectiveSlideY * openAmt + heroIntroOffset;
        const tz = gVis.basePos.z + gVis.slideOffset.z * openAmt;
        gVis.group.position.x += (tx - gVis.group.position.x) * damp;
        gVis.group.position.y += (ty - gVis.group.position.y) * damp;
        gVis.group.position.z += (tz - gVis.group.position.z) * damp;
        if (gVis.slideOffset.y < 0) {
          const hiddenFloor = gVis.basePos.y + gVis.slideOffset.y - 0.15 + heroIntroOffset;
          gVis.group.visible = !(openAmt > 0.92 && gVis.group.position.y <= hiddenFloor);
        }
      }

      const targetDialYaw = this.sim.togglePolarity === 0 ? 0 : Math.PI;
      const dialDamp = dt > 0 ? 1 - Math.exp(-10 * dt) : 1;
      for (const swVis of this.levelScene.switches) {
        swVis.dialGroup.rotation.y +=
          (targetDialYaw - swVis.dialGroup.rotation.y) * dialDamp;
      }

      for (const ptVis of this.levelScene.portals) {
        ptVis.mirrorRing.rotation.z = t * 1.6;
        const s = 0.94 + Math.sin(t * 3.0) * 0.06;
        ptVis.mirrorDisc.scale.setScalar(s);
      }

      this.levelScene.sanctuaryRing.rotation.y = t * 1.1;
      this.levelScene.sanctuaryRing.position.y = 1.25 + Math.sin(t * 2.2) * 0.08;
      this.levelScene.sanctuaryBeam.rotation.y = -t * 0.5;
    }

    // 4. Camera follow (tracks elevation smoothly on multi-tier Byzantine terraces!)
    if (this.phase === 'title') {
      const orbitX = Math.sin(t * 0.28) * 2.1;
      const orbitZ = Math.cos(t * 0.22) * 1.4;
      this._desiredTarget.set(
        level.cameraFocusCenter.x + orbitX,
        0.5,
        level.cameraFocusCenter.z + orbitZ,
      );
    } else if (!this.sim.falling) {
      this._desiredTarget.set(this.sim.x * 0.62, this.sim.y * 0.48, this.sim.z + 1.05);
    }

    const camDamp = dt > 0 ? 1 - Math.exp(-5.5 * dt) : 1;
    this._camTarget.lerp(this._desiredTarget, camDamp);

    let shakeX = 0;
    let shakeZ = 0;
    if (this.camTrauma > 0.001) {
      this.camTrauma = Math.max(0, this.camTrauma - dt * 2.4);
      const mag = this.camTrauma * this.camTrauma * 0.35;
      shakeX = Math.sin(t * 48) * mag;
      shakeZ = Math.cos(t * 53) * mag;
    }

    this._camPos.copy(this._camTarget).add(CAM_OFFSET);
    this._camPos.x += shakeX;
    this._camPos.z += shakeZ;
    this.camera.position.copy(this._camPos);
    this.camera.lookAt(this._camTarget);
  }

  private pushHudSnapshot(force = false): void {
    const now = performance.now();
    if (!force && now - this.lastHudPush < 110) return;
    this.lastHudPush = now;

    const level = LEVELS[this.sim.levelIndex];
    let mechanismsOpen = 0;

    for (const mechDef of level.mechanisms) {
      const mState = this.sim.mechanisms.get(mechDef.id);
      if (!mState) continue;
      if (mState.latched || mState.progress >= 0.7) {
        mechanismsOpen++;
      }
    }

    this.callbacks.onHudUpdate({
      phase: this.phase,
      act: level.act,
      theme: level.theme,
      levelIndex: this.sim.levelIndex,
      roman: level.roman,
      titleZh: level.titleZh,
      subtitleFr: level.subtitleFr,
      allowSever: Boolean(level.allowSever),
      allowTimeSlow: Boolean(level.allowTimeSlow),
      timeSlowActive: this.sim.timeSlowRemaining > 0,
      timeSlowRemaining: this.sim.timeSlowRemaining,
      timeSlowCooldown: this.sim.timeSlowCooldown,
      voidFall: Boolean(level.voidFall),
      falls: this.sim.falls,
      collected: this.sim.collectedIds.size,
      totalCollectibles: level.collectibles.length,
      attachedNodes: this.sim.attachedNodes,
      anchoredCount: this.sim.anchoredTails.length,
      trailLength: this.sim.trailLength,
      targetTrailLength: this.sim.targetTrailLength,
      maxTrailLength: getMaxTrailLengthForLevel(level),
      togglePolarity: this.sim.togglePolarity,
      hasSwitches: Boolean(level.switches && level.switches.length > 0),
      mechanismsOpen,
      mechanismsTotal: level.mechanisms.length,
      elapsedSeconds: this.sim.elapsed,
      cleared: this.sim.cleared,
      isFinalLevel: this.sim.levelIndex >= LEVELS.length - 1,
    });
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;

      const now = performance.now();
      const rawDt = Math.max(0.001, (now - this.lastTime) / 1000);
      this.lastTime = now;
      const dt = Math.min(rawDt, 0.05);

      if (this.phase !== 'paused') {
        this.clockElapsed += dt;
      }

      if (this.phase === 'playing' && !this.sim.cleared) {
        const input = this.computeWorldInput();
        const events = stepSimulation(this.sim, input, dt);

        for (const ev of events) {
          const evY = ev.y ?? this.sim.y;
          if (ev.type === 'collect') {
            this.audio.playCollect((ev.count ?? 1) - 1);
            this.particles.burst(ev.x, ev.z, 14, CORBUSIER.ochreBright, evY);
            this.pushHudSnapshot(true);
          } else if (ev.type === 'plate_on') {
            this.audio.playPlateOn();
            this.particles.burst(ev.x, ev.z, 6, CORBUSIER.cerulean, evY);
            this.pushHudSnapshot(true);
          } else if (ev.type === 'plate_off' || ev.type === 'mechanism_close') {
            this.pushHudSnapshot(true);
          } else if (ev.type === 'mechanism_open') {
            this.audio.playMechanismOpen();
            this.camTrauma = 0.65;
            this.particles.burst(ev.x, ev.z, 20, CORBUSIER.vermilionBright, evY);
            this.pushHudSnapshot(true);
          } else if (ev.type === 'switch_toggle') {
            this.audio.playSwitchToggle(ev.polarity ?? 0);
            this.camTrauma = 0.4;
            this.particles.burst(
              ev.x,
              ev.z,
              14,
              ev.polarity === 1 ? CORBUSIER.cerulean : CORBUSIER.ochreBright,
              evY,
            );
            this.pushHudSnapshot(true);
          } else if (ev.type === 'portal_warp') {
            this.audio.playPortalWarp();
            this.particles.burst(ev.x, ev.z, 18, CORBUSIER.cerulean, evY);
            this.pushHudSnapshot(true);
          } else if (ev.type === 'void_fall') {
            this.audio.playVoidFall();
            this.camTrauma = 0.55;
            this.particles.burst(ev.x, ev.z, 16, 0xc93544, evY);
            this.pushHudSnapshot(true);
          } else if (ev.type === 'void_respawn') {
            this.audio.playVoidRespawn();
            this.particles.burst(ev.x, ev.z, 12, CORBUSIER.ochreBright, evY);
            this.pushHudSnapshot(true);
          } else if (ev.type === 'time_slow_off') {
            this.audio.playTimeSlow(false);
            this.pushHudSnapshot(true);
          } else if (ev.type === 'level_clear') {
            this.audio.playLevelClear();
            this.particles.burst(ev.x, ev.z, 26, CORBUSIER.sage, evY);
            this.phase = 'gameover';
            this.pushHudSnapshot(true);
            this.callbacks.onLevelClear(this.sim.levelIndex, this.sim.elapsed);
          }
        }
      }

      if (this.phase !== 'paused') {
        this.particles.update(dt);
        this.syncVisuals(dt, Math.min(rawDt, 0.25));
      }

      this.renderer.render(this.scene, this.camera);
      if (this.phase === 'playing') {
        this.pushHudSnapshot(false);
      }

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.renderer.render(this.scene, this.camera);
      this.afterDraw(tick);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this._resizeObserver.disconnect();
    window.removeEventListener('blur', this.handleBlur);
    document.removeEventListener('visibilitychange', this.handleVisibility);

    this.levelScene?.dispose();
    this.hero.dispose();
    this.trail.dispose();
    this.anchoredRenderer.dispose();
    this.particles.dispose();
    this.kit.dispose();
    this._envTexture.dispose();
    this.audio.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
