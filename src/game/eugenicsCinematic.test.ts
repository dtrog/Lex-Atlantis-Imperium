// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (rel: string) => readFile(path.join(here, '..', rel), 'utf8');

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ["the Eugenecist's operating theatre runs four visible beats with a named fallen and progeny", async () => {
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
  assert.ok(comp.includes('data-testid="eugenics-fallen-kicker"'), 'fallen card label is exposed');
  assert.ok(comp.includes('data-testid="eugenics-fallen-line"'), 'fallen card line is exposed');
  assert.ok(
    comp.includes("{phase === 'born' ? 'IN MEMORIAM' : 'THE FALLEN'}"),
    'the fallen card is labelled IN MEMORIAM once the progeny is born'
  );
  assert.ok(
    comp.includes("{phase === 'born' ? 'took what remained.' : 'takes what remains.'}"),
    'the fallen line turns to past tense at the birth frame'
  );
  assert.ok(comp.includes('data-testid="eugenics-progeny-card"'), 'progeny card exists');
  assert.ok(comp.includes('data-testid="eugenics-progeny-name"'), 'progeny card names the newborn');
  assert.ok(comp.includes('data-testid="eugenics-phase-line"'), 'narrative line exists');
  assert.ok(comp.includes('data-testid="eugenics-canvas-wrap"'), 'the 3D canvas wrapper is exposed to tests');

  assert.ok(comp.includes("'/models/eugenicist_magister_generis.glb'"), 'the Magister Generis office GLB is the operator');
  assert.ok(comp.includes('data-eugenicist-loaded'), 'the operator-load flag is set for the E2E');
  assert.equal(comp.includes('setEugenicsCinematic'), false, 'the visual component never mutates campaign state');
  assert.equal(comp.includes('hybridBreedSentient'), false, 'the visual component does not call the deterministic engine');
  assert.equal(comp.includes('crossBreedBeasts'), false, 'the visual component does not call the deterministic engine');
  assert.ok(comp.includes("from '../game/audio'"), 'imports the audio engine');
  assert.ok(comp.includes('audioEngine.playEugenicsBeat(phase as EugenicsBeat)'), 'plays one cue per stage');
  assert.ok(comp.includes('if (cuedRef.current === phase) return;'), 'never fires per frame');
}],
  ['App opens the operating theatre for both the sentient hybrid and the beast cross-breed', async () => {
  const app = await read('App.tsx');
  assert.ok(app.includes("import { EugenicsExperiment3D, type EugenicsCinematicScene } from './components/EugenicsExperiment3D';"));
  assert.ok(app.includes('const [eugenicsCinematic, setEugenicsCinematic] = useState<EugenicsCinematicScene | null>(null);'));

  const crossStart = app.indexOf('onCrossBreedBeasts={(a, b) => {');
  const crossEnd = app.indexOf('onSellBeast={', crossStart);
  assert.ok(crossStart > 0 && crossEnd > crossStart, 'cross-breed handler exists');
  const cross = app.slice(crossStart, crossEnd);
  assert.ok(cross.includes('crossBreedBeasts(campaign, a, b)'));
  assert.ok(cross.includes("mode: 'beast'"));
  assert.ok(cross.includes('cost: res.cost'), 'the ledger reads the cost the engine applied');
  assert.equal(cross.includes('cost: 350'), false, 'the cross-breed cost is no longer a literal');
  assert.equal(/ethicsDelta|tyrannyDelta/.test(cross), false, 'beast × beast passes no ethics rows');
  assert.ok(cross.includes('setEugenicsCinematic({'), 'cross-breed opens the theatre');

  const hybridStart = app.indexOf('onHybridBreedSentient={(beastId, targetId, kind) => {');
  const hybridEnd = app.indexOf('onCloneBeast={', hybridStart);
  assert.ok(hybridStart > 0 && hybridEnd > hybridStart, 'sentient hybrid handler exists');
  const hybrid = app.slice(hybridStart, hybridEnd);
  assert.ok(hybrid.includes('hybridBreedSentient(campaign, beastId, targetId, kind)'));
  assert.ok(hybrid.includes("mode: 'sentient'"));
  assert.ok(hybrid.includes('subjectKind: kind'));
  assert.ok(hybrid.includes('cost: res.cost'), 'the ledger reads the cost the engine applied');
  assert.ok(hybrid.includes('ethicsDelta: res.ethicsDelta'), 'the ledger reads the applied, clamped ethics delta');
  assert.ok(hybrid.includes('tyrannyDelta: res.tyrannyDelta'), 'the ledger reads the applied tyranny delta');
  assert.equal(hybrid.includes('cost: 300'), false, 'no literal cost remains');
  assert.equal(hybrid.includes('ethicsDelta: -18'), false, 'no literal ethics delta remains');
  assert.equal(hybrid.includes('tyrannyDelta: 5'), false, 'no literal tyranny delta remains');
  assert.ok(hybrid.includes('setEugenicsCinematic({'), 'the sentient hybrid opens the theatre');

  assert.ok(app.includes('{eugenicsCinematic && ('));
  assert.ok(app.includes('<EugenicsExperiment3D {...eugenicsCinematic} onClose={() => { setEugenicsCinematic(null); flushDeedQueue(); }} />'));
}],
  ['the eugenics E2E covers slave, heir and beast × beast, captures the fallen and progeny, and checks persistence', async () => {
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
  assert.ok(e2e.includes('IN MEMORIAM'), 'the E2E expects the memorial label at birth');
  assert.ok(e2e.includes('took what remained'), 'the E2E expects the past-tense memorial line');
  assert.ok(e2e.includes('slave_e2e_aelia'));
  assert.ok(e2e.includes('heir_e2e_caius'));
}],
  ['the fallen beat drapes the Blender-built oxblood shroud GLB over the slab, with a flat fallback', async () => {
  const comp = await read('components/EugenicsExperiment3D.tsx');
  assert.ok(comp.includes("'/models/eugenics_shroud.glb'"), 'loads the generated shroud GLB');
  assert.ok(comp.includes("data-eugenics-shroud-loaded"), 'exposes the shroud load flag for the E2E');
  assert.ok(comp.includes('shroudGroup.position.set(0, 1.055, 0.7)'), 'the shroud sits on the slab top, not at the old box height');
  assert.ok(comp.includes('addInkOutline(shroud'), 'the shroud joins the Ink Stage Kit once loaded');
  assert.ok(comp.includes('const addFallbackShroud = () => {'), 'keeps the flat-box shroud as a download fallback');
  assert.ok(
    comp.includes("container.setAttribute('data-eugenics-shroud-loaded', 'fallback')"),
    'the fallback also reports through the load flag',
  );

  const glb = await readFile(path.join(here, '..', '..', 'public', 'models', 'eugenics_shroud.glb'));
  assert.equal(glb.subarray(0, 4).toString('ascii'), 'glTF', 'the shroud GLB begins with the glTF magic');
  assert.ok(glb.byteLength > 150_000, `the shroud GLB carries the embedded texture (${glb.byteLength} bytes)`);

  const script = await readFile(path.join(here, '..', '..', 'scripts', 'blender', 'eugenics_shroud.py'), 'utf8');
  assert.ok(script.includes('EugenicsShroud') || script.includes('eugenics_shroud.glb'), 'the Blender generator names its output');
  assert.ok(script.includes('char_eugenics_shroud_oxblood_512.jpg'), 'the generator embeds the GIMP-graded texture');
  assert.equal(
    script.includes('bpy.ops.wm.read_factory_settings'),
    false,
    'the GUI generator never resets the factory startup (it would unload the bridge addon)',
  );

  const texture = await readFile(
    path.join(here, '..', '..', 'public', 'textures', 'eugenics_oxblood_shroud.jpg'),
  );
  assert.ok(texture.byteLength > 100_000, 'the public oxblood shroud texture is present');

  const e2e = await read('../tests/e2e/eugenics-cinematic.mjs');
  assert.ok(e2e.includes('data-eugenics-shroud-loaded'), 'the E2E waits for the draped shroud load flag');
}],
];




test('eugenicsCinematic.test.ts — 4 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'eugenicsCinematic.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
