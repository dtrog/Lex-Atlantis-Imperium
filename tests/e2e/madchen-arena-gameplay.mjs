// Official E2E: Mädchen First Blood -> bloodlust ledger -> sabotage -> Feed the ledger
// (three real Ludi Unterkind victories) -> bombing -> five more real victories -> assassination
// -> refarm against the next live Regulator. No bloodlust is seeded or patched: every point is
// earned and spent through the game's own buttons. A deterministic Math.random=0.01 is used for
// the covert rolls only (unit tests cover the fail branches), and every state is read back from autosave.
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { AppDriver, sleep } from './app-driver.mjs';
import { fileURLToPath } from 'node:url';
const OUT=fileURLToPath(new URL('../../docs/screenshots/', import.meta.url));
let driver=await AppDriver.start({build:false});
let cdp=driver.cdp;
let lastSlots=null; // most recent autosave string seen in a browser, used if a renderer dies before handoff
const wrap=(c)=>{const raw=c.send.bind(c);c.send=(m,p={},t=15000)=>raw(m,p,t===15000?30000:t);const ev=c.evaluate.bind(c);c.evaluate=async(fn,...args)=>{let last;for(let a=0;a<4;a++){try{return await ev(fn,...args);}catch(e){const msg=String(e?.message||e);if(!/timed out after|WebSocket closed|CDP client closed/.test(msg))throw e;last=e;console.log('EVAL RETRY',a+1,msg.slice(0,80));await sleep(600);}}throw last;};}; wrap(cdp);
const shot=async(name)=>{ if(process.env.MADCHEN_E2E_SKIP_SHOTS!=='1') await writeFile(OUT+name,await cdp.captureScreenshot()); };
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
 assert.match(s.mtext,/first blood awaits/i,'before the verdict the live meter still says First blood awaits');
 assert.equal(s.bannerLoaded,'3','three generated banner textures loaded into the stadium');
 assert.equal(s.families,'3','three different textile artwork families are instanced');
 assert.equal(s.ripple,'true','the wind-ripple banner shader is active');
 assert.ok(s.stage && s.stage.w>=1300 && s.stage.h>=600,'theatre keeps the 3D view large ('+JSON.stringify(s.stage)+')');
 let speed=await cdp.evaluate(()=>document.querySelector('[data-testid="spectacle-speed"]')?.getAttribute('data-speed')); console.log('SPEED',speed); if(speed==='1') await driver.clickSelector('[data-testid="spectacle-speed"]');
 await waitFor(()=>Boolean(document.querySelector('[data-testid="spectacle-verdict"]')),90000,300);
 const verdict=await cdp.evaluate(()=>{const r=document.querySelector('[data-testid="combat-arena-3d"]');const v=document.querySelector('[data-testid="spectacle-verdict"]');return {text:v.textContent.replace(/\s+/g,' ').trim().slice(0,600),bloodlust:r.querySelector('[data-testid="madchen-bloodlust-meter"]')?.getAttribute('data-bloodlust'),phase:r.getAttribute('data-combat-phase'),open:!!document.querySelector('[data-testid="arena-theatre-verdict-open"]'),elapsed:Number(r.getAttribute('data-arena-elapsed'))||0,caption:document.querySelector('[data-testid="madchen-bloodlust-meter"]')?.textContent.replace(/\s+/g,' ').trim().slice(0,220)}}); console.log('VERDICT',verdict); console.log('FIRST BLOOD DURATION',verdict.elapsed+'ms');
 assert.equal(verdict.phase,'victory','the Mädchen bout reaches a victory verdict'); assert.ok(verdict.elapsed>=13500&&verdict.elapsed<=17000,'first blood now fills the same ~15s arena card as other shows, got '+verdict.elapsed+'ms');
 assert.match(verdict.caption,/first blood sealed/i,'the terminal MORS frame no longer denies the sealed First Blood'); assert.ok(!/first blood awaits/i.test(verdict.caption),'the terminal meter caption never says First blood awaits');
 await shot('madchen-first-blood-verdict-live.png');
 await cdp.evaluate(()=>{const root=document.querySelector('[data-testid="combat-arena-3d"]'); if(root?.getAttribute('data-arena-overlay')!=='verdict') document.querySelector('[data-testid="arena-theatre-verdict-open"]')?.click();}); await sleep(400);
 const conclude=await cdp.evaluate(()=>{const b=document.querySelector('[data-testid="combat-conclude"]');if(!b)return 'none';return JSON.stringify({txt:b.textContent.replace(/\s+/g,' ').trim().slice(0,200),disabled:b.disabled});}); console.log('CONCLUDE',conclude);
 if(conclude!=='none') await cdp.evaluate(()=>document.querySelector('[data-testid="combat-conclude"]')?.click()); await sleep(1500);
 console.log('AFTER CONCLUDE',await cdp.evaluate(()=>{const r=document.querySelector('[data-testid="combat-arena-3d"]');const title=document.querySelector('[data-testid="polity-subtab-arena"]');return {arena:!!r,polity:!!title,body:(document.body.innerText||'').replace(/\s+/g,' ').slice(0,400)}}));
 await sleep(1200);
 // Wave-95 W2-FIRSTBLOOD-AFTERMATH-01 — the Polity-launched First Blood win must narrate its own settlement.
 const summary=await cdp.evaluate(()=>{const a=document.querySelector('[data-testid="firstblood-aftermath"]');const pick=s=>document.querySelector(s)?.textContent.replace(/\s+/g,' ').trim()??null;return {block:!!a,text:a?a.innerText.replace(/\s+/g,' ').trim().slice(0,900):null,verdict:pick('[data-testid="firstblood-aftermath-verdict"]'),seal:pick('[data-testid="firstblood-aftermath-seal"]'),heirXp:pick('[data-testid="firstblood-aftermath-heir-xp"]'),ladder:pick('[data-testid="firstblood-aftermath-ladder"]'),nextRite:pick('[data-testid="firstblood-aftermath-next-rite"]'),tileXp:pick('[data-testid="battle-summary-heir-xp"]'),denarii:pick('[data-testid="battle-summary-dinarii"]'),legacyXp:!!document.querySelector('[data-testid="battle-summary-xp"]'),hint:pick('[data-testid="firstblood-aftermath-continue-hint"]')};});
 console.log('FIRST BLOOD AFTERMATH',JSON.stringify(summary));
 assert.equal(summary.block,true,'the First Blood settlement renders the aftermath block');
 assert.match(summary.text,/First Blood sealed/i,'the summary states First Blood sealed');
 assert.match(summary.seal,/First Blood sealed/i);
 assert.match(summary.verdict,/^Victory · /,'the summary states the verdict');
 assert.equal(summary.legacyXp,false,'the bare XP Gained tile is not shown on a Mädchen bout');
 assert.equal(summary.tileXp,'+40','the heir XP delta is shown, non-zero');
 assert.equal(summary.heirXp,'+40','the aftermath block shows the heir XP delta');
 assert.match(summary.ladder,/Blood Rites\s*\d\/4 sealed/i,'the summary shows the n/4 ladder position');
 assert.match(summary.denarii,/^\+\d+$/,'the denarii purse is still shown');
 assert.ok(summary.hint&&/Domus → Lineage/.test(summary.hint),'Continue offers the Mädchen ladder (Domus → Lineage)');
 await shot('madchen-firstblood-aftermath-live.png');
 const continued=await cdp.evaluate(()=>{const b=document.querySelector('[data-testid="battle-summary-continue"]')||Array.from(document.querySelectorAll('button')).find(x=>/^Continue$/i.test((x.textContent||'').trim()));if(!b)return 'missing';b.click();return b.textContent.replace(/\s+/g,' ').trim();});
 console.log('CONTINUE CLICKED',continued);
 assert.equal(continued,'Continue','the summary has its Continue button');
 await waitFor(()=>!document.querySelector('[data-testid="firstblood-aftermath"]'),6000);
 const ladderLanding=await waitFor(()=>{const line=document.querySelector('[data-testid="polity-subtab-lineage"]');const panel=document.querySelector('[data-testid="madchen-operations-panel"]');return line?.getAttribute('aria-selected')==='true'&&panel?{lineage:true,panel:true,progress:panel.querySelector('[data-testid="madchen-blood-rite-progress-heir_e2e_lyra"]')?.textContent.replace(/\s+/g,' ').trim()||null,hasFirstBlood:/first blood/i.test(panel.innerText)}:null;},7000,150);
 console.log('CONTINUE LANDED',JSON.stringify(ladderLanding));
 assert.equal(ladderLanding.lineage,true,'Continue lands on Polity → lineage, not the arena tab');
 assert.equal(ladderLanding.panel,true,'the Mädchen ladder/operations panel is open after Continue');
 assert.match(ladderLanding.progress||'',/Bloods \d\/4/,'the landed Mädchen ladder shows its n/4 progress');
 assert.equal(ladderLanding.hasFirstBlood,true,'the landed ladder names First Blood');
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
 // Wave 114 — the operation ladder now lives inside a collapsed <details>;
 // open it so the refusal lines and CTAs render with real geometry.
 await cdp.evaluate(()=>{const d=document.querySelector('[data-testid="madchen-op-ladder"]');if(d&&!d.open)d.open=true;}); await sleep(120);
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
 // First Blood's 22 bloodlust buys only sabotage. The board itself explains the
 // assassination shortfall inline and offers the honest way to close it: more
 // Ludi Unterkind victories, played for real through the game's own card.
 const refusal=await cdp.evaluate(()=>{const r=document.querySelector('[data-testid="madchen-op-reason-assassination-heir_e2e_lyra"]');const b=document.querySelector('[data-testid="madchen-op-assassination-heir_e2e_lyra"]');return r&&b?{text:r.textContent.replace(/\s+/g,' ').trim(),id:r.id,describedBy:b.getAttribute('aria-describedby'),visible:r.getBoundingClientRect().height>0}:null;});
 console.log('FIRST BLOOD REFUSAL',JSON.stringify(refusal));
 assert.ok(refusal,'the disabled assassination rung prints its refusal as visible DOM text');
 assert.equal(refusal.id,'madchen-op-reason-assassination-heir_e2e_lyra');
 assert.equal(refusal.describedBy,'madchen-op-reason-assassination-heir_e2e_lyra','aria-describedby resolves to the inline reason');
 assert.equal(refusal.text,'Assassination needs 40 bloodlust (has 22). Win more arena bouts to feed the ledger.');
 assert.equal(refusal.visible,true);
 const luckOn=()=>cdp.evaluate(()=>{window.__origRandom=Math.random; Math.random=()=>0.01;});
 const luckOff=()=>cdp.evaluate(()=>{Math.random=window.__origRandom;});
 const opSnap=()=>cdp.evaluate(()=>{const p=document.querySelector('[data-testid="madchen-operations-panel"]');if(!p)return {panel:false};return {panel:true,notice:document.querySelector('[data-testid="madchen-op-notice"]')?.textContent||'',value:p.querySelector('[data-testid="madchen-bloodlust-value-heir_e2e_lyra"]')?.textContent||'',buttons:Array.from(p.querySelectorAll('button')).map(b=>({id:b.getAttribute('data-testid'),text:b.textContent.replace(/\s+/g,' ').trim(),disabled:b.disabled,title:b.getAttribute('title'),describedBy:b.getAttribute('aria-describedby')})),reasons:Array.from(p.querySelectorAll('[data-testid^="madchen-op-reason-"]')).map(r=>({id:r.id,text:r.textContent.replace(/\s+/g,' ').trim()})),text:p.innerText.replace(/\s+/g,' ').slice(-900)};});
 const readHeir=()=>cdp.evaluate(()=>{const a=JSON.parse(localStorage.getItem('lex_atlantis_imperium_slots_v2')||'null');const c=a?.autosave?.payload?.campaign;const h=c?.dynasty?.heirs?.find(x=>x.id==='heir_e2e_lyra');return h?.madchen?{bloodlust:h.madchen.bloodlust,heat:h.madchen.heat??0,firstBloodCycle:h.madchen.firstBloodCycle??null,dinarii:c.dinarii,ops:(h.madchen.operations||[]).map(o=>o.kind)}:null;});
 const waitBloodlust=async(expected)=>{const c=await waitFor((exp)=>{try{const a=JSON.parse(localStorage.getItem('lex_atlantis_imperium_slots_v2')||'null');const c=a?.autosave?.payload?.campaign;const h=c?.dynasty?.heirs?.find(x=>x.id==='heir_e2e_lyra');return h?.madchen?.bloodlust===exp?{bloodlust:h.madchen.bloodlust,dinarii:c.dinarii,firstBloodCycle:h.madchen.firstBloodCycle??null,heat:h.madchen.heat??0,slots:localStorage.getItem('lex_atlantis_imperium_slots_v2')}:null;}catch(e){return null;}},9000,150,[expected]);return c;};
 const clickOp=async(kind,expectNotice)=>{await luckOn();const clicked=await cdp.evaluate(k=>{const p=document.querySelector('[data-testid="madchen-operations-panel"]');const b=p&&p.querySelector('[data-testid="madchen-op-'+k+'-heir_e2e_lyra"]');if(!b)return 'missing';if(b.disabled)return 'disabled '+b.title;b.click();return 'clicked';},kind);console.log('CLICKED',kind,clicked);assert.equal(clicked,'clicked','operation must be clickable: '+kind);await sleep(900);const snap=await opSnap();console.log('AFTER '+kind,JSON.stringify(snap));await luckOff();assert.equal(snap.panel,true);if(expectNotice)assert.match(snap.notice,expectNotice);return snap;};
 // Browser handoff: this Mac loses the WebGL arena channel when a second show
 // mounts in the same headless Chrome, so every feed bout runs in a fresh
 // browser and receives the same real autosave through Save → Load Autosave.
 const handoffToFreshBrowser=async()=>{let slots=null;try{slots=await cdp.evaluate(()=>localStorage.getItem('lex_atlantis_imperium_slots_v2'));}catch(e){console.log('HANDOFF READ FAILED',String(e?.message||e).slice(0,70));}if(slots&&slots.length>1000)lastSlots=slots;assert.ok(lastSlots&&lastSlots.length>1000,'a real campaign autosave exists to hand off');console.log('HANDOFF SLOTS',slots&&slots.length>1000?'read from browser':'reused from memory');await driver.relaunchBrowser();cdp=driver.cdp;wrap(cdp);await driver.resetAndBoot('?autostart=1');await sleep(500);await waitFor(()=>Boolean(document.querySelector('[data-testid="world3d-view"]')),9000);await driver.activateButtonByText(/^Save$/i);await waitFor(()=>Boolean(document.querySelector('[aria-labelledby="save-load-modal-title"]')),5000);const res=await cdp.evaluate((s)=>{localStorage.setItem('lex_atlantis_imperium_slots_v2',s);const dlg=document.querySelector('[aria-labelledby="save-load-modal-title"]');const btn=Array.from(dlg?.querySelectorAll('button')||[]).find(x=>/^Load Autosave$/i.test((x.textContent||'').trim()));if(!btn)return 'nobtn';if(btn.disabled)return 'disabled';btn.click();return 'clicked';},lastSlots);assert.equal(res,'clicked','the fresh browser loads the handed-off autosave');await waitFor(()=>!document.querySelector('[aria-labelledby="save-load-modal-title"]'),6000);await sleep(900);await cdp.evaluate(()=>{const nav=document.querySelector('nav[aria-label="Campaign Theaters"]');const b=Array.from(nav?.querySelectorAll('button')||[]).find(x=>/^(Polity|Vetting.*)$/i.test((x.textContent||'').trim()));b?.click();});await sleep(400);await waitFor(()=>Boolean(document.querySelector('[data-testid="polity-subtab-lineage"]')),5000);await cdp.evaluate(()=>document.querySelector('[data-testid="polity-subtab-lineage"]')?.click());await sleep(800);await cdp.evaluate(()=>{const d=document.querySelector('[data-testid="madchen-op-ladder"]');if(d&&!d.open)d.open=true;});await waitFor(()=>Boolean(document.querySelector('[data-testid="madchen-operations-panel"]')),6000);};
 const feedWins=async(wins,expected)=>{const settledAll=[];for(let n=0;n<wins;n++){await handoffToFreshBrowser();console.log('FEED BROWSER FRESH',n+1);const launched=await cdp.evaluate(()=>{const b=document.querySelector('[data-testid="madchen-op-feed-ledger-heir_e2e_lyra"]');if(!b)return 'missing';if(b.disabled)return 'disabled';b.click();return b.textContent.replace(/\s+/g,' ').trim();});console.log('FEED LAUNCH',JSON.stringify(launched),'expected BL',expected[n]);assert.match(launched,/^Feed the ledger — \d+ wins? to go$/,'the Feed the ledger button launches the bout');await driver.waitForCombatArenaReady();await waitFor(()=>document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-theatre')==='true',5000);await sleep(1400);const speed=await cdp.evaluate(()=>document.querySelector('[data-testid="spectacle-speed"]')?.getAttribute('data-speed'));if(speed==='1')await cdp.evaluate(()=>document.querySelector('[data-testid="spectacle-speed"]')?.click());await waitFor(()=>Boolean(document.querySelector('[data-testid="combat-arena-3d"]')?.querySelector('[data-testid="spectacle-verdict"]')),90000,300);const phase=await cdp.evaluate(()=>document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-combat-phase'));assert.equal(phase,'victory','feed win '+(n+1)+' must be a Mädchen victory');const open=await cdp.evaluate(()=>document.querySelector('[data-testid="arena-theatre-verdict-open"]')?.getAttribute('aria-pressed'));if(open!=='true')await cdp.evaluate(()=>document.querySelector('[data-testid="arena-theatre-verdict-open"]')?.click());await sleep(450);const thumb=await waitFor(()=>{const b=document.querySelector('[data-testid="spectacle-verdict-spare"]');return b&&!b.disabled&&b.getBoundingClientRect().width>0?b.textContent.replace(/\s+/g,' ').trim():null;},9000,120);console.log('FEED THUMB',thumb);await cdp.evaluate(()=>document.querySelector('[data-testid="spectacle-verdict-spare"]')?.click());await sleep(500);await cdp.evaluate(()=>document.querySelector('[data-testid="combat-conclude"]')?.click());await waitFor(()=>!document.querySelector('[data-testid="combat-arena-3d"]'),14000);await sleep(900);const settled=await waitBloodlust(expected[n]);if(settled.slots&&settled.slots.length>1000)lastSlots=settled.slots;console.log('FEED SETTLED',JSON.stringify({...settled,slots:undefined}));settledAll.push(settled);assert.equal(settled.firstBloodCycle,1,'a feed win never resets first blood');await handoffToFreshBrowser();}return settledAll;};
 const feedDelta=(arr,start)=>{let prev=start;const deltas=[];for(const s of arr){deltas.push(s.dinarii-prev);prev=s.dinarii;}return deltas;};
 const afterSabotage=await clickOp('sabotage',/sabotages Europan Regulatory Directorate/);
 assert.equal(afterSabotage.value,'7/100','sabotage spends 15 of her 22 bloodlust');
 const bombingLocked=afterSabotage.buttons.find(b=>b.id==='madchen-op-bombing-heir_e2e_lyra');
 assert.equal(bombingLocked.disabled,true,'bombing now waits for 25 bloodlust');
 assert.match(bombingLocked.title,/Bombing needs 25 bloodlust \(has 7\)/);
 assert.equal(bombingLocked.describedBy,'madchen-op-reason-bombing-heir_e2e_lyra');
 assert.equal((afterSabotage.reasons.find(r=>r.id==='madchen-op-reason-bombing-heir_e2e_lyra')||{}).text,'Bombing needs 25 bloodlust (has 7). Win more arena bouts to feed the ledger.');
 const feedOffer1=afterSabotage.buttons.find(b=>b.id==='madchen-op-feed-ledger-heir_e2e_lyra');
 assert.ok(feedOffer1,'the board offers Feed the ledger when the next rung is short on bloodlust');
 assert.equal(feedOffer1.text,'Feed the ledger — 3 wins to go');
 const dinAfterSabotage=await readHeir(); assert.equal(dinAfterSabotage.dinarii,first.dinarii-45,'sabotage costs 45 DA');
 // Three real Ludi Unterkind victories: 7 → 15 → 23 → 31 bloodlust (8 each).
 const feed3=await feedWins(3,[15,23,31]);
 const delta3=feedDelta(feed3,dinAfterSabotage.dinarii);console.log('FEED PURSES 1-3',JSON.stringify(delta3));
 for(const d of delta3)assert.ok(Number.isInteger(d)&&d>=60,'each feed win pays at least the 60 DA Ludi Unterkind purse, plus any met crowd-demand reward: '+d);
 const bonus3=delta3.reduce((a,d)=>a+d-60,0);
 const readyBomb=await opSnap(); console.log('BEFORE BOMBING',JSON.stringify(readyBomb));
 assert.equal(readyBomb.value,'31/100');
 assert.equal(readyBomb.buttons.find(b=>b.id==='madchen-op-bombing-heir_e2e_lyra').disabled,false,'three feed wins lift her to 31 and unlock bombing');
 assert.equal(readyBomb.buttons.find(b=>b.id==='madchen-op-feed-ledger-heir_e2e_lyra'),undefined,'no feed offer while the next rung is affordable');
 assert.equal(readyBomb.reasons.find(r=>r.id==='madchen-op-reason-bombing-heir_e2e_lyra'),undefined,'the bombing refusal disappears once it is affordable');
 const dinAfterThree=await readHeir(); assert.equal(dinAfterThree.dinarii,dinAfterSabotage.dinarii+180+bonus3,'three feed wins pay 3 × 60 DA plus the met crowd-demand rewards');
 const afterBombing=await clickOp('bombing',/bombs Europan Regulatory Directorate/);
 assert.equal(afterBombing.value,'6/100','bombing spends 25 bloodlust');
 const assassLocked=afterBombing.buttons.find(b=>b.id==='madchen-op-assassination-heir_e2e_lyra');
 assert.equal(assassLocked.disabled,true,'assassination now waits for 40 bloodlust');
 assert.match(assassLocked.title,/Assassination needs 40 bloodlust \(has 6\)/);
 assert.equal(assassLocked.describedBy,'madchen-op-reason-assassination-heir_e2e_lyra');
 assert.equal((afterBombing.reasons.find(r=>r.id==='madchen-op-reason-assassination-heir_e2e_lyra')||{}).text,'Assassination needs 40 bloodlust (has 6). Win more arena bouts to feed the ledger.');
 assert.equal(afterBombing.buttons.find(b=>b.id==='madchen-op-feed-ledger-heir_e2e_lyra').text,'Feed the ledger — 5 wins to go');
 const dinAfterBombing=await readHeir(); assert.equal(dinAfterBombing.dinarii,dinAfterThree.dinarii-90,'bombing costs 90 DA');
 assert.equal(dinAfterBombing.heat,14,'sabotage + bombing leave 4 + 10 heat');
 // Five more real victories: 6 → 14 → 22 → 30 → 38 → 46 bloodlust.
 const feed5=await feedWins(5,[14,22,30,38,46]);
 const delta5=feedDelta(feed5,dinAfterBombing.dinarii);console.log('FEED PURSES 4-8',JSON.stringify(delta5));
 for(const d of delta5)assert.ok(Number.isInteger(d)&&d>=60,'each feed win pays at least the 60 DA Ludi Unterkind purse, plus any met crowd-demand reward: '+d);
 const bonus5=delta5.reduce((a,d)=>a+d-60,0);
 const readyAssass=await opSnap(); console.log('BEFORE ASSASSINATION',JSON.stringify(readyAssass));
 assert.equal(readyAssass.value,'46/100');
 assert.equal(readyAssass.buttons.find(b=>b.id==='madchen-op-assassination-heir_e2e_lyra').disabled,false,'five more feed wins reach 46 and unlock the assassination');
 assert.equal(readyAssass.buttons.find(b=>b.id==='madchen-op-feed-ledger-heir_e2e_lyra'),undefined,'no feed offer while the next rung is affordable');
 assert.equal(readyAssass.reasons.length,0,'no refusals remain once the final rung is affordable');
 const dinBeforeAssass=await readHeir(); assert.equal(dinBeforeAssass.dinarii,dinAfterBombing.dinarii+300+bonus5,'five feed wins add 5 × 60 DA plus the met crowd-demand rewards');
 const afterAssass=await clickOp('assassination',/High Commissioner Astrid Lindholm is dead/);
 assert.equal(afterAssass.value,'6/100','the ladder ends on 6 bloodlust (46 − 40)');
 const refarm=await cdp.evaluate(()=>{const p=document.querySelector('[data-testid="madchen-operations-panel"]');const sel=document.querySelector('[data-testid="madchen-op-target"]');const r=p?.querySelector('[data-testid="madchen-op-reason-sabotage-heir_e2e_lyra"]');const b=p?.querySelector('[data-testid="madchen-op-sabotage-heir_e2e_lyra"]');return {targetValue:sel?.value||null,targetText:sel?.selectedOptions?.[0]?.textContent?.trim()||'',reason:r?.textContent?.replace(/\s+/g,' ').trim()||null,id:r?.id||null,describedBy:b?.getAttribute('aria-describedby')||null,disabled:Boolean(b?.disabled),feed:p?.querySelector('[data-testid="madchen-op-feed-ledger-heir_e2e_lyra"]')?.textContent?.replace(/\s+/g,' ').trim()||null,text:p?.innerText.replace(/\s+/g,' ').slice(-700)||''};});
 console.log('REFARM',JSON.stringify(refarm));
 assert.equal(refarm.targetValue,'north_atlantic','after the kill the board refarms against the next live Regulator');
 assert.match(refarm.targetText,/North Atlantic Hegemony/);
 assert.equal(refarm.disabled,true,'the refarm rung starts short of bloodlust');
 assert.equal(refarm.reason,'Sabotage needs 15 bloodlust (has 6). Win more arena bouts to feed the ledger.');
 assert.equal(refarm.id,'madchen-op-reason-sabotage-heir_e2e_lyra');
 assert.equal(refarm.describedBy,'madchen-op-reason-sabotage-heir_e2e_lyra');
 assert.equal(refarm.feed,'Feed the ledger — 2 wins to go');
 await cdp.evaluate(()=>document.querySelector('[data-testid="madchen-operations-panel"]')?.scrollIntoView({block:'center'})); await sleep(400);
 await shot('madchen-operations-chain-live.png');
 await sleep(1100);
 const finalState=await cdp.evaluate(()=>{const a=JSON.parse(localStorage.getItem('lex_atlantis_imperium_slots_v2')||'null');const c=a?.autosave?.payload?.campaign;const h=c?.dynasty?.heirs?.find(x=>x.id==='heir_e2e_lyra');const n=c?.nations?.find(x=>x.id==='europa');return {dinarii:c?.dinarii,madchen:h?.madchen,europa:n?{stability:n.stability,infiltration:n.infiltration,garrisonPower:n.garrisonPower,regulatorAlive:n.regulatorAlive}:null};});
 console.log('FINAL OPS STATE',JSON.stringify(finalState));
 assert.equal(finalState.dinarii,dinBeforeAssass.dinarii-150,'the assassination costs 150 DA after eight feed wins paid 8 × 60 DA plus crowd-demand rewards');
 assert.equal(finalState.madchen.heat,39,'successful ops leave heat at 4 + 10 + 25');
 assert.equal(finalState.madchen.bloodlust,6,'the ladder spends her bloodlust and leaves the refarm balance of 6');
 assert.deepEqual(finalState.madchen.operations.map(o=>o.kind),['sabotage','bombing','assassination']);
 assert.ok(finalState.madchen.operations.every(o=>o.success),'all three operations succeeded');
 assert.equal(finalState.europa.stability,preEuropa.stability-55,'sabotage -10, bombing -20 and assassination -25 stability');
 assert.equal(finalState.europa.infiltration,preEuropa.infiltration+13,'sabotage +5 and bombing +8 infiltration');
 assert.ok(finalState.europa.garrisonPower < preEuropa.garrisonPower,'bombing severs the garrison payroll (clamped by the living economy)');
 assert.equal(finalState.europa.regulatorAlive,false,'the assassination kills High Commissioner Astrid Lindholm');
 console.log('MADCHEN_ARENA_GAMEPLAY_OK');
}catch(e){console.error('PROBE FAIL',e.stack||e);try{console.error('CDP DIAG',JSON.stringify({exceptions:(cdp.exceptions||[]).slice(-5),consoleErrors:(cdp.consoleErrors||[]).slice(-8)}));}catch{}process.exitCode=1;}finally{await driver.close();}
