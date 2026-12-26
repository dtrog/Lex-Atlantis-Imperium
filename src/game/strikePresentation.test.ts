// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  BEAST_RIG_MEASURE,
  BEAST_STRIKE_HEIGHT_M,
  BEAST_STRIKE_SCALE,
  JUNGEN_STRIKE_PALETTE,
  MADCHEN_STRIKE_PALETTE,
  STRIKE_CONTACT_MS,
  STRIKE_DEPTH,
  STRIKE_HOLD_MS,
  STRIKE_HOLD_TIME_SCALE,
  STRIKE_PUSH_IN,
  STRIKE_SEVERITIES,
  THREAD_GLYPH_MIN_HEIGHT_PX,
  VICTIM_SILHOUETTES,
  beastArchetypeForSpecies,
  beastSilhouette,
  isStrikeSeverity,
  strikeBeats,
  strikePalette,
  strikePresentation,
  strikeVictimKind,
  threadGlyphHeightPx,
  victimSilhouette,
} from './strikePresentation';
import { MADCHEN_STRIKE_SEVERITY_AT, madchenStrikeSeverity } from './madchenStrikeCine';
import { FATALITY_ATTACK_DURATION, FATALITY_ATTACK_START } from './arenaFinisher';
import { JUNGEN_PALETTE, findBannedJungenColours } from './jungenPalette';
import { THREAD_GLYPH_STROKE, THREAD_GLYPH_VIEWBOX } from '../components/ThreadGlyph';

