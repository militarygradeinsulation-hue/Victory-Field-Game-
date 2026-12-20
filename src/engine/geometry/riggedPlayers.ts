import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import type { PlayerRig } from './actors';

/**
 * Swaps the primitive block players for the skinned, animated ballplayer
 * built in Blender (tools/blender/build_player.py). The engine keeps moving
 * and rotating the original PlayerRig groups; this controller rides along
 * inside each group, hides the old meshes and plays motion clips that match
 * what the engine is doing (running, pitching, swinging, crouching).
 */
type Clip = 'idle' | 'run' | 'stance' | 'swing' | 'pitch' | 'crouch' | 'ready' | 'celebrate' | 'throw';

interface Rigged {
  role: string;
  src: PlayerRig;
  model: THREE.Object3D;
  mixer: THREE.AnimationMixer;
  actions: Record<string, THREE.AnimationAction>;
  current: THREE.AnimationAction | null;
  base: Clip;
  oneShot: boolean;
  lastPos: THREE.Vector3;
  speed: number;
  heading: number;
  cooldown: number;
}

const TEAM_COLORS: Record<string, Record<string, number>> = {
  home: { Jersey: 0xf4f4ef, Pants: 0xf0efe9, Socks: 0xb51e2e, Belt: 0x142238, Cap: 0x142238, Shoes: 0x0b0b0e },
  away: { Jersey: 0xaeb6c1, Pants: 0xa7afba, Socks: 0x1d4ed8, Belt: 0x1d4ed8, Cap: 0x1d3a8a, Shoes: 0x0b0b0e },
  ump: { Jersey: 0x1b2230, Pants: 0x4b5563, Socks: 0x111827, Belt: 0x111827, Cap: 0x111827, Shoes: 0x0b0b0e },
};
const SKINS = [0x8d5524, 0xc68e65, 0xe8be9e, 0x6b3f1f, 0xf1c27d, 0xa86b45];

function baseClipFor(role: string): Clip {
  if (role === 'catcher') return 'crouch';
  if (role === 'batter') return 'stance';
  if (role === 'pitcher') return 'idle';
  return 'ready';
}

export class RiggedPlayers {
  private rigs: Rigged[] = [];
  public ready = false;
  private matCache = new Map<string, THREE.MeshStandardMaterial>();

  constructor(private players: Record<string, PlayerRig>, url: string) {
    new GLTFLoader()
      .loadAsync(url)
      .then((gltf) => this.attach(gltf))
      .catch((err) => console.warn('Rigged players unavailable, keeping block players:', err));
  }

  private material(src: THREE.MeshStandardMaterial, team: string, skinIdx: number) {
    const key = `${src.name}|${team}|${src.name === 'Skin' ? skinIdx : 0}`;
    let m = this.matCache.get(key);
    if (!m) {
      m = src.clone();
      const c = src.name === 'Skin' ? SKINS[skinIdx % SKINS.length] : TEAM_COLORS[team]?.[src.name];
      if (c !== undefined) m.color.setHex(c);
      m.envMapIntensity = 0.8;
      this.matCache.set(key, m);
    }
    return m;
  }

  private attach(gltf: { scene: THREE.Object3D; animations: THREE.AnimationClip[] }) {
    let i = 0;
    for (const [role, src] of Object.entries(this.players)) {
      const model = SkeletonUtils.clone(gltf.scene);
      model.name = `rigged_${role}`;
      const withBat = role === 'batter';
      const withGlove = !withBat && src.team !== 'ump' && !role.startsWith('runner');
      model.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (o.name === 'Bat') o.visible = withBat;
        if (o.name === 'Glove') o.visible = withGlove;
        if (mesh.isMesh) {
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          mesh.frustumCulled = false;
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          const next = mats.map((m) => this.material(m as THREE.MeshStandardMaterial, src.team, i));
          mesh.material = Array.isArray(mesh.material) ? next : next[0];
        }
      });
      // hide the block figure, keep its transforms for the engine
      src.group.children.forEach((c) => (c.visible = false));
      src.group.add(model);

