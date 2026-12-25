"""t81 single-model Guenevera: split the established full-face v2 dressed pose into
BODY_guenevera (all non-rag primitives) and RAG_guenevera (materials MAT-JEN-Rag*, garments only).
Both meshes share the one 19-joint RIG_guenevera skin in the rigged file. Geometry, skin weights,
materials and textures are unchanged; only glTF node/mesh grouping changes. Pure stdlib, no Blender needed.
Run: python3 scripts/blender/immersive_cast_slave_guenevera.py [SOURCE_RIGGED [SOURCE_STATIC]]
SOURCE defaults to the current public files (one-mesh original or already merged = idempotent).
"""
import os,sys,json,struct,hashlib
ROOT=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
RIG=os.path.join(ROOT,'public/models/rigged/guenevera_rigged.glb'); STATIC=os.path.join(ROOT,'public/models/guenevera.glb')
def read(p):
 d=open(p,'rb').read(); n=struct.unpack('<I',d[12:16])[0]; return json.loads(d[20:20+n]),d[20+n:]
def part(j,name):
 mess=j['meshes']; prims=[p for p in mess[0]['primitives'] if (j['materials'][p['material']]['name'].rsplit('-',1)[-1].startswith('Rag'))==(name=='RAG')]
 return prims
def pack(j,binpart):
 js=json.dumps(j,separators=(',',':'),ensure_ascii=False).encode('utf-8'); js+=b' '*((4-len(js)%4)%4); return struct.pack('<III',0x46546c67,2,12+8+len(js)+len(binpart))+struct.pack('<II',len(js),0x4E4F534A)+js+binpart
def split(src,out,rigged):
 j,b=read(src)
 if len(j['meshes'])==1:
  rag=part(j,'RAG'); body=part(j,'BODY')
  assert rag and body,(len(rag),len(body))
  j['meshes'][0]['name']='BODY_guenevera'; j['meshes'][0]['primitives']=body
  j['meshes'].append({'name':'RAG_guenevera','primitives':rag})
  if rigged:
   assert len(j['skins'])==1 and len(j['skins'][0]['joints'])==19
   bn=next(n for n in j['nodes'] if n.get('mesh')==0); assert bn.get('skin')==0; bn['name']='BODY_guenevera'
   i=len(j['nodes']); j['nodes'].append({'name':'RAG_guenevera','mesh':1,'skin':0}); rig=next(n for n in j['nodes'] if n.get('name','').startswith('RIG_')); rig['children'].append(i)
  else:
   j['nodes'][0]['name']='BODY_guenevera'; j['nodes'].append({'name':'RAG_guenevera','mesh':1})
 else:
  assert [m['name'] for m in j['meshes']]==['BODY_guenevera','RAG_guenevera'] and len(j['meshes'][0]['primitives'])==14 and len(j['meshes'][1]['primitives'])==6
 # Both RAG and BODY must be reachable from every scene root (static has no armature parent).
 rag_node=next(i for i,n in enumerate(j['nodes']) if n.get('name')=='RAG_guenevera' and n.get('mesh')==1)
 if not rigged:   # rigged RAG is already a child of RIG_guenevera; rigged scene root stays the armature
  for sc in j['scenes']:
   if rag_node not in sc['nodes']: sc['nodes'].append(rag_node)
 d=pack(j,b)
 tmp=out+'.t81tmp'; open(tmp,'wb').write(d); os.replace(tmp,out); return j,d
def main():
 a=sys.argv[1:]; rs=a[0] if a else RIG; ss=a[1] if len(a)>1 else STATIC
 jr,dr=split(rs,RIG,True); js,ds=split(ss,STATIC,False)
 def stats(j,d):
  out={};
  for m in j['meshes']:
   ps=m['primitives']; out[m['name']]={'prims':len(ps),'tris':sum(j['accessors'][p['indices']]['count'] for p in ps)//3,'verts':sum(j['accessors'][p['attributes']['POSITION']]['count'] for p in ps)}
  out['imagesBytes']=sum(j['bufferViews'][im['bufferView']]['byteLength'] for im in j.get('images',[])); return out
 print('MERGED',stats(jr,dr),'md5',hashlib.md5(dr).hexdigest(),'sha256',hashlib.sha256(dr).hexdigest()); print('STATIC',stats(js,ds),'md5',hashlib.md5(ds).hexdigest(),'sha256',hashlib.sha256(ds).hexdigest()); print('nodes',[(i,n.get('name'),n.get('mesh'),n.get('skin')) for i,n in enumerate(jr['nodes']) if 'mesh' in n],'children',next(n for n in jr['nodes'] if n.get('name','').startswith('RIG_'))['children'])
if __name__=='__main__': main()
