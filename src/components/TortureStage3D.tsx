/**
 * Shared stage builder for the Torture Dungeon 3D views.
 *
 * Builds the detailed device props (Iron Chair, Wheel, Rack, Aether Coil,
 * Mirror, Table), restraints, operator levers, and the prisoner/examiner
 * staging. Both `TortureDungeon3D` (corridor walkthrough) and
 * `Interrogation3D` (one-on-one chamber) reuse this so the techniques read
 * consistently and the stage stays watchable from any camera.
 *
 * Realism here is staging realism for the stylized low-poly rigs: shaped
 * devices with straps/ratchets/handles, a prisoner posed *into* the device
 * (seated, mounted, laid out, chained), an operator at the lever, pulsing
 * stresses, and light that tracks the technique.
 */
import * as THREE from 'three';
import type { TechniqueSceneConfig } from './tortureSceneConfig';

export interface TortureStage {
  group: THREE.Group;
  chair: THREE.Group;
  wheel: THREE.Group;
  wheelRim: THREE.Group;
  rack: THREE.Group;
  rackTop: THREE.Group;
  coil: THREE.Group;
  coilLight: THREE.PointLight;
  mirror: THREE.Group;
  table: THREE.Group;
  darkness: THREE.Group;
  chairStrapMat: THREE.MeshStandardMaterial;
  rackStrapMat: THREE.MeshStandardMaterial;
  /** Current wheel rim angle (rad), read by the timeline to sync the prisoner. */
  wheelAngle: number;
  update: (
    dt: number,
    elapsed: number,
    progress: number,
    cfg: TechniqueSceneConfig,
    options?: { isolateActiveDevice?: boolean },
  ) => void;
  dispose: () => void;
}

export function buildTortureStage(): TortureStage {
  // Per-instance disposables: never share module state between stages (two
  // stages can be alive at once — dungeon corridor + interrogation chamber).
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(obj: T): T => {
    disposables.push(obj);
    return obj;
  };
  const box = (w: number, h: number, d: number, mat: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh => {
    const m = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  };
  const cyl = (rt: number, rb: number, h: number, mat: THREE.Material, seg = 10): THREE.Mesh => {
    const m = new THREE.Mesh(track(new THREE.CylinderGeometry(rt, rb, h, seg)), mat);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  };

  const group = new THREE.Group();
  group.name = 'torture_stage';

  const wood = track(new THREE.MeshStandardMaterial({ color: 0x3a2a1c, roughness: 0.82, metalness: 0.05 }));
  const darkWood = track(new THREE.MeshStandardMaterial({ color: 0x2a1e14, roughness: 0.9, metalness: 0.04 }));
  const iron = track(new THREE.MeshStandardMaterial({ color: 0x4a4d55, roughness: 0.42, metalness: 0.85 }));
  const darkIron = track(new THREE.MeshStandardMaterial({ color: 0x2e3036, roughness: 0.5, metalness: 0.8 }));
  const leather = track(new THREE.MeshStandardMaterial({ color: 0x4a2c1e, roughness: 0.85, metalness: 0.02 }));
  const rope = track(new THREE.MeshStandardMaterial({ color: 0x8a7a5c, roughness: 0.95, metalness: 0 }));
  const strapMat = track(new THREE.MeshStandardMaterial({ color: 0x5a3620, roughness: 0.8, metalness: 0.05 }));
  const brass = track(new THREE.MeshStandardMaterial({ color: 0xb08a42, roughness: 0.35, metalness: 0.9 }));

  // ── Iron Chair: seat, high back, arm rests, straps, crank with handle ──
  const chair = new THREE.Group();
  chair.name = 'iron_chair';
  chair.position.set(2.0, 0, 0.6);
  chair.rotation.y = -Math.PI / 2;
  const chairSeat = box(0.92, 0.16, 0.9, darkIron, 0, 0.5, 0);
  const chairBack = box(0.92, 1.25, 0.14, darkIron, 0, 1.15, -0.42);
  chair.add(chairSeat, chairBack);
  for (const sx of [-0.5, 0.5]) {
    const arm = box(0.12, 0.1, 0.8, iron, sx, 0.82, 0);
    const post = box(0.1, 0.35, 0.1, iron, sx, 0.62, 0.32);
    chair.add(arm, post);
  }
  for (const lx of [-0.38, 0.38]) {
    for (const lz of [-0.34, 0.34]) chair.add(box(0.11, 0.5, 0.11, iron, lx, 0.25, lz));
  }
  // Shoulder + waist straps across the back/seat.
  const strap1 = box(0.96, 0.09, 0.03, strapMat, 0, 0.95, -0.33);
  const strap2 = box(0.96, 0.09, 0.03, strapMat, 0, 0.62, -0.33);
  const strap3 = box(0.96, 0.08, 0.03, strapMat, 0, 0.62, 0.3);
  chair.add(strap1, strap2, strap3);
  // Crank on the side with a wooden handle.
  const crank = new THREE.Group();
  crank.name = 'chair_crank';
  crank.position.set(0.62, 0.5, 0);
  const crankAxle = cyl(0.05, 0.05, 0.22, brass, 8);
  crankAxle.rotation.z = Math.PI / 2;
  const crankArm = box(0.05, 0.05, 0.4, iron, 0.14, 0, 0.12);
  const crankHandle = cyl(0.04, 0.04, 0.22, wood, 8);
  crankHandle.rotation.z = Math.PI / 2;
  crankHandle.position.set(0.2, 0, 0.28);
  crank.add(crankAxle, crankArm, crankHandle);
  chair.add(crank);

  // ── The Wheel: rim + spokes + hub, A-frame stand, side crank ──
  const wheel = new THREE.Group();
  wheel.name = 'wheel_station';
  wheel.position.set(2.0, 0, 0.6);
  wheel.rotation.y = -Math.PI / 2;
  const wheelRim = new THREE.Group();
  wheelRim.name = 'wheel_rim';
  wheelRim.position.set(0, 1.55, 0);
  const rim = new THREE.Mesh(track(new THREE.TorusGeometry(1.05, 0.09, 10, 36)), darkIron);
  rim.castShadow = true;
  wheelRim.add(rim);
  for (let i = 0; i < 6; i += 1) {
    const spoke = cyl(0.035, 0.035, 2.0, iron, 6);
    spoke.rotation.z = (i * Math.PI) / 6;
    wheelRim.add(spoke);
  }
  const hub = cyl(0.13, 0.13, 0.3, brass, 10);
  hub.rotation.x = Math.PI / 2;
  wheelRim.add(hub);
  wheel.add(wheelRim);
  // A-frame stand legs.
  for (const sx of [-0.75, 0.75]) {
    const leg = box(0.14, 1.7, 0.14, wood, sx, 0.8, 0);
    leg.rotation.z = sx > 0 ? -0.28 : 0.28;
    wheel.add(leg);
  }
  const wheelCrank = new THREE.Group();
  wheelCrank.name = 'wheel_crank';
  wheelCrank.position.set(0.95, 1.55, 0);
  const wheelArm = box(0.05, 0.05, 0.45, iron, 0.1, 0, 0.14);
  const wheelHandle = cyl(0.045, 0.045, 0.26, wood, 8);
  wheelHandle.rotation.z = Math.PI / 2;
  wheelHandle.position.set(0.2, 0, 0.3);
  wheelCrank.add(wheelArm, wheelHandle);
  wheel.add(wheelCrank);
  // Crossbar the prisoner is bound along.
  const crossbar = cyl(0.05, 0.05, 2.1, iron, 8);
  crossbar.rotation.z = Math.PI / 2;
  crossbar.position.set(0, 1.55, 0.12);
  wheel.add(crossbar);

  // ── The Rack: frame, sliding top board, ratchet wheels, windlass ──
  const rack = new THREE.Group();
  rack.name = 'rack_station';
  rack.position.set(3.4, 0, 1.4);
  rack.rotation.y = Math.PI / 2;
  const rackTop = new THREE.Group();
  rackTop.name = 'rack_top';
  rackTop.position.set(0, 0.92, 0);
  const rackBoard = box(2.3, 0.14, 0.95, wood, 0, 0, 0);
  rackTop.add(rackBoard);
  for (const bx of [-0.85, -0.3, 0.3, 0.85]) {
    rackTop.add(box(0.14, 0.06, 0.99, darkWood, bx, 0.1, 0));
  }
  const rackStrapA = box(0.12, 0.05, 1.02, strapMat, -0.7, 0.1, 0);
  const rackStrapB = box(0.12, 0.05, 1.02, strapMat, 0.7, 0.1, 0);
  rackTop.add(rackStrapA, rackStrapB);
  rack.add(rackTop);
  for (const sx of [-1.05, 1.05]) {
    rack.add(box(0.16, 0.92, 0.16, darkWood, sx, 0.46, 0.38));
    rack.add(box(0.16, 0.92, 0.16, darkWood, sx, 0.46, -0.38));
    // Ratchet wheel on each end frame.
    const ratchet = cyl(0.22, 0.22, 0.09, iron, 12);
    ratchet.rotation.z = Math.PI / 2;
    ratchet.position.set(sx * 1.08, 0.62, 0);
    rack.add(ratchet);
  }
  // Windlass bar across the head end, with rope wraps.
  const windlass = cyl(0.07, 0.07, 2.4, wood, 10);
  windlass.rotation.z = Math.PI / 2;
  windlass.position.set(0, 0.62, -0.62);
  rack.add(windlass);
  for (const wx of [-0.8, 0, 0.8]) {
    const wrap = new THREE.Mesh(track(new THREE.TorusGeometry(0.1, 0.035, 6, 12)), rope);
    wrap.rotation.y = Math.PI / 2;
    wrap.position.set(wx, 0.62, -0.62);
    wrap.castShadow = true;
    rack.add(wrap);
  }
  const lever = box(0.08, 0.08, 1.1, iron, 1.35, 0.62, -0.62);
  rack.add(lever);

  // ── Aether Coil: stand, twin copper rings, insulator column ──
  const coil = new THREE.Group();
  coil.name = 'aether_coil';
  coil.position.set(2.0, 0, 1.7);
  const coilMat = track(new THREE.MeshStandardMaterial({
    color: 0x8a5a3a, roughness: 0.4, metalness: 0.85, emissive: 0x123a36, emissiveIntensity: 0.4,
  }));
  const coilBase = cyl(0.42, 0.52, 0.5, darkIron, 14);
  coilBase.position.set(0, 0.25, 0);
  coil.add(coilBase);
  const coilCol = cyl(0.14, 0.18, 1.1, darkWood, 10);
  coilCol.position.set(0, 1.05, 0);
  coil.add(coilCol);
  for (const cy of [1.35, 1.62]) {
    const ring = new THREE.Mesh(track(new THREE.TorusGeometry(0.34, 0.055, 8, 24)), coilMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, cy, 0);
    ring.castShadow = true;
    coil.add(ring);
  }
  const coilLight = new THREE.PointLight(0x3ee8d2, 0, 6, 1.8);
  coilLight.position.set(0, 1.5, 0);
  coil.add(coilLight);

  // ── Mirror of the Soul (Speculum Mentis): framed reflective disc ──
  const mirror = new THREE.Group();
  mirror.name = 'speculum';
  mirror.position.set(2.0, 0, -0.7);
  mirror.rotation.y = Math.PI;
  const mirrorFrame = new THREE.Mesh(track(new THREE.TorusGeometry(0.72, 0.09, 10, 32)), brass);
  mirrorFrame.position.set(0, 1.55, 0);
  mirrorFrame.castShadow = true;
  mirror.add(mirrorFrame);
  const mirrorGlass = new THREE.Mesh(
    track(new THREE.CircleGeometry(0.68, 32)),
    track(new THREE.MeshStandardMaterial({
      color: 0x9db8c8, roughness: 0.08, metalness: 0.95,
      emissive: 0x2a1e3a, emissiveIntensity: 0.5,
    })),
  );
  mirrorGlass.position.set(0, 1.55, -0.02);
  mirror.add(mirrorGlass);
  const mirrorStand = box(0.16, 1.5, 0.16, darkWood, 0, 0.75, -0.15);
  const mirrorBase = box(0.9, 0.12, 0.5, darkWood, 0, 0.06, -0.15);
  mirror.add(mirrorStand, mirrorBase);

  // ── Interrogation table with ledger, lamp, and instruments ──
  const table = new THREE.Group();
  table.name = 'examiner_table';
  table.position.set(-2.6, 0, 0.4);
  const tableTop = box(2.4, 0.16, 1.1, wood, 0, 0.9, 0);
  table.add(tableTop);
  for (const lx of [-1.05, 1.05]) {
    for (const lz of [-0.42, 0.42]) table.add(box(0.13, 0.9, 0.13, darkWood, lx, 0.45, lz));
  }
  const ledger = box(0.55, 0.07, 0.4, leather, -0.55, 1.02, 0.1);
  ledger.rotation.y = 0.25;
  table.add(ledger);
  const lampBase = cyl(0.09, 0.12, 0.1, brass, 10);
  lampBase.position.set(0.75, 1.03, -0.25);
  const lampStem = cyl(0.025, 0.025, 0.4, brass, 8);
  lampStem.position.set(0.75, 1.25, -0.25);
  const lampShade = cyl(0.07, 0.16, 0.18, iron, 10);
  lampShade.position.set(0.75, 1.48, -0.25);
  table.add(lampBase, lampStem, lampShade);
  const lampLight = new THREE.PointLight(0xffb36b, 1.4, 5, 1.8);
  lampLight.position.set(0.75, 1.42, -0.25);
  table.add(lampLight);
  // Instruments laid out in a row.
  for (let i = 0; i < 4; i += 1) {
    const inst = cyl(0.02, 0.02, 0.34, iron, 6);
    inst.rotation.z = Math.PI / 2;
    inst.rotation.y = 0.15 * i;
    inst.position.set(-0.15 + i * 0.28, 1.0, 0.32);
    table.add(inst);
  }

  // ── Darkness hood (Sensory Deprivation): a hooded lamp stand used when
  // the dungeon dims its torches. Visible prop that lets the technique read
  // even with the lights down. ──
  const darkness = new THREE.Group();
  darkness.name = 'darkness_hood';
  darkness.position.set(2.0, 0, 1.9);
  const hoodStand = cyl(0.05, 0.07, 1.5, darkIron, 8);
  hoodStand.position.set(0, 0.75, 0);
  const hoodShade = cyl(0.09, 0.34, 0.45, darkIron, 12);
  hoodShade.position.set(0, 1.65, 0);
  const hoodBase = cyl(0.3, 0.38, 0.16, darkIron, 12);
  hoodBase.position.set(0, 0.08, 0);
  darkness.add(hoodStand, hoodShade, hoodBase);

  group.add(chair, wheel, rack, coil, mirror, table, darkness);
  group.traverse((o) => { o.matrixAutoUpdate = true; });

  const crankRef = crank;
  const wheelCrankRef = wheelCrank;
  let wheelAngle = 0;
  let windlassAngle = 0;
  let lastDevice: TechniqueSceneConfig['device'] | null = null;

  const stage: TortureStage = {
    group,
    chair,
    wheel,
    wheelRim,
    rack,
    rackTop,
    coil,
    coilLight,
    mirror,
    table,
    darkness,
    chairStrapMat: strapMat,
    rackStrapMat: strapMat,
    get wheelAngle() {
      return wheelAngle;
    },
    update(dt, elapsed, progress, cfg, options) {
      const p = THREE.MathUtils.clamp(Number.isFinite(progress) ? progress : 0, 0, 1);
      const isolate = options?.isolateActiveDevice === true;
      // Device emphasis: inactive stations dim so the active one reads instantly.
      // Materials are shared within a station, so set opacity on the shared
      // materials directly instead of traversing every mesh every frame.
      const setStation = (station: THREE.Object3D, active: boolean) => {
        station.traverse((o) => {
          if (o instanceof THREE.Mesh) {
            const mats = Array.isArray(o.material) ? o.material : [o.material];
            for (const m of mats) {
              if (m instanceof THREE.MeshStandardMaterial) {
                m.transparent = isolate ? !active : false;
                m.opacity = isolate ? (active ? 1 : 0.35) : 1;
                m.depthWrite = isolate ? active : true;
              }
            }
          }
        });
      };
      setStation(chair, cfg.device === 'chair');
      setStation(wheel, cfg.device === 'wheel');
      setStation(rack, cfg.device === 'rack');
      setStation(coil, cfg.device === 'coil');
      setStation(mirror, cfg.device === 'mirror');
      setStation(darkness, cfg.device === 'darkness');

      // Reset transient device motion when the active technique changes so
      // a previous wheel spin / rack stretch never bleeds into the next one.
      if (lastDevice !== null && lastDevice !== cfg.device) {
        wheelRim.rotation.z = 0;
        wheelAngle = 0;
        crankRef.rotation.x = 0;
        windlass.rotation.x = 0;
        windlassAngle = 0;
        rackTop.position.x = 0;
        lever.rotation.y = 0;
        coil.rotation.y = 0;
      }
      lastDevice = cfg.device;

      if (cfg.device === 'wheel') {
        const pulse = Math.sin(elapsed * (Math.PI * 2 / Math.max(0.1, cfg.pulseInterval))) * 0.5 + 0.5;
        wheelAngle += dt * cfg.spinSpeed * (0.35 + 0.65 * pulse) * (0.6 + p);
        wheelRim.rotation.z = wheelAngle;
        wheelCrankRef.rotation.x = wheelAngle;
      }
      if (cfg.device === 'chair') {
        crankRef.rotation.x += dt * cfg.intensity * 1.2 * (0.6 + p);
        chair.scale.setScalar(1 + Math.sin(elapsed * 2.2) * 0.004 * cfg.intensity);
      } else {
        chair.scale.setScalar(1);
      }
      if (cfg.device === 'rack') {
        // The top board creeps outward as progress climbs — the windlass turns.
        const stretch = 0.12 * p * cfg.intensity;
        rackTop.position.x = stretch;
        windlassAngle = p * Math.PI * 2 * cfg.intensity;
        windlass.rotation.x = windlassAngle;
        lever.rotation.y = -0.3 * p;
      } else {
        rackTop.position.x = THREE.MathUtils.lerp(rackTop.position.x, 0, dt * 3);
        windlass.rotation.x = THREE.MathUtils.lerp(windlass.rotation.x, 0, dt * 3);
        lever.rotation.y = THREE.MathUtils.lerp(lever.rotation.y, 0, dt * 3);
      }
      if (cfg.device === 'coil') {
        coilLight.intensity = (1.6 + Math.sin(elapsed * 9) * 0.7) * (0.5 + p);
        coil.rotation.y += dt * 0.4;
      } else {
        coilLight.intensity = THREE.MathUtils.lerp(coilLight.intensity, 0.12, dt * 2);
      }
      if (cfg.device === 'mirror') {
        mirrorGlass.rotation.z = Math.sin(elapsed * 0.7) * 0.08;
      }
    },
    dispose() {
      for (let i = disposables.length - 1; i >= 0; i -= 1) {
        disposables[i].dispose();
      }
      disposables.length = 0;
    },
  };

  return stage;
}