      const mixer = new THREE.AnimationMixer(model);
      const actions: Record<string, THREE.AnimationAction> = {};
      for (const clip of gltf.animations) {
        const a = mixer.clipAction(clip);
        if (['swing', 'pitch', 'celebrate', 'throw'].includes(clip.name)) {
          a.setLoop(THREE.LoopOnce, 1);
          a.clampWhenFinished = true;
        }
        actions[clip.name] = a;
      }
      const rig: Rigged = {
        role, src, model, mixer, actions, current: null, base: baseClipFor(role), oneShot: false,
        lastPos: src.group.getWorldPosition(new THREE.Vector3()), speed: 0, heading: 0, cooldown: 0,
      };
      mixer.addEventListener('finished', () => {
        rig.oneShot = false;
        this.fadeTo(rig, rig.base, 0.25);
      });
      this.fadeTo(rig, rig.base, 0);
      if (rig.current) rig.current.time = Math.random() * rig.current.getClip().duration;
      this.rigs.push(rig);
      i += 1;
    }
    this.ready = true;
  }

  private fadeTo(rig: Rigged, name: string, dur: number, startAt = 0) {
    const next = rig.actions[name];
    if (!next || next === rig.current) return;
    next.reset();
    next.time = startAt;
    next.enabled = true;
    next.setEffectiveWeight(1);
    next.play();
    if (rig.current && dur > 0) rig.current.crossFadeTo(next, dur, false);
    else if (rig.current) rig.current.stop();
    rig.current = next;
  }

  /** Plays a one-shot clip (swing, pitch, celebrate, throw) for a role. */
  public play(role: string, clip: Clip, startAt = 0) {
    const rig = this.rigs.find((r) => r.role === role);
    if (!rig || !rig.actions[clip]) return;
    rig.oneShot = ['swing', 'pitch', 'celebrate', 'throw'].includes(clip);
    rig.cooldown = 0.6;
    const a = rig.actions[clip];
    if (a === rig.current) {
      a.reset();
      a.time = startAt;
      a.play();
      return;
    }
    this.fadeTo(rig, clip, 0.08, startAt);
  }

  public update(dt: number) {
    if (!this.ready) return;
    const p = new THREE.Vector3();
    for (const rig of this.rigs) {
      const g = rig.src.group;
      g.getWorldPosition(p);
      const dx = p.x - rig.lastPos.x;
      const dz = p.z - rig.lastPos.z;
      const inst = Math.hypot(dx, dz) / Math.max(dt, 1e-3);
      rig.speed = THREE.MathUtils.damp(rig.speed, inst, 8, dt);
      rig.lastPos.copy(p);
      rig.cooldown = Math.max(0, rig.cooldown - dt);

      // Detect actions the legacy engine drives through the block figure's limbs.
      if (!rig.oneShot && rig.cooldown <= 0) {
        if (rig.role === 'batter' && rig.src.batPivot && rig.src.batPivot.rotation.y < -1.0) this.play('batter', 'swing', 0.12);
        else if (rig.role === 'pitcher' && rig.src.rightArm.rotation.x < -1.2) this.play('pitcher', 'pitch', 0.55);
      }

      if (!rig.oneShot) {
        const want: Clip = rig.speed > 4 ? 'run' : rig.base;
        if (rig.current !== rig.actions[want]) this.fadeTo(rig, want, 0.2);
        if (want === 'run') rig.actions.run.timeScale = THREE.MathUtils.clamp(rig.speed / 22, 0.6, 1.5);
      }

      // Face the direction of travel while running, otherwise the engine's facing.
      if (rig.speed > 4) {
        const worldHeading = Math.atan2(dx, dz);
        const local = worldHeading - g.rotation.y;
        rig.heading = THREE.MathUtils.damp(rig.heading, Math.atan2(Math.sin(local), Math.cos(local)), 10, dt);
      } else {
        rig.heading = THREE.MathUtils.damp(rig.heading, 0, 6, dt);
      }
      rig.model.rotation.y = rig.heading;
      rig.mixer.update(dt);
    }
  }

  public dispose() {
    for (const r of this.rigs) r.mixer.stopAllAction();
    this.rigs = [];
  }
}
