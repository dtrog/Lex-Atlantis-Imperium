import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  ActorAnimController,
  ArticulatedActorRig,
  CombatVfxManager,
  buildArticulatedBeast,
  buildArticulatedHumanoid,
  createActorAnimController,
} from './scene3d';
import { COMBAT_ABILITIES } from '../game/data';
import { getReachableTiles, manhattan } from '../game/combatEngine';
import type { CampaignState, CombatState } from '../game/types';
import { CinematicOverlay } from './CinematicOverlay';

/**
 * CombatArena3D — a turn-based 3D visualization of the existing tactical combat.
 * It reuses the scene3d articulated rigs + actor animator + combat VFX. The
 * combat itself is unchanged: the same action points, the same step-by-step
 * turns, the same enemy AI. This component only replaces the flat grid with a
 * 3D arena, while keeping selectable actions and an End-Turn control.
 */

interface CombatArena3DProps {
  combat: CombatState;
  campaign: CampaignState;
  onExecuteMove: (unitId: string, x: number, y: number) => void;
  onExecuteAbility: (unitId: string, abilityId: string, x: number, y: number) => void;
  onEndTurn: () => void;
  onConcludeCombat: () => void;
}

interface SceneCtx {
  scene: THREE.Scene;
  vfx: CombatVfxManager;
  actors: Map<string, ArenaActor>;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  container: HTMLDivElement;
}

interface ArenaActor {
  rig: ArticulatedActorRig;
  ctrl: ActorAnimController;
  current: THREE.Vector3;
  target: THREE.Vector3;
  isBeast: boolean;
  markers: THREE.Object3D[];
}

const gridToWorld = (x: number, y: number): THREE.Vector3 =>
  new THREE.Vector3((x - 2) * 2.4, 0, (y - 2) * 2.4);

const isBeastUnit = (unitId: string, roleTag: string, name: string): boolean =>
  unitId.startsWith('pet_') || /lion|beast|hound|panther|wolf|venatio/i.test(`${roleTag} ${name}`);

const PLAYER_ARMOR = 0xf2c45a;
const PLAYER_CLOAK = 0x2c4a4a;
const ENEMY_ARMOR = 0xa8202c;
const ENEMY_CLOAK = 0x20141a;

const MISSION_TITLES: Record<string, string> = {
  gladiator_games: 'Amphitheatrum Atlantidis',
  vetting_duel: 'Gladiatorum Sodalitas',
  brawl: 'Under-Forum Brawl',
  siege: 'Tactical Siege',
  assassination: 'Covert Strike',
};

/** A camera-facing "ENEMY" billboard plus a red base disc to mark hostiles. */
function buildEnemyMarkers(): THREE.Object3D[] {
  const markers: THREE.Object3D[] = [];

  // Filled red disc under the enemy's feet (unmissable).
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(1.0, 40),
    new THREE.MeshBasicMaterial({ color: 0xff4438, transparent: true, opacity: 0.65, depthWrite: false })
  );
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.05;
  disc.renderOrder = 2;
  markers.push(disc);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.05, 0.08, 8, 40),
    new THREE.MeshBasicMaterial({ color: 0xff6b5e })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.07;
  ring.renderOrder = 2;
  markers.push(ring);

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const g = canvas.getContext('2d')!;
  g.fillStyle = 'rgba(12,8,10,0.9)';
  g.fillRect(0, 0, 256, 64);
  g.strokeStyle = '#ff4438';
  g.lineWidth = 5;
  g.strokeRect(3, 3, 250, 58);
  g.font = 'bold 34px Cinzel, Georgia, serif';
  g.fillStyle = '#ff6b5e';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('ENEMY', 128, 34);
  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.LinearFilter;
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false })
  );
  sprite.scale.set(2.6, 0.65, 1);
  sprite.position.y = 2.6;
  sprite.renderOrder = 3;
  markers.push(sprite);

  return markers;
}

/** A gold base disc to mark the player-controlled sovereign. */
function buildHeroMarker(): THREE.Object3D[] {
  const markers: THREE.Object3D[] = [];
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(0.95, 40),
    new THREE.MeshBasicMaterial({ color: 0xd4a44a, transparent: true, opacity: 0.5, depthWrite: false })
  );
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.05;
  disc.renderOrder = 2;
  markers.push(disc);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.0, 0.07, 8, 40),
    new THREE.MeshBasicMaterial({ color: 0xf5dba0 })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.07;
  ring.renderOrder = 2;
  markers.push(ring);
  return markers;
}

function disposeObject3D(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    const mat = (mesh as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
    if (Array.isArray(mat)) mat.forEach(disposeMaterial);
    else if (mat) disposeMaterial(mat);
  });
}

