import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

const read = (path: string) => readFile(new URL(`../../${path}`, import.meta.url), 'utf8');

test('the 3D Imperium has five Doctrinal Office pavilions, a landmark camera and office metadata', async () => {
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
  assert.ok(world.includes('addStaticLabel(officeGroup, meta.name, meta.color, 2.4, meta.latin);'));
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
});

test('office dossiers open the Arena Office Practica tab through App', async () => {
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
});
