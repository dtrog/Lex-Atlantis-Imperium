import React, { useState } from 'react';
import { ASSET_PATHS } from '../game/data';

interface ArtPlate {
  id: string;
  title: string;
  subtitle: string;
  system: string;
  src: string;
}

const PLATES: ArtPlate[] = [
  { id: 'eugenicist', title: 'Magister Generis', subtitle: 'The Blood of Atlantis — phrenology and the pruning of the line', system: 'Eugenics', src: ASSET_PATHS.loreEugenicist },
  { id: 'genetics', title: 'The Gene-Vats', subtitle: 'Splices of beast and sentient — the living laboratory', system: 'Eugenics & Genetics', src: ASSET_PATHS.loreGeneticsLab },
  { id: 'ledger', title: 'The Bloodline Ledger', subtitle: 'Every lineage recorded, every failure struck through in red', system: 'Lineage Laws', src: ASSET_PATHS.loreBreedingLedger },
  { id: 'organic', title: 'Organic Power Plants', subtitle: 'The unfit rendered into light for the Imperium', system: 'Eugenics', src: ASSET_PATHS.loreOrganicPlants },
  { id: 'beastmaster', title: 'The Beastmaster', subtitle: 'The Imperator beside a bred war-beast on the arena sand', system: 'Beasts', src: ASSET_PATHS.loreBeastmaster },
  { id: 'menagerie', title: 'The Imperial Menagerie', subtitle: 'Hounds and panthers behind iron', system: 'Beasts', src: ASSET_PATHS.loreMenagerie },
  { id: 'venatio', title: 'Venatio', subtitle: 'Coin and blood on the marble', system: 'Arena', src: ASSET_PATHS.loreVenatio },
  { id: 'sentient', title: 'The Sentient Arena', subtitle: 'A prisoner driven into the sand, seen only from behind', system: 'Arena', src: ASSET_PATHS.loreSentientArena },
  { id: 'manciparius', title: 'The Manciparius', subtitle: 'The slaver before the pens of the Amphitheatre', system: 'Servitude', src: ASSET_PATHS.loreManciparius },
  { id: 'zersetzer', title: 'The Zersetzer', subtitle: 'A hooded Quaestor Animi holding a single red thread', system: 'Zersetzung', src: ASSET_PATHS.loreZersetzer },
  { id: 'propaganda', title: 'Vox Atlantis', subtitle: 'The Imperial vox-casters broadcast a golden face over the skyline', system: 'Propaganda', src: ASSET_PATHS.lorePropaganda },
  { id: 'statecontrol', title: 'The Panopticon', subtitle: 'Every eye of the Forum of Echoes turned upon the citizenry', system: 'State Control', src: ASSET_PATHS.loreStateControl },
  { id: 'legio', title: 'Legio Superorganico', subtitle: 'Bred, mutated and cloned war-stock unleashed upon the world', system: 'Legio', src: ASSET_PATHS.loreLegio },
  { id: 'faith', title: 'Imperator Deus', subtitle: 'The Faith of Atlantis and the deification of the sovereign', system: 'Religion', src: ASSET_PATHS.loreFaith },
  { id: 'operatives', title: 'The Operative Cadre', subtitle: 'Doctrine-grounded agents executing their roles unseen', system: 'Operatives', src: ASSET_PATHS.loreOperatives },
  { id: 'infiltration', title: 'Infiltration & Subversion', subtitle: 'Spies and saboteurs rewriting a foreign nation\u2019s laws', system: 'Espionage', src: ASSET_PATHS.loreInfiltration },
  { id: 'elevatio', title: 'Elevatio', subtitle: 'The propaganda relief: a shackled figure raised toward an Aquila', system: 'Servitude', src: ASSET_PATHS.loreElevatio },
  { id: 'schola', title: 'The Schola Silentii', subtitle: 'Captives reciting the Lingua Atlantea under the Schola\u2019s tutelage', system: 'Servitude', src: ASSET_PATHS.loreSlaveSchola },
  { id: 'bellum', title: 'Bellum Totale', subtitle: 'Markus Vellus burns the war-crimes charter before the Council', system: 'Total War', src: ASSET_PATHS.loreBellumTotale },
  { id: 'brokencharter', title: 'The Broken Charter', subtitle: 'The shattered Conventio Barbarorum beneath the swords of the Legions', system: 'Total War', src: ASSET_PATHS.loreBrokenCharter },
  { id: 'fiscus', title: 'The Imperial Fiscus', subtitle: 'Denarius Atlantis ledgers, standing upkeep, and the Tabula Debitorum (§A.2 / §8.9)', system: 'Finance', src: ASSET_PATHS.loreFiscusTreasury },
  { id: 'benevolence', title: 'Purgatio & Clemency', subtitle: 'Broken chains upon the Basilica steps under Codex Morum (§M.1–M.9)', system: 'Benevolence', src: ASSET_PATHS.loreBenevolenceEmancipation },
  { id: 'schola', title: 'Schola of Six Doctrines', subtitle: 'The neural astrolabe of thirty doctrinal nodes across six pillars', system: 'Skill Mastery', src: ASSET_PATHS.loreSkillTreeSchola },
  { id: 'langforge', title: 'The Language Forge', subtitle: 'Lingua Atlantea forged in verifiable syntax upon the Solid Bridge (§17.1)', system: 'Language Forge', src: ASSET_PATHS.loreLanguageForge },
  { id: 'musichall', title: 'Basilica Acoustics', subtitle: 'The cyber-Roman brass organ and nine-mood procedural score', system: 'Music Hall', src: ASSET_PATHS.loreMusicHallAcoustics },
  { id: 'tavernvice', title: 'Nocturne Tavern & Vice', subtitle: 'Amber braziers, Soma stills, and patrician intrigue after dusk', system: 'Household & Vice', src: ASSET_PATHS.loreTavernViceDomus },
  { id: 'ludicursus', title: 'The Ludi Cursus', subtitle: 'Five cyber-lit lanes of the Circus Maximus under the Imperator’s gaze', system: 'Racing & Arena', src: ASSET_PATHS.loreLudiCursusRacing },
  { id: 'swarmbft', title: 'The BFT Collegium', subtitle: 'Multi-Agent Task Forces converging in Byzantine fault-tolerant consensus (§5.3)', system: 'Swarms & BFT', src: ASSET_PATHS.loreSwarmConsensus },
  { id: 'gladiatorsprofessions', title: 'The Gladiators of the Amphitheatrum', subtitle: 'Gladiatrix, murmillo, youth tournament-initiate, and cyber-armored war-hound upon the sand (§A.1)', system: 'Professions of Blood', src: ASSET_PATHS.loreGladiatorsProfessions },
  { id: 'mercenariesmadchen', title: 'The Mercenaries & the Atlantis Mädchen', subtitle: 'A poised young operative of the Atlantis Mädchen flanked by veteran mercenaries above Neo-Roma (§2.10)', system: 'Professions of Blood', src: ASSET_PATHS.loreMercenariesAtlantisMadchen },
  { id: 'ludicursushazards', title: 'The Ludi Cursus Track Hazards', subtitle: 'Five aether-cyan lanes under an eclipsed sky as chimeric war-beasts outrun ravens and hazards (§9999.9999)', system: 'Racing & Arena', src: ASSET_PATHS.loreLudiCursusHazards },
  { id: 'libitinariusmortuary', title: 'The Libitinarius', subtitle: 'The Undertaker of the Marble scanning shrouded biers beside the cremation brazier and burial niches (§0.10)', system: 'Undertaker', src: ASSET_PATHS.loreLibitinariusMortuary },
  { id: 'medicusanimiasylum', title: 'Medicus Animi & the Asylum', subtitle: 'The Imperial Psychiatrist calibrating a gilded aether-cyan neural mirror inside Speculum Mentis (§16.1)', system: 'Asylum & Psyche', src: ASSET_PATHS.loreMedicusAnimiAsylum },
  { id: 'chemistvicevaults', title: 'The Chemist & Vice Vaults', subtitle: 'Subterranean distillation coils refining Soma, Nectar, and Dust beneath the Nocturne Vice District (§0.12)', system: 'Vice Economy', src: ASSET_PATHS.loreChemistViceVaults },
  { id: 'atlantismadchenarena', title: 'The Atlantis Mädchen — Tournament Cadre', subtitle: 'Young tournament-trained gladiatrices and their golden cyber-hound standing on the arena sand', system: 'Atlantis Mädchen', src: ASSET_PATHS.loreAtlantisMadchenArena },
  { id: 'atlantismadchenvanguard', title: 'The Atlantis Mädchen — Frontier Vanguard', subtitle: 'Pre-puberty front-line veterans in obsidian-and-gold dress coats overlooking rain-slicked Neo-Roma', system: 'Atlantis Mädchen', src: ASSET_PATHS.loreAtlantisMadchenVanguard },
  { id: 'poultryhumiliationrooster', title: 'The Man and the Chicken', subtitle: 'A condemned man dressed in a chicken suit, rubber chicken in hand, facing a battle-fed rooster in the Amphitheatrum (§A.1)', system: 'Humiliation Spectacle', src: ASSET_PATHS.lorePoultryHumiliationRooster },
  { id: 'poultryhumiliationpram', title: 'The Pram and the Rooster', subtitle: 'The same man in his chicken suit, pacifier in mouth, strapped into a pram as the rooster leaps to claw him to death', system: 'Humiliation Spectacle', src: ASSET_PATHS.lorePoultryHumiliationPram },
  { id: 'poultryhumiliationgladiator', title: 'The Gladiator and the Chicken', subtitle: 'A fully armored murmillo promised an easy win against a single rooster — the joke the crowd came to see', system: 'Humiliation Spectacle', src: ASSET_PATHS.lorePoultryHumiliationGladiator },
];