/**
 * Materials own GPU-side textures: `Material.dispose()` does not release a
 * `map`/`emissiveMap`/`alphaMap`. The ENEMY marker above is a per-actor
 * CanvasTexture, so unmounting combat used to drop the material but leak the
 * texture. Dispose the maps first, then the material.
 */
function disposeMaterial(mat: THREE.Material): void {
  const textured = mat as THREE.MeshStandardMaterial;
  textured.map?.dispose();
  textured.emissiveMap?.dispose();
  textured.alphaMap?.dispose();
  mat.dispose();
}

export const CombatArena3D: React.FC<CombatArena3DProps> = ({
  combat,
  campaign,
  onExecuteMove,
  onExecuteAbility,
  onEndTurn,
  onConcludeCombat,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<SceneCtx | null>(null);
  const lastSeqRef = useRef<number>(-1);
  const clickEnemyRef = useRef<(id: string) => void>(() => {});

  const [selectedUnitId, setSelectedUnitId] = useState<string>('hero');
  const [selectedAbilityId, setSelectedAbilityId] = useState<string | null>(null);
  const [moveMode, setMoveMode] = useState<boolean>(false);

  const playerUnits = combat.units.filter((u) => u.faction === 'player' && u.hp > 0);
  const enemyUnits = combat.units.filter((u) => u.faction === 'enemy' && u.hp > 0);
  // Only the sovereign is player-controlled; allied NPCs fight autonomously.
  const npcUnits = playerUnits.filter((u) => u.controller === 'npc');
  const controllableUnits = playerUnits.filter((u) => u.controller !== 'npc');
  const selectedUnit = controllableUnits.find((u) => u.id === selectedUnitId) ?? controllableUnits[0];

  // --- Three.js scene lifecycle -------------------------------------------------
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0a0c);
    scene.fog = new THREE.Fog(0x0b0a0c, 18, 46);

    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 120);
    camera.position.set(6, 9, 10);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // Lights
    const hemi = new THREE.HemisphereLight(0xffffff, 0x1a1620, 0.9);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfff2d8, 2.4);
    key.position.set(8, 14, 6);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x3ee8d2, 0.7);
    rim.position.set(-6, 4, -8);
    scene.add(rim);

    // Arena floor
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(26, 26),
      new THREE.MeshStandardMaterial({ color: 0x15111a, roughness: 0.95 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const grid = new THREE.GridHelper(26, 12, 0x3a343b, 0x241f26);
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).opacity = 0.35;
    grid.position.y = 0.01;
    scene.add(grid);

    const vfx = new CombatVfxManager(scene);
    const actors = new Map<string, ArenaActor>();
    sceneRef.current = { scene, vfx, actors, camera, renderer, container } as SceneCtx;

    let raf = 0;
    let last = performance.now();
    const clock = { elapsed: 0 };

    const render = (now: number) => {
      raf = requestAnimationFrame(render);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      clock.elapsed += dt;

      for (const actor of actors.values()) {
        actor.rig.root.position.lerp(actor.target, Math.min(1, dt * 8));
        actor.ctrl.update(dt, clock.elapsed, false);
      }
      vfx.update(dt, false);
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(render);

    const resize = () => {
      const w = container.clientWidth || 1;
      const h = container.clientHeight || 1;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.display = 'block';
    };
    // Defer the first sizing until after layout, then observe the container.
    const firstResize = requestAnimationFrame(resize);
    const observer = new ResizeObserver(() => resize());
    observer.observe(container);
    window.addEventListener('resize', resize);

    // Point-and-click: clicking an enemy actor targets it (attack or move).
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const onPointerDown = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);
      const enemyRoots = Array.from(actors.values())
        .filter((a) => a.rig.root.userData?.faction === 'enemy')
        .map((a) => a.rig.root);
      const hits = raycaster.intersectObjects(enemyRoots, true);
      if (hits.length > 0) {
        let obj: THREE.Object3D | null = hits[0].object;
        while (obj && !obj.userData?.unitId) obj = obj.parent;
        const unitId = obj?.userData?.unitId as string | undefined;
        if (unitId) clickEnemyRef.current(unitId);
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);

    return () => {
      cancelAnimationFrame(firstResize);
      cancelAnimationFrame(raf);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      observer.disconnect();
      window.removeEventListener('resize', resize);
      for (const actor of actors.values()) {
        actor.markers.forEach((m) => {
          if (m.parent) m.parent.remove(m);
          disposeObject3D(m);
        });
        actor.rig.dispose();
      }
      vfx.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) container.removeChild(renderer.domElement);
    };
  }, []);

  // --- Actor sync + action-event animation --------------------------------------
  useEffect(() => {
    const ctx = sceneRef.current;
    if (!ctx) return;
    const { actors, vfx } = ctx;

    // Remove actors for dead/missing units.
    for (const [id, actor] of actors.entries()) {
      if (!combat.units.some((u) => u.id === id && u.hp > 0)) {
        actor.markers.forEach((m) => {
          if (m.parent) m.parent.remove(m);
          disposeObject3D(m);
        });
        actor.rig.dispose();
        actors.delete(id);
      }
    }

    // Ensure one actor per living unit; update target positions.
    for (const unit of combat.units) {
      if (unit.hp <= 0) continue;
      let actor = actors.get(unit.id);
      if (!actor) {
        try {
          const beast = isBeastUnit(unit.id, unit.roleTag, unit.name);
          const rig = beast
            ? buildArticulatedBeast({ archetype: 'arena_lion', scale: 1.0 })
            : buildArticulatedHumanoid({
                armorColor: unit.faction === 'player' ? PLAYER_ARMOR : ENEMY_ARMOR,
                cloakColor: unit.faction === 'player' ? PLAYER_CLOAK : ENEMY_CLOAK,
                hasHoloHalo: unit.faction === 'player',
              });
          rig.root.position.copy(gridToWorld(unit.x, unit.y));
          rig.root.castShadow = true;
          rig.root.userData = { unitId: unit.id, faction: unit.faction };
          const ctrl = createActorAnimController(rig, { phaseOffset: (Math.random() * 0.6) });
          const markers: THREE.Object3D[] = [];
          if (unit.faction === 'enemy') {
            const enemyMarkers = buildEnemyMarkers();
            enemyMarkers.forEach((m) => rig.root.add(m));
            markers.push(...enemyMarkers);
          } else if (unit.faction === 'player' && unit.controller !== 'npc') {
            const heroMarkers = buildHeroMarker();
            heroMarkers.forEach((m) => rig.root.add(m));
            markers.push(...heroMarkers);
          }
          actor = {
            rig,
            ctrl,
            current: gridToWorld(unit.x, unit.y),
            target: gridToWorld(unit.x, unit.y),
            isBeast: beast,
            markers,
          };
          sceneRef.current!.scene.add(rig.root);
          actors.set(unit.id, actor);
        } catch (err) {
          // A single malformed rig must not hide the whole arena.
          console.warn(`[CombatArena3D] failed to build actor ${unit.id}`, err);
          continue;
        }
      }
      actor.target.copy(gridToWorld(unit.x, unit.y));
    }

    // Frame the camera to fit all living units.
    const alive = combat.units.filter((u) => u.hp > 0).map((u) => gridToWorld(u.x, u.y));
    if (alive.length > 0 && ctx.camera) {
      const cx = alive.reduce((s, p) => s + p.x, 0) / alive.length;
      const cz = alive.reduce((s, p) => s + p.z, 0) / alive.length;
      const spread = Math.max(4, ...alive.map((p) => Math.hypot(p.x - cx, p.z - cz)));
      const dist = spread * 1.9 + 7;
      ctx.camera.position.set(cx + dist * 0.45, dist * 0.8, cz + dist * 0.55);
      ctx.camera.lookAt(cx, 0, cz);
      ctx.camera.updateProjectionMatrix();
    }

    // Apply new action events.
    if (combat.lastActionSeq !== lastSeqRef.current) {
      lastSeqRef.current = combat.lastActionSeq ?? -1;
      for (const ev of combat.lastActionEvents ?? []) {
        const actor = actors.get(ev.unitId);
        const targetActor = ev.targetUnitId ? actors.get(ev.targetUnitId) : undefined;
        switch (ev.kind) {
          case 'move':
            actor?.ctrl.setState('move');
            break;
          case 'attack': {
            actor?.ctrl.setState('attack', { variant: 'slash' });
            if (actor && targetActor) {
              const from = actor.rig.root.position.clone().add(new THREE.Vector3(0, 1.4, 0));
              const to = targetActor.rig.root.position.clone().add(new THREE.Vector3(0, 1.2, 0));
              vfx.spawnProjectile({ from, to, color: 0xff9442, arcHeight: 1.2, spawnHitBurstOnImpact: true });
            } else if (actor) {
              vfx.spawnSlashArc({ origin: actor.rig.root.position.clone().add(new THREE.Vector3(0, 1.3, 0)), color: 0xff9442, scale: 1.2 });
            }
            break;
          }
          case 'hit':
            actor?.ctrl.setState('hit');
            if (actor) {
              vfx.spawnHitBurst({ position: actor.rig.root.position.clone().add(new THREE.Vector3(0, 1.2, 0)), color: 0xff4438 });
            }
            break;
          case 'defeat':
            actor?.ctrl.setState('defeat');
            break;
          default:
            break;
        }
      }
    }
  }, [combat]);

  // --- Action handlers -----------------------------------------------------------
  const chooseAbility = (abilityId: string) => {
    setSelectedAbilityId(abilityId);
    setMoveMode(false);
  };
  const chooseMove = () => {
    setMoveMode(true);
    setSelectedAbilityId(null);
  };
  const clickEnemy = (enemyId: string) => {
    const enemy = enemyUnits.find((u) => u.id === enemyId);
    if (!enemy || !selectedUnit) return;
    if (moveMode) {
      const reachable = getReachableTiles(selectedUnit, combat);
      if (reachable.length > 0) {
        const best = reachable.reduce((a, b) =>
          manhattan(b.x, b.y, enemy.x, enemy.y) < manhattan(a.x, a.y, enemy.x, enemy.y) ? b : a
        );
        onExecuteMove(selectedUnit.id, best.x, best.y);
      }
      setMoveMode(false);
      return;
    }
    // Point-and-click attack: use the chosen ability, or default to the first.
    const abilityId =
      selectedAbilityId && selectedUnit.abilityIds.includes(selectedAbilityId)
        ? selectedAbilityId
        : selectedUnit.abilityIds[0];
    if (abilityId) {
      onExecuteAbility(selectedUnit.id, abilityId, enemy.x, enemy.y);
      setSelectedAbilityId(null);
    }
  };
  clickEnemyRef.current = clickEnemy;

  const selectedAbilities = selectedUnit
    ? selectedUnit.abilityIds.map((id) => COMBAT_ABILITIES[id]).filter(Boolean)
    : [];

  const xpIntoLevel = campaign.xp % 150;
  const xpPct = Math.round((xpIntoLevel / 150) * 100);
  const missionTitle = MISSION_TITLES[combat.missionType] ?? 'Tactical Engagement';

  return (
    <div data-testid="combat-arena-3d" className="relative w-full h-full min-h-[480px] bg-[#0B0A0C] select-none">
      <div ref={containerRef} className="absolute inset-0" />
      <CinematicOverlay intensity={0.62} />
      {/* Arena banner */}
      <div className="absolute top-2 left-1/2 -translate-x-1/2 z-10 pointer-events-none">
        <div className="bg-[#0B0A0C]/85 border border-[#3B322B] rounded px-3 py-1 font-display text-[11px] uppercase tracking-[0.25em] text-[#C89B54]">
          {missionTitle}
        </div>
      </div>

      {/* HUD */}
      <div className="absolute top-2 left-2 right-2 flex flex-wrap items-start gap-2 z-10 pointer-events-none">
        <div className="pointer-events-auto bg-[#0B0A0C]/92 border border-[#3B322B] rounded px-2 py-1.5 text-[11px] font-mono-num text-[#C6BAA6]">
          {combat.phase === 'victory'
            ? 'Victory — all enemies defeated'
            : combat.phase === 'defeat'
              ? 'Defeat — the hero has fallen'
              : combat.phase === 'player'
                ? `Your Turn · Cycle ${combat.turn}`
                : 'Enemy Turn…'}
        </div>
        {combat.phase === 'player' && (
          <div className="pointer-events-auto bg-[#2B1517]/92 border border-[#732B2B] rounded px-2 py-1.5 text-[11px] font-mono-num text-[#F08E8E]">
            Enemies remaining: <strong>{enemyUnits.length}</strong> · Click a red <strong>ENEMY</strong> to attack{moveMode ? ' · Move mode: click to advance' : ''}
          </div>
        )}
        <div className="pointer-events-auto ml-auto bg-[#0B0A0C]/92 border border-[#3B322B] rounded px-2.5 py-1.5 text-right">
          <div className="text-[11px] font-mono-num text-[#C6BAA6]">
            Level <strong className="text-[#F5DBA0]">{campaign.level}</strong>
            {campaign.skillPoints > 0 && <span className="ml-2 text-[#7CE0C9]">+{campaign.skillPoints} SP</span>}
          </div>
          <div className="w-28 h-1.5 bg-[#0F0D12] rounded overflow-hidden mt-1">
            <div className="h-full bg-[#D4A44A]" style={{ width: `${xpPct}%` }} />
          </div>
          <div className="text-[9px] font-mono-num text-[#8B7B63] mt-0.5">{campaign.xp} XP</div>
        </div>
      </div>

      <div className="absolute bottom-2 left-2 right-2 z-10 space-y-2">
        {/* Battle resolution */}
        {combat.phase !== 'player' && (
          <button
            type="button"
            onClick={onConcludeCombat}
            className={`w-full px-4 py-3 rounded text-sm font-display font-bold uppercase tracking-wider ${
              combat.phase === 'victory'
                ? 'bg-[#D4A44A] text-[#0D0B0E] hover:bg-[#E4B860]'
                : 'bg-[#732B2B] text-[#F5DBA0] hover:bg-[#8C3B3B]'
            }`}
          >
            {combat.phase === 'victory' ? 'Victory — Claim Loot & Continue' : 'Defeat — Retreat to War Table'}
          </button>
        )}

        {/* Unit tabs — the sovereign is controllable; allies fight autonomously */}
        {combat.phase === 'player' && (
          <div className="flex flex-wrap gap-1.5 items-center">
            {controllableUnits.map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => {
                  setSelectedUnitId(u.id);
                  setSelectedAbilityId(null);
                  setMoveMode(false);
                }}
                className={`px-2.5 py-1.5 rounded text-[11px] font-display uppercase border ${
                  selectedUnit?.id === u.id
                  ? 'bg-[#251E18] border-[#E0B04E] text-[#F5DBA0]'
                  : 'bg-[#121016] border-[#2E3142] text-[#A4AEBF]'
              }`}
              >
                {u.name} · AP {u.ap}/{u.maxAp} · HP {u.hp}/{u.maxHp}
              </button>
            ))}
            {npcUnits.map((u) => (
              <div
                key={u.id}
                title="Allied NPC — fights autonomously"
                className="px-2.5 py-1.5 rounded text-[11px] font-display uppercase border border-[#2E3142]/60 bg-[#0F1116] text-[#8B95A8]"
              >
                {u.name} · AUTO · HP {u.hp}/{u.maxHp}
              </div>
            ))}
          </div>
        )}

        {/* Actions */}
        {combat.phase === 'player' && (
          <>
        <div className="flex flex-wrap items-center gap-1.5">
          {selectedAbilities.map((ability) => {
            const inRange = selectedUnit && enemyUnits.some((e) => manhattan(selectedUnit.x, selectedUnit.y, e.x, e.y) <= ability.range);
            return (
              <button
                key={ability.id}
                type="button"
                disabled={selectedUnit && (selectedUnit.ap < ability.apCost)}
                onClick={() => chooseAbility(ability.id)}
                className={`px-2.5 py-1.5 rounded text-[11px] font-display uppercase border ${
                  selectedAbilityId === ability.id
                    ? 'bg-[#2B1517] border-[#B83232] text-[#F08E8E]'
                    : 'bg-[#121016] border-[#342C26] text-[#EAE1D0]'
                } disabled:opacity-40`}
              >
                {ability.name} ({ability.apCost} AP{!inRange && selectedUnit ? ' · out of range' : ''})
              </button>
            );
          })}
          <button
            type="button"
            onClick={chooseMove}
            className={`px-2.5 py-1.5 rounded text-[11px] font-display uppercase border ${
              moveMode ? 'bg-[#142622] border-[#3DA68F] text-[#7CE0C9]' : 'bg-[#121016] border-[#342C26] text-[#EAE1D0]'
            }`}
          >
            Move
          </button>
          <button
            type="button"
            onClick={onEndTurn}
            disabled={combat.phase !== 'player'}
            className="ml-auto px-3 py-1.5 rounded bg-[#D4A44A] text-[#0D0B0E] font-display font-bold text-[11px] uppercase tracking-wider hover:bg-[#E4B860] disabled:opacity-40"
          >
            End Turn
          </button>
        </div>

        {/* Targets */}
        {(moveMode || selectedAbilityId) && (
          <div className="flex flex-wrap gap-1.5">
            <span className="text-[10px] font-mono-num uppercase text-[#A39887] py-1">
              {moveMode ? 'Choose a target to advance toward:' : 'Choose a target:'}
            </span>
            {enemyUnits.map((e) => (
              <button
                key={e.id}
                type="button"
                onClick={() => clickEnemy(e.id)}
                className="px-2.5 py-1 rounded text-[11px] font-display uppercase border border-[#732B2B] bg-[#2B1517] text-[#F08E8E] hover:border-[#B83232]"
              >
                {e.name} · HP {e.hp}
              </button>
            ))}
          </div>
        )}
          </>
        )}
      </div>
    </div>
  );
};
