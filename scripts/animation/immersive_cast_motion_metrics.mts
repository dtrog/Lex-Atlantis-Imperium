// @ts-nocheck
// Immersive cast motion metrics (t11): samples the move clip at 720 phases per
// rig, plus the attack clips, and reports knee flexion at contact / loading /
// mid stance / toe-off / peak, heel-to-toe slip, pelvis delta and stance
// penetration. Usage: tsx scripts/animation/immersive_cast_motion_metrics.mts [ids] [out.json]
// (ids default to the six new humanoids + hound + lion; NOATT=1 skips attacks.)
(globalThis as any).self=globalThis;
import { fileURLToPath } from 'node:url';
const ROOT_DIR=fileURLToPath(new URL('../../public/models/rigged/', import.meta.url));
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import fs from 'fs';
const mod:any=await import(new URL('../../src/components/world3d/skinnedCastAnimation.ts', import.meta.url).href);
const files=(process.argv[2]||'murmillo_bulwark,retiarius_netcaster,barbarian_warlord,speculatrix_shade,praetoria_sentinel,matrona_consort,sovereign_hound_highres,arena_lion_highres').split(',');
const V=THREE.Vector3; const f3=(x:number)=>+x.toFixed(3); const deg=(x:number)=>+(x*180/Math.PI).toFixed(1);
const ROOT=ROOT_DIR;
export async function load(f:string){const d=fs.readFileSync(ROOT+f+'_rigged.glb');const g:any=await new Promise((r,j)=>new GLTFLoader().parse(d.buffer.slice(d.byteOffset,d.byteOffset+d.byteLength) as any,'',r,j));return g.scene;}
const out:any={};
for(const f of files){
 const beast=/lion|hound/.test(f); const root=await load(f); const kind=beast?'quadruped':'humanoid';
 const B=(n:string)=>root.getObjectByName(n) as any; root.updateMatrixWorld(true);
 const legs:string[][]=beast?[['foreUpperL','foreLowerL','forePawL','fore'],['foreUpperR','foreLowerR','forePawR','fore'],['hindUpperL','hindLowerL','hindPawL','hind'],['hindUpperR','hindLowerR','hindPawR','hind']]:[['thighL','shinL','footL','L'],['thighR','shinR','footR','R']];
 const wp=(n:string)=>B(n).getWorldPosition(new V());
 const legLen=legs.map(l=>wp(l[0]).distanceTo(wp(l[1]))+wp(l[1]).distanceTo(wp(l[2])));
 const L=legLen[0];
 const soles=legs.map((l,k)=>{const p=wp(l[2]);const q=B(l[2]).getWorldQuaternion(new THREE.Quaternion()).invert();return [-0.14*legLen[k],0.33*legLen[k]].map(z=>new V(0,-p.y,z).applyQuaternion(q));});
 const knee=(l:string[])=>{const a=wp(l[0]),b=wp(l[1]),c=wp(l[2]);return b.clone().sub(a).angleTo(c.sub(b));};
 const restKnee=legs.map(knee); const restPelY=wp(beast?'spine':'pelvis').y;
 const restSoleMin=Math.min(...legs.flatMap((l,k)=>soles[k].map(s=>B(l[2]).localToWorld(s.clone()).y)));
 const restPoints=legs.map((l,k)=>[wp(l[0]),wp(l[1]),wp(l[2])].map(v=>v.toArray().map(f3)));
 const built=mod.buildSkinnedCastClips(root,kind);
 const mixer=new THREE.AnimationMixer(root); const rb=B('root'); const r0=rb.position.clone();
 const pose=(key:string,p:number)=>{const clip=key.startsWith('attack_')?built.attackClips[key.slice(7)]:built.clips[key];mixer.stopAllAction();const a=mixer.clipAction(clip);a.loop=THREE.LoopOnce;a.clampWhenFinished=true;a.reset().play();a.time=p*clip.duration*0.999999;mixer.update(0);rb.position.copy(r0);const m=built.rootMotion?.[key];if(m)rb.position.add(mod.sampleRootMotion(m,p*clip.duration,new V()));root.updateMatrixWorld(true);};
 const NN=720, T=0.9, dt=T/NN, speed=built.strideSpeed;
 pose('move',0); const basePel=wp(beast?'spine':'pelvis');
 const ks=legs.map(()=>[] as number[]); const pel:number[]=[]; const lean:number[]=[]; const lowY:number[][]=legs.map(()=>[]); const pts:any[]=[];
 for(let i=0;i<=NN;i++){const p=i/NN;pose('move',p);legs.forEach((l,k)=>ks[k].push(knee(l)));pel.push(wp(beast?'spine':'pelvis').y-restPelY);const top=wp('neck').sub(beast?wp('spine'):wp('chest'));lean.push(Math.atan2(top.z,top.y));pts.push(legs.map((l,k)=>{const w=soles[k].map(s=>B(l[2]).localToWorld(s.clone()));return w;}));}
 const at=(arr:number[],p:number)=>arr[Math.round((((p%1)+1)%1)*NN)];
 const duty=beast?0.505:0.6; // rear offset handled per-leg via contact phase below
 // Contact phase (q=0) per leg: the step phases are assigned from the head end of the rig
 // (the rebuilt wave-2 beasts name fore*=front legs, the older rigs had them reversed).
 const frontIsFore=beast?Math.abs(wp('foreUpperL').z-wp('head').z)<=Math.abs(wp('hindUpperL').z-wp('head').z):true;
 const contactPhase=beast?(frontIsFore?[0,0.5,0.47,0.97]:[0.47,0.97,0,0.5]):[0,0.5];
 const o:any={rig:f,kind,legLen:f3(L),strideSpeed:f3(speed),restKneeDeg:restKnee.map(deg),restSoleY:f3(restSoleMin),restHipHeight:f3(restPelY-restSoleMin),restPoints};
 o.legs=legs.map((l,k)=>{const K=ks[k];const c=contactPhase[k];const mx=Math.max(...K);const mid=K.indexOf(mx);
   // slip: walk the contact point through stance (heel roll q<0.10, then toe). Compare consecutive world xz displacements against -speed*dt on z.
   let slip=0,sx=0,sz=0,n=0,pen=0,low=9,air=0;
   const d=beast?0.54:0.6;
   for(let i=0;i<NN;i++){const p=i/NN;const q=(((p-c)%1)+1)%1;if(q<d-1.25*dt){const j=q<0.10?0:1;const a=pts[i][k][j],b=pts[i+1][k][j];const dz=b.z-a.z+speed*dt;const dx=b.x-a.x;sx+=Math.abs(dx);sz+=Math.abs(dz);slip+=Math.hypot(dx,dz)*dt*0;n+=1; if(q+1.25*dt<d) air+=0;}}
   // total displacement error over stance segments (m): sum |dx| + |dz + speed dt|
   let pen2=0; for(let i=0;i<=NN;i++){const p=i/NN;const q=(((p-c)%1)+1)%1;const w=pts[i][k];low=Math.min(low,w[0].y,w[1].y);if(q<d)pen2=Math.max(pen2,restSoleMin-Math.min(w[0].y,w[1].y));}
   return {names:l.slice(0,3).join('/'),group:l[3],atContactDeg:deg(at(K,c)),atLoadingDeg:deg(at(K,c+0.09)),atMidStanceDeg:deg(at(K,c+0.24)),atMid30Deg:deg(at(K,c+0.30)),atToeOffDeg:deg(at(K,c+0.55)),kneePeakDeg:deg(mx),peakAt:f3(mid/NN),kneeMinDeg:deg(Math.min(...K)),slipLong_m:f3(sz),slipLat_m:f3(sx),slipTotal_m:f3(sz+sx),stancePenetration_m:f3(pen2),lowestSoleRelRest_m:f3(low-restSoleMin)};});
 o.slipTotal_m=f3(o.legs.reduce((s:number,l:any)=>s+l.slipTotal_m,0));
 o.pelvisDelta_m={atContact:f3(pel[0]),min:f3(Math.min(...pel)),max:f3(Math.max(...pel))};
 o.trunkLeanDeg={atContact:deg(lean[0]),mean:deg(lean.reduce((s,v)=>s+v,0)/(NN+1)),max:deg(Math.max(...lean)),min:deg(Math.min(...lean))};
 o.stepFirstLast=null;
 // attack peaks (hand / jaw) & foot ground sanity
 const pk:any={};
 for(const v of (process.env.NOATT?[]:(beast?['claw','bite']:['slash','thrust','slam','cast','overhead','cleave','combo','salute']))){
  const tip=v==='cast'?'handL':beast?(v==='bite'?'jaw':(wp('foreUpperL').z>wp('hindUpperL').z?'forePawL':'hindPawL')):'handR';
  let bi=0,bv=-9; for(let i=0;i<=400;i++){const p=i/400;pose('attack_'+v,p);const w=wp(tip);const s=v==='salute'?w.y:w.z;if(s>bv+1e-5){bv=s;bi=p;}}
  let lowS=9; pose('attack_'+v,bi); for(let i=0;i<=40;i++){pose('attack_'+v,i/40);const low=Math.min(...legs.flatMap((l,k)=>soles[k].map(x=>B(l[2]).localToWorld(x.clone()).y)));lowS=Math.min(lowS,low);}
  pk[v]={peak:f3(bi),lowestSoleRelRest:f3(lowS-restSoleMin)};
 }
 o.attackPeaks=pk;
 // jaw/head extrema for bite in degrees (world pitch of jaw bone relative to rest)
 if(beast&&!process.env.NOATT){let jawMin=9,jawMax=-9,headMin=9,headMax=-9;for(let i=0;i<=200;i++){const p=i/200;pose('attack_bite',p);const jq=B('jaw').quaternion.clone();const rq=(B('jaw') as any).userData?.restQ; const h=B('head').getWorldQuaternion(new THREE.Quaternion()).angleTo(B('neck').getWorldQuaternion(new THREE.Quaternion()));headMin=Math.min(headMin,h);headMax=Math.max(headMax,h);} o.bite={headNeckRelAngleMaxDeg:deg(headMax),headNeckRelAngleMinDeg:deg(headMin)};}
 out[f]=o; console.log('MEAS '+f+' pelvis[min,max] '+o.pelvisDelta_m.min+' '+o.pelvisDelta_m.max+' lean '+o.trunkLeanDeg.atContact+'/'+o.trunkLeanDeg.mean+' slip '+o.slipTotal_m); for(const l of o.legs)console.log('   ',l.group.padEnd(5),l.names.split('/')[0].padEnd(12),'ctr',String(l.atContactDeg).padStart(5),'load',String(l.atLoadingDeg).padStart(5),'mid',String(l.atMidStanceDeg).padStart(5),String(l.atMid30Deg).padStart(5),'toe',String(l.atToeOffDeg).padStart(5),'peak',String(l.kneePeakDeg).padStart(5),'@',l.peakAt,'min',l.kneeMinDeg,'slip',l.slipTotal_m,'(z',l.slipLong_m,'x',l.slipLat_m,') pen',l.stancePenetration_m,'lowRel',l.lowestSoleRelRest_m);
}
fs.writeFileSync(process.argv[3]||'/tmp/immersive_cast_motion_metrics.json',JSON.stringify(out));