/**
 * Artwork Gallery — the 39 hand-inked JPG lore plates for the Imperium's
 * systems, rendered readably in-game with a full-screen lightbox.
 */
export const ArtworkGallery: React.FC = () => {
  const [zoom, setZoom] = useState<ArtPlate | null>(null);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-sm uppercase tracking-wider text-[#F5DBA0]">
          Imperial Artwork ({PLATES.length} plates)
        </h3>
        <span className="font-mono-num text-[10px] text-[#A39887]">
          Hand-inked JPG lore plates for eugenics, beasts, the Legio, the Faith, the Operatives, Zersetzung &amp; more.
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {PLATES.map((plate) => (
          <button
            key={plate.id}
            type="button"
            onClick={() => setZoom(plate)}
            className="group text-left rounded-lg overflow-hidden border border-[#3B322B] bg-[#0F0D12] hover:border-[#D4A44A] transition-colors"
          >
            <div className="aspect-[16/9] overflow-hidden bg-black">
              <img
                src={plate.src}
                alt={plate.title}
                loading="lazy"
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </div>
            <div className="p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-sm font-bold text-[#F5DBA0]">{plate.title}</span>
                <span className="font-mono-num text-[9px] uppercase tracking-wider text-[#7CE0C9]">{plate.system}</span>
              </div>
              <p className="text-[11px] text-[#A39887] leading-snug mt-1">{plate.subtitle}</p>
            </div>
          </button>
        ))}
      </div>

      {zoom && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/90 p-4"
          onClick={() => setZoom(null)}
        >
          <div className="max-w-5xl w-full">
            <img src={zoom.src} alt={zoom.title} className="w-full rounded-lg border border-[#D4A44A]/60" />
            <div className="mt-2 text-center">
              <div className="font-display text-lg text-[#F5DBA0]">{zoom.title}</div>
              <div className="text-xs text-[#A39887] italic">{zoom.subtitle}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
