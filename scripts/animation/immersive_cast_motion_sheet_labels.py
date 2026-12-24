import json, os, sys
from PIL import Image, ImageDraw, ImageFont

HERE=os.path.dirname(os.path.abspath(__file__))
meta=json.load(open(sys.argv[1] if len(sys.argv)>1 else '/tmp/immersive_cast_motion_sheet.json'))
raw=open(sys.argv[2] if len(sys.argv)>2 else '/tmp/immersive_cast_motion_sheet.bin','rb').read()
SW,SH=meta['SW'],meta['SH']
im=Image.frombytes('RGB',(SW,SH),raw)
d=ImageDraw.Draw(im)
AB='/System/Library/Fonts/Supplemental/Arial Bold.ttf'
AR='/System/Library/Fonts/Supplemental/Arial.ttf'
f_title=ImageFont.truetype(AB,40)
f_sub=ImageFont.truetype(AR,16)
f_id=ImageFont.truetype(AB,19)
f_clip=ImageFont.truetype(AB,17)
f_small=ImageFont.truetype(AR,13)
f_idx=ImageFont.truetype(AR,12)

C_TXT=(236,232,220); C_DIM=(134,144,164); C_GOLD=(232,196,96); C_ACCENT=(122,200,190)

d.text((20,12),'IMMERSIVE CAST · SKELETAL MOTION SHEET',font=f_title,fill=C_TXT)
nrigs=len(set(r['id'] for r in meta['rows']))
d.text((22,64),'Final rigged GLBs · %d rigs × walk (8 frames) + attack (8 frames) · 3/4 orthographic view (65°) · frames run left → right'%nrigs,font=f_sub,fill=C_DIM)
d.line((0,92,SW,92),fill=(64,70,86),width=2)

def clipinfo(clip):
    if clip=='move': return ('walk','8 frames at p = i/8 (loop)')
    v=clip.split(':')[1]
    return ('attack · '+v,'8 frames at p = i/7 · contact p = 0.5')

for r in meta['rows']:
    ri=r['row']; ty=r['ty']; ty2=ty+meta['TILE']
    if ri%2==0:
        d.rectangle((0,ty-2,10,ty2+2),fill=(72,84,104))
    else:
        d.rectangle((0,ty-2,10,ty2+2),fill=(50,60,78))
    cy=(ty+ty2)//2
    d.text((22,cy-44),'%02d'%(ri+1),font=f_idx,fill=(96,108,130))
    d.text((22,cy-30),r['id'],font=f_id,fill=C_TXT)
    a,b=clipinfo(r['clip'])
    d.text((22,cy+2),a,font=f_clip,fill=C_GOLD if r['clip']!='move' else C_ACCENT)
    d.text((22,cy+26),b,font=f_small,fill=C_DIM)
    d.text((22,cy+44),'source: rigged GLB · live clips',font=f_small,fill=(90,100,120))
    d.line((0,ty2+2,SW,ty2+2),fill=(40,44,56),width=1)

out=sys.argv[3] if len(sys.argv)>3 else os.path.join(HERE,'../../docs/visuals/immersive-cast-motion-sheet.png')
im.save(out,optimize=True)
print('saved',out,im.size)
im.resize((1000,int(SH*1000/SW)),Image.LANCZOS).save('/tmp/immersive_cast_motion_sheet_small.png')

