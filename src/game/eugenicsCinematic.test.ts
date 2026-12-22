import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (rel: string) => readFile(path.join(here, '..', rel), 'utf8');

test("the Eugenecist's operating theatre runs four visible beats with a named fallen and progeny", async () => {
  const comp = await read('components/EugenicsExperiment3D.tsx');

  assert.ok(comp.includes('const PHASE_AT = { charge: 2.4, fallen: 5.0, born: 7.6 } as const;'), 'phase timings');
  assert.ok(comp.includes("const PHASE_ORDER: EugenicsPhase[] = ['prep', 'charge', 'fallen', 'born'];"), 'phase order');
  assert.ok(comp.includes("prep: 'THE BINDING'"));
  assert.ok(comp.includes("charge: 'THE TRANSFUSION'"));
  assert.ok(comp.includes("fallen: 'THE FALLEN'"));
  assert.ok(comp.includes("born: 'THE PROGENY'"));

  assert.ok(comp.includes('data-testid="eugenics-fallen-card"'), 'fallen card exists');
  assert.ok(comp.includes('data-testid="eugenics-fallen-name"'), 'fallen card names the victim');
  assert.ok(comp.includes("mode === 'sentient' && (phase === 'fallen' || phase === 'born')"), 'fallen card is sentient-only');
  assert.ok(comp.includes('data-testid="eugenics-progeny-card"'), 'progeny card exists');
  assert.ok(comp.includes('data-testid="eugenics-progeny-name"'), 'progeny card names the newborn');
  assert.ok(comp.includes('data-testid="eugenics-phase-line"'), 'narrative line exists');
  assert.ok(comp.includes('data-testid="eugenics-canvas-wrap"'), 'the 3D canvas wrapper is exposed to tests');

  assert.ok(comp.includes("'/models/eugenicist_magister_generis.glb'"), 'the Magister Generis office GLB is the operator');
  assert.ok(comp.includes('data-eugenicist-loaded'), 'the operator-load flag is set for the E2E');
  assert.equal(comp.includes('setEugenicsCinematic'), false, 'the visual component never mutates campaign state');
  assert.equal(comp.includes('hybridBreedSentient'), false, 'the visual component does not call the deterministic engine');
  assert.equal(comp.includes('crossBreedBeasts'), false, 'the visual component does not call the deterministic engine');
});

test('App opens the operating theatre for both the sentient hybrid and the beast cross-breed', async () => {
  const app = await read('App.tsx');
  assert.ok(app.includes("import { EugenicsExperiment3D, type EugenicsCinematicScene } from './components/EugenicsExperiment3D';"));
  assert.ok(app.includes('const [eugenicsCinematic, setEugenicsCinematic] = useState<EugenicsCinematicScene | null>(null);'));

  const crossStart = app.indexOf('onCrossBreedBeasts={(a, b) => {');
  const crossEnd = app.indexOf('onSellBeast={', crossStart);
  assert.ok(crossStart > 0 && crossEnd > crossStart, 'cross-breed handler exists');
  const cross = app.slice(crossStart, crossEnd);
  assert.ok(cross.includes('crossBreedBeasts(campaign, a, b)'));
  assert.ok(cross.includes("mode: 'beast'"));
  assert.ok(cross.includes('cost: 350'));
  assert.ok(cross.includes('setEugenicsCinematic({'), 'cross-breed opens the theatre');

  const hybridStart = app.indexOf('onHybridBreedSentient={(beastId, targetId, kind) => {');
  const hybridEnd = app.indexOf('onCloneBeast={', hybridStart);
  assert.ok(hybridStart > 0 && hybridEnd > hybridStart, 'sentient hybrid handler exists');
  const hybrid = app.slice(hybridStart, hybridEnd);
  assert.ok(hybrid.includes('hybridBreedSentient(campaign, beastId, targetId, kind)'));
  assert.ok(hybrid.includes("mode: 'sentient'"));
  assert.ok(hybrid.includes('subjectKind: kind'));
  assert.ok(hybrid.includes('cost: 300'));
  assert.ok(hybrid.includes('ethicsDelta: -18'));
  assert.ok(hybrid.includes('tyrannyDelta: 5'));
  assert.ok(hybrid.includes('setEugenicsCinematic({'), 'the sentient hybrid opens the theatre');

  assert.ok(app.includes('{eugenicsCinematic && ('));
  assert.ok(app.includes('<EugenicsExperiment3D {...eugenicsCinematic} onClose={() => setEugenicsCinematic(null)} />'));
});

test('the eugenics E2E covers slave, heir and beast × beast, captures the fallen and progeny, and checks persistence', async () => {
  const e2e = await read('../tests/e2e/eugenics-cinematic.mjs');
  assert.ok(e2e.includes("'Hybrid w/ Slave'"));
  assert.ok(e2e.includes("'Hybrid w/ Heir'"));
  assert.ok(e2e.includes("'Cross-Breed'"));
  assert.ok(e2e.includes('eugenics-cinematic'));
  assert.ok(e2e.includes('eugenics-fallen-name'));
  assert.ok(e2e.includes('eugenics-progeny-name'));
  assert.ok(e2e.includes('data-eugenicist-loaded'));
  assert.ok(e2e.includes('Aelia the Bound'));
  assert.ok(e2e.includes('Caius Corvus'));
  assert.ok(e2e.includes('/^Chimera/'));
  assert.ok(e2e.includes('eugenics-fallen-live.png'));
  assert.ok(e2e.includes('eugenics-progeny-live.png'));
  assert.ok(e2e.includes('slave_e2e_aelia'));
  assert.ok(e2e.includes('heir_e2e_caius'));
});
