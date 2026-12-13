import React, { useState } from 'react';
import { getHeroCombatBonuses } from '../game/combatEngine';
import { ASSET_PATHS, CRAFTING_RECIPES, RESOURCE_META } from '../game/data';
import { ArtPlateStrip } from './ArtworkPanels';
import { getEffectiveBuyPrice, getStealSuccessScore } from '../game/lifeSimEngine';
import { CampaignState, InventoryItem, ResourceId } from '../game/types';

interface ArmoryViewProps {
  campaign: CampaignState;
  onEquipItem: (itemId: string) => void;
  onCraftRecipe: (recipeId: string) => void;
  onBuyMarketItem: (listingId: string) => { ok: boolean; message: string };
  onBarterMarketItem: (listingId: string) => { ok: boolean; message: string };
  onStealMarketItem: (listingId: string) => { ok: boolean; message: string };
}

const RARITY_COLOR: Record<InventoryItem['rarity'], string> = {
  Common: 'text-[#C6BAA6]',
  Rare: 'text-[#74A5E6]',
  Epic: 'text-[#C792E8]',
  'Imperial Relic': 'text-[#F5DBA0]',
};

type ArmoryTab = 'armory' | 'bazaar' | 'forge';

const EQUIPMENT_SLOTS = [
  ['weapon', 'Primary Weapon'],
  ['armor', 'Bastion Armor'],
  ['relic', 'Imperial Relic'],
  ['aiCore', 'AI Companion Core'],
] as const;

const TAB_ID = (tab: ArmoryTab) => `armory-tab-${tab}`;
const PANEL_ID = (tab: ArmoryTab) => `armory-panel-${tab}`;

