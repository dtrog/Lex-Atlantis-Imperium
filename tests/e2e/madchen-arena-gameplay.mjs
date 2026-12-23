// Official E2E: Mädchen First Blood -> bloodlust ledger -> sabotage -> bombing -> assassination.
// Also proves the all-show theatre default, three rippling banner textures and the live bloodlust meter.
// Uses a seeded graduated Mädchen, a deterministic Math.random=0.01 for the covert rolls only
// (unit tests cover the fail branches), and reads the settled campaign back from autosave.
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { AppDriver, sleep } from './app-driver.mjs';
import { fileURLToPath } from 'node:url';
const OUT=fileURLToPath(new URL('../../docs/screenshots/', import.meta.url));
const driver=await AppDriver.start({build:false});
const cdp=driver.cdp;
const shot=async(name)=>{ if(process.env.MADCHEN_E2E_SKIP_SHOTS!=='1') await writeFile(OUT+name,await cdp.captureScreenshot()); }; const raw=cdp.send.bind(cdp); cdp.send=(m,p={},t=15000)=>raw(m,p,t===15000?120000:t);
async function waitFor(fn,timeout=10000,poll=120,args=[]){const end=Date.now()+timeout;let last;while(Date.now()<end){try{const v=await cdp.evaluate(fn,...args);if(v)return v;}catch(e){last=e;}await sleep(poll);}throw new Error('waitFor timeout '+timeout+(last?' '+last.message:''));}
const HEIR_BASE={generation:2,bornCycle:0,parentSpouseName:'Livia Corvus',inheritedTraitIds:[],potentialStats:{},doctrineFocus:'Martial',isDesignatedHeir:false,tutoringLevel:0,affinity:22,politicalStance:'Iron Tyranny',autonomyMood:'Devoted',willingToJoinMission:false};
try{
 await driver.resetAndBoot('?autostart=1'); await sleep(500);
 await waitFor(()=>Boolean(document.querySelector('[data-testid="world3d-view"]')),9000);
 await driver.activateButtonByText(/^Save$/i);
 await waitFor(()=>Boolean(document.querySelector('[aria-labelledby="save-load-modal-title"]')),5000);
 const res=await cdp.evaluate((b)=>{const key='lex_atlantis_imperium_slots_v2';const a=JSON.parse(localStorage.getItem(key)||'null');const c=a?.autosave?.payload?.campaign;if(!c)return 'none';const gritty={might:26,agility:28,intellect:22,charisma:24,cunning:20,resilience:30};c.dinarii=Math.max(Number(c.dinarii)||0,1200);c.dynasty={...c.dynasty,spouseName:'Livia Corvus',heirs:[{...b,id:'heir_e2e_lyra',name:'Lyra Corvus',gender:'female',stats:gritty,ageCycles:20,madchen:{enrolled:true,trainingCycles:4,graduated:true}}]};localStorage.setItem(key,JSON.stringify(a));const dlg=document.querySelector('[aria-labelledby="save-load-modal-title"]');const btn=Array.from(dlg?.querySelectorAll('button')||[]).find(x=>/^Load Autosave$/i.test((x.textContent||'').trim()));if(!btn)return 'nobtn';if(btn.disabled)return 'disabled';btn.click();return 'clicked';},HEIR_BASE);
 assert.equal(res,'clicked'); console.log('SEED+LOAD',res);
 await waitFor(()=>!document.querySelector('[aria-labelledby="save-load-modal-title"]'),6000);
 await driver.clickNavTab(/^(Polity|Vetting.*)$/i); await sleep(500); await driver.clickSelector('[data-testid="polity-subtab-arena"]'); await sleep(500);
 await waitFor(()=>{const b=document.querySelector('[data-testid="arena-bout-unterkind"]');return Boolean(b&&!b.disabled&&/Lyra/.test(b.textContent))},6000);
 console.log('BOUT',await cdp.evaluate(()=>{const b=document.querySelector('[data-testid="arena-bout-unterkind"]');return b?b.textContent.replace(/\s+/g,' ').trim().slice(-300)+' disabled='+b.disabled:'absent'}));
 await cdp.evaluate(()=>document.querySelector('[data-testid="arena-bout-unterkind"]')?.click());
 await driver.waitForCombatArenaReady(); await waitFor(()=>document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-theatre')==='true',5000); await sleep(1800);
 let s=await cdp.evaluate(()=>{const r=document.querySelector('[data-testid="combat-arena-3d"]');const m=document.querySelector('[data-testid="madchen-bloodlust-meter"]');const bc=document.querySelector('[data-arena-banner-textures-loaded]');return {theatre:r.getAttribute('data-arena-theatre'),show:r.getAttribute('data-arena-show'),elapsed:r.getAttribute('data-arena-elapsed'),phase:r.getAttribute('data-combat-phase'),tier:m?.getAttribute('data-tier'),bloodlust:m?.getAttribute('data-bloodlust'),berserk:m?.getAttribute('data-berserk'),mtext:m?.textContent.replace(/\s+/g,' ').trim().slice(0,220),bannerLoaded:bc?.getAttribute('data-arena-banner-textures-loaded'),families:bc?.getAttribute('data-arena-banner-families'),ripple:bc?.getAttribute('data-arena-banner-ripple'),badge:r.getAttribute('data-arena-berserk'),stage:(()=>{const b=document.querySelector('[data-testid="arena-stage"]')?.getBoundingClientRect();return b?{w:Math.round(b.width),h:Math.round(b.height)}:null})()};});
 s.rail=await cdp.evaluate(()=>Array.from(document.querySelectorAll('[data-testid="arena-fighter-card"]')).map(c=>({id:c.getAttribute('data-unit-id'),hp:c.getAttribute('data-hp'),maxHp:c.getAttribute('data-max-hp'),weapon:c.getAttribute('data-weapon'),gear:c.getAttribute('data-gear'),wound:c.getAttribute('data-wound'),epithet:c.getAttribute('data-epithet')}))); s.heir=await cdp.evaluate(()=>{const a=JSON.parse(localStorage.getItem('lex_atlantis_imperium_slots_v2')||'null');const h=a?.autosave?.payload?.campaign?.dynasty?.heirs?.find(x=>x.id==='heir_e2e_lyra');return h?{combatXp:h.combatXp,combatLevel:h.combatLevel,tutoringLevel:h.tutoringLevel,ageCycles:h.ageCycles,stats:h.stats}:null}); console.log('LIVE',JSON.stringify(s)); await shot('madchen-first-blood-show-live.png');
 assert.equal(s.theatre,'true','every real-time show opens in the full-viewport theatre');
 assert.equal(s.show,'live');
 assert.equal(s.bloodlust,'0','Mädchen enters her first blood with an empty ledger');
 assert.equal(s.bannerLoaded,'3','three generated banner textures loaded into the stadium');
 assert.equal(s.families,'3','three different textile artwork families are instanced');
 assert.equal(s.ripple,'true','the wind-ripple banner shader is active');
 assert.ok(s.stage && s.stage.w>=1300 && s.stage.h>=600,'theatre keeps the 3D view large ('+JSON.stringify(s.stage)+')');
 let speed=await cdp.evaluate(()=>document.querySelector('[data-testid="spectacle-speed"]')?.getAttribute('data-speed')); console.log('SPEED',speed); if(speed==='1') await driver.clickSelector('[data-testid="spectacle-speed"]');
 await waitFor(()=>Boolean(document.querySelector('[data-testid="spectacle-verdict"]')),90000,300);
 const verdict=await cdp.evaluate(()=>{const r=document.querySelector('[data-testid="combat-arena-3d"]');const v=document.querySelector('[data-testid="spectacle-verdict"]');return {text:v.textContent.replace(/\s+/g,' ').trim().slice(0,600),bloodlust:r.querySelector('[data-testid="madchen-bloodlust-meter"]')?.getAttribute('data-bloodlust'),phase:r.getAttribute('data-combat-phase'),open:!!document.querySelector('[data-testid="arena-theatre-verdict-open"]'),elapsed:Number(r.getAttribute('data-arena-elapsed'))||0}}); console.log('VERDICT',verdict); console.log('FIRST BLOOD DURATION',verdict.elapsed+'ms');
 assert.equal(verdict.phase,'victory','the Mädchen bout reaches a victory verdict'); assert.ok(verdict.elapsed>=13500&&verdict.elapsed<=17000,'first blood now fills the same ~15s arena card as other shows, got '+verdict.elapsed+'ms');
 await shot('madchen-first-blood-verdict-live.png');
 await driver.clickSelector('[data-testid="arena-theatre-verdict-open"]'); await sleep(400);
 const conclude=await cdp.evaluate(()=>{const b=document.querySelector('[data-testid="combat-conclude"]');if(!b)return 'none';return JSON.stringify({txt:b.textContent.replace(/\s+/g,' ').trim().slice(0,200),disabled:b.disabled});}); console.log('CONCLUDE',conclude);
 if(conclude!=='none') await driver.clickSelector('[data-testid="combat-conclude"]'); await sleep(1500);
 console.log('AFTER CONCLUDE',await cdp.evaluate(()=>{const r=document.querySelector('[data-testid="combat-arena-3d"]');const title=document.querySelector('[data-testid="polity-subtab-arena"]');return {arena:!!r,polity:!!title,body:(document.body.innerText||'').replace(/\s+/g,' ').slice(0,400)}}));
 await sleep(1200);
 await driver.activateButtonByText(/^Save$/i);
 await waitFor(()=>Boolean(document.querySelector('[aria-labelledby="save-load-modal-title"]')),5000);
 const first=await cdp.evaluate(()=>{const a=JSON.parse(localStorage.getItem('lex_atlantis_imperium_slots_v2')||'null');const c=a?.autosave?.payload?.campaign;const h=c?.dynasty?.heirs?.find(x=>x.id==='heir_e2e_lyra');return h?{firstBloodCycle:h.madchen?.firstBloodCycle,bloodlust:h.madchen?.bloodlust,heat:h.madchen?.heat,dinarii:c.dinarii,ops:h.madchen?.operations||[]}:{none:true};});
 console.log('FIRST BLOOD STATE',JSON.stringify(first));
 assert.equal(first.firstBloodCycle,1,'her first arena victory opens the ledger with first blood');
 assert.equal(first.bloodlust,22,'first blood grants 22 bloodlust');
 assert.equal(first.ops.length,0,'no covert operations before first blood');
 const preEuropa=await cdp.evaluate(()=>{const a=JSON.parse(localStorage.getItem('lex_atlantis_imperium_slots_v2')||'null');const n=a?.autosave?.payload?.campaign?.nations?.find(x=>x.id==='europa');return n?{stability:n.stability,infiltration:n.infiltration??0,garrisonPower:n.garrisonPower,regulatorAlive:n.regulatorAlive}:null;});
 assert.ok(preEuropa,'Europan target is present before the cell acts');
 await cdp.keyTap('Escape'); await sleep(500);
 console.log('AFTER ESC', await cdp.evaluate(()=>({modal:!!document.querySelector('[aria-labelledby="save-load-modal-title"]'),tabs:Array.from(document.querySelectorAll('[role=tab]')).filter(x=>x.getAttribute('data-testid')?.includes('polity')).map(x=>x.getAttribute('data-testid')+':'+x.getAttribute('aria-selected'))})));
 await cdp.evaluate(()=>document.querySelector('[data-testid="polity-subtab-lineage"]')?.click()); await sleep(800);
 console.log('AFTER TAB', await cdp.evaluate(()=>({tabs:Array.from(document.querySelectorAll('[role=tab]')).filter(x=>x.getAttribute('data-testid')?.includes('polity')).map(x=>x.getAttribute('data-testid')+':'+x.getAttribute('aria-selected')),headings:Array.from(document.querySelectorAll('h3')).map(h=>h.textContent.trim().slice(0,100)).filter(Boolean).slice(0,20),panel:!!document.querySelector('[data-testid="madchen-operations-panel"]'),body:document.body.innerText.replace(/\s+/g,' ').slice(0,500)})));
 const ops=await cdp.evaluate(()=>{const p=document.querySelector('[data-testid="madchen-operations-panel"]');if(!p)return {panel:false,body:document.body.innerText.replace(/\s+/g,' ').slice(0,300)};const buttons=Array.from(p.querySelectorAll('button')).map(b=>({id:b.getAttribute('data-testid'),txt:b.textContent.replace(/\s+/g,' ').trim().slice(0,80),disabled:b.disabled,title:b.getAttribute('title')}));const sel=document.querySelector('[data-testid="madchen-op-target"]');return {panel:true,text:p.innerText.replace(/\s+/g,' ').slice(0,1200),buttons,targets:sel?Array.from(sel.options).map(o=>({v:o.value,t:o.textContent.trim().slice(0,50)})):null};});
 console.log('OPS',JSON.stringify(ops));
 assert.equal(ops.panel,true,'the Mädchen Dossier unlocks after first blood');
 const opButton=(k)=>ops.buttons.find(b=>b.id==='madchen-op-'+k+'-heir_e2e_lyra');
 assert.equal(opButton('sabotage').disabled,false,'sabotage is the first available rung');
 assert.equal(opButton('bombing').disabled,true,'bombing waits for sabotage');
 assert.equal(opButton('assassination').disabled,true,'assassination waits for bombing');
 assert.match(opButton('sabotage').txt,/15 bloodlust/i,'the sabotage button shows its bloodlust price beside the DA cost');
 assert.match(opButton('sabotage').title,/15 bloodlust/i,'the ready title carries the bloodlust price');
 assert.match(opButton('bombing').title,/25 bloodlust/i,'the disabled bombing button names its 25 bloodlust price');
 assert.match(opButton('bombing').title,/has 22/,'the 22-bloodlust refusal says what she has');
 await shot('madchen-operations-firstblood-live.png');
 // First Blood's 22 bloodlust buys only sabotage. Seed enough for the legal full
 // chain (80 → 65 → 40 → 0) in the autosave and reload it through the real dialog.
 await driver.activateButtonByText(/^Save$/i);
 await waitFor(()=>Boolean(document.querySelector('[aria-labelledby="save-load-modal-title"]')),5000);
 const boosted=await cdp.evaluate(()=>{const key='lex_atlantis_imperium_slots_v2';const a=JSON.parse(localStorage.getItem(key)||'null');const c=a?.autosave?.payload?.campaign;const h=c?.dynasty?.heirs?.find(x=>x.id==='heir_e2e_lyra');if(!h?.madchen)return 'none';h.madchen.bloodlust=80;localStorage.setItem(key,JSON.stringify(a));const dlg=document.querySelector('[aria-labelledby="save-load-modal-title"]');const btn=Array.from(dlg?.querySelectorAll('button')||[]).find(x=>/^Load Autosave$/i.test((x.textContent||'').trim()));if(!btn)return 'nobtn';if(btn.disabled)return 'disabled';btn.click();return 'clicked';});
 assert.equal(boosted,'clicked','the E2E seeds bloodlust 80 for the legal full chain');
 await waitFor(()=>!document.querySelector('[aria-labelledby="save-load-modal-title"]'),6000);
 await sleep(900);
 // In-page clicks after the reload (no CDP Input.dispatchMouseEvent): robust when the host is busy.
 await cdp.evaluate(()=>{const nav=document.querySelector('nav[aria-label="Campaign Theaters"]');const b=Array.from(nav?.querySelectorAll('button')||[]).find(x=>/^(Polity|Vetting.*)$/i.test((x.textContent||'').trim()));b?.click();}); await sleep(400);
 await waitFor(()=>Boolean(document.querySelector('[data-testid="polity-subtab-lineage"]')),5000);
 await cdp.evaluate(()=>document.querySelector('[data-testid="polity-subtab-lineage"]')?.click()); await sleep(800);
 await waitFor(()=>Boolean(document.querySelector('[data-testid="madchen-operations-panel"]')),6000);
 const seeded=await cdp.evaluate(()=>{const p=document.querySelector('[data-testid="madchen-operations-panel"]');const value=p?.querySelector('[data-testid="madchen-bloodlust-value-heir_e2e_lyra"]')?.textContent||'';return {value,buttons:Array.from(p?.querySelectorAll('button')||[]).map(b=>({id:b.getAttribute('data-testid'),disabled:b.disabled,title:b.getAttribute('title'),txt:b.textContent.replace(/\s+/g,' ').trim()}))};});
 console.log('SEEDED BLOODLUST',JSON.stringify(seeded));
 assert.equal(seeded.value,'80/100','the seeded ledger shows 80 bloodlust before the ladder');
 assert.equal(seeded.buttons.find(b=>b.id==='madchen-op-sabotage-heir_e2e_lyra').disabled,false,'sabotage is legal at 80');
 assert.equal(seeded.buttons.find(b=>b.id==='madchen-op-bombing-heir_e2e_lyra').disabled,true,'bombing still waits for a successful sabotage');
 await cdp.evaluate(()=>{window.__origRandom=Math.random; Math.random=()=>0.01;});
 const opSnap=()=>cdp.evaluate(()=>{const p=document.querySelector('[data-testid="madchen-operations-panel"]');if(!p)return {panel:false};return {panel:true,notice:document.querySelector('[data-testid="madchen-op-notice"]')?.textContent||'', value:p.querySelector('[data-testid="madchen-bloodlust-value-heir_e2e_lyra"]')?.textContent||'', buttons:Array.from(p.querySelectorAll('button')).map(b=>({id:b.getAttribute('data-testid'),text:b.textContent.replace(/\s+/g,' ').trim(),disabled:b.disabled,title:b.getAttribute('title')})), text:p.innerText.replace(/\s+/g,' ').slice(-900)};});
 console.log('OPS BEFORE',JSON.stringify(await opSnap()));
 for(const kind of ['sabotage','bombing','assassination']){
  const clicked=await cdp.evaluate(k=>{const p=document.querySelector('[data-testid="madchen-operations-panel"]');const b=p&&p.querySelector('[data-testid="madchen-op-'+k+'-heir_e2e_lyra"]');if(!b)return 'missing';if(b.disabled)return 'disabled '+b.title;b.click();return 'clicked';},kind);
  console.log('CLICKED',kind,clicked); if(clicked!=='clicked')throw new Error('operation not clickable '+kind+' '+clicked);
  await sleep(900); const snap=await opSnap(); console.log('AFTER '+kind,JSON.stringify(snap));
  assert.equal(snap.panel,true);
  if(kind==='sabotage'){ assert.match(snap.notice,/sabotages Europan Regulatory Directorate/); assert.equal(snap.buttons.find(b=>b.id==='madchen-op-bombing-heir_e2e_lyra').disabled,false,'the successful sabotage unlocks bombing'); }
  if(kind==='bombing'){ assert.match(snap.notice,/bombs Europan Regulatory Directorate/); assert.equal(snap.buttons.find(b=>b.id==='madchen-op-assassination-heir_e2e_lyra').disabled,false,'the successful bombing unlocks assassination'); }
  if(kind==='assassination') assert.match(snap.notice,/High Commissioner Astrid Lindholm is dead/);
 }
 await cdp.evaluate(()=>{Math.random=window.__origRandom;});
 await cdp.evaluate(()=>document.querySelector('[data-testid="madchen-operations-panel"]')?.scrollIntoView({block:'center'})); await sleep(400);
 await shot('madchen-operations-chain-live.png');
 await sleep(1100);
 const finalState=await cdp.evaluate(()=>{const a=JSON.parse(localStorage.getItem('lex_atlantis_imperium_slots_v2')||'null');const c=a?.autosave?.payload?.campaign;const h=c?.dynasty?.heirs?.find(x=>x.id==='heir_e2e_lyra');const n=c?.nations?.find(x=>x.id==='europa');return {dinarii:c?.dinarii,madchen:h?.madchen,europa:n?{stability:n.stability,infiltration:n.infiltration,garrisonPower:n.garrisonPower,regulatorAlive:n.regulatorAlive}:null};});
 console.log('FINAL OPS STATE',JSON.stringify(finalState));
 assert.equal(finalState.dinarii,first.dinarii-285,'the ladder costs 45 + 90 + 150 DA');
 assert.equal(finalState.madchen.heat,39,'successful ops leave heat at 4 + 10 + 25');
 assert.equal(finalState.madchen.bloodlust,0,'the ladder spends her bloodlust');
 assert.deepEqual(finalState.madchen.operations.map(o=>o.kind),['sabotage','bombing','assassination']);
 assert.ok(finalState.madchen.operations.every(o=>o.success),'all three operations succeeded');
 assert.equal(finalState.europa.stability,preEuropa.stability-55,'sabotage -10, bombing -20 and assassination -25 stability');
 assert.equal(finalState.europa.infiltration,preEuropa.infiltration+13,'sabotage +5 and bombing +8 infiltration');
 assert.ok(finalState.europa.garrisonPower < preEuropa.garrisonPower,'bombing severs the garrison payroll (clamped by the living economy)');
 assert.equal(finalState.europa.regulatorAlive,false,'the assassination kills High Commissioner Astrid Lindholm');
 console.log('MADCHEN_ARENA_GAMEPLAY_OK');
}catch(e){console.error('PROBE FAIL',e.stack||e);process.exitCode=1;}finally{await driver.close();}
