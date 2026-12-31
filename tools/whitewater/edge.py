import numpy as np, runpy
from PIL import Image
# python3 tools/whitewater/edge.py LIST.json : LIST = [[name, picture, [left, top, right, bottom], height of the front in pixels], ...]
import json, sys
S=[(n,f,tuple(b),h) for n,f,b,h in json.load(open(sys.argv[1]))]
def lin(a):
    a=a/255.; return np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)
def otsu(x):
    h,e=np.histogram(x,256); c=(e[1:]+e[:-1])/2; w=np.cumsum(h); m=np.cumsum(h*c); t=m[-1]; N=w[-1]
    v=(t*w-m*N)**2/np.maximum(w*(N-w),1); return c[np.argmax(v[:-1])]
for n,f,b,H in S:
    im=Image.open(f).convert('RGB').crop(b); k=min(1,512/H)
    if k<1: im=im.resize((round(im.width*k),round(im.height*k)),Image.LANCZOS)
    a=lin(np.asarray(im,float)); L=a[...,0] # red: water and sky dark, foam white
    H2=H*k; M=L>otsu(L)
    E=np.zeros_like(M); E[:-1]|=M[:-1]!=M[1:]; E[:,:-1]|=M[:,:-1]!=M[:,1:]
    N=[];R=[1,2,4,8,16,32]
    for r in R:
        h,w=(E.shape[0]//r)*r,(E.shape[1]//r)*r; N.append(E[:h,:w].reshape(h//r,r,w//r,r).any((1,3)).sum())
    fine=-np.polyfit(np.log(R[:4]),np.log(N[:4]),1)[0]; D=-np.polyfit(np.log(R[2:]),np.log(N[2:]),1)[0]
    gy,gx=np.gradient(L); g=np.hypot(gx,gy); p=7
    ys,xs=np.nonzero(E[p:-p,p:-p]); wd=[]
    for y,x in zip(ys[::7],xs[::7]):
        v=L[y:y+2*p+1,x:x+2*p+1]; c=v.max()-v.min()
        if c>.12: wd.append(.8*c/max(g[y+p-1:y+p+2,x+p-1:x+p+2].max(),1e-4))
    wd=np.array(wd); print('%-22s H=%3d D(1-8px) %.2f D(4-32) %.2f edge len/H per area %.1f  width 10-90 med %.1f px = %.4f H, share<=3px %.0f%%'%(n,H2,fine,D,E.sum()*H2/E.size,np.median(wd),np.median(wd)/H2,(wd<=3).mean()*100))