/** The four rungs that draw blood; a miss is the fifth. */
const LANDED = STRIKE_SEVERITIES.filter((s) => s !== 'miss');

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the bloodlust ladder is madchenStrikeCine\'s own, rung for rung', () => {
    const t = MADCHEN_STRIKE_SEVERITY_AT;
    assert.equal(t.blood, 30);
    assert.equal(t.wound, 60);
    assert.equal(t.dismember, 85);
    const wants: Array<[number, 'blood' | 'wound' | 'dismember' | 'decapitate', number]> = [
      [t.blood - 1, 'blood', 1],
      [t.blood, 'wound', 2],
      [t.wound, 'dismember', 3],
      [t.dismember, 'decapitate', 4],
      [200, 'decapitate', 4],
    ];
    for (const [bloodlust, severity, depth] of wants) {
      const p = strikePresentation({ school: 'madchen', bloodlust, success: true, victimKind: 'citizen' });
      assert.equal(p.severity, severity, 'bloodlust ' + bloodlust);
      assert.equal(p.depth, depth, 'bloodlust ' + bloodlust);
      assert.equal(p.severity, madchenStrikeSeverity(bloodlust, true), 'bloodlust ' + bloodlust);
      assert.equal(p.beats.severity, p.severity);
      assert.equal(p.depth, STRIKE_DEPTH[p.severity]);
      assert.equal(p.beats.depth, p.depth);
    }
    // a failed blow is a miss and draws no blood, whatever the bloodlust
    const miss = strikePresentation({ school: 'madchen', bloodlust: 99, success: false });
    assert.equal(miss.severity, 'miss');
    assert.equal(miss.depth, 0);
    assert.equal(miss.beats.droplets, 0);
    assert.equal(miss.beats.mistPower, 0);
    assert.equal(miss.beats.poolScale, 0);
    assert.equal(madchenStrikeSeverity(99, false), 'miss');
  }],

  ['the contact beat is the arena\'s own 0.71 s Mädchen cleave', () => {
    // arenaFinisher.ts:207-208 (0.05 s start + 1.2 s attack), :221-225 (maedchen impact .55), :264-266 delay.
    const arenaDelay = Math.round((FATALITY_ATTACK_START + FATALITY_ATTACK_DURATION * 0.55) * 1000);
    assert.equal(arenaDelay, 710);
    assert.equal(STRIKE_CONTACT_MS, arenaDelay);
    for (const s of LANDED) assert.equal(strikeBeats(s).impactMs, STRIKE_CONTACT_MS, s);
    assert.equal(strikeBeats('miss').impactMs, 0);
    // the arena's hold, slow-motion and push-in numbers, lifted not invented (CombatArena3D.tsx:578-580, 2334-2347)
    assert.equal(STRIKE_HOLD_MS, 1200);
    assert.equal(STRIKE_HOLD_TIME_SCALE, 0.4);
    assert.deepEqual(STRIKE_PUSH_IN, { distanceM: 4.4, riseM: 1.45, fovDeg: 38 });
  }],

  ['the ladder drives time: a hold and a push-in only from dismember up', () => {
    for (const s of ['miss', 'blood', 'wound'] as const) {
      const b = strikeBeats(s);
      assert.equal(b.holdMs, 0, s);
      assert.equal(b.holdTimeScale, 1, s);
      assert.equal(b.pushIn, false, s);
    }
    for (const s of ['dismember', 'decapitate'] as const) {
      const b = strikeBeats(s);
      assert.equal(b.holdMs, STRIKE_HOLD_MS, s);
      assert.equal(b.holdTimeScale, STRIKE_HOLD_TIME_SCALE, s);
      assert.equal(b.pushIn, true, s);
    }
    for (const s of LANDED) {
      const b = strikeBeats(s);
      assert.equal(b.verdictMs, b.impactMs + b.holdMs + 200, s);
      assert.equal(b.totalMs, b.verdictMs + 440, s);
    }
    for (let i = 1; i < STRIKE_SEVERITIES.length; i += 1) {
      const a = strikeBeats(STRIKE_SEVERITIES[i - 1]);
      const b = strikeBeats(STRIKE_SEVERITIES[i]);
      assert.ok(b.totalMs >= a.totalMs, 'totalMs falls at ' + b.severity);
      assert.ok(b.holdMs >= a.holdMs, 'holdMs falls at ' + b.severity);
    }
    assert.equal(strikeBeats('blood').totalMs, 1350);
    assert.equal(strikeBeats('dismember').totalMs, 2550);
    assert.ok(strikeBeats('blood').totalMs < strikeBeats('dismember').totalMs);
  }],

  ['the ladder drives blood: mist, gout, pool, flash and the severed part', () => {
    const rows = STRIKE_SEVERITIES.map((s) => strikeBeats(s));
    assert.deepEqual(rows.map((b) => b.sever), ['none', 'none', 'none', 'arm', 'head']);
    assert.deepEqual(rows.map((b) => b.flash), [0, 2.5, 3.5, 4.5, 6]);
    assert.deepEqual(rows.map((b) => b.mistPower), [0, 1.5, 2.4, 2.4, 3.0]);
    assert.deepEqual(rows.map((b) => b.poolScale), [0, 0.45, 0.8, 1.0, 1.25]);
    assert.deepEqual(rows.map((b) => b.secondGoutPower), [0, 0, 3.4, 3.4, 3.8]);
    for (let i = 1; i < rows.length; i += 1) {
      assert.ok(rows[i].flash >= rows[i - 1].flash, 'flash falls at ' + rows[i].severity);
      assert.ok(rows[i].mistPower >= rows[i - 1].mistPower, 'mist falls at ' + rows[i].severity);
      assert.ok(rows[i].poolScale >= rows[i - 1].poolScale, 'pool falls at ' + rows[i].severity);
      assert.ok(rows[i].secondGoutPower >= rows[i - 1].secondGoutPower, 'gout falls at ' + rows[i].severity);
    }
    // the second heavier gout belongs to the rungs that read as a wound or worse (CombatArena3D.tsx:3993-3999)
    for (const s of ['wound', 'dismember', 'decapitate'] as const) {
      assert.ok(strikeBeats(s).secondGoutPower > strikeBeats(s).mistPower * 0.9, s);
    }
    assert.equal(strikeBeats('blood').secondGoutPower, 0);
    // no light on a miss, and the heaviest flash is the old stage's own ceiling of 6
    assert.equal(strikeBeats('miss').flash, 0);
    assert.equal(strikeBeats('decapitate').flash, 6);
  }],

  ['droplets keep the old stage\'s count at every rung, and the lighter software budget', () => {
    for (const s of LANDED) {
      const b = strikeBeats(s);
      const depth = STRIKE_DEPTH[s];
      assert.equal(b.droplets, 40 + 22 * depth, s);
      assert.equal(b.dropletsSoftware, 24 + 12 * depth, s);
      assert.ok(b.droplets > b.dropletsSoftware, s);
    }
    assert.equal(strikeBeats('blood').droplets, 62);
    assert.equal(strikeBeats('wound').droplets, 84);
    assert.equal(strikeBeats('dismember').droplets, 106);
    assert.equal(strikeBeats('decapitate').droplets, 128);
    assert.equal(strikeBeats('blood').dropletsSoftware, 36);
    assert.equal(strikeBeats('wound').dropletsSoftware, 48);
    assert.equal(strikeBeats('dismember').dropletsSoftware, 60);
    assert.equal(strikeBeats('decapitate').dropletsSoftware, 72);
    assert.equal(strikeBeats('miss').droplets, 0);
    assert.equal(strikeBeats('miss').dropletsSoftware, 0);
  }],

  ['reduced motion: no slow-motion hold, no push-in, the verdict 440 ms sooner', () => {
    const normal = strikeBeats('decapitate');
    const reduced = strikeBeats('decapitate', { reducedMotion: true });
    assert.equal(reduced.holdMs, 0);
    assert.equal(reduced.holdTimeScale, 1);
    assert.equal(reduced.pushIn, false);
    assert.equal(reduced.verdictMs, 910);
    assert.equal(reduced.totalMs, 1350);
    assert.ok(reduced.totalMs < normal.totalMs);
    assert.equal(reduced.severity, normal.severity);
    assert.equal(reduced.depth, normal.depth);
    assert.equal(reduced.flash, normal.flash);
    assert.equal(reduced.mistPower, normal.mistPower);
    assert.equal(reduced.poolScale, normal.poolScale);
    assert.equal(reduced.droplets, normal.droplets);
    assert.equal(reduced.sever, normal.sever);
    for (const s of STRIKE_SEVERITIES) {
      const r = strikeBeats(s, { reducedMotion: true });
      assert.ok(r.totalMs <= strikeBeats(s).totalMs, s);
      assert.equal(r.pushIn, false, s);
      assert.equal(r.holdMs, 0, s);
    }
    // a miss is already a short beat and is unchanged
    assert.deepEqual(strikeBeats('miss', { reducedMotion: true }), strikeBeats('miss'));
  }],

  ['software WebGL keeps the hold, drops the push-in and the heavy droplets', () => {
    const hw = strikeBeats('dismember');
    const sw = strikeBeats('dismember', { softwareGl: true });
    assert.equal(sw.holdMs, 1200);
    assert.equal(sw.holdTimeScale, 0.4);
    assert.equal(sw.pushIn, false);
    assert.equal(hw.pushIn, true);
    assert.equal(sw.droplets, 60);
    assert.equal(sw.droplets, sw.dropletsSoftware);
    assert.equal(hw.droplets, 106);
    assert.equal(sw.totalMs, hw.totalMs);
    assert.equal(sw.flash, hw.flash);
    assert.equal(sw.mistPower, hw.mistPower);
    assert.equal(strikeBeats('decapitate', { softwareGl: true }).pushIn, false);
    assert.equal(strikeBeats('decapitate', { softwareGl: true, reducedMotion: true }).holdMs, 0);
  }],

  ['two schools, two palettes, two marks', () => {
    assert.equal(MADCHEN_STRIKE_PALETTE.school, 'madchen');
    assert.equal(MADCHEN_STRIKE_PALETTE.mark, 'blade');
    assert.equal(JUNGEN_STRIKE_PALETTE.school, 'jungen');
    assert.equal(JUNGEN_STRIKE_PALETTE.mark, 'thread-glyph');
    assert.equal(strikePalette('madchen'), MADCHEN_STRIKE_PALETTE);
    assert.equal(strikePalette('jungen'), JUNGEN_STRIKE_PALETTE);
    // Mädchen crimson is the old stage's own light and blood (MadchenStrikeCinematic3D.tsx:96-131, 184)
    assert.equal(MADCHEN_STRIKE_PALETTE.background, '#06050a');
    assert.equal(MADCHEN_STRIKE_PALETTE.keyLight, '#ffe2c0');
    assert.equal(MADCHEN_STRIKE_PALETTE.rimLight, '#b93b46');
    assert.equal(MADCHEN_STRIKE_PALETTE.flash, '#ff4a3a');
    assert.equal(MADCHEN_STRIKE_PALETTE.blood, '#9b1620');
    assert.equal(MADCHEN_STRIKE_PALETTE.accent, '#e05b4e');
    // the marks never swap: no violet thread on her stage, no crimson bar on the shadow's
    assert.notEqual(JUNGEN_STRIKE_PALETTE.accent, MADCHEN_STRIKE_PALETTE.accent);
    assert.notEqual(JUNGEN_STRIKE_PALETTE.blood, MADCHEN_STRIKE_PALETTE.blood);
    assert.notEqual(JUNGEN_STRIKE_PALETTE.rimLight, MADCHEN_STRIKE_PALETTE.rimLight);
    assert.ok(MADCHEN_STRIKE_PALETTE.never.length > 0);
    assert.ok(JUNGEN_STRIKE_PALETTE.never.length > 0);
  }],

  ['the Jungen palette is JUNGEN_PALETTE tokens only and holds the colour ban', () => {
    const p = JUNGEN_STRIKE_PALETTE;
    assert.equal(p.background, JUNGEN_PALETTE.soot);
    assert.equal(p.fog, JUNGEN_PALETTE.basalt);
    assert.equal(p.ambient, JUNGEN_PALETTE.ink);
    assert.equal(p.keyLight, JUNGEN_PALETTE.threadViolet);
    assert.equal(p.rimLight, JUNGEN_PALETTE.threadTeal);
    assert.equal(p.accent, JUNGEN_PALETTE.threadTeal);
    assert.equal(p.flash, JUNGEN_PALETTE.psychiatristCyan);
    // the one crimson allowed is the humiliation gauge's own dark red (doctrine/atlantis-jungen.md:403-410)
    assert.equal(p.blood, '#641c24');
    const allowed = new Set<string>([...Object.values(JUNGEN_PALETTE), '#641c24']);
    for (const [field, value] of Object.entries(p)) {
      if (typeof value === 'string' && value.startsWith('#')) {
        assert.ok(allowed.has(value), field + ' = ' + value + ' is not a Jungen token');
      }
    }
    assert.deepEqual(findBannedJungenColours(JSON.stringify(p)), []);
    // and the banned list really would catch a leak
    assert.ok(findBannedJungenColours(JSON.stringify({ ...p, accent: '#c792e8' })).length > 0);
  }],

  ['four victim kinds, four outlines that read as themselves', () => {
    const s = VICTIM_SILHOUETTES;
    assert.deepEqual(Object.keys(s).sort(), ['beast', 'citizen', 'pet', 'slave']);
    assert.equal(new Set(Object.values(s).map((v) => v.rig.builder + ':' + v.rig.archetype + ':' + v.rig.scale)).size, 4);
    assert.equal(new Set(Object.values(s).map((v) => v.cue)).size, 4);
    assert.equal(new Set(Object.values(s).map((v) => v.readsAs)).size, 4);
    // measured heights: the pet at the knee, the beast at the waist, the two people standing
    assert.equal(s.pet.heightM, 0.611);
    assert.equal(s.beast.heightM, 1.05);
    assert.equal(s.slave.heightM, 1.406);
    assert.equal(s.citizen.heightM, 1.436);
    assert.ok(s.pet.heightM < s.beast.heightM);
    assert.ok(s.beast.heightM < s.slave.heightM);
    assert.ok(s.slave.heightM < s.citizen.heightM);
    for (const v of Object.values(s)) {
      assert.ok(v.aimY > 0 && v.aimY < v.heightM, v.kind + ' aimY');
      assert.ok(Math.abs(v.aimY / v.heightM - 0.66) < 0.02, v.kind + ' aim is the arena .66 of height');
      assert.ok(v.spanM > 0, v.kind + ' span');
      assert.equal(v.kind, v.kind.toLowerCase());
    }
    // the citizen keeps the rigFactory citizen preset's props (rigFactory.ts:258-267)
    assert.equal(s.citizen.rig.builder, 'humanoid');
    assert.equal(s.citizen.rig.archetype, 'citizen');
    assert.equal(s.citizen.rig.scale, 0.96);
    assert.equal(s.citizen.plan, 'upright');
    assert.equal(s.citizen.rig.weaponKind, 'scroll');
    assert.equal(s.citizen.rig.hasHoloHalo, true);
    // the pet is the same hound the villa walks past (ImperiumWorld3DView.tsx:7533-7546)
    assert.equal(s.pet.rig.builder, 'beast');
    assert.equal(s.pet.rig.archetype, 'household_hound');
    assert.equal(s.pet.rig.scale, 0.85);
    assert.equal(s.pet.plan, 'hound');
    // the beast is the quadruped rig grown to shoulder height
    assert.equal(s.beast.rig.builder, 'beast');
    assert.equal(s.beast.rig.scale, BEAST_STRIKE_SCALE);
    assert.equal(s.beast.plan, 'beast');
  }],

  ['a citizen and a slave share the rig but not the look', () => {
    const c = VICTIM_SILHOUETTES.citizen;
    const sl = VICTIM_SILHOUETTES.slave;
    assert.equal(c.rig.archetype, sl.rig.archetype);
    assert.equal(c.rig.builder, 'humanoid');
    assert.equal(sl.rig.builder, 'humanoid');
    assert.equal(c.rig.weaponKind, 'scroll');
    assert.equal(sl.rig.weaponKind, 'none');
    assert.equal(c.rig.hasHoloHalo, true);
    assert.equal(sl.rig.hasHoloHalo, false);
    assert.ok(sl.rig.scale < c.rig.scale);
    assert.equal(sl.rig.scale, 0.94);
    assert.equal(c.rig.scale, 0.96);
    assert.equal(sl.plan, 'stripped');
    assert.equal(c.plan, 'upright');
    // the slave's undyed cloth is its own colour, not a citizen preset colour
    assert.equal(typeof sl.rig.cloakColor, 'number');
    assert.equal(typeof sl.rig.armorColor, 'number');
    assert.equal(c.rig.cloakColor, undefined);
    assert.ok(sl.heightM < c.heightM);
    assert.ok(sl.cue.length > 0 && c.cue.length > 0 && sl.cue !== c.cue);
  }],

  ['raw victim kinds fold into the four silhouettes', () => {
    for (const raw of ['family', 'authority', 'psychiatrist', 'heir', 'spouse', 'citizen', 'unknown', '', undefined, null]) {
      assert.equal(strikeVictimKind(raw), 'citizen', String(raw));
    }
    for (const raw of ['slave', 'prisoner', 'captive', 'SLAVE']) assert.equal(strikeVictimKind(raw), 'slave', raw);
    assert.equal(strikeVictimKind('pet'), 'pet');
    assert.equal(strikeVictimKind('beast'), 'beast');
    assert.equal(strikeVictimKind('Wild Beast'), 'beast');
    assert.equal(victimSilhouette('family'), VICTIM_SILHOUETTES.citizen);
    assert.equal(victimSilhouette('prisoner'), VICTIM_SILHOUETTES.slave);
    assert.equal(victimSilhouette('pet'), VICTIM_SILHOUETTES.pet);
    assert.equal(victimSilhouette('beast'), VICTIM_SILHOUETTES.beast);
    assert.equal(victimSilhouette(undefined), VICTIM_SILHOUETTES.citizen);
    // species only matters for a beast; a pet stays the household hound
    assert.equal(victimSilhouette('beast', 'Wild Black Panther').rig.archetype, 'panther');
    assert.equal(victimSilhouette('pet', 'Wild Black Panther'), VICTIM_SILHOUETTES.pet);
  }],

  ['a beast picks its rig from the species, and every beast stands 1.05 m at the shoulder', () => {
    const cases: Array<[string | undefined, string]> = [
      ['Wild Black Panther', 'panther'],
      ['Wild Dire Wolf', 'dire_wolf'],
      ['Roman Molossian Hound', 'household_hound'],
      ['African Lion', 'arena_lion'],
      ['Bengal Tiger', 'arena_lion'],
      [undefined, 'arena_lion'],
      ['', 'arena_lion'],
    ];
    assert.deepEqual(Object.keys(BEAST_RIG_MEASURE).sort(), ['arena_lion', 'dire_wolf', 'household_hound', 'panther']);
    for (const [species, want] of cases) {
      assert.equal(beastArchetypeForSpecies(species), want, String(species));
      const b = beastSilhouette(species);
      assert.equal(b.kind, 'beast');
      assert.equal(b.rig.builder, 'beast');
      assert.equal(b.rig.archetype, want, String(species));
      assert.equal(b.rig.scale, BEAST_STRIKE_SCALE);
      assert.ok(Math.abs(b.heightM - BEAST_STRIKE_HEIGHT_M) <= 0.01, String(species) + ' height ' + b.heightM);
      assert.ok(Math.abs(b.spanM - 2.266) <= 0.01, String(species) + ' span ' + b.spanM);
      assert.equal(b.plan, 'beast');
    }
    assert.notEqual(beastSilhouette('Wild Black Panther').rig.archetype, VICTIM_SILHOUETTES.beast.rig.archetype);
    assert.equal(beastSilhouette('Wild Black Panther').readsAs, 'panther');
    assert.equal(VICTIM_SILHOUETTES.beast.readsAs, 'arena lion');
  }],

  ['the thread glyph is never drawn below 27 px', () => {
    const parts = THREAD_GLYPH_VIEWBOX.split(/\s+/).map(Number);
    assert.equal(parts.length, 4);
    const viewHeight = parts[3];
    assert.equal(viewHeight, 40);
    assert.equal(THREAD_GLYPH_MIN_HEIGHT_PX, 27);
    // 26 px puts the 1.5-unit needle under 1 px; 27 keeps it at or above (ThreadGlyph.tsx:10,26)
    assert.ok((THREAD_GLYPH_STROKE.needle * 26) / viewHeight < 1);
    assert.ok((THREAD_GLYPH_STROKE.needle * THREAD_GLYPH_MIN_HEIGHT_PX) / viewHeight >= 1);
    assert.ok((THREAD_GLYPH_STROKE.needle * threadGlyphHeightPx(27)) / viewHeight >= 1);
    assert.equal(threadGlyphHeightPx(16), 27);
    assert.equal(threadGlyphHeightPx(20), 27);
    assert.equal(threadGlyphHeightPx(27), 27);
    assert.equal(threadGlyphHeightPx(40), 40);
    assert.equal(threadGlyphHeightPx(Number.NaN), 27);
    assert.equal(threadGlyphHeightPx(), 27);
    // the Junge mark is the cyan knot: the same colour as the palette's threadTeal
    assert.equal(JUNGEN_STRIKE_PALETTE.accent, '#22ccb8');
    assert.equal(JUNGEN_STRIKE_PALETTE.accent, JUNGEN_PALETTE.threadTeal);
  }],

  ['every landed gout and pool stays inside the VFX manager\'s clamps', () => {
    for (const s of LANDED) {
      const b = strikeBeats(s);
      assert.ok(Number.isInteger(b.droplets) && Number.isInteger(b.dropletsSoftware), s);
      assert.ok(b.flash > 0 && b.flash <= 6, s + ' flash');
      assert.ok(b.mistPower >= 0.2 && b.mistPower <= 4, s + ' mist');
      assert.ok(b.poolScale >= 0.2 && b.poolScale <= 4, s + ' pool');
      assert.ok(b.secondGoutPower === 0 || (b.secondGoutPower >= 0.2 && b.secondGoutPower <= 4), s + ' gout');
      assert.ok(b.secondGoutPower === 0 || b.secondGoutPower >= b.mistPower, s + ' second gout is the heavier one');
    }
    const miss = strikeBeats('miss');
    assert.equal(miss.mistPower, 0);
    assert.equal(miss.secondGoutPower, 0);
    assert.equal(miss.poolScale, 0);
    assert.equal(miss.flash, 0);
    assert.equal(miss.sever, 'none');
    assert.equal(miss.totalMs, 1200);
  }],

  ['strikePresentation: a landed Mädchen deed takes the rung its bloodlust earned', () => {
    const p = strikePresentation({ school: 'madchen', bloodlust: 10, success: true, victimKind: 'citizen' });
    assert.equal(p.school, 'madchen');
    assert.equal(p.severity, 'blood');
    assert.equal(p.depth, 1);
    assert.equal(p.palette, MADCHEN_STRIKE_PALETTE);
    assert.equal(p.mark, 'blade');
    assert.equal(p.threadGlyph, false);
    assert.equal(p.silhouette, VICTIM_SILHOUETTES.citizen);
    assert.deepEqual(p.beats, strikeBeats('blood'));
    // a first blood should not drag: no hold, no push-in
    assert.equal(p.beats.holdMs, 0);
    assert.equal(p.beats.pushIn, false);
    assert.ok(p.beats.mistPower > 0);
    // an unlanded blow is a miss whatever the bloodlust, but the victim is still itself
    const miss = strikePresentation({ school: 'madchen', bloodlust: 90, success: false, victimKind: 'beast' });
    assert.equal(miss.severity, 'miss');
    assert.equal(miss.depth, 0);
    assert.equal(miss.beats.droplets, 0);
    assert.equal(miss.beats.mistPower, 0);
    assert.equal(miss.silhouette.kind, 'beast');
    // missing or non-finite bloodlust on a landed deed is first blood, not a crash
    assert.equal(strikePresentation({ school: 'madchen', success: true }).severity, 'blood');
    assert.equal(strikePresentation({ school: 'madchen', bloodlust: Number.NaN, success: true }).severity, 'blood');
  }],

  ['strikePresentation: a Junge act is shadow palette, thread glyph and the wound rung', () => {
    const p = strikePresentation({ school: 'jungen', success: true, victimKind: 'slave' });
    assert.equal(p.school, 'jungen');
    assert.equal(p.severity, 'wound');
    assert.equal(p.depth, 2);
    assert.equal(p.palette, JUNGEN_STRIKE_PALETTE);
    assert.equal(p.mark, 'thread-glyph');
    assert.equal(p.threadGlyph, true);
    assert.equal(p.silhouette, VICTIM_SILHOUETTES.slave);
    assert.deepEqual(p.beats, strikeBeats('wound'));
    assert.equal(p.beats.mistPower, 2.4);
    assert.equal(p.beats.holdMs, 0);
    // the Jungen have no bloodlust ladder: a hot bloodlust does not raise a Junge rung
    const hot = strikePresentation({ school: 'jungen', success: true, bloodlust: 99, victimKind: 'citizen' });
    assert.equal(hot.severity, 'wound');
    assert.equal(hot.depth, 2);
    // a failed act is a miss, and still wears the shadow palette and the glyph
    const fail = strikePresentation({ school: 'jungen', success: false, victimKind: 'citizen' });
    assert.equal(fail.severity, 'miss');
    assert.equal(fail.depth, 0);
    assert.equal(fail.palette, JUNGEN_STRIKE_PALETTE);
    assert.equal(fail.threadGlyph, true);
    assert.equal(fail.beats.mistPower, 0);
  }],

  ['strikePresentation: a forced rung, victim kind and accessibility flags pass through', () => {
    const forced = strikePresentation({
      school: 'jungen',
      success: true,
      severity: 'decapitate',
      victimKind: 'beast',
      species: 'Wild Dire Wolf',
    });
    assert.equal(forced.severity, 'decapitate');
    assert.equal(forced.depth, 4);
    assert.equal(forced.beats.sever, 'head');
    assert.equal(forced.beats.holdMs, STRIKE_HOLD_MS);
    assert.equal(forced.silhouette.kind, 'beast');
    assert.equal(forced.silhouette.rig.archetype, 'dire_wolf');
    const reduced = strikePresentation({ school: 'madchen', bloodlust: 100, success: true, reducedMotion: true });
    assert.equal(reduced.severity, 'decapitate');
    assert.equal(reduced.beats.holdMs, 0);
    assert.equal(reduced.beats.pushIn, false);
    assert.equal(reduced.beats.totalMs, 1350);
    assert.deepEqual(reduced.beats, strikeBeats('decapitate', { reducedMotion: true }));
    const software = strikePresentation({ school: 'madchen', bloodlust: 100, success: true, softwareGl: true });
    assert.equal(software.beats.pushIn, false);
    assert.equal(software.beats.holdMs, STRIKE_HOLD_MS);
    assert.equal(software.beats.droplets, 72);
    assert.deepEqual(software.beats, strikeBeats('decapitate', { softwareGl: true }));
    // a raw victim kind folds through the presentation too
    const family = strikePresentation({ school: 'madchen', bloodlust: 70, success: true, victimKind: 'family' });
    assert.equal(family.silhouette, VICTIM_SILHOUETTES.citizen);
    assert.equal(family.severity, 'dismember');
    assert.equal(family.beats.holdMs, STRIKE_HOLD_MS);
  }],

  ['isStrikeSeverity guards the ladder', () => {
    for (const s of STRIKE_SEVERITIES) assert.equal(isStrikeSeverity(s), true, s);
    assert.deepEqual([...STRIKE_SEVERITIES], ['miss', 'blood', 'wound', 'dismember', 'decapitate']);
    for (const bad of ['constructor', 'toString', '__proto__', 'hasOwnProperty', 'x', '', 'BLOOD', null, undefined, 1, {}]) {
      assert.equal(isStrikeSeverity(bad), false, String(bad));
    }
    // a forged rung from outside the ladder falls to a miss instead of reading a prototype row
    const junk = strikeBeats('constructor' as unknown as Parameters<typeof strikeBeats>[0]);
    assert.equal(junk.severity, 'miss');
    assert.equal(junk.depth, 0);
    assert.equal(junk.droplets, 0);
  }],
];

test('strikePresentation.test.ts — ' + CASES.length + ' cases', async () => {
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
    return '  - ' + caseName + ': ' + message;
  });
  throw new Error(
    failures.length + ' of ' + CASES.length + ' case(s) failed in ' + 'strikePresentation.test.ts' + ':\n' + lines.join('\n'),
    { cause: failures.map(({ error }) => error) }
  );
});
