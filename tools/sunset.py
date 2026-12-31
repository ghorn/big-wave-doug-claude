#!/usr/bin/env python3
# The ground under Sunset Beach, first half: the survey turned into the frame of the waves, 1 m apart, its few holes filled. See docs/SUNSET.md.
#   python3 tools/sunset.py WORK, then node tools/sunset.mjs WORK
# WORK is a folder outside the repo; 26 MB of map tiles are kept in it. Needs numpy and Pillow. The map: +x bears 150 from true north, zero is mean sea level, the corner of the reef off the point is at (0, 0).
import sys, os, urllib.request, numpy as np
import coast
B='https://noaa-nos-coastal-lidar-pds.s3.amazonaws.com/dem/USACE_Oahu_HI_LMSL_DEM_2013_9365/'; TILES=['4QEJ9897','4QEJ9898','4QEJ9996','4QEJ9997','4QEJ9998','4QEJ9999','4QFJ0097','4QFJ0098','4QFJ0099','4QFJ0198','4QFJ0199']
LA0,LO0=21.6800,-158.0440; MY=110748.; MX=111320*np.cos(np.radians(LA0))*1.0009; E0,N0,BRG=297.,218.,np.radians(150.) # metres east and north of a corner of the map; (0, 0) comes to lie at 21.681968 N, 158.041132 W
def whole(u,a,b): # the tiles are small: each is fetched once, in one piece
    p=coast.w_(u.split('/')[-1])
    if not os.path.exists(p): d=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'python'}),timeout=120).read(); open(p,'wb').write(d)
    with open(p,'rb') as f: f.seek(a); return f.read(b-a)
coast.fetch=whole
def tiles():
    for n in TILES:
        c=coast.Cog(B+f'2013_NCMP_HI_Oahu_{n}_BareEarth_1mGrid.tif'); sx,sy=c.scale[:2]; t=c.ifd[0]; w=c.window(0,0,t[256][0],t[257][0])[...,0].astype('f4'); w[(w<-1000)|(w>5000)]=np.nan; yield w,c.tie[3]-c.tie[0]*sx+.5*sx,c.tie[4]+c.tie[1]*sy-.5*sy,sx,sy
def sample(lon,lat):
    o=np.full(lon.shape,np.nan)
    for w,a,b,sx,sy in tiles():
        u=(lon-a)/sx; v=(b-lat)/sy; h,W=w.shape; m=(u>=0)&(v>=0)&(u<W-1)&(v<h-1)&np.isnan(o)
        if m.any(): i=u[m].astype(int); j=v[m].astype(int); f=u[m]-i; g=v[m]-j; o[m]=(w[j,i]*(1-f)+w[j,i+1]*f)*(1-g)+(w[j+1,i]*(1-f)+w[j+1,i+1]*f)*g
    return o
def fill(v,m): # a mean of what is known, coarser the further away it is
    if min(v.shape)<3: return np.where(m,v,(v*m).sum()/max(1,m.sum()))
    H,W=v.shape; a=np.pad(np.where(m,v,0),((0,H%2),(0,W%2))); b=np.pad(m.astype('f8'),((0,H%2),(0,W%2))); s=a.reshape(a.shape[0]//2,2,-1,2).sum((1,3)); n=b.reshape(b.shape[0]//2,2,-1,2).sum((1,3))
    u=np.repeat(np.repeat(fill(np.where(n>0,s/np.maximum(n,1),0),n>0),2,0),2,1); p=np.pad(u,1,'edge'); u=(p[1:-1,1:-1]*4+p[:-2,1:-1]+p[2:,1:-1]+p[1:-1,:-2]+p[1:-1,2:])/8; return np.where(m,v,u[:H,:W])
if __name__=='__main__':
    X,Z=np.meshgrid(np.arange(-900,901,1.),np.arange(-900,901,1.)); sx,sz=(np.sin(BRG),np.cos(BRG)),(np.sin(BRG+np.pi/2),np.cos(BRG+np.pi/2)); E=E0+sx[0]*X+sz[0]*Z; N=N0+sx[1]*X+sz[1]*Z
    h=sample(LO0+E/MX,LA0+N/MY).astype('f4').astype('f8'); m=np.isfinite(h); f=fill(h,m)
    for _ in range(400): p=np.pad(f,1,'edge'); f=np.where(m,h,(p[:-2,1:-1]+p[2:,1:-1]+p[1:-1,:-2]+p[1:-1,2:])/4)
    f.astype('<f4').tofile(coast.w_('sunset_1m.f32')); (~m).astype('u1').tofile(coast.w_('sunset_filled.u8')); print('not surveyed: %.1f %% of the map'%(100*(~m)[340:1621,300:1781].mean()))
