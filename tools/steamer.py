#!/usr/bin/env python3
# Builds the seafloor and the cliff of Steamer Lane: data/floor-steamer.json and data/floor-steamer.bin.gz. See docs/FLOOR.md.
#   python3 tools/steamer.py WORK
# WORK is a folder outside the repo; about 150 MB of map tiles are kept in it. Needs numpy and Pillow. The map: +x bears 340 on the UTM grid, 340.6 from true north, the way the swell arrives; zero is mean sea level.
import sys, os, json, gzip, numpy as np
from coast import Cog, unutm, w_, REPO, blur
B='https://noaa-nos-coastal-lidar-pds.s3.amazonaws.com/dem/'; MSL=.905 # mean sea level above NAVD88 at Monterey, NOAA station 9413450
E0,N0,BRG=586830,4089770,np.radians(340); SAND,ROCK,ALGAE=0,1,2; SURVEYED,INTERPOLATED,ESTIMATED,HANDMADE=0,1,2,3
X0,Z0,W,H=-560,-480,1360,1180 # working grid, 1 m
CONED=['CA_Central_CoNED_DEM_2017_8657/CentCA_north_Topobathy_CoNED_1m_%s.tif'%t for t in('C4','C3')]
BARE=['California_Topobathy_DEM_2011_2616/ca_topo_bathy/block_2b/SMOOTHED_VOIDS/10SEF%s.tif'%t for t in('850890','865890','850875','865875','850905','865905')] # the same survey with its holes left open
AIR=['USACE_CA_DEM_2010_9438/2010_NCMP_CA_161_BareEarth_1mGrid.tif','USACE_California_Topobathy_DEM_2014_5189/2014_NCMP_CA_161_BareEarth_1mGrid.tif'] # two more flights, which see the bottom at the northern end
X,Z=np.meshgrid(X0+np.arange(W),Z0+np.arange(H)); E=E0+X*np.sin(BRG)+Z*np.cos(BRG); N=N0+X*np.cos(BRG)-Z*np.sin(BRG); LON,LAT=unutm(E,N,10)
def read(urls):
    o=np.full(E.shape,np.nan,'f4')
    for u in urls:
        c=Cog(B+u); t=c.ifd[0]; sx,sy=c.scale[:2]; w,h=t[256][0],t[257][0]; a,b=(LON,LAT) if abs(c.tie[3])<400 else (E,N); p=(a-c.tie[3])/sx-.5; q=(c.tie[4]-b)/sy-.5; m=(p>=-.5)&(q>=-.5)&(p<=w-.5)&(q<=h-.5)&np.isnan(o); p=np.clip(p,0,w-1.001); q=np.clip(q,0,h-1.001)
        if not m.any(): continue
        p,q=p[m],q[m]; i=p.astype(int); j=q.astype(int); f=(p-i).astype('f4'); g=(q-j).astype('f4'); i0,j0=i.min(),j.min(); d=c.window(i0,j0,i.max()-i0+2,j.max()-j0+2)[...,0].astype('f4'); d[(d<-900)|(d>2000)]=np.nan; i-=i0; j-=j0
        o[m]=(d[j,i]*(1-f)+d[j,i+1]*f)*(1-g)+(d[j+1,i]*(1-f)+d[j+1,i+1]*f)*g-MSL
    return o
def smooth(a,b,x): x=np.clip((x-a)/(b-a),0,1); return x*x*(3-2*x)
def shift(a,dx,dz): return a[np.clip(np.arange(H)+dz,0,H-1)][:,np.clip(np.arange(W)+dx,0,W-1)]
def distance(m): # metres to the nearest true cell, good to about a tenth; far enough for what follows
    d=np.where(m,0,1e4).astype('f4')
    for s in(64,32,16,8,4,2,1,1):
        for a,b in((s,0),(-s,0),(0,s),(0,-s),(s,s),(s,-s),(-s,s),(-s,-s)): d=np.minimum(d,shift(d,a,b)+np.hypot(a,b))
    return d
