// @consolidated-by scripts/consolidate-tests.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = process.cwd();
const view = readFileSync(join(ROOT, 'src/components/ImperiumWorld3DView.tsx'), 'utf8');

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['W2-PALACE-01: throne dais, cased hall, controlled dome and staged Imperator', () => {
  // The camera sits three-quarter front-right, close enough that the subject
  // reads >150px tall without clipping the dome and without the Trial label.
  assert.ok(
    view.includes(
      "palace: { label: 'Imperial Palace & Holograms', pos: [2.75, 3.55, 3.6], target: [0.15, 2.75, -3.95] }",
    ),
  );
  // Imperator + guards stand on the front dais (world z −3.14 / −2.86),
  // not behind the old column row; the label is raised clear of the crown.
  assert.ok(view.includes('imperatorRig.root.position.set(0, 1.3, -3.14);'));
  assert.ok(view.includes("addDynLabel(imperatorRig.root, 'Imperator Aurelian', '#E0B04E', 2.6, '§0.1 Palace Throne');"));
  assert.ok(view.includes('guardRig.root.position.set(gx, 1.3, -2.86);'));
  assert.ok(view.includes('const palaceStageRef = useRef<{ bottom: number; top: number; x: number; z: number } | null>(null);'));
  assert.ok(view.includes('el.dataset.palaceSubjectHeight = String('));
  assert.ok(view.includes("data-palace-subject-visible={activeLandmark === 'palace' ? '1' : undefined}"));
  // Hall face: shared basalt ashlar texture (no new asset), pointed portal,
  // pilasters, lancets and cornice; the centre bay has no front column.
  assert.ok(view.includes("palaceHallFaceMat.name = 'palace_hall_face_untextured';"));
  assert.ok(view.includes('palaceHallFaceMat.map = texture;'));
  assert.ok(view.includes("palaceHallFaceMat.name = 'palace_hall_basalt_ashlar_textured';"));
  assert.ok(view.includes("containerRef.current?.setAttribute('data-palace-hall-ashlar', '1');"));
  assert.ok(view.includes('const makePalaceArch = (halfW: number, straightH: number, pointH: number) => {'));
  assert.ok(view.includes('const portalFill = new THREE.Mesh('));
  assert.ok(view.includes('const portalFrame = new THREE.Mesh('));
  assert.ok(view.includes('[-3.35, -2.3, 2.3, 3.35].forEach((px) => addPalaceColumn(px, 2.4));'));
  assert.ok(view.includes('for (let px = -3.0; px <= 3.0; px += 1.5) addPalaceColumn(px, -2.2);'));
  // A real high-backed throne with oxblood cushion + brass rails on a dais.
  assert.ok(view.includes('const throneGroup = new THREE.Group();'));
  assert.ok(view.includes("throneCushionMat.name = 'throne_oxblood_cushion';"));
  assert.ok(view.includes('throneSeatBase.position.set(0, 1.51, 1.95);'));
  assert.ok(view.includes('throneBack.position.set(0, 2.49, 1.5);'));
  // Porphyry becomes a bordered 4.4 × 2.0 inlay on a basalt top; the full-pile
  // repeat [2, 1.63] is gone.
  assert.ok(view.includes("palacePlinthTopMat.name = 'acropolis_plinth_basalt_top';"));
  assert.ok(view.includes('const palaceInlay = new THREE.Mesh('));
  assert.ok(view.includes('inlayTex.repeat.set(1, 0.46);'));
  assert.ok(view.includes("porphyryInlayMat.name = 'acropolis_plinth_imperial_porphyry_inlay';"));
  assert.ok(!view.includes('plinthTex.repeat.set(2, 1.63);'));
  // Dome: its own darker, less emissive brass instead of the shared bright
  // brass, so the measured crop falls under the W2-PALACE-01 luma gate.
  assert.ok(view.includes("palaceDomeMat.name = 'palace_dome_controlled_brass';"));
  assert.ok(view.includes('color: 0x51412d,'));
  assert.ok(view.includes('emissiveIntensity: 0.22,'));
  assert.ok(!view.includes('      brassMat,\n    );\n    palaceDome.position.set(0, 3.5, -0.3);'));
}],
  ['W2-PALACE-01: palace proof script measures the acceptance numbers', () => {
  const e2e = readFileSync(join(ROOT, 'tests/e2e/palace-throne.mjs'), 'utf8');
  assert.ok(e2e.includes('meanLuma <= 110'));
  assert.ok(e2e.includes('brightFraction < 0.05'));
  assert.ok(e2e.includes('subjectHeight >= 150'));
  assert.ok(e2e.includes('data-palace-subject-visible'));
  assert.ok(e2e.includes("docs/screenshots/palace-throne-live.png"));
}],
];


test('palaceStage.test.ts — 2 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'palaceStage.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
