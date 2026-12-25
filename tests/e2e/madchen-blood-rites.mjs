// Official E2E: Mädchen rites from First Blood to Elite on the Wave-104 hunger model —
// three slay rites (bloodlust 22 -> 14 -> 6), the 6–12 bloodlust die to the gate of 90, then the cycle's Fourth Blood rampage.
// Each bout runs in a fresh headless Chrome: a second WebGL arena on this Mac's hardware GPU
// kills the browser's GPU channel in the harness (GPU state invalid after WaitForGetOffsetInRange).
// The campaign's real autosave is handed to the next browser through the Save / Load Autosave dialog,
// so every bout still uses the game's mission CTA and real settlement ledger, not a test hook.
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { AppDriver, sleep } from './app-driver.mjs';
import { fileURLToPath } from 'node:url';
const OUT=fileURLToPath(new URL('../../docs/screenshots/', import.meta.url));
const HEIR_ID='heir_e2e_lyra'; const SLOT_KEY='lex_atlantis_imperium_slots_v2';
const MALE_NAMES=['Corrupted Brother','Second Branded Son','Third Branded Son','Fourth Branded Son','Fifth Branded Son','Sixth Branded Son'];
const VERDICTS=['slay','slay','slay'];
// Wave 104 hunger model: the first blood grants 22; every later arena win satiates 8. Only a slay seals a rite.
const EXPECT=[{bloodlust:22,completed:1,fatalities:1,humiliations:0,graduated:false},{bloodlust:14,completed:2,fatalities:2,humiliations:0,graduated:false},{bloodlust:6,completed:3,fatalities:3,humiliations:0,graduated:false}];
// The handoff string is scoped to this process: it is deleted before the run and written only after a settlement.
const HANDOFF=fileURLToPath(new URL('../../.e2e-madchen-rites-handoff.json', import.meta.url));
let driver=await AppDriver.start({build:false}); let cdp=driver.cdp;
async function waitFor(fn,timeout=10000,poll=120,args=[]){const end=Date.now()+timeout;let last;while(Date.now()<end){try{const v=await cdp.evaluate(fn,...args);if(v)return v;}catch(e){last=e;}await sleep(poll);}throw new Error('waitFor timeout '+timeout+(last?' '+last.message:''));}
async function readCampaign(){return cdp.evaluate((id)=>{try{const a=JSON.parse(localStorage.getItem('lex_atlantis_imperium_slots_v2')||'null');const c=a?.autosave?.payload?.campaign;const h=c?.dynasty?.heirs?.find(x=>x.id===id);if(!h)return {none:true};return {bloodlust:h.madchen?.bloodlust??0,firstBloodCycle:h.madchen?.firstBloodCycle??null,rites:h.madchen?.bloodRites??null,graduated:Boolean(h.madchen?.graduated),trainingCycles:h.madchen?.trainingCycles??0,destabilised:Boolean(c.arenaDestabilisation)};}catch(e){return {error:String(e)}};},HEIR_ID);}
async function readRitesDom(){return cdp.evaluate((id)=>{const get=(s)=>document.querySelector(s);return {panel:Boolean(get('[data-testid="madchen-blood-rite-progress-'+id+'"]')),progress:get('[data-testid="madchen-blood-rite-progress-'+id+'"]')?.textContent?.trim()||'',states:[1,2,3,4].map(i=>get('[data-testid="madchen-blood-rite-'+i+'-'+id+'"]')?.getAttribute('data-blood-rite-state')||null),enterText:get('[data-testid="madchen-blood-rite-enter-'+id+'"]')?.textContent?.replace(/\s+/g,' ').trim()||null,text:get('[data-testid="madchen-blood-rite-missions-'+id+'"]')?.innerText?.replace(/\s+/g,' ').slice(0,900)||''};},HEIR_ID);}
async function ensureRites(){let visible=await cdp.evaluate((id)=>Boolean(document.querySelector('[data-testid="madchen-blood-rite-progress-'+id+'"]')),HEIR_ID);if(!visible){await driver.clickNavTab(/^(Polity|Vetting.*)$/i);await sleep(300);await cdp.evaluate(()=>document.querySelector('[data-testid="polity-subtab-lineage"]')?.click());await sleep(450);visible=await cdp.evaluate((id)=>Boolean(document.querySelector('[data-testid="madchen-blood-rite-progress-'+id+'"]')),HEIR_ID);}if(!visible)throw new Error('blood-rite card not visible: '+await cdp.evaluate(()=>document.body.innerText.replace(/\s+/g,' ').slice(0,500)));await cdp.evaluate(()=>{const d=document.querySelector('[data-testid="madchen-blood-rites"]');if(d&&!d.open)d.open=true;});await waitFor((id)=>{const el=document.querySelector('[data-testid="madchen-blood-rite-progress-'+id+'"]');return Boolean(el&&el.getBoundingClientRect().width>0);},7000,120,[HEIR_ID]);return readRitesDom();}
async function shot(name){await writeFile(OUT+name,await cdp.captureScreenshot());}
async function openSaveDialog(){await driver.activateButtonByText(/^Save$/i);await waitFor(()=>Boolean(document.querySelector('[aria-labelledby="save-load-modal-title"]')),5000);}
async function loadCurrentAutosave(){const b=await cdp.evaluate(()=>{const dlg=document.querySelector('[aria-labelledby="save-load-modal-title"]');const btn=Array.from(dlg?.querySelectorAll('button')||[]).find(x=>/^Load Autosave$/i.test((x.textContent||'').trim()));if(!btn)return 'nobtn';if(btn.disabled)return 'disabled';btn.click();return 'clicked';});assert.equal(b,'clicked');await waitFor(()=>!document.querySelector('[aria-labelledby="save-load-modal-title"]'),6000);}
async function bootAfterSettlement(){await driver.close();driver=await AppDriver.start({build:false});cdp=driver.cdp;await driver.resetAndBoot('?autostart=1');await waitFor(()=>Boolean(document.querySelector('[data-testid="world3d-view"]')),9000);await openSaveDialog();const saved=await readFile(HANDOFF,'utf8');const res=await cdp.evaluate((slots)=>{localStorage.setItem('lex_atlantis_imperium_slots_v2',slots);return 'restored';},saved);assert.equal(res,'restored');await loadCurrentAutosave();await driver.clickNavTab(/^(Polity|Vetting.*)$/i);await sleep(500);}
import { readFile } from 'node:fs/promises';
try{
 await driver.resetAndBoot('?autostart=1'); await sleep(500); await waitFor(()=>Boolean(document.querySelector('[data-testid="world3d-view"]')),9000);
 await openSaveDialog();
 const res=await cdp.evaluate((b)=>{const key='lex_atlantis_imperium_slots_v2';const a=JSON.parse(localStorage.getItem(key)||'null');const c=a?.autosave?.payload?.campaign;if(!c)return 'none';const gritty={might:34,agility:36,intellect:30,charisma:30,cunning:30,resilience:38};const unterkind=[{id:'unterkind_e2e_female',name:'Corrupted Daughter',ageCycles:11,brand:'Unterkind',gender:'female'},...b.males.map((name,i)=>({id:'unterkind_e2e_male_'+(i+1),name,ageCycles:12+i,brand:'Unterkind',gender:'male'}))];c.dinarii=Math.max(Number(c.dinarii)||0,1200);c.unterkind=unterkind;c.arenaDestabilisation=null;c.dynasty={...c.dynasty,spouseName:'Livia Corvus',heirs:[{...b.heir,id:'heir_e2e_lyra',name:'Lyra Corvus',gender:'female',stats:gritty,ageCycles:20,madchen:{enrolled:true,trainingCycles:4,graduated:false},combatLevel:2}]};localStorage.setItem(key,JSON.stringify(a));const dlg=document.querySelector('[aria-labelledby="save-load-modal-title"]');const btn=Array.from(dlg?.querySelectorAll('button')||[]).find(x=>/^Load Autosave$/i.test((x.textContent||'').trim()));if(!btn)return 'nobtn';if(btn.disabled)return 'disabled';btn.click();return 'clicked';},{heir:{generation:2,bornCycle:0,parentSpouseName:'Livia Corvus',inheritedTraitIds:[],potentialStats:{},doctrineFocus:'Martial',isDesignatedHeir:false,tutoringLevel:4,affinity:22,politicalStance:'Iron Tyranny',autonomyMood:'Devoted',willingToJoinMission:false},males:MALE_NAMES});
 assert.equal(res,'clicked'); console.log('SEED+LOAD',res); await waitFor(()=>!document.querySelector('[aria-labelledby="save-load-modal-title"]'),6000); await driver.clickNavTab(/^(Polity|Vetting.*)$/i); await sleep(500);
 let dom=await ensureRites(); console.log('RITES START',JSON.stringify(dom)); assert.match(dom.progress,/^Bloods 0\/4/); assert.deepEqual(dom.states,['active','locked','locked','locked']); assert.match(dom.enterText,/win First Blood/i);
 for(let i=0;i<VERDICTS.length;i++){
  if(i>0){await bootAfterSettlement();dom=await ensureRites();console.log('RESUMED '+(i+1),JSON.stringify({progress:dom.progress,states:dom.states,enter:dom.enterText}));}
  const verdict=VERDICTS[i]; const launched=await cdp.evaluate((id)=>{const b=document.querySelector('[data-testid="madchen-blood-rite-enter-'+id+'"]');if(!b)return 'missing';if(b.disabled)return 'disabled';b.click();return b.textContent.replace(/\s+/g,' ').trim();},HEIR_ID); console.log('LAUNCH '+(i+1),launched); assert.notEqual(launched,'missing'); assert.notEqual(launched,'disabled');
  await driver.waitForCombatArenaReady(); await waitFor(()=>document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-theatre')==='true',5000); await sleep(1400);
  if(i===0){const opened=await cdp.evaluate(()=>{const r=document.querySelector('[data-testid="combat-arena-3d"]');return {theatre:r.getAttribute('data-arena-theatre'),show:r.getAttribute('data-arena-show'),phase:r.getAttribute('data-combat-phase'),bill:document.querySelector('[data-testid="arena-stage-bill"]')?.textContent?.replace(/\s+/g,' ').slice(0,500)||'',bloodlust:document.querySelector('[data-testid="madchen-bloodlust-meter"]')?.getAttribute('data-bloodlust'),tier:document.querySelector('[data-testid="madchen-bloodlust-meter"]')?.getAttribute('data-tier')};});console.log('OPENING SHOW',JSON.stringify(opened));assert.match(opened.bill,/Lyra Corvus vs Corrupted Brother/,'the blood-rite CTA must pick the male Unterkind although a female is first in the roster');assert.doesNotMatch(opened.bill,/Corrupted Daughter/,'the female Unterkind is never the First Blood opponent');await shot('madchen-rites-first-blood-live.png');}
  const speed=await cdp.evaluate(()=>document.querySelector('[data-testid="spectacle-speed"]')?.getAttribute('data-speed'));if(speed==='1')await cdp.evaluate(()=>document.querySelector('[data-testid="spectacle-speed"]')?.click());
  const phase=await waitFor(()=>{const r=document.querySelector('[data-testid="combat-arena-3d"]');return r?.querySelector('[data-testid="spectacle-verdict"]')?r.getAttribute('data-combat-phase'):null;},90000,250);assert.equal(phase,'victory','bout '+(i+1)+' must end in victory for the Mädchen');
  console.log('BOUT '+(i+1),await cdp.evaluate(()=>{const r=document.querySelector('[data-testid="combat-arena-3d"]');const m=document.querySelector('[data-testid="madchen-bloodlust-meter"]');return JSON.stringify({phase:r.getAttribute('data-combat-phase'),elapsed:r.getAttribute('data-arena-elapsed'),bloodlust:m?.getAttribute('data-bloodlust'),tier:m?.getAttribute('data-tier'),bill:document.querySelector('[data-testid="arena-stage-bill"]')?.textContent?.replace(/\s+/g,' ').slice(0,110)});}));
  let open=await cdp.evaluate(()=>document.querySelector('[data-testid="arena-theatre-verdict-open"]')?.getAttribute('aria-pressed'));if(open!=='true')await cdp.evaluate(()=>document.querySelector('[data-testid="arena-theatre-verdict-open"]')?.click());await sleep(450);
  const thumb=await waitFor((v)=>{const b=document.querySelector('[data-testid="spectacle-verdict-'+v+'"]');return b&&!b.disabled&&b.getBoundingClientRect().width>0?b.textContent.replace(/\s+/g,' ').trim():null;},9000,120,[verdict]);console.log('THUMB '+(i+1),verdict,thumb);await cdp.evaluate((v)=>document.querySelector('[data-testid="spectacle-verdict-'+v+'"]')?.click(),verdict);await sleep(500);
  if(verdict==='humiliate')await waitFor(()=>Boolean(document.querySelector('[data-testid="spectacle-humiliation-receipt"]')),5000);const disabled=await cdp.evaluate(()=>Array.from(document.querySelectorAll('[data-testid^="spectacle-verdict-"]')).filter(b=>['spare','slay','humiliate'].some(v=>b.getAttribute('data-testid')==='spectacle-verdict-'+v)).every(b=>b.disabled));assert.equal(disabled,true,'the thumb is given exactly once');
  if(i===0)await shot('madchen-rites-first-verdict-live.png');if(i===1)await shot('madchen-rites-second-blood-verdict-live.png');
  await cdp.evaluate(()=>document.querySelector('[data-testid="combat-conclude"]')?.click());await waitFor(()=>!document.querySelector('[data-testid="combat-arena-3d"]'),14000);await sleep(900);
  const c=await readCampaign();const e=EXPECT[i];console.log('SETTLED '+(i+1),JSON.stringify(c));assert.equal(c.firstBloodCycle,1);assert.equal(c.bloodlust,e.bloodlust,'bloodlust ledger after bout '+(i+1));assert.equal(c.rites?.completed,e.completed,'sealed bloods after bout '+(i+1));assert.equal(c.rites?.fatalities,e.fatalities,'slay count after bout '+(i+1));assert.equal(c.rites?.humiliations,e.humiliations,'humiliation count after bout '+(i+1));assert.equal(c.graduated,e.graduated,'Elite status after bout '+(i+1));
  dom=await ensureRites();console.log('RITES DOM '+(i+1),JSON.stringify({progress:dom.progress,states:dom.states,enter:dom.enterText}));assert.ok(dom.progress.startsWith('Bloods '+e.completed+'/4'),'card reflects the sealed mission progress');
  if(i===1)await shot('madchen-rites-second-blood-sealed-live.png');
  if(i<VERDICTS.length-1){const slots=await cdp.evaluate((key)=>localStorage.getItem(key),SLOT_KEY);if(!slots||slots.length<1000)throw new Error('no campaign autosave to hand off after bout '+(i+1));await writeFile(HANDOFF,slots);console.log('HANDOFF '+(i+1),slots.length);}
 }
 dom=await ensureRites();
 console.log('THIRD BLOOD SEALED',JSON.stringify({progress:dom.progress,states:dom.states,enter:dom.enterText}));
 assert.match(dom.progress,/^Bloods 3\/4/);
 // Each arena bout leaves this Chrome's GPU channel fragile; the rolls start in a fresh browser.
 {const slots=await cdp.evaluate((key)=>localStorage.getItem(key),SLOT_KEY);if(!slots||slots.length<1000)throw new Error('no campaign autosave to hand off after Third Blood');await writeFile(HANDOFF,slots);console.log('HANDOFF 3',slots.length);}
 await bootAfterSettlement(); dom=await ensureRites();
 // Fourth Blood: her hunger must reach 90 — roll the 6–12 bloodlust die, not the calendar.
 let rolls=0;
 for(;rolls<40;rolls++){
  const value=await cdp.evaluate((id)=>Number((document.querySelector('[data-testid="madchen-bloodlust-value-'+id+'"]')?.textContent||'0').split('/')[0])||0,HEIR_ID);
  if(value>=90)break;
  await cdp.evaluate((id)=>document.querySelector('[data-testid="madchen-bloodlust-roll-'+id+'"]')?.click(),HEIR_ID);
  await waitFor((v,id)=>Number((document.querySelector('[data-testid="madchen-bloodlust-value-'+id+'"]')?.textContent||'0').split('/')[0])>v,4000,80,[value,HEIR_ID]);
 }
 const bloodAfterRolls=await cdp.evaluate((id)=>Number((document.querySelector('[data-testid="madchen-bloodlust-value-'+id+'"]')?.textContent||'0').split('/')[0])||0,HEIR_ID);
 console.log('BLOODLUST ROLLS',rolls,bloodAfterRolls);
 assert.ok(bloodAfterRolls>=90,'the 6–12 bloodlust die must reach the Fourth Blood gate of 90, got '+bloodAfterRolls);
 await sleep(1400); // autosave is debounced 700 ms — let the rolled bloodlust reach localStorage before the handoff
 const beforeCycle=await readCampaign(); assert.equal(beforeCycle.graduated,false,'rolls alone do not graduate her');
 // The cycle advance remounts the 3D world; like every bout, hand the autosave to a fresh Chrome.
 {const slots=await cdp.evaluate((key)=>localStorage.getItem(key),SLOT_KEY);if(!slots||slots.length<1000)throw new Error('no campaign autosave to hand off after the rolls');await writeFile(HANDOFF,slots);console.log('HANDOFF ROLLS',slots.length);}
 await bootAfterSettlement(); dom=await ensureRites();
 await cdp.evaluate(()=>document.querySelector('[data-testid="polity-advance-cycle-btn"]')?.click());
 await sleep(500);
 const preflight=await cdp.evaluate(()=>Boolean(document.querySelector('#cycle-preflight-title')));
 if(preflight){
  console.log('PREFLIGHT',await cdp.evaluate(()=>document.querySelector('#cycle-preflight-title')?.parentElement?.parentElement?.textContent?.replace(/\s+/g,' ').slice(0,300)));
  await cdp.evaluate(()=>{const b=Array.from(document.querySelectorAll('button')).find(x=>/^Cross the Cycle$/i.test((x.textContent||'').trim()));b?.click();});
  await sleep(300);
 }
 console.log('DIALOGS',await cdp.evaluate(()=>Array.from(document.querySelectorAll('[role="dialog"]')).map(d=>(d.textContent||'').replace(/\s+/g,' ').slice(0,120))));
 await waitFor(()=>Array.from(document.querySelectorAll('[role="dialog"]')).some(d=>/Seal the Ledger/i.test(d.textContent||'')),6000,120);
 await cdp.evaluate(()=>{const d=Array.from(document.querySelectorAll('[role="dialog"]')).find(x=>/Seal the Ledger/i.test(x.textContent||''));const b=Array.from(d?.querySelectorAll('button')||[]).find(x=>/^Seal the Ledger$/i.test((x.textContent||'').trim()));b?.click();});
 await sleep(1600);
 const ended=await readCampaign(); console.log('FOURTH BLOOD',JSON.stringify(ended));
 assert.equal(ended.graduated,true,'bloodlust ≥ 90 at the cycle settle must resolve the rampage and graduate her Elite');
 assert.equal(ended.rites?.completed,4,'the Fourth Blood seals the fourth rite');
 dom=await ensureRites();
 console.log('ELITE CARD',JSON.stringify({progress:dom.progress,states:dom.states,enter:dom.enterText,text:dom.text.slice(0,400)}));
 assert.equal(dom.enterText,null,'no blood-rite CTA remains for an Elite Mädchen');
 assert.match(dom.text,/Mädchen · Elite/i);
 await cdp.evaluate((id)=>document.querySelector('[data-testid="madchen-blood-rite-missions-'+id+'"]')?.scrollIntoView({block:'center'}),HEIR_ID); await sleep(400); await shot('madchen-rites-elite-live.png');
 console.log('MADCHEN_BLOOD_RITES_OK');
}catch(e){console.error('E2E FAIL',e.stack||e);try{console.error('BROWSER ERRORS',JSON.stringify(driver.cdp.getErrors()).slice(0,4000));}catch{}process.exitCode=1;}finally{try{await driver.close();}catch{} }