def build():
    raw=read(CONED); bare=read(BARE); assert not np.isnan(raw).any()
    known=~np.isnan(bare); m=raw.copy(); air=np.zeros(raw.shape,bool)
    for u in AIR: a=read([u]); q=~np.isnan(a)&(a<-.3)&(raw<.5); a=a-np.nanmedian((a-raw)[q&known]); q&=~known&~air; f=smooth(0,9,distance(~(q|known))); m[q]=(m+(a-m)*f)[q]; air|=q&(f>.5)
    known|=air; land=known&(raw>1.6); gap=~known&(raw<4)
    # By hand: a strip about 100 m wide under the cliff, where the waves break, was never surveyed. The source fills it with a smooth skin that also climbs up the cliff like a beach.
    # Its broad depth is kept, the ramp at the cliff's foot goes, and relief copied from the surveyed reef further out is laid on top.
    d=distance(land); edge=distance(~gap); wet=smooth(0,16,distance(known&(raw<.3))); foot=np.where(raw<4,raw+(np.minimum(raw,-(.7+1.1*smooth(0,18,d)))-raw)*wet,raw); # no step where the skin meets shallow bottom that was surveyed
    e=np.where(gap,foot,raw)
    relief=np.where(gap,0,raw-blur(raw,16.)); ok=blur((~gap&(raw<-2)).astype('f4'),5.); left=np.ones(raw.shape,'f4'); r=np.zeros(raw.shape,'f4'); s2=np.zeros(raw.shape,'f4')
    for n in range(1,6): q=smooth(.9,1,shift(ok,-70*n,88*n))*left; r+=q*shift(relief,-70*n,88*n); s2+=q*q; left-=q
    v=e+1.15*r/np.sqrt(np.maximum(s2,.05))*smooth(0,14,edge)*(.45+.55*smooth(.6,3,-e)); m=np.where(gap,np.minimum(v,np.maximum(e,-.8)),m) # nothing new breaks the surface
    origin=np.where(gap,INTERPOLATED,SURVEYED); print('not surveyed:',round(gap[(raw<0)].mean()*100,1),'% of the water,',int(gap.sum()),'m2; rock at the point',m[(np.hypot(X-15,Z+193)<25)].max())
    rough=np.sqrt(np.maximum(blur((m-blur(m,4.))**2,7.),0)); inland=smooth(6,22,distance(m<6))*(m>6); m=m+(blur(m,9.)-m)*inland # the lawn and the streets behind the edge are flat enough without their kerbs; nobody sees them from the water
    kind=np.where((m<2.2)&(rough<.05)&~gap,SAND,np.where((m<.3)&(m>-11),ALGAE,ROCK)); return m,raw,gap,kind,origin,rough
def mean(m,x0,z0,cell,w,h):
    k=int(cell); i=np.arange(w)*k+x0-X0; j=np.arange(h)*k+z0-Z0; o=0; n=0
    for a in range(-(k//2),k//2+1):
        for b in range(-(k//2),k//2+1): f=(.5 if k%2==0 and abs(a)==k//2 else 1)*(.5 if k%2==0 and abs(b)==k//2 else 1); o=o+f*m[np.clip(j+b,0,H-1)][:,np.clip(i+a,0,W-1)]; n+=f
    return (o/n).astype('f8'),(j,i)
DETAIL,COARSE=.02,4
def layer(name,m,kind,origin,rough,x0,z0,cell,w,h,step,most,**extra):
    d,(j,i)=mean(m,x0,z0,cell,w,h); d=np.where(d>-.5,m[j][:,i],d) if cell==2 else d; # above water the survey's own points: an average would round the edge of the cliff
    k=(kind+4*origin)[j][:,i]; dt=np.minimum(most,.7*rough[j][:,i]*(1 if cell>2 else .5)); dt=np.where(k%4==SAND,.03,dt); dt=np.where(d>3,0,dt)
    q=np.round(d/step).astype('i8'); D=q.copy(); D[:,1:]-=q[:,:-1]; D[1:]-=q[:-1]; D[1:,1:]+=q[:-1,:-1]; z=np.where(D<0,-2*D-1,2*D); assert z.max()<65536
    c=[np.minimum(np.arange((n-2)//COARSE+2)*COARSE,n-1) for n in(h,w)]; r=128+np.round(dt[c[0]][:,c[1]]/DETAIL); b=b''.join(v.astype('u1').tobytes() for v in(z>>8,z&255,k,r)); print(name,w,'x',h,'at',cell,'m',len(gzip.compress(b,9))/1000,'kB'); return b,dict(name=name,x0=x0,z0=z0,cell=cell,w=w,h=h,step=step,**extra)
if __name__=='__main__':
    m,raw,gap,kind,origin,rough=build(); np.savez(w_('steamer.npz'),m=m,raw=raw,gap=gap,kind=kind,rough=rough)
    L=[layer('reef',m,kind,origin,rough,-440,-400,4,281,251,.1,.4),layer('cliff',m,kind,origin,rough,60,-250,2,291,281,.05,.25,blend=10)]; z=gzip.compress(b''.join(b for b,_ in L),9,mtime=0)
    info=dict(version=1,detail=DETAIL,coarse=COARSE,warning='Not for navigation.',sources=dict(usgs=dict(credit='USGS CoNED topobathymetric model, Central Coast of California, 1 m (NOAA Digital Coast 8657), with NOAA Digital Coast 2616 to tell surveyed from filled; US Army Corps of Engineers (USACE), JALBTCX: 2010 and 2014 NCMP topobathy lidar, 1 m (9438, 5189)',licence='US Government data, tagged NLPL by NOAA',url='https://noaa-nos-coastal-lidar-pds.s3.amazonaws.com/dem/CA_Central_CoNED_DEM_2017_8657/index.html')),
      breaks=dict(steamer=dict(place='Steamer Lane, Santa Cruz',zero='mean sea level',cell='1 m map from 2 m sonar and lidar',x=340.6,growth='algae',tile=dict(style='ledges',grain=38,seed=12),source='usgs',layers=[l for _,l in L])))
    open(os.path.join(REPO,'data/floor-steamer.bin.gz'),'wb').write(z); json.dump(info,open(os.path.join(REPO,'data/floor-steamer.json'),'w'),indent=1,ensure_ascii=False); print('data/floor-steamer.bin.gz',len(z)/1000,'kB')
