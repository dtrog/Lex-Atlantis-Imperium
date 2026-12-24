// @ts-nocheck
// Immersive cast motion contact sheet renderer (t11). Reads a spec of
// {id, clip, label} rows (clip: move | attack:slash | attack:claw | attack:bite),
// poses the final rigged GLBs through buildSkinnedCastClips + an AnimationMixer,
// skins the vertices on the CPU and rasterises 8 frames per row into a raw RGB
// buffer + tile metadata. Labels are added by immersive_cast_motion_sheet_labels.py.
(globalThis as any).self=globalThis;
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { fileURLToPath } from 'node:url';
import fs from 'fs';
const HERE=fileURLToPath(new URL('.', import.meta.url));
const mod:any=await import(new URL('../../src/components/world3d/skinnedCastAnimation.ts', import.meta.url).href);

async function load(id:string){const d=fs.readFileSync(HERE+'../../public/models/rigged/'+id+'_rigged.glb');const g:any=await new Promise((r,j)=>new GLTFLoader().parse(d.buffer.slice(d.byteOffset,d.byteOffset+d.byteLength) as any,'',r,j));return g.scene;}

const HERE0=fileURLToPath(new URL('.', import.meta.url));
const spec=JSON.parse(fs.readFileSync(process.argv[2]||HERE0+'immersive_cast_motion_sheet_spec.json','utf8'));
const outRawPath=spec.outRaw||'/tmp/immersive_cast_motion_sheet.bin';
const outMetaPath=spec.outMeta||'/tmp/immersive_cast_motion_sheet.json';
const TILE=spec.tile??190, LABEL=spec.label??330, HEADER=spec.header??96, GAP=spec.gap??4;
const A=65*Math.PI/180, CA=Math.cos(A), SA=Math.sin(A);
const ncols=8, nrows=spec.rows.length;
const SW=LABEL+ncols*TILE, SH=HEADER+nrows*(TILE+GAP);
const big=new Uint8Array(SW*SH*3).fill(0);
// background slate
for(let i=0;i<SW*SH;i++){big[i*3]=18;big[i*3+1]=20;big[i*3+2]=26;}

const cache:any={};
async function getRoot(id:string){
  if(cache[id]) return cache[id];
  const root:any=await load(id); root.updateMatrixWorld(true);
  const kind=/lion|hound/.test(id)?'quadruped':'humanoid';
  const built=mod.buildSkinnedCastClips(root,kind);
  const mixer=new THREE.AnimationMixer(root);
  const rb=root.getObjectByName('root'); const r0=rb.position.clone();
  cache[id]={root,built,mixer,rb,r0,kind};
  return cache[id];
}

type FM={u:Float32Array,v:Float32Array,w:Float32Array,col:Float32Array,idx:Uint32Array,triCol:Uint8Array};

function poseMesh(c:any, key:string, p:number):FM{
  const {root,built,mixer,rb,r0}=c;
  const clip=key.startsWith('attack:')?built.attackClips[key.slice(7)]:built.clips[key];
  if(!clip) throw new Error('no clip '+key);
  mixer.stopAllAction(); const a=mixer.clipAction(clip); a.loop=THREE.LoopOnce; a.clampWhenFinished=true; a.reset().play();
  a.time=p*clip.duration*0.999999; mixer.update(0);
  rb.position.copy(r0);
  const mk=built.rootMotion?.[key]; if(mk) rb.position.add(mod.sampleRootMotion(mk,p*clip.duration,new THREE.Vector3()));
  root.updateMatrixWorld(true);
  const us:number[]=[],vs:number[]=[],ws:number[]=[],cols:number[]=[],idxs:number[]=[],tc:number[]=[];
  const tmp=new THREE.Vector3();
  root.traverse((o:any)=>{
    if(!o.isSkinnedMesh) return;
    const g=o.geometry; const P=g.attributes.position; o.skeleton.update();
    const base=us.length;
    for(let i=0;i<P.count;i++){
      tmp.fromBufferAttribute(P,i); o.applyBoneTransform(i,tmp); tmp.applyMatrix4(o.matrixWorld);
      us.push(tmp.x*CA+tmp.z*SA); vs.push(tmp.y); ws.push(-tmp.x*SA+tmp.z*CA);
    }
    const c3=new THREE.Color(); o.material.color.getRGB(c3,THREE.SRGBColorSpace);
    const r=c3.r*255,g2=c3.g*255,b2=c3.b*255;
    const ix=g.index?g.index.array:null; const n=ix?ix.length:P.count;
    for(let t=0;t<n;t+=3){
      const i0=base+(ix?ix[t]:t), i1=base+(ix?ix[t+1]:t+1), i2=base+(ix?ix[t+2]:t+2);
      idxs.push(i0,i1,i2); tc.push(r,g2,b2);
    }
  });
  return {u:Float32Array.from(us),v:Float32Array.from(vs),w:Float32Array.from(ws),col:Float32Array.from(cols),idx:Uint32Array.from(idxs),triCol:Uint8Array.from(tc)};
}

