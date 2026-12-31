from PIL import Image,ImageDraw,ImageFont
import re
ids=['C1','C2','C3','C4','C5','B1','B2','B3']; f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',14); L=''.join(open('rf.log')); W,H=240,180
why={}
for m in re.finditer(r'^(\w\d) (\w+) (.*)\n(\w+) \1 (.*)$',L,re.M): why[m[4],m[1]]=(m[2],m[3].split(',',5)[-1])
im=Image.new('RGB',(8*W,len(ids)*2*(H+20)+4),'white'); d=ImageDraw.Draw(im); y=2
for i in ids:
  for T,n in(('base18','before'),('dev18','now')):
    w=why.get((T,i),('?','?')); d.text((4,y+1),f"{w[0]}, {n}: {w[1]}",fill='black' if n=='before' else '#0a5',font=f); y+=20
    for k in range(8):
      p=Image.open(f'rf-{T}-{i}-{k}.jpg').convert('RGB'); p=p.resize((W,int(p.height*W/p.width))); p=p.crop((0,(p.height-H)//2,W,(p.height-H)//2+H)); im.paste(p,(k*W,y)); d.text((k*W+4,y+2),f'{.02+.1*k:.1f} s',fill='white',font=f)
    y+=H
im.save('rfsheet.jpg',quality=82); print(im.size)
