// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

const read = (path: string) => readFile(new URL(`../../${path}`, import.meta.url), 'utf8');

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the 3D Imperium has five Doctrinal Office pavilions, a landmark camera and office metadata', async () => {
  const world = await read('src/components/ImperiumWorld3DView.tsx');
  assert.ok(world.includes("import { OFFICE_PRACTICE_IDS, officePracticeView } from '../game/officePractices';"));
  assert.ok(world.includes("| 'offices';"), 'the landmark union has offices');
  assert.ok(world.includes("offices: { label: 'Doctrinal Offices'"), 'Doctrinal Offices landmark button/camera');
  assert.ok(world.includes('type OfficeGlyph ='), 'office glyph shapes are declared');
  for (const id of ['eugenicist', 'chemist', 'psychiatrist', 'executioner', 'libitinarius']) {
    assert.ok(world.includes(`${id}: {`), `office world meta for ${id}`);
  }
  // Pin the plaza layout, visual identity and the dedicated per-office art plates
  // so the landmarks cannot silently drift out of the documented positions or lose their art.
  for (const [id, x, z, color, image] of [
    ['eugenicist', '-5.4', '2.7', '0x7ce0c9', 'officeEugenicistArt'],
    ['chemist', '-2.8', '4.0', '0xe6c7f5', 'officeChemistArt'],
    ['psychiatrist', '0', '4.4', '0x8fb7ff', 'officePsychiatristArt'],
    ['executioner', '2.8', '4.0', '0xf08e8e', 'officeExecutionerArt'],
    ['libitinarius', '5.4', '2.7', '0xd8b06a', 'officeLibitinariusArt'],
  ] as const) {
    const block = world.slice(world.indexOf(`  ${id}: {`), world.indexOf(`  ${id}: {`) + 500);
    assert.ok(block.includes(`x: ${x},`), `${id} pavilion x position`);
    assert.ok(block.includes(`z: ${z},`), `${id} pavilion z position`);
    assert.ok(block.includes(`colorNum: ${color},`), `${id} pavilion colour`);
    assert.ok(block.includes(`imagePath: ASSET_PATHS.${image},`), `${id} dossier image plate`);
  }
  for (const oldArt of ['loreEugenicist', 'loreChemistViceVaults', 'loreMedicusAnimiAsylum', 'loreDamnatioAdBestias', 'loreLibitinariusMortuary']) {
    assert.equal(world.includes(`imagePath: ASSET_PATHS.${oldArt},`), false, `old lore plate ${oldArt} is no longer used for the pavilions`);
  }
  assert.ok(
    world.includes("offices: { label: 'Doctrinal Offices', pos: [0, 7.2, 13.5], target: [0, 0.4, 2.6] },"),
    'offices landmark camera position and target'
  );
  assert.ok(world.includes('OFFICE_PRACTICE_IDS.forEach((officeId) => {'), 'offices are iterated from the canonical list');
  assert.ok(world.includes('const view = officePracticeView(campaign, officeId);'));
  assert.ok(world.includes('id: `entity_office_${officeId}`'));
  assert.ok(world.includes("name: `Office of the ${view.name}`"));
  assert.ok(world.includes("subtitle: `${view.latin} · ${held ? 'Your Office' : 'Not currently held'}`"));
  assert.ok(world.includes("category: 'Doctrinal Office'"));
  assert.ok(world.includes('actionLabel: \'Open Office Practica\''));
  assert.ok(world.includes("actionTarget: { kind: 'office_practice' }"));
  assert.ok(world.includes("imagePath: world.imagePath"));
  assert.ok(world.includes('position: [world.x, 0, world.z]'));
  assert.ok(world.includes('view.subjects.length'));
  assert.ok(world.includes('| { kind: \'office_practice\' };'));

  assert.ok(world.includes('// ==================== 5b. DOCTRINAL OFFICES — THE FIVE PLAYABLE PAVILIONS ===================='));
  assert.ok(world.includes('const officeGroup = new THREE.Group();'));
  assert.ok(world.includes('officeGroup.position.set(meta.x, 0, meta.z);'));
  assert.ok(world.includes('new THREE.CylinderGeometry(0.78, 0.92, 0.16'));
  assert.ok(world.includes('new THREE.BoxGeometry(0.5, 0.95, 0.5)'));
  assert.ok(world.includes('new THREE.OctahedronGeometry(0.3, 0)'));
  assert.ok(world.includes('new THREE.IcosahedronGeometry(0.3, 0)'));
  assert.ok(world.includes('new THREE.SphereGeometry(0.27'));
  assert.ok(world.includes('new THREE.ConeGeometry(0.28, 0.52, 4)'));
  assert.ok(world.includes('new THREE.BoxGeometry(0.4, 0.4, 0.4)'));
  assert.ok(world.includes('addStaticLabel(officeGroup, meta.name, meta.color, 2.85, meta.latin);'));
  assert.ok(world.includes('attachPickableTo(staticPickables, officeGroup, `entity_office_${officeId}`);'));
  assert.ok(world.includes('scene.add(officeGroup);'));

  assert.ok(world.includes("offices: heldPlayableOffice"), 'landmark camera prefers the held playable office');
  assert.ok(world.includes('const heldPlayableOffice = OFFICE_PRACTICE_IDS.find('));
  assert.ok(world.includes(": 'entity_office_eugenicist',"), 'unheld/other offices fall back to the eugenicist pavilion');
  assert.ok(world.includes("data-testid=\"world3d-offices\""));
  assert.ok(world.includes('data-testid={`world3d-office-chip-${officeId}`}'));
  assert.ok(world.includes('jumpToLandmark(\'offices\');'));
  assert.ok(world.includes('setSelectedEntityId(`entity_office_${officeId}`);'));
  assert.ok(world.includes('· Your office'));
}],
  ['office pavilions animate their sigil crests and the dossier shows the office crest', async () => {
  const world = await read('src/components/ImperiumWorld3DView.tsx');
  assert.ok(world.includes("import { OFFICE_CRESTS } from '../game/officeCrests';"), 'world imports the wave 22 crests');

  // Office pavilion animation registry.
  assert.ok(world.includes('const officeAnimations: Array<{'), 'officeAnimations registry is declared');
  assert.ok(world.includes('pivot: THREE.Group;'));
  assert.ok(world.includes('ring: THREE.Mesh;'));
  assert.ok(world.includes('const glyphPivot = new THREE.Group();'), 'glyph is parented to a pivot group');
  assert.ok(world.includes('glyphPivot.position.y = 1.62;'), 'glyph pivot sits at y 1.62');
  assert.ok(world.includes('glyphPivot.add(glyph);'));

  // Sigil ring torus around the glyph.
  assert.ok(world.includes('const sigilRing = new THREE.Mesh('), 'sigil ring mesh is declared');
  assert.ok(world.includes('new THREE.TorusGeometry(0.56, 0.022, isSoftwareGl ? 3 : 6, isSoftwareGl ? 12 : 28)'), 'sigil ring torus dimensions pinned');
  assert.ok(world.includes('new THREE.MeshBasicMaterial({\n          color: meta.colorNum,'), 'sigil ring takes the office colour');
  assert.ok(world.includes('sigilRing.rotation.x = Math.PI / 2;'), 'sigil ring lies flat');
  assert.ok(world.includes('sigilRing.position.y = 1.22;'), 'sigil ring sits at y 1.22');
  assert.ok(world.includes('officeGroup.add(sigilRing);'));
  assert.ok(world.includes('pivot: glyphPivot,\n        ring: sigilRing,'), 'registry wires the glyph pivot and ring');

  // Animation loop driven by holoRate/reducedMotion.
  assert.ok(world.includes('for (const sigil of officeAnimations) {'), 'animation loop walks the office registrations');
  assert.ok(world.includes('sigil.pivot.rotation.y = simElapsed * sigil.spin * holoRate + sigil.phase;'));
  assert.ok(world.includes('sigil.pivot.position.y ='), 'pivot bobs');
  assert.ok(world.includes('1.62 + Math.sin(simElapsed * 1.6 + sigil.phase) * 0.07 * (reducedMotion ? 0.2 : 1);'));
  assert.ok(world.includes('sigil.pivot.position.y = sigilBob + ((sigil.baseY ?? 1.62) - 1.62);'));
  assert.ok(world.includes('eugenicistGlyphPivot.position.set(-0.62, 2.95, -0.26)'), 'the Eugenecist hall carries the fifth sigil above its vat');
  assert.ok(world.includes('baseY: 2.95'), 'the vat sigil bobs at its own height');
  assert.ok(world.includes('sigil.ring.rotation.z = simElapsed * 0.45 * sigil.direction * holoRate;'));
  assert.ok(world.includes('sigil.ring.scale.setScalar('), 'ring breathes by scale');
  assert.ok(world.includes('reducedMotion ? 0.2 : 1') && world.includes('holoRate'), 'motion slows with reduced motion');
  assert.ok(world.includes('const holoRate = reducedMotion ? 0.25 : 1.0;'));

  // Dossier crest for selected office entities, bottom-left over the portrait.
  assert.ok(world.includes('data-testid="world3d-office-dossier-crest"'));
  assert.ok(world.includes("const crest = OFFICE_CRESTS[officeId];"), 'dossier looks up the crest');
  assert.ok(world.includes("selectedEntity.id.startsWith('entity_office_')"), 'crest only renders for office entities');
  assert.ok(world.includes('absolute bottom-2.5 left-2.5 h-20 w-20 rounded-full'), 'dossier crest anchored bottom-left');
  const dossierCrestStart = world.indexOf('data-testid="world3d-office-dossier-crest"');
  const dossierCrest = world.slice(Math.max(0, dossierCrestStart - 400), dossierCrestStart + 400);
  assert.ok(dossierCrest.includes('src={crest}'), 'dossier crest uses the resolved crest path');
  assert.ok(dossierCrest.includes('aria-hidden="true"'));
}],
  ['office dossiers open the Arena Office Practica tab through App', async () => {
  const world = await read('src/components/ImperiumWorld3DView.tsx');
  assert.ok(world.includes('onOpenOfficePractica?: () => void;'));
  assert.ok(world.includes('if (act.kind === \'office_practice\') {'));
  assert.ok(world.includes('if (onOpenOfficePractica) onOpenOfficePractica();'));
  assert.ok(world.includes("else onNavigateTheater('polity');"));
  const app = await read('src/App.tsx');
  assert.match(app, /<ImperiumWorld3DView[\s\S]{0,900}onOpenOfficePractica=\{\(\) => \{/);
  const handler = app.slice(
    app.indexOf('onOpenOfficePractica={() => {'),
    app.indexOf('onOpenOfficePractica={() => {') + 500
  );
  assert.ok(handler.includes('setGuidePolityTab(null);'));
  assert.ok(handler.includes("window.setTimeout(() => setGuidePolityTab('arena'), 0);"));
  assert.ok(handler.includes("setTheater('polity');"));
}],
];



test('world3dOfficesUi.test.ts — 3 cases', async () => {
  const failures: Array<{ caseName: string; error: unknown }> = [];
  for (const [caseName, run] of CASES) {
    try {
      await run();
    } catch (error) {
      failures.push({ caseName, error });
    }
  }
  if (failures.length === 0) return;
  const lines = failures.map(({ caseName, error }) => {
    const message = error instanceof Error ? error.message : String(error);
    return "  - " + caseName + ": " + message;
  });
  throw new Error(
    failures.length + " of " + CASES.length + " case(s) failed in " + 'world3dOfficesUi.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