const L=new THREE.Vector3(-0.38,0.55,0.74).normalize();
let outMeta:any[]=[];
for(let ri=0;ri<spec.rows.length;ri++){
  const row=spec.rows[ri];
  const c=await getRoot(row.id);
  const n=row.frames??8;
  const frames:FM[]=[];
  for(let i=0;i<n;i++){ const p=row.clip==='move'?i/n:i/(n-1); frames.push(poseMesh(c,row.clip,p)); }
  // bounds
  let umin=1e9,umax=-1e9,vmin=1e9,vmax=-1e9;
  for(const f of frames) for(let i=0;i<f.u.length;i++){ if(f.u[i]<umin)umin=f.u[i]; if(f.u[i]>umax)umax=f.u[i]; if(f.v[i]<vmin)vmin=f.v[i]; if(f.v[i]>vmax)vmax=f.v[i]; }
  const sc=Math.min((TILE-18)/(umax-umin),(TILE-18)/(vmax-vmin));
  const cu=(umin+umax)/2, cv=(vmin+vmax)/2;
  for(let i=0;i<n;i++){
    const f=frames[i];
    const tx=LABEL+i*TILE, ty=HEADER+ri*(TILE+GAP);
    const depth=new Float32Array(TILE*TILE).fill(-1e9);
    const rgb=new Uint8Array(TILE*TILE*3);
    for(let k=0;k<TILE*TILE;k++){rgb[k*3]=27;rgb[k*3+1]=30;rgb[k*3+2]=38;}
    // ground line: use vmin mapped
    const groundY=Math.round(TILE/2+(cv-vmin)*sc);
    for(let px=0;px<TILE;px++){ if(groundY>=0&&groundY<TILE){const k=(groundY*TILE+px)*3; rgb[k]=70;rgb[k+1]=78;rgb[k+2]=92;} }
    const sx=new Float32Array(f.u.length), sy=new Float32Array(f.u.length);
    for(let i2=0;i2<f.u.length;i2++){ sx[i2]=TILE/2+(f.u[i2]-cu)*sc; sy[i2]=TILE/2-(f.v[i2]-cv)*sc; }
    for(let t=0;t<f.idx.length;t+=3){
      const a=f.idx[t],b=f.idx[t+1],cc=f.idx[t+2];
      const x0=sx[a],y0=sy[a],x1=sx[b],y1=sy[b],x2=sx[cc],y2=sy[cc];
      const area=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0);
      if(Math.abs(area)<1e-6) continue;
      // normal in view space (right-handed u,v,w)
      const du1=f.u[b]-f.u[a], dv1=f.v[b]-f.v[a], dw1=f.w[b]-f.w[a];
      const du2=f.u[cc]-f.u[a], dv2=f.v[cc]-f.v[a], dw2=f.w[cc]-f.w[a];
      let nx=dv1*dw2-dw1*dv2, ny=dw1*du2-du1*dw2, nz=du1*dv2-dv1*du2;
      const nl=Math.hypot(nx,ny,nz)||1; nx/=nl; ny/=nl; nz/=nl;
      if(nz<0){nx=-nx;ny=-ny;nz=-nz;}
      const lam=Math.max(0,nx*L.x+ny*L.y+nz*L.z);
      const inten=0.26+0.80*lam+0.10*Math.max(0,nz);
      const cr=Math.min(255,f.triCol[t]*inten), cg=Math.min(255,f.triCol[t+1]*inten), cb=Math.min(255,f.triCol[t+2]*inten);
      const minx=Math.max(0,Math.floor(Math.min(x0,x1,x2))), maxx=Math.min(TILE-1,Math.ceil(Math.max(x0,x1,x2)));
      const miny=Math.max(0,Math.floor(Math.min(y0,y1,y2))), maxy=Math.min(TILE-1,Math.ceil(Math.max(y0,y1,y2)));
      for(let py=miny;py<=maxy;py++) for(let px=minx;px<=maxx;px++){
        const w0=((x1-x0)*(py-y0)-(y1-y0)*(px-x0))/area;
        const w1=((x2-x1)*(py-y1)-(y2-y1)*(px-x1))/area;
        const w2=1-w0-w1;
        if(w0<-1e-4||w1<-1e-4||w2<-1e-4) continue;
        const z=w0*f.w[a]+w1*f.w[b]+w2*f.w[cc];
        const kk=py*TILE+px;
        if(z>depth[kk]){depth[kk]=z; rgb[kk*3]=cr;rgb[kk*3+1]=cg;rgb[kk*3+2]=cb;}
      }
    }
    for(let py=0;py<TILE;py++) for(let px=0;px<TILE;px++){
      const k=(py*TILE+px)*3; const gk=((ty+py)*SW+(tx+px))*3;
      big[gk]=rgb[k];big[gk+1]=rgb[k+1];big[gk+2]=rgb[k+2];
    }
  }
  outMeta.push({row:ri,label:row.label||row.id+' '+row.clip,tx:0,ty:HEADER+ri*(TILE+GAP),tile:TILE,id:row.id,clip:row.clip});
  console.log('row',ri,row.id,row.clip,'bounds',umin.toFixed(2),umax.toFixed(2),vmin.toFixed(2),vmax.toFixed(2),'scale',sc.toFixed(1));
}
fs.writeFileSync(outRawPath, Buffer.from(big.buffer));
fs.writeFileSync(outMetaPath, JSON.stringify({SW,SH,TILE,LABEL,HEADER,GAP,rows:outMeta}));
console.log('done',SW,SH);