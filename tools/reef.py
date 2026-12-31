# What the seafloor builders of places with a file of their own share: a grid of 1 m squares laid on a survey, and the packing of its layers. Used by tools/jaws.py.
import os, json, gzip, numpy as np
from coast import Cog, unutm, REPO
SAND,ROCK,ALGAE=0,1,2; SURVEYED,INTERPOLATED,ESTIMATED,HANDMADE=0,1,2,3; DETAIL,COARSE=.02,4 # as in src/floor.js
def smooth(a,b,x): x=np.clip((x-a)/(b-a),0,1); return x*x*(3-2*x)
class Grid: # e, n, zone: the map's origin. bearing: of +x on the UTM grid. x0, z0, w, h: its corner and size in metres
    def __init__(s,e,n,zone,bearing,x0,z0,w,h):
        s.x0,s.z0,s.w,s.h=x0,z0,w,h; b=np.radians(bearing); s.X,s.Z=np.meshgrid(x0+np.arange(w),z0+np.arange(h)); s.E=e+s.X*np.sin(b)+s.Z*np.cos(b); s.N=n+s.X*np.cos(b)-s.Z*np.sin(b); s.lon,s.lat=unutm(s.E,s.N,zone)
    def read(s,urls): # heights, the first tile that has one; NaN where none has. Tiles in degrees or in metres
        o=np.full(s.E.shape,np.nan,'f4')
        for u in urls:
            c=Cog(u); t=c.ifd[0]; sx,sy=c.scale[:2]; w,h=t[256][0],t[257][0]; a,b=(s.lon,s.lat) if abs(c.tie[3])<400 else (s.E,s.N); p=(a-c.tie[3])/sx-.5; q=(c.tie[4]-b)/sy-.5; m=(p>=-.5)&(q>=-.5)&(p<=w-.5)&(q<=h-.5)&np.isnan(o); p=np.clip(p,0,w-1.001); q=np.clip(q,0,h-1.001)
            if not m.any(): continue
            p,q=p[m],q[m]; i=p.astype(int); j=q.astype(int); f=(p-i).astype('f4'); g=(q-j).astype('f4'); i0,j0=i.min(),j.min(); d=c.window(i0,j0,i.max()-i0+2,j.max()-j0+2)[...,0].astype('f4'); d[(d<-900)|(d>9000)]=np.nan; i-=i0; j-=j0
            o[m]=(d[j,i]*(1-f)+d[j,i+1]*f)*(1-g)+(d[j+1,i]*(1-f)+d[j+1,i+1]*f)*g
        return o
    def shift(s,a,dx,dz): return a[np.clip(np.arange(s.h)+dz,0,s.h-1)][:,np.clip(np.arange(s.w)+dx,0,s.w-1)]
    def distance(s,m): # metres to the nearest true cell, good to about a tenth
        d=np.where(m,0,1e4).astype('f4')
        for k in(64,32,16,8,4,2,1,1):
            for a,b in((k,0),(-k,0),(0,k),(0,-k),(k,k),(k,-k),(-k,k),(-k,-k)): d=np.minimum(d,s.shift(d,a,b)+np.hypot(a,b))
        return d
    def layer(s,name,m,kind,origin,rough,x0,z0,cell,w,h,step,most,**extra): # means over whole cells; of a fine layer the survey's own points above water, since a mean would round the edge of a cliff
        k=int(cell); i=np.arange(w)*k+x0-s.x0; j=np.arange(h)*k+z0-s.z0; assert i[0]>=0 and j[0]>=0 and i[-1]<s.w and j[-1]<s.h; d=0; n=0
        for a in range(-(k//2),k//2+1):
            for b in range(-(k//2),k//2+1): f=(.5 if k%2==0 and abs(a)==k//2 else 1)*(.5 if k%2==0 and abs(b)==k//2 else 1); d=d+f*m[np.clip(j+b,0,s.h-1)][:,np.clip(i+a,0,s.w-1)].astype('f8'); n+=f
        d/=n; d=np.where(d>-.5,m[j][:,i],d) if cell==2 else d; c=(kind+4*origin)[j][:,i]; dt=np.minimum(most,.7*rough[j][:,i]*(1 if cell>2 else .5)); dt=np.where(c%4==SAND,.03,dt); dt=np.where(d>3,0,dt)
        q=np.round(d/step).astype('i8'); D=q.copy(); D[:,1:]-=q[:,:-1]; D[1:]-=q[:-1]; D[1:,1:]+=q[:-1,:-1]; z=np.where(D<0,-2*D-1,2*D); assert z.max()<65536
        u=[np.minimum(np.arange((n-2)//COARSE+2)*COARSE,n-1) for n in(h,w)]; r=128+np.round(dt[u[0]][:,u[1]]/DETAIL); b=b''.join(v.astype('u1').tobytes() for v in(z>>8,z&255,c,r)); print(name,w,'x',h,'at',cell,'m',len(gzip.compress(b,9))/1000,'kB'); return b,dict(name=name,x0=x0,z0=z0,cell=cell,w=w,h=h,step=step,**extra)
def write(key,sources,place,layers):
    z=gzip.compress(b''.join(b for b,_ in layers),9,mtime=0); info=dict(version=1,detail=DETAIL,coarse=COARSE,warning='Not for navigation.',sources=sources,breaks={key:dict(**place,layers=[l for _,l in layers])})
    open(os.path.join(REPO,f'data/floor-{key}.bin.gz'),'wb').write(z); json.dump(info,open(os.path.join(REPO,f'data/floor-{key}.json'),'w'),indent=1,ensure_ascii=False); print(f'data/floor-{key}.bin.gz',len(z)/1000,'kB')
