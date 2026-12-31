import numpy as np
from PIL import Image
# python3 tools/whitewater/stat.py LIST.json : LIST = [[name, picture, [left, top, right, bottom], height of the front in pixels], ...]
import json, sys
S=[(n,f,tuple(b),h) for n,f,b,h in json.load(open(sys.argv[1]))]
def lin(a):
    a=a/255.; return np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)
def blur(a,s):
    p=int(4*s)+2; p=min(p,min(a.shape)-1); b=np.pad(a,p,mode='reflect'); fy=np.fft.fftfreq(b.shape[0])[:,None]; fx=np.fft.rfftfreq(b.shape[1])[None]
    r=np.fft.irfft2(np.fft.rfft2(b)*np.exp(-2*(np.pi*s)**2*(fx**2+fy**2)),b.shape); return r[p:-p,p:-p]
print('%-26s %5s %5s %5s %5s %5s | band std/mean at blob size H/4 H/8 H/16 H/32 H/64 H/128 | coarse/fine slope kurt aniso ang glint'%('','med','p5/m','p25/m','p75/m','p99/m'))
for n,f,b,H in S:
    im=Image.open(f).convert('RGB').crop(b); k=512/H
    if k<1: im=im.resize((round(im.width*k),round(im.height*k)),Image.LANCZOS)
    a=lin(np.asarray(im,float)); L=np.clip(a@[.2126,.7152,.0722],0,None); H2=H*min(k,1)
    m=np.median(L); q=np.percentile(L,[5,25,75,99])/m
    # octave band with blob diameter D ~ 2*sigma*1.4 -> sigma = D/2.8 ; band = G(s/1.41)-G(s*1.41)
    B=[]
    for d in (4,8,16,32,64,128):
        s=H2/d/2.8; B.append((blur(L,s/1.414)-blur(L,s*1.414)).std()/L.mean())
    w=np.hanning(L.shape[0])[:,None]*np.hanning(L.shape[1])[None]
    P=np.abs(np.fft.fft2((L-L.mean())*w))**2; fy=np.fft.fftfreq(L.shape[0])[:,None]; fx=np.fft.fftfreq(L.shape[1])[None]; r=np.hypot(fx,fy)*H2
    e=np.geomspace(6,100,14); c=[];v=[]
    for i in range(13):
        z=(r>=e[i])&(r<e[i+1]); c.append(np.sqrt(e[i]*e[i+1])); v.append(P[z].mean())
    sl=np.polyfit(np.log(c),np.log(v),1)[0]
    G=blur(L,1.0); gy,gx=np.gradient(G); kt=(gx**4).mean()/(gx**2).mean()**2
    J=np.array([[(gx*gx).mean(),(gx*gy).mean()],[(gx*gy).mean(),(gy*gy).mean()]]); ev,vec=np.linalg.eigh(J); an=(ev[1]-ev[0])/ev.sum(); ang=np.degrees(np.arctan2(vec[1,0],vec[0,0]))%180
    bg=blur(L,4); gl=(L>1.25*bg).mean()*100
    print('%-26s %5.2f %5.2f %5.2f %5.2f %5.2f |'%(n,m,*q),' '.join('%.3f'%x for x in B),'| %.2f %5.2f %5.1f %.2f %4.0f %.1f%%'%((B[0]+B[1])/(B[4]+B[5]),sl,kt,an,ang,gl))