export const ArmoryView: React.FC<ArmoryViewProps> = ({
  campaign,
  onEquipItem,
  onCraftRecipe,
  onBuyMarketItem,
  onBarterMarketItem,
  onStealMarketItem,
}) => {
  const [activeTab, setActiveTab] = useState<ArmoryTab>('armory');
  const [marketFeedback, setMarketFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const stats = getHeroCombatBonuses(campaign);

  const canCraft = (recipeId: string) => {
    const recipe = CRAFTING_RECIPES.find((r) => r.id === recipeId);
    if (!recipe || campaign.dinarii < recipe.dinariiCost) return false;
    return (Object.entries(recipe.materials) as Array<[ResourceId, number]>).every(
      ([res, amt]) => (campaign.resources[res] ?? 0) >= amt
    );
  };

  const equippedCount = Object.values(campaign.equipped).filter(Boolean).length;
  const availableListings = campaign.marketListings.filter((listing) => listing.stock > 0).length;
  const forgeableRecipes = CRAFTING_RECIPES.filter((recipe) => canCraft(recipe.id)).length;

  const tabs: Array<{ id: ArmoryTab; label: string; badge: string }> = [
    { id: 'armory', label: 'Armory', badge: `${equippedCount}/4` },
    { id: 'bazaar', label: 'Bazaar', badge: String(availableListings) },
    { id: 'forge', label: 'Forge', badge: String(forgeableRecipes) },
  ];

  const renderEquipmentPanel = () => (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
      <div className="xl:col-span-7">
        <div className="gothic-panel rounded-md p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#3B322B] pb-3">
            <div>
              <h2 className="font-display text-lg text-[#F5DBA0]">Imperial Armory & Equipment</h2>
              <p className="text-xs text-[#A39887]">
                Buy, barter, steal, loot, or forge wargear to amplify combat strength and moral legend.
              </p>
            </div>
            <div className="font-mono-num text-xs text-[#EAE1D0] flex items-center gap-3">
              <span>HP {stats.maxHp}</span>
              <span>·</span>
              <span>ATK {stats.attack}</span>
              <span>·</span>
              <span>ARM {stats.armor}</span>
              <span>·</span>
              <span className="text-[#7CE0C9]">Combo +{stats.comboBonusPct}%</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {EQUIPMENT_SLOTS.map(([slotKey, label]) => {
              const item = campaign.equipped[slotKey];
              return (
                <div key={slotKey} className="gothic-surface p-3.5 rounded">
                  <div className="text-[11px] uppercase tracking-wider text-[#A39887]">{label}</div>
                  {item ? (
                    <>
                      <div className={`font-display text-sm font-bold mt-1 ${RARITY_COLOR[item.rarity]}`}>
                        {item.name}
                      </div>
                      <p className="text-xs text-[#C6BAA6] mt-1">{item.description}</p>
                    </>
                  ) : (
                    <div className="text-xs ink-meta mt-1 italic">Empty slot — buy, barter, steal, or forge</div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="xl:col-span-5">
        <div className="gothic-panel rounded-md p-5 space-y-3">
          <h3 className="font-display text-sm uppercase tracking-wider text-[#C89B54]">
            Reliquary Vault ({campaign.inventory.length} Items)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-1 gap-3">
            {campaign.inventory.map((item) => {
              const isEquipped = Object.values(campaign.equipped).some((eq) => eq?.id === item.id);
              return (
                <div
                  key={item.id}
                  className="gothic-surface p-3.5 rounded flex flex-col justify-between gap-2.5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className={`font-display text-sm font-bold ${RARITY_COLOR[item.rarity]}`}>
                        {item.name}
                      </span>
                      <span className="text-[11px] font-mono-num text-[#A39887]">
                        {item.rarity}
                        {item.quantity && item.quantity > 1 ? ` ×${item.quantity}` : ''}
                      </span>
                    </div>
                    <p className="text-xs text-[#A39887] mt-1">{item.description}</p>
                    <div className="text-[11px] font-mono-num text-[#D4A44A] mt-1.5">
                      {[
                        item.bonuses.attack ? `+${item.bonuses.attack} ATK` : null,
                        item.bonuses.maxHp ? `+${item.bonuses.maxHp} HP` : null,
                        item.bonuses.armor ? `+${item.bonuses.armor} ARM` : null,
                        item.bonuses.comboBonusPct ? `+${item.bonuses.comboBonusPct}% Combo` : null,
                        item.bonuses.healAmount ? `Heals ${item.bonuses.healAmount} HP` : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </div>
                  </div>
                  {item.slot !== 'consumable' && (
                    <button
                      type="button"
                      disabled={isEquipped}
                      onClick={() => onEquipItem(item.id)}
                      className="w-full py-1.5 px-3 rounded text-xs font-display uppercase tracking-wider border border-[#4A3E33] bg-[#16131A] text-[#EAE1D0] hover:border-[#D4A44A] disabled:opacity-50 transition-colors"
                    >
                      {isEquipped ? 'Equipped' : `Equip ${item.slot}`}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );

  const renderMarketFeedback = () =>
    marketFeedback && (
      <div
        role="status"
        className={`rounded border px-4 py-2.5 text-xs flex items-center justify-between gap-3 ${
          marketFeedback.ok
            ? 'border-[#3DA68F] bg-[#122420] text-[#7CE0C9]'
            : 'border-[#8C2F36] bg-[#261317] text-[#F08E8E]'
        }`}
      >
        <span>{marketFeedback.text}</span>
        <button
          type="button"
          onClick={() => setMarketFeedback(null)}
          className="font-mono-num text-[11px] opacity-80 hover:opacity-100"
        >
          Dismiss
        </button>
      </div>
    );

  const renderBazaarPanel = () => (
    <div className="gothic-panel rounded-md p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3B322B] pb-3">
        <div>
          <h2 className="font-display text-lg text-[#F5DBA0]">
            Imperial Bazaar & Under-Vault Market
          </h2>
          <p className="text-xs text-[#A39887]">
            Purchase cleanly (+Ethics), barter strategic resources, or steal straight off the stall (-Ethics, tested vs Cunning & Stealth).
          </p>
        </div>
        <div className="font-mono-num text-[11px] text-[#C89B54]">
          Barter {campaign.civicSkills.bartering} · Stealth {campaign.civicSkills.stealthThievery}
        </div>
      </div>

      {renderMarketFeedback()}

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
        {campaign.marketListings.map((listing) => {
          const buyPrice = getEffectiveBuyPrice(listing, campaign);
          const stealCheck = getStealSuccessScore(listing, campaign);
          const canBarter = (Object.entries(listing.barterMaterials) as Array<[ResourceId, number]>).every(
            ([res, amt]) => (campaign.resources[res] ?? 0) >= amt
          );
          const soldOut = listing.stock <= 0;

          return (
            <div
              key={listing.id}
              className={`gothic-surface p-3.5 rounded space-y-2.5 ${soldOut ? 'opacity-50' : ''}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className={`font-display text-sm font-bold ${RARITY_COLOR[listing.item.rarity]}`}>
                    {listing.item.name}
                  </span>
                  <span className="text-[11px] text-[#A39887] ml-2">
                    {listing.vendorName} · {listing.district}
                  </span>
                </div>
                <span className="font-mono-num text-[11px] text-[#D4A44A]">
                  {soldOut ? 'Acquired' : `${listing.item.rarity} · ${listing.item.slot}`}
                </span>
              </div>
              <p className="text-xs text-[#C6BAA6]">{listing.item.description}</p>
              <div className="text-[11px] font-mono-num text-[#7CE0C9]">
                {[
                  listing.item.bonuses.attack ? `+${listing.item.bonuses.attack} ATK` : null,
                  listing.item.bonuses.maxHp ? `+${listing.item.bonuses.maxHp} HP` : null,
                  listing.item.bonuses.armor ? `+${listing.item.bonuses.armor} ARM` : null,
                  listing.item.bonuses.comboBonusPct ? `+${listing.item.bonuses.comboBonusPct}% Combo` : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </div>

              {!soldOut && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={campaign.dinarii < buyPrice}
                    onClick={() => {
                      const res = onBuyMarketItem(listing.id);
                      setMarketFeedback({ ok: res.ok, text: res.message });
                    }}
                    className="px-3 py-1.5 bg-[#D4A44A] text-[#0D0B0E] font-display font-bold text-xs uppercase rounded hover:bg-[#E4B860] disabled:bg-[#231F26] disabled:text-[#786E62] transition-colors"
                  >
                    Buy ({buyPrice} DA)
                  </button>
                  <button
                    type="button"
                    disabled={!canBarter}
                    onClick={() => {
                      const res = onBarterMarketItem(listing.id);
                      setMarketFeedback({ ok: res.ok, text: res.message });
                    }}
                    className="px-3 py-1.5 bg-[#132622] text-[#7CE0C9] border border-[#2F6E60] text-xs font-display uppercase rounded hover:border-[#4DC4A8] disabled:opacity-40 transition-colors"
                  >
                    Barter (
                    {(Object.entries(listing.barterMaterials) as Array<[ResourceId, number]>)
                      .map(([k, v]) => `${v} ${RESOURCE_META[k].short}`)
                      .join(', ')}
                    )
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const res = onStealMarketItem(listing.id);
                      setMarketFeedback({ ok: res.ok, text: res.message });
                    }}
                    className="px-3 py-1.5 bg-[#261417] text-[#F08E8E] border border-[#732B2B] text-xs font-display uppercase rounded hover:border-[#B83232] transition-colors ml-auto"
                  >
                    Steal ({stealCheck.playerScore} vs DC {stealCheck.difficulty})
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  const renderForgePanel = () => (
    <div className="gothic-panel rounded-md p-5 space-y-4">
      <div className="border-b border-[#3B322B] pb-3">
        <h2 className="font-display text-lg text-[#F5DBA0]">Cathedral Foundry & Forging</h2>
        <p className="text-xs text-[#A39887] mt-0.5">
          Combine strategic resources from trade routes and sieges to forge Epic weapons, relics, and BFT AI cores. (Forging Skill: {campaign.civicSkills.blacksmithing})
        </p>
        <div className="flex flex-wrap gap-3 mt-3 font-mono-num text-xs text-[#EAE1D0]">
          {(Object.keys(RESOURCE_META) as ResourceId[]).map((r) => (
            <span key={r}>
              {RESOURCE_META[r].short}: <strong className="text-[#D4A44A]">{campaign.resources[r]}</strong>
            </span>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
        {CRAFTING_RECIPES.map((recipe) => {
          const craftable = canCraft(recipe.id);
          return (
            <div key={recipe.id} className="gothic-surface p-3.5 rounded space-y-2 flex flex-col">
              <div className="flex items-center justify-between gap-2">
                <span className={`font-display text-sm font-bold ${RARITY_COLOR[recipe.resultItem.rarity]}`}>
                  {recipe.resultItem.name}
                </span>
                <span className="font-mono-num text-xs text-[#D4A44A]">{recipe.dinariiCost} DA</span>
              </div>
              <p className="text-xs text-[#A39887]">{recipe.resultItem.description}</p>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 mt-auto">
                <div className="font-mono-num text-[11px] text-[#C6BAA6]">
                  {(Object.entries(recipe.materials) as Array<[ResourceId, number]>)
                    .map(([k, v]) => `${RESOURCE_META[k].short} ${v}`)
                    .join(' · ')}
                </div>
                <button
                  type="button"
                  disabled={!craftable}
                  onClick={() => onCraftRecipe(recipe.id)}
                  className="px-4 py-1.5 bg-[#D4A44A] text-[#0D0B0E] font-display font-bold text-xs uppercase tracking-wider rounded hover:bg-[#E4B860] disabled:bg-[#231F26] disabled:text-[#786E62] transition-colors whitespace-nowrap shrink-0"
                >
                  Forge Item
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      {/* Imperial Bazaar & Forge Panorama */}
      <div className="relative rounded-lg overflow-hidden border border-[#4D3D2B] min-h-[108px] flex items-end">
        <img
          src={ASSET_PATHS.loreGladiatorsProfessions}
          alt="Professions of Blood — gladiatrix, murmillo, initiate and cyber-hound"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-70"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#080A12]/95 via-[#0C0F1A]/75 to-[#090B12]/40" />
        <div className="relative z-10 px-5 py-3.5 w-full flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="text-[10px] font-mono-num uppercase tracking-[0.2em] text-[#3EE8D2]">
              MERCATORIUM IMPERII · §A.2 LIBER ECHOORUM
            </div>
            <h2 className="font-display text-lg font-bold text-[#F5DBA0] mt-0.5">
              Imperial Bazaar, Black-Market Heists &amp; Aether Forge
            </h2>
            <p className="text-xs text-[#D2CCB9] mt-0.5">
              Buy with Denarius Atlantis, barter strategic reserves, risk covert theft, or forge imperial relics.
            </p>
          </div>
          <div className="font-mono-num text-[11px] bg-[#090B13]/85 border border-[#3C352C] rounded px-3 py-1.5 text-[#E0B04E]">
            Treasury: <strong>{campaign.dinarii} DA</strong> · Barter Skill {campaign.civicSkills.bartering} · Stealth {campaign.civicSkills.stealthThievery}
          </div>
        </div>
      </div>

      <ArtPlateStrip
        label="Officina Mirabilis · Super-Weapon Forge & the Vice Vault Market"
        plates={['loreWonderWeapon', 'loreChemistViceVaults', 'loreFiveYearPlan']}
        columns={3}
      />

      {/* Segmented Armory Sections */}
      <div role="tablist" aria-label="Armory sections" className="flex flex-wrap gap-1.5">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={TAB_ID(tab.id)}
              aria-selected={active}
              aria-controls={PANEL_ID(tab.id)}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2 rounded text-xs font-display uppercase tracking-wider border transition-colors ${
                active
                  ? 'bg-[#2A2218] border-[#D4A44A] text-[#F5DBA0]'
                  : 'bg-[#15121A] border-[#342C26] text-[#A39887] hover:text-[#EAE1D0]'
              }`}
            >
              {tab.label}
              <span
                className={`ml-1.5 px-1.5 py-0.5 rounded-sm text-[10px] font-mono-num tracking-normal ${
                  active ? 'bg-[#D4A44A]/20 text-[#F5DBA0]' : 'bg-[#241F28] text-[#8C8172]'
                }`}
              >
                {tab.badge}
              </span>
            </button>
          );
        })}
      </div>

      <div role="tabpanel" id={PANEL_ID('armory')} aria-labelledby={TAB_ID('armory')} hidden={activeTab !== 'armory'}>
        {renderEquipmentPanel()}
      </div>
      <div role="tabpanel" id={PANEL_ID('bazaar')} aria-labelledby={TAB_ID('bazaar')} hidden={activeTab !== 'bazaar'}>
        {renderBazaarPanel()}
      </div>
      <div role="tabpanel" id={PANEL_ID('forge')} aria-labelledby={TAB_ID('forge')} hidden={activeTab !== 'forge'}>
        {renderForgePanel()}
      </div>
    </div>
  );
};
