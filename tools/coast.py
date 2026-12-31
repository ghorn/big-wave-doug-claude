#!/usr/bin/env python3
# Bakes the land behind the breaks: data/coast.json, data/coast-<break>.bin.gz and tests/coast-samples.json. See docs/COAST.md for sources and licences.
#   python3 tools/coast.py WORK [break ...]
# WORK is an empty folder outside the repo; about 3 GB of downloads are kept in it, and each finished step is skipped next time. Needs numpy, Pillow (with libtiff) and node.
# Teahupo'o also needs WORK/tahiti.npy, by hand: the 2023 Shom grid of Tahiti (0.0002 degree steps, first corner 149.64 W, 17.91 S, rows from the north) as float32 metres.
# Order: list satellite scenes, land cover, heights, one height surface per break, the polar grid, clear-sky colours, pack, samples.
import sys, os, io, json, gzip, struct, zlib, time, hashlib, subprocess, urllib.request, numpy as np
from collections import deque
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
KEYS=['teahupoo','pipeline','mavericks','nazare','steamer','jaws','waimea','wedge','rincon','sunset']; REPO=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if len(sys.argv)<2: sys.exit('usage: python3 tools/coast.py WORK [break ...]')
WORK=os.path.abspath(sys.argv[1]); keys=sys.argv[2:] or KEYS; w_=lambda f:os.path.join(WORK,f); os.makedirs(w_('cache'),exist_ok=True)
REFF=7433e3 # earth's radius with ordinary refraction; src/coast.js has the same

# ---- windows of cloud-optimised GeoTIFFs, by HTTP range; tiles are decoded by libtiff through a one-tile TIFF ----
T={1:1,2:1,3:2,4:4,5:8,6:1,7:1,8:2,9:4,10:8,11:4,12:8,13:4,16:8,17:8,18:8}; F={1:'B',3:'H',4:'I',11:'f',12:'d',16:'Q',6:'b',8:'h',9:'i',13:'I',17:'q',18:'Q'}
def fetch(url,a,b):
    k=os.path.join(w_("cache"),hashlib.sha1(f'{url}:{a}:{b}'.encode()).hexdigest())
    if os.path.exists(k): return open(k,'rb').read()
    for n in range(4):
        try:
            d=urllib.request.urlopen(urllib.request.Request(url,headers={'Range':f'bytes={a}-{b-1}','User-Agent':'python'}),timeout=60).read(); break
        except Exception as e:
            if n==3 or '40' in str(e)[:18]: raise
            time.sleep(1+n)
    open(k,'wb').write(d); return d
class Cog:
    def __init__(s,url):
        s.url=url; s.h=fetch(url,0,65536); s.e='<' if s.h[:2]==b'II' else '>'; v=struct.unpack(s.e+'H',s.h[2:4])[0]; s.big=v==43
        o=struct.unpack(s.e+('Q' if s.big else 'I'),s.h[8:16] if s.big else s.h[4:8])[0]; s.ifd=[]
        while o: t,o=s.dir(o); s.ifd.append(t)
        s.ifd=[t for t in s.ifd if not(t.get(254,(0,))[0]&4)]
        g=s.ifd[0]; s.scale=g.get(33550); s.tie=g.get(33922)
    def get(s,a,n):
        while a+n>len(s.h) and len(s.h)<3e6: s.h=fetch(s.url,0,max(len(s.h)*2,a+n))
        return s.h[a:a+n] if a+n<=len(s.h) else fetch(s.url,a,a+n)
    def dir(s,o):
        B=s.big; n=struct.unpack(s.e+('Q' if B else 'H'),s.get(o,8 if B else 2))[0]; p=o+(8 if B else 2); L=20 if B else 12; d=s.get(p,n*L+8); t={}
        for i in range(n):
            e=d[i*L:(i+1)*L]; tag,ty=struct.unpack(s.e+'HH',e[:4]); c=struct.unpack(s.e+('Q' if B else 'I'),e[4:12] if B else e[4:8])[0]; w=T[ty]*c; q=e[12:] if B else e[8:]
            if w>len(q): q=s.get(struct.unpack(s.e+('Q' if B else 'I'),q)[0],w)
            t[tag]=q[:w] if ty not in F else struct.unpack(s.e+str(c)+F[ty],q[:w])
        return t,struct.unpack(s.e+('Q' if B else 'I'),d[n*L:n*L+(8 if B else 4)])[0]
    def tile(s,t,i):
        W,H=t[322][0],t[323][0]; a,n=t[324][i],t[325][i]; spp=t.get(277,(1,))[0]; bits=t[258][0]; sf=t.get(339,(1,))[0]; ty={(8,1):'u1',(16,1):'u2',(32,3):'f4',(16,2):'i2'}[bits,sf]
        if n==0: return np.zeros((H,W,spp),ty)
        b=fetch(s.url,a,a+n); comp=t[259][0]; pred=t.get(317,(1,))[0]
        if comp in(8,32946):
            import zlib; r=zlib.decompress(b)
            if pred==3:
                x=np.frombuffer(r,'u1').reshape(H,-1); 
                x=(np.cumsum(x,1,dtype=np.uint8) if spp==1 else x); x=x.reshape(H,4,W)[:,::-1]; return np.ascontiguousarray(x.transpose(0,2,1)).view('<f4').reshape(H,W,1)
            x=np.frombuffer(r,s.e+ty).reshape(H,W,spp)
            return np.cumsum(x,1,dtype=ty) if pred==2 else x
        ent=[(256,4,1,W),(257,4,1,H),(258,3,1,bits),(259,3,1,comp),(262,3,1,1),(273,4,1,8),(277,3,1,1),(278,4,1,H),(279,4,1,n),(317,3,1,pred),(339,3,1,sf)]
        f=b'II*\0'+struct.pack('<I',8+n+(n&1))+b+(b'\0' if n&1 else b'')+struct.pack('<H',len(ent))+b''.join(struct.pack('<HHI',*e[:3])+(struct.pack('<HH',e[3],0) if e[1]==3 else struct.pack('<I',e[3])) for e in ent)+b'\0'*4
        return np.asarray(Image.open(io.BytesIO(f)))[...,None]
    def window(s,x0,y0,w,h,level=0):
        t=s.ifd[level]; W,H=t[322][0],t[323][0]; nx=-(-t[256][0]//W); ny=-(-t[257][0]//H); out=None
        js=[(i,j) for j in range(max(0,y0//H),min(ny,(y0+h-1)//H+1)) for i in range(max(0,x0//W),min(nx,(x0+w-1)//W+1))]
        with ThreadPoolExecutor(6) as ex: tiles=list(ex.map(lambda q:s.tile(t,q[1]*nx+q[0]),js))
        for (i,j),d in zip(js,tiles):
            if out is None: out=np.zeros((h,w,d.shape[2]),d.dtype)
            a,b=max(x0,i*W),min(x0+w,(i+1)*W); c,e=max(y0,j*H),min(y0+h,(j+1)*H); out[c-y0:e-y0,a-x0:b-x0]=d[c-j*H:e-j*H,a-i*W:b-i*W]
        return np.zeros((h,w,1),'f4') if out is None else out

# ---- places: each break's map frame on the earth ----
A=6378137.0; FL=1/298.257223563; E2=FL*(2-FL)
SITES={ # map origin and the true bearing of the map's +x axis; UTM origins are converted below
 'teahupoo':dict(ll=(-149.25309,-17.86625),brg=35.0),
 'rincon':dict(ll=(-119.4770,34.3725),brg=27.0),
 'sunset':dict(ll=(-158.041132,21.681968),brg=150.0),
 'pipeline':dict(utm=(597930,2396045,4),brg=129.0),
 'mavericks':dict(utm=(543795,4149545,10),brg=90.0),
 'nazare':dict(ll=(-9.09462669210479,39.608668501178094),brg=100.0),
 'steamer':dict(utm=(586830,4089770,10),brg=340.0), # tools/steamer.py has the same
 'jaws':dict(utm=(780945,2318374,4),brg=139.0), # and tools/jaws.py
 'waimea':dict(utm=(596510,2393727,4),brg=125.0), 'wedge':dict(utm=(418191,3717463,11),brg=10.0)} # and tools/waimea.py, tools/wedge.py
n=FL/(2-FL); AA=A/(1+n)*(1+n**2/4+n**4/64); al=[n/2-2/3*n**2+5/16*n**3,13/48*n**2-3/5*n**3,61/240*n**3]; be=[n/2-2/3*n**2+37/96*n**3,n**2/48+n**3/15,17/480*n**3]; de=[2*n-2/3*n**2-2*n**3,7/3*n**2-8/5*n**3,56/15*n**3]
def utm(lon,lat,zone,south=False):
    p=np.radians(lat); l=np.radians(lon-(zone*6-183)); s=np.sin(p); c=2*np.sqrt(n)/(1+n); t=np.sinh(np.arctanh(s)-c*np.arctanh(c*s)); x=np.arctan2(t,np.cos(l)); e=np.arctanh(np.sin(l)/np.sqrt(1+t*t))
    X=e+sum(a*np.cos(2*j*x)*np.sinh(2*j*e) for j,a in enumerate(al,1)); Y=x+sum(a*np.sin(2*j*x)*np.cosh(2*j*e) for j,a in enumerate(al,1)); return 5e5+.9996*AA*X,(1e7 if south else 0)+.9996*AA*Y
def unutm(E,N,zone,south=False):
    x=(N-(1e7 if south else 0))/(.9996*AA); e=(E-5e5)/(.9996*AA); xi=x-sum(b*np.sin(2*j*x)*np.cosh(2*j*e) for j,b in enumerate(be,1)); et=e-sum(b*np.cos(2*j*x)*np.sinh(2*j*e) for j,b in enumerate(be,1)); c=np.arcsin(np.sin(xi)/np.cosh(et)); return zone*6-183+np.degrees(np.arctan2(np.sinh(et),np.cos(xi))),np.degrees(c+sum(d*np.sin(2*j*c) for j,d in enumerate(de,1)))
def ecef(lon,lat,h=0):
    l,p=np.radians(lon),np.radians(lat); N=A/np.sqrt(1-E2*np.sin(p)**2); return np.stack([(N+h)*np.cos(p)*np.cos(l),(N+h)*np.cos(p)*np.sin(l),(N*(1-E2)+h)*np.sin(p)],-1)
class Site:
    def __init__(s,key):
        q=SITES[key]; s.key=key; b=q['brg']
        if 'utm' in q:
            e,m,z=q['utm']; s.ll=tuple(float(v) for v in unutm(e,m,z)); a=unutm(e,m+1000,z); g=s.enu(a[0],a[1]); b+=np.degrees(np.arctan2(g[0],g[1])) # grid north to true north
        else: s.ll=q['ll']
        s.brg=float(b)
    def enu(s,lon,lat,h=0): # east, north on the tangent plane, up
        lo,la=np.radians(s.ll[0]),np.radians(s.ll[1]); d=ecef(lon,lat,h)-ecef(*s.ll); e=np.array([-np.sin(lo),np.cos(lo),0]); n_=np.array([-np.sin(la)*np.cos(lo),-np.sin(la)*np.sin(lo),np.cos(la)]); u=np.array([np.cos(la)*np.cos(lo),np.cos(la)*np.sin(lo),np.sin(la)]); return d@e,d@n_,d@u
    def lonlat(s,X,Z): # map metres to lon, lat: Newton on the forward function
        b=np.radians(s.brg); E=X*np.sin(b)+Z*np.cos(b); N=X*np.cos(b)-Z*np.sin(b); la=s.ll[1]; k=np.cos(np.radians(la)); lon=s.ll[0]+E/(111320*k); lat=la+N/110900
        for _ in range(5): e,m,_u=s.enu(lon,lat); lon=lon+(E-e)/(111320*k); lat=lat+(N-m)/110900
        return lon,lat
    def xz(s,lon,lat):
        e,m,_=s.enu(lon,lat); b=np.radians(s.brg); return e*np.sin(b)+m*np.cos(b),e*np.cos(b)-m*np.sin(b)

# ---- heights ----
USGS='https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/13/TIFF/current/%s/USGS_13_%s.tif'
class Ras: # a set of lon/lat rasters, sampled bilinearly
    def __init__(s,parts): s.p=parts
    def __call__(s,lon,lat):
        o=np.full(np.shape(lon),np.nan,'f4')
        for a,x0,y0,d in s.p:
            u=(lon-x0)/d-.5; v=(y0-lat)/d-.5; H,W=a.shape; m=(u>=0)&(v>=0)&(u<W-1)&(v<H-1)
            if not m.any(): continue
            u=u[m];v=v[m]; i=u.astype(int);j=v.astype(int);f=(u-i).astype('f4');g=(v-j).astype('f4'); o[m]=(a[j,i]*(1-f)+a[j,i+1]*f)*(1-g)+(a[j+1,i]*(1-f)+a[j+1,i+1]*f)*g
        return o
def part(url,lon0,lon1,lat0,lat1,level=0):
    c=Cog(url); sc=c.scale[0]*c.ifd[0][256][0]/c.ifd[level][256][0]; X0,Y0=c.tie[3],c.tie[4]; W,H=c.ifd[level][256][0],c.ifd[level][257][0]
    a=max(0,int((lon0-X0)/sc)-2);b=min(W,int((lon1-X0)/sc)+3); e=max(0,int((Y0-lat1)/sc)-2);f=min(H,int((Y0-lat0)/sc)+3)
    if b-a<3 or f-e<3: return None
    w=c.window(a,e,b-a,f-e,level)[...,0].astype('f4'); w[w<-1000]=0; return (w,X0+a*sc,Y0-e*sc,sc)
def box(site,R): lo,la=site.ll; dy=R/110900; dx=dy/np.cos(np.radians(la)); return lo-dx,lo+dx,la-dy,la+dy
GLO={'teahupoo':['S18_00_W150_00','S18_00_W151_00'],'pipeline':['N21_00_W159_00','N21_00_W158_00'],'mavericks':['N37_00_W123_00','N37_00_W122_00','N38_00_W123_00'],'nazare':['N39_00_W010_00','N39_00_W009_00','N40_00_W009_00']}
US={'pipeline':['n22w159','n22w158'],'mavericks':['n38w123','n38w122','n39w123'],'steamer':['n37w123','n37w122','n38w123','n38w122'],'jaws':['n21w157','n21w156','n22w157'],'waimea':['n22w159','n22w158'],'wedge':['n34w118']}; ZERO={'steamer':.905,'wedge':.79} # the map's zero above that of the heights
GLO={'rincon':['N34_00_W120_00','N34_00_W119_00','N33_00_W120_00','N33_00_W121_00','N34_00_W121_00'],'sunset':['N21_00_W159_00','N21_00_W158_00'],'teahupoo':['S18_00_W150_00','S18_00_W151_00'],'pipeline':['N21_00_W159_00','N21_00_W158_00'],'mavericks':['N37_00_W123_00','N37_00_W122_00','N38_00_W123_00'],'nazare':['N39_00_W010_00','N39_00_W009_00','N40_00_W009_00']}
US={'rincon':['n35w120','n35w119','n34w120'],'sunset':['n22w159','n22w158'],'pipeline':['n22w159','n22w158'],'mavericks':['n38w123','n38w122','n39w123']}
def glo(site,R=70e3): return Ras([p for t in GLO[site.key] if (p:=part('https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_%s_DEM/Copernicus_DSM_COG_10_%s_DEM.tif'%(t,t),*box(site,R)))])
def usgs(site,R,level): return Ras([p for t in US[site.key] if (p:=part(USGS%(t,t),*box(site,R),level))])
def fill(d,*o): # first, else the next where it has no data
    for q in o: m=np.isnan(d); d[m]=q[m]
    return np.nan_to_num(d)

FLOOR='''import{writeFileSync,readFileSync,existsSync}from'fs';import{gunzipSync}from'zlib';const[repo,key,out]=process.argv.slice(1),{readFloor}=await import(repo+'/tools/floor.mjs'),{SeaFloor,addFloor}=await import(repo+'/src/floor.js'),D=readFloor(),own=repo+'/data/floor-'+key;if(existsSync(own+'.json')){const b=gunzipSync(readFileSync(own+'.bin.gz'));addFloor(D,JSON.parse(readFileSync(own+'.json')),b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength))}
const F=new SeaFloor(D,key,{at:[0,0],turn:0,tide:0}),l=F.base,w=Math.floor((l.w-1)*l.cell/5)+1,h=Math.floor((l.h-1)*l.cell/5)+1,a=new Float32Array(w*h);
for(let j=0;j<h;j++)for(let i=0;i<w;i++)a[j*w+i]=F.height(l.x0+5*i,l.z0+5*j);writeFileSync(out,a);console.log(JSON.stringify({x0:l.x0,z0:l.z0,w,h,x1:l.x0+(w-1)*5,z1:l.z0+(h-1)*5}))'''
def seafloor(key): # the near map's own heights every 5 m, to join on to
    q=json.loads(subprocess.run(['node','--input-type=module','-e',FLOOR,REPO,key,w_(f'floor_{key}.f32')],check=True,capture_output=True,text=True).stdout); return np.fromfile(w_(f'floor_{key}.f32'),'<f4').reshape(q['h'],q['w']),q
class Tahiti:
    def __init__(s): a=np.load(w_('tahiti.npy')); s.a=np.where(a<-9000,-200,a).astype('f4')
    def __call__(s,lon,lat):
        u=(lon+149.64)/.0002; v=(-17.91+2200*.0002-lat)/.0002; H,W=s.a.shape; m=(u>=0)&(v>=0)&(u<W-1)&(v<H-1); o=np.full(np.shape(lon),-200,'f4'); u=u[m];v=v[m];i=u.astype(int);j=v.astype(int);f=(u-i).astype('f4');g=(v-j).astype('f4'); o[m]=(s.a[j,i]*(1-f)+s.a[j,i+1]*f)*(1-g)+(s.a[j+1,i]*(1-f)+s.a[j+1,i+1]*f)*g; return o
class Height:
    def __init__(s,key):
        s.site=S=Site(key); s.key=key
        if key=='teahupoo': s.near=s.far=Tahiti(); s.alt=None
        elif key in US: s.near=usgs(S,7e3,0); s.far=usgs(S,60e3,2); s.alt=glo(S,65e3) if key in GLO else None
        else: s.near=s.far=glo(S,65e3); s.alt=None
        s.fl=seafloor(key)
    def src(s,X,Z,near):
        lon,lat=s.site.lonlat(X,Z); d=(s.near if near else s.far)(lon,lat); return fill(d,s.alt(lon,lat)) if s.alt else np.nan_to_num(d)-ZERO.get(s.key,0)
        lon,lat=s.site.lonlat(X,Z); d=(s.near if near else s.far)(lon,lat); d=fill(d,s.alt(lon,lat)) if s.alt else np.nan_to_num(d); return d-ZERO.get(s.key,0)
    def floor(s,X,Z): # clamped to the map's edge, with the distance outside it
        a,q=s.fl; u=np.clip((X-q['x0'])/5,0,q['w']-1.001); v=np.clip((Z-q['z0'])/5,0,q['h']-1.001); i=u.astype(int);j=v.astype(int);f=u-i;g=v-j; d=np.hypot(np.maximum(0,np.maximum(q['x0']-X,X-q['x1'])),np.maximum(0,np.maximum(q['z0']-Z,Z-q['z1']))); return (a[j,i]*(1-f)+a[j,i+1]*f)*(1-g)+(a[j+1,i]*(1-f)+a[j+1,i+1]*f)*g,d

# ---- pictures: clear Sentinel-2 scenes and land cover ----
def scenes():
    out={}
    for k,R in [('teahupoo',45e3),('pipeline',45e3),('mavericks',60e3),('nazare',45e3),('steamer',45e3),('jaws',42e3),('waimea',42e3),('wedge',42e3)]:
        if k not in keys: continue
    for k,R in [('teahupoo',45e3),('pipeline',45e3),('mavericks',60e3),('nazare',45e3),('rincon',52e3),('sunset',48e3)]:
        s=Site(k); la,lo=s.ll[1],s.ll[0]; dy=R/111e3; dx=dy/np.cos(np.radians(la)); fs=[]; tok=None
        for yr in ['2022-01-01T00:00:00Z/2023-12-31T00:00:00Z','2024-01-01T00:00:00Z/2025-12-31T00:00:00Z']:
          for cc in (12 if k!='teahupoo' else 45,):
            q={"collections":["sentinel-2-l2a"],"bbox":[lo-dx,la-dy,lo+dx,la+dy],"datetime":yr,"query":{"eo:cloud_cover":{"lt":cc}},"limit":int(os.environ.get('SCENES','200')),"sortby":[{"field":"properties.eo:cloud_cover","direction":"asc"}]}
            r=json.load(urllib.request.urlopen(urllib.request.Request('https://earth-search.aws.element84.com/v1/search',json.dumps(q).encode(),{'content-type':'application/json','User-Agent':'python'}),timeout=90)); fs+=r['features']
        out[k]=[dict(id=f['id'],p={a:b for a,b in f['properties'].items() if a in('datetime','eo:cloud_cover','view:sun_elevation','view:sun_azimuth','proj:code','proj:epsg','earthsearch:boa_offset_applied','s2:nodata_pixel_percentage','grid:code')},a={b:(f['assets'][b]['href'],f['assets'][b]['proj:transform']) for b in('red','green','blue','nir','scl')}) for f in fs]
        c={}
        for f in out[k]: c.setdefault(f['p'].get('grid:code'),[]).append(f)
        print(k,len(fs),{a:len(b) for a,b in c.items()},out[k][0]['p'])
    json.dump(out,open(w_('stac.json'),'w'))

WC={'teahupoo':['S18W150','S18W153'],'pipeline':['N21W159'],'mavericks':['N36W123'],'steamer':['N36W123'],'jaws':['N18W159','N18W156','N21W159'],'waimea':['N21W159'],'wedge':['N33W120'],'nazare':['N39W012','N39W009']}
WC={'rincon':['N33W120','N33W123'],'sunset':['N21W159'],'teahupoo':['S18W150','S18W153'],'pipeline':['N21W159'],'mavericks':['N36W123'],'nazare':['N39W012','N39W009']}
def landcover(k):
    s=Site(k)
    for w,R,cell,L in(('near',6000,10,0),('far',{'mavericks':50e3}.get(k,44e3),40,2)):
        n=int(2*R/cell)+1; ax=np.linspace(-R,R,n); X,Z=np.meshgrid(ax,ax); lon,lat=s.lonlat(X,Z); o=np.zeros((n,n),'u1')
        for t in WC[k]:
            c=Cog(f'https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_{t}_Map.tif')
            sc=c.scale[0]*2**L; u=((lon-c.tie[3])/sc).astype(int); v=((c.tie[4]-lat)/sc).astype(int); W,H=c.ifd[L][256][0],c.ifd[L][257][0]; m=(u>=0)&(v>=0)&(u<W)&(v<H)&(lon>=c.tie[3])&(lat<=c.tie[4])
            if not m.any(): continue
            a=c.window(u[m].min(),v[m].min(),u[m].max()-u[m].min()+1,v[m].max()-v[m].min()+1,L)[...,0]; o[m]=a[v[m]-v[m].min(),u[m]-u[m].min()]
        np.save(w_(f'wc_{k}_{w}.npy'),o); print(k,w,dict(zip(*[q.tolist() for q in np.unique(o,return_counts=True)])))

def offset(c): # some scenes still hold the 1000 that ESA adds since 2022, others do not, and the catalogue's own flag for it is wrong for many: a scene with it has no dark pixel at all
    t=c.ifd[-1]; a=c.window(0,0,t[256][0],t[257][0],len(c.ifd)-1); a=a[a>0]; return 1000 if a.size and np.percentile(a,1)>800 else 0

KINDLY={'wedge'}; LEAN={'waimea','wedge'} # built with few downloads: only the one square of the satellite's map that shows most of it, and far off only what can be seen from the water; the rest gets the middle colour of its kind of land cover
def picture(key,which): # near: 10 m squares to 6 km; far: 40 m
    if key in KINDLY and which=='far': # no far picture: every kind of land has the middle colour it has in the near one
        o=np.load(w_(f's2_{key}_near.npy')).astype('f4'); a=np.load(w_(f'wc_{key}_near.npy')); c=np.load(w_(f'wc_{key}_far.npy')); out=np.empty(c.shape+(4,),'f2'); out[:]=np.median(o[a!=80],0)
        for k in np.unique(c):
            m=a==k
            if m.sum()>50: out[c==k]=np.median(o[m],0)
        np.save(w_(f's2_{key}_{which}.npy'),out); json.dump([],open(w_(f's2_{key}_{which}.json'),'w')); return
    s=Site(key); S=json.load(open(w_('stac.json')))[key]
    R,cell,lev,N={'near':(6000,10,0,{'steamer':3,'jaws':5,'waimea':4,'wedge':1}.get(key,9)),'far':({'mavericks':50e3}.get(key,44e3),40,2,{'steamer':2,'jaws':2,'waimea':2,'wedge':1}.get(key,5))}[which]
    months={'mavericks':(1,2,3,4),'steamer':(1,2,3,4),'jaws':(1,2,3,4,11,12),'waimea':(1,2,3,4,11,12),'wedge':(5,6,7,8,9,10),'nazare':(1,2,3,4,11,12)}.get(key,range(1,13))
    R,cell,lev,N={'near':(6000,10,0,9),'far':({'mavericks':50e3}.get(key,44e3),40,2,5)}[which]
    months={'rincon':(8,9,10,11),'mavericks':(1,2,3,4),'nazare':(1,2,3,4,11,12)}.get(key,range(1,13))
    n=int(2*R/cell)+1; ax=np.linspace(-R,R,n); X,Z=np.meshgrid(ax,ax); lon,lat=s.lonlat(X,Z); del X,Z
    tiles={}
    for f in S:
        m=int(f['p']['datetime'][5:7])
        if m in months: tiles.setdefault(f['p']['grid:code'],[]).append(f)
    used=[]
    acc=[[] for _ in range(4)]; todo=None
    if key in LEAN:
        todo=np.ones((n,n),bool)
        if which=='far':
            q=np.load(w_(f'polar_{key}.npz')); v=visible(q)&(q['h']>0); aa,rr=np.meshgrid(q['A'],q['r']); x=q['C'][0]+rr[v]*np.cos(aa[v]); z=q['C'][1]+rr[v]*np.sin(aa[v]); m=np.maximum(abs(x),abs(z))>4700; todo[:]=False; i=np.round((x[m]+R)/cell).astype(int); j=np.round((z[m]+R)/cell).astype(int)
            for a in range(-3,4):
                for b in range(-3,4): todo[np.clip(j+a,0,n-1),np.clip(i+b,0,n-1)]=True
        def share(g): t=tiles[g][0]['a']['scl'][1]; ep=tiles[g][0]['p']['proj:epsg']; e,m=utm(lon,lat,ep%100,ep//100==327); return ((e>=t[2])&(e<t[2]+109800)&(m<=t[5])&(m>t[5]-109800)&todo).sum()
        g=max(tiles,key=share); tiles={g:tiles[g]}; whole=todo.sum()
    for g,fs in tiles.items():
        zone=int(g[5:-3]); ep=fs[0]['p']['proj:epsg']; zone=ep%100; sth=ep//100==327
        E,Nn=utm(lon,lat,zone,sth); got=0
        fs=[f for f in fs if f['p']['s2:nodata_pixel_percentage']<45] or fs
        for f in sorted(fs,key=lambda f:f['p']['eo:cloud_cover']+(0 if f['p']['view:sun_elevation']>38 else 12)):
            if got>=N: break
            href,t=f['a']['scl']; r=t[0]; u=(E-t[2])/r; v=(t[5]-Nn)/r; inside=(u>=0)&(v>=0)&(u<5490)&(v<5490)
            if todo is not None:
                inside&=todo
            elif inside.mean()<.02: break
            i0,i1,j0,j1=int(u[inside].min()),int(u[inside].max())+1,int(v[inside].min()),int(v[inside].max())+1
            try:
                c=Cog(href); L=0 if which=='near' else 1; k=2**L; a=c.window(i0//k,j0//k,(i1-i0)//k+2,(j1-j0)//k+2,L)[...,0]
                scl=np.zeros(u.shape,'u1'); jj=np.clip((v[inside]//k-j0//k).astype(int),0,a.shape[0]-1); ii=np.clip((u[inside]//k-i0//k).astype(int),0,a.shape[1]-1); scl[inside]=a[jj,ii]
                ok=np.isin(scl,(2,4,5,6,7,11)); frac=ok.sum()/max(1,(inside).sum())
                if frac<(.25 if key=='teahupoo' else .6): continue
                cols=[]
                for b in ('red','green','blue','nir'):
                    href,t=f['a'][b]; c=Cog(href); k=2**lev; r=10; uu=(E-t[2])/r/k-.5; vv=(t[5]-Nn)/r/k-.5; W,H=c.ifd[lev][256][0],c.ifd[lev][257][0]
                    i0,i1=max(0,int(uu[inside].min())),min(W,int(uu[inside].max())+2); j0,j1=max(0,int(vv[inside].min())),min(H,int(vv[inside].max())+2); a=c.window(i0,j0,i1-i0,j1-j0,lev)[...,0].astype('f4')
                    nod=a==0; a=(a-offset(c))/1e4; a[nod]=np.nan
                    q=np.clip(uu[ok]-i0,0,a.shape[1]-1.001); w=np.clip(vv[ok]-j0,0,a.shape[0]-1.001); i=q.astype(int); j=w.astype(int); fu=(q-i).astype('f4'); fv=(w-j).astype('f4')
                    o=np.full(u.shape,np.nan,'f4'); o[ok]=(a[j,i]*(1-fu)+a[j,i+1]*fu)*(1-fv)+(a[j+1,i]*(1-fu)+a[j+1,i+1]*fu)*fv; cols.append(o)
            except Exception as e: print('skip',f['id'],e); continue
            for q in range(4): acc[q].append(cols[q].astype('f2'))
            got+=1; used.append((f['id'],f['p']['view:sun_azimuth'],f['p']['view:sun_elevation'])); print(f['id'],round(float(frac),2),flush=True)
    out=np.empty((n,n,4),'f2')
    for q in range(4):
        A=np.stack(acc[q]);
        for j in range(0,n,200): # 40th percentile of the clear looks: sorted, blanks last
            B=np.sort(A[:,j:j+200].astype('f4'),0); c=np.isfinite(B).sum(0); f=np.maximum(c-1,0)*.4; i=f.astype(int); f=(f-i)[None]; g=lambda k:np.take_along_axis(B,np.minimum(k,np.maximum(c-1,0))[None],0); out[j:j+200,:,q]=(g(i)*(1-f)+g(i+1)*f)[0]
        acc[q]=None
    if todo is not None:
        no=np.isnan(out).any(-1); c=np.load(w_(f'wc_{key}_{which}.npy')); yes=~no; print('filled by kind of land',round(float((no&todo).sum()/whole)*100,1),'% of what is wanted')
        for k in np.unique(c[no]): m=yes&(c==k); out[no&(c==k)]=np.median(out[m if m.sum()>50 else yes&(c!=80)].astype('f4'),0)
    np.save(w_(f's2_{key}_{which}.npy'),out); json.dump(used,open(w_(f's2_{key}_{which}.json'),'w'))

# ---- one surface per break, then the polar grid ----
CENTRE={'teahupoo':(-41,-8),'pipeline':(0,0),'mavericks':(-203,35),'nazare':(0,0),'steamer':(70,0),'jaws':(-275,20),'waimea':(-25,-20),'wedge':(-20,-90)}; TIDE={'nazare':2}
RMAX={'teahupoo':46e3,'pipeline':46e3,'mavericks':48e3,'nazare':42e3,'steamer':44e3,'jaws':40e3,'waimea':44e3,'wedge':44e3}; NA,NR=1025,513
ZERO={'rincon':.807} # mean sea level above the zero of the source's heights: NOAA station 9411340, Santa Barbara
CENTRE={'rincon':(0,0),'sunset':(0,0),'teahupoo':(-41,-8),'pipeline':(0,0),'mavericks':(-203,35),'nazare':(0,0)}; TIDE={'nazare':2}
RMAX={'rincon':48e3,'sunset':46e3,'teahupoo':46e3,'pipeline':46e3,'mavericks':48e3,'nazare':42e3}; NA,NR=1025,513
def blur(a,s):
    r=int(3*s+1); k=np.exp(-.5*(np.arange(-r,r+1)/s)**2); k/=k.sum(); 
    for ax in (0,1):
        p=[(0,0),(0,0)]; p[ax]=(r,r); b=np.pad(a,p,'edge').astype('f4'); o=np.zeros(a.shape,'f4')
        for i,w in enumerate(k): o+=w*(b[i:i+a.shape[0]] if ax==0 else b[:,i:i+a.shape[1]])
        a=o
    return a
def flood(m,seeds): # cells of m joined to the seeds
    H,W=m.shape; f=np.zeros(m.size,bool); mm=m.ravel(); q=deque()
    for s in np.asarray(seeds).tolist():
        if mm[s] and not f[s]: f[s]=True; q.append(s)
    M=mm.tolist(); fl=f.tolist()
    while q:
        k=q.popleft(); x=k%W
        for n in ((k-1) if x else -1,(k+1) if x<W-1 else -1,k-W,k+W):
            if 0<=n<H*W and M[n] and not fl[n]: fl[n]=True; q.append(n)
    return np.array(fl).reshape(H,W)
def bil(a,X,Z,R,cell):
    u=np.clip((X+R)/cell,0,a.shape[1]-1.001); v=np.clip((Z+R)/cell,0,a.shape[0]-1.001); i=u.astype(int);j=v.astype(int);f=(u-i).astype('f4');g=(v-j).astype('f4')
    if a.ndim==3: f=f[...,None];g=g[...,None]
    return (a[j,i]*(1-f)+a[j,i+1]*f)*(1-g)+(a[j+1,i]*(1-f)+a[j+1,i+1]*f)*g
ISLES={'rincon':(30e3,75e3,130,260)} # islands behind the break: from, to, and the compass bearings to look between
def isles(key): # their outline against the sky, every quarter degree: the point that stands highest seen from 2 m up, with its true height and distance
    H=glo(Site(key),80e3); S=Site(key); R0,R1,b0,b1=ISLES[key]; b=np.arange(b0,b1+.01,.05); r=np.arange(R0,R1,40.); B,RR=np.meshgrid(np.radians(b),r); e,n=RR*np.sin(B),RR*np.cos(B); q=np.radians(S.brg); lon,lat=S.lonlat(e*np.sin(q)+n*np.cos(q),e*np.cos(q)-n*np.sin(q)); h=np.nan_to_num(H(lon,lat)); a=np.where(h>3,(h-RR**2/2/REFF-2)/RR,-9); j=a.argmax(0); top=a.max(0); hh=h[j,np.arange(len(b))]; rr=r[j]
    k=len(b)//5; g=lambda v:v[:k*5].reshape(k,5); m=g(top).argmax(1); I=np.arange(k); T=g(top)[I,m]; hh=g(hh)[I,m]; rr=g(rr)[I,m]; on=T>.0002; out=[]; i=0
    while i<k:
        if not on[i]: i+=1; continue
        j=i
        while j<k and on[j]: j+=1
        if j-i>2: out.append(dict(a=round(float(b0+i*.25+.1-S.brg),3),da=.25,h=[round(float(v)) for v in hh[i:j]],r=[round(float(v)/1e3,2) for v in rr[i:j]]))
        i=j
    return out
def surface(key): # shaped land on two grids: sea below zero, a clean waterline
    H=Height(key); out={}
    for w,R,cell in(('near',6000,10.),('far',{'mavericks':50e3}.get(key,44e3),40.)):
        ax=np.arange(-R,R+1,cell); X,Z=np.meshgrid(ax,ax); h=H.src(X,Z,w=='near')+TIDE.get(key,0); c=np.load(w_(f'wc_{key}_{w}.npy')); T=TIDE.get(key,0)
        wet=((c==80)|(c==0))&(h<T+(4 if key!='teahupoo' else 2)); n=len(ax); edge=np.arange(n)*n if key!='mavericks' else np.concatenate([np.arange(n)*n,np.arange(n),(n-1)*n+np.arange(n)]); sea=flood(wet,edge)
        land=~sea; big=flood(land,np.concatenate([np.arange(n)*n+n-1,np.arange(n)[n//2:]]) if key!='jaws' else [n*(n//2)+n//2+int(700/cell)]); small=land&~big
        if small.any(): land=big
        q=blur(land.astype('f4'),1.3 if w=='near' else .9); h=np.maximum(h,T+.9); s=(q-.5)*2; f=np.where(s>0,T+(h-T)*s,T+6*s); out[w]=(f.astype('f4'),R,cell); print(key,w,'land share',round(float(land.mean()),3),'islets dropped',int(small.sum()))
    H.out=out; return H
def heights(H,X,Z,r): # map-frame metres
    (n,Rn,cn),(f,Rf,cf)=H.out['near'],H.out['far']; m=np.maximum(np.abs(X),np.abs(Z)); k=np.clip((m-4800)/900,0,1); a=bil(n,X,Z,Rn,cn); b=bil(f,X,Z,Rf,cf); b=np.where(m>Rf-60,-6,b); h=a*(1-k)+b*k; fl,d=H.floor(X,Z); w=np.clip(d/160,0,1); w=w*w*(3-2*w); return fl*(1-w)+h*w

def polar(key):
    H=surface(key); [np.save(w_(f'surfh_{key}_{v}.npy'),H.out[v][0]) for v in('near','far')]; C=CENTRE[key]; T=TIDE.get(key,0); d0,k=7.,.007; R=RMAX[key]; S=np.log(1+k*R/d0)/k; r0={'pipeline':90.,'steamer':90.}.get(key,300.); s0=np.log(1+k*r0/d0)/k
    # rows: r = d0/k (e^(k s) - 1), s evenly from s0 to S
    s=np.linspace(s0,S,NR); r=d0/k*(np.exp(k*s)-1);
    A=np.radians(np.linspace(-135,135,1081)); a,rr=np.meshgrid(A,r,indexing='ij'); h=heights(H,C[0]+rr*np.cos(a),C[1]+rr*np.sin(a),rr); e=((h-T-1.5)-rr*rr/2/REFF-2)/rr; on=(e>.0004).any(1); lo,hi=np.degrees(A[on][0]),np.degrees(A[on][-1]); print(key,'land azimuths',lo,hi,'top',np.degrees(np.arctan(e.max())))
    a0,a1=np.radians(max(-135,lo-1)),np.radians(min(135,hi+1)); A=np.linspace(a0,a1,NA); da=A[1]-A[0]; h=np.zeros((NR,NA)); top=np.full((NR,NA),-99.); dr=np.gradient(r)
    for i in(-1,0,1):
        for j in(-1,0,1): aa,rr=np.meshgrid(A+i*da/3,r+j*dr/3); q=heights(H,C[0]+rr*np.cos(aa),C[1]+rr*np.sin(aa),rr); h+=q/9; top=np.maximum(top,q)
    aa,rr=np.meshgrid(A,r); h0=heights(H,C[0]+rr*np.cos(aa),C[1]+rr*np.sin(aa),rr); near=np.clip((rr-1500)/2500,0,1); h=h0*(1-near)+h*near; h=h+(top-h)*.35*np.clip((rr-3000)/7000,0,1)*(h>T+2)
    np.savez(w_(f'polar_{key}.npz'),h=h,A=A,r=r,C=C,T=T); print(' az step',np.degrees(da),'r step',dr[0],dr[NR//2],dr[-1],'max',h.max())

# ---- packing ----
def visible(q,tol=.0012): # which cells can be seen from somewhere near the break, up to 400 m up
    h,A,r,T=q['h'],q['A'],q['r'],float(q['T']); y=np.maximum(h-T,0)-r[:,None]**2/2/REFF; NR,NA=h.shape; st=4
    J,I=np.meshgrid(np.arange(0,NR,st),np.arange(0,NA,st),indexing='ij'); px=r[J]*np.cos(A[I]); pz=r[J]*np.sin(A[I]); py=np.maximum.reduce([y[np.clip(J+b,0,NR-1),np.clip(I+a,0,NA-1)] for a in(-2,0,2) for b in(-2,0,2)]); vis=np.zeros(J.shape,bool); lr=r
    def look(x,z):
        rr=np.hypot(x,z); a=(np.arctan2(z,x)-A[0])/(A[1]-A[0]); j=np.interp(rr,r,np.arange(NR)); out=(rr<r[0])|(a<0)|(a>NA-1); a=np.clip(a,0,NA-1.001); j=np.clip(j,0,NR-1.001); i=a.astype(int); k=j.astype(int); f=a-i; g=j-k
        v=(y[k,i]*(1-f)+y[k,i+1]*f)*(1-g)+(y[k+1,i]*(1-f)+y[k+1,i+1]*f)*g; return np.where(out,-1e3,v)
    for vx,vz in((0,0),(-350,0),(250,-500),(250,500),(700,0),(0,1000),(0,-1000)):
        for vy in(6,60,180,400):
            d=np.hypot(px-vx,pz-vz); e=(py-vy)/d; m=np.full(J.shape,-9.); t=np.minimum(150/d,.5)
            for n in range(1,90):
                f=t*(.985/t)**(n/90); X=vx+(px-vx)*f; Z=vz+(pz-vz)*f; m=np.maximum(m,(look(X,Z)-vy)/(d*f))
            vis|=e>m-tol
    v=np.zeros((NR+3,NA+3),bool)
    for a in(-1,0,1):
        for b in(-1,0,1):
            u=np.roll(np.roll(vis,a,0),b,1); v[:u.shape[0]*st,:u.shape[1]*st]|=np.repeat(np.repeat(u,st,0),st,1)[:v.shape[0],:v.shape[1]]
    return v[:NR,:NA]
def pushpull(a,m): # fill where m is false, smoothly
    a=np.where(m,a,0).astype('f8'); w=m.astype('f8'); st=[(a,w)]
    while min(a.shape)>2:
        H,W=(a.shape[0]+1)//2,(a.shape[1]+1)//2; pa=np.zeros((H*2,W*2)); pw=pa.copy(); pa[:a.shape[0],:a.shape[1]]=a*w; pw[:a.shape[0],:a.shape[1]]=w; sa=pa.reshape(H,2,W,2).sum((1,3)); sw=pw.reshape(H,2,W,2).sum((1,3)); a=np.where(sw>0,sa/np.maximum(sw,1e-9),0); w=np.minimum(sw,1); st.append((a,w))
    f=st[-1][0]
    for a,w in reversed(st[:-1]):
        H,W=a.shape; u=np.clip((np.arange(W)-.5)/2,0,f.shape[1]-1); v=np.clip((np.arange(H)-.5)/2,0,f.shape[0]-1); i=np.minimum(u.astype(int),max(0,f.shape[1]-2)); j=np.minimum(v.astype(int),max(0,f.shape[0]-2)); fu=u-i; fv=(v-j)[:,None]; b=(f[j][:,i]*(1-fu)+f[j][:,np.minimum(i+1,f.shape[1]-1)]*fu)*(1-fv)+(f[np.minimum(j+1,f.shape[0]-1)][:,i]*(1-fu)+f[np.minimum(j+1,f.shape[0]-1)][:,np.minimum(i+1,f.shape[1]-1)]*fu)*fv; f=np.where(w>=1,a,b*(1-w)+a*w)
    return f

# 9/7 lifting on each axis; lengths arbitrary, edges mirrored
def lift(x,inv=False): # along axis 0
    n=x.shape[0]; e=x[0::2].copy(); o=x[1::2].copy(); ne,no=len(e),len(o)
    def nb_o(e): return e[:no]+e[np.minimum(np.arange(no)+1,ne-1)]
    def nb_e(o): i=np.arange(ne); return o[np.maximum(i-1,0)]+o[np.minimum(i,no-1)]
    a,b,g,d,K=-1.586134342,-.05298011854,.8829110762,.4435068522,1.149604398
    if not inv: o+=a*nb_o(e); e+=b*nb_e(o); o+=g*nb_o(e); e+=d*nb_e(o); return np.concatenate([e*K,o/K])
def fwd(a,L):
    a=a.astype('f8').copy(); H,W=a.shape
    for _ in range(L): b=a[:H,:W]; b=lift(b); b=lift(b.T).T; a[:H,:W]=b; H,W=(H+1)//2,(W+1)//2
    return a
def unlift(x):
    n=x.shape[0]; ne=(n+1)//2; no=n//2; a,b,g,d,K=-1.586134342,-.05298011854,.8829110762,.4435068522,1.149604398; e=x[:ne]/K; o=x[ne:]*K; I=np.arange(no); J=np.arange(ne)
    ne_=lambda o:o[np.maximum(J-1,0)]+o[np.minimum(J,no-1)]; no_=lambda e:e[:no]+e[np.minimum(I+1,ne-1)]
    e=e-d*ne_(o); o=o-g*no_(e); e=e-b*ne_(o); o=o-a*no_(e); r=np.empty_like(x); r[0::2]=e; r[1::2]=o; return r
def inv(a,L):
    a=a.copy(); S=[a.shape]
    for _ in range(L-1): S.append(((S[-1][0]+1)//2,(S[-1][1]+1)//2))
    for H,W in reversed(S): b=a[:H,:W]; b=unlift(b.T).T; a[:H,:W]=unlift(b)
    return a
def quant(c,q,dz=.6): s=np.sign(c); return (s*np.floor(np.abs(c)/q+1-dz)).astype('i4') # dead zone: |c|<dz q becomes 0
def bands(shape,L): # coarse to fine
    S=[shape]
    for _ in range(L): S.append(((S[-1][0]+1)//2,(S[-1][1]+1)//2))
    o=[(0,S[L][0],0,S[L][1])]
    for l in range(L-1,-1,-1): H,W=S[l]; h,w=S[l+1]; o+=[(0,h,w,W),(h,H,0,w),(h,H,w,W)]
    return o

def clean(a,h,T,cell=0): # surface reflectance, with the scenes' own light and shade taken down where plants grow
    a=np.nan_to_num(a.astype('f4')); rgb=np.maximum(a[...,:3],.004); nir=a[...,3]; Y=rgb@np.array([.3,.6,.1],'f4'); nd=(nir-a[...,0])/np.maximum(nir+a[...,0],.02); land=h>T+.5
    veg=np.clip((nd-.45)/.25,0,1); good=land&(nir>.12)&(Y>.022)&(Y<.13)&(nd>.5); med=np.median(rgb[good],0); mY=med@np.array([.3,.6,.1]); gain=max(1,.043/mY)
    dark=np.clip((.034-Y)/.016,0,1)*land; veg=np.maximum(veg,dark*(nir<.2)) # deep shade tells us nothing
    if cell: gz,gx=np.gradient(h,cell); steep=blur((np.clip((np.hypot(gx,gz)-.35)/.35,0,1)*land).astype('f4'),1.); steep=np.clip(1.6*steep,0,1); Y=np.where(land,np.maximum(Y,steep*.9*mY),Y); dark=np.maximum(dark,steep*np.clip((.05-rgb.max(-1))/.02,0,1)) # a cliff that faces north lies in shade whenever the satellite passes: it gets the light of the plants around it
    ch=rgb/Y[...,None]; mc=med/mY; k=np.maximum(dark,.25*veg)[...,None]; ch=ch*(1-k)+mc*k; p=1-.62*veg; Y2=np.where(land,mY**(1-p)*Y**p,Y); Y2=np.where(veg>0,np.clip(Y2,.02,None),Y2); return ch*(Y2*(1+(gain-1)*veg))[...,None]
def albedo(key):
    q=np.load(w_(f'polar_{key}.npz')); A,r,C,T=q['A'],q['r'],q['C'],float(q['T']); s={}
    for w,R,cell in(('near',6000,10.),('far',{'mavericks':50e3}.get(key,44e3),40.)):
        ax=np.arange(-R,R+1,cell); X,Z=np.meshgrid(ax,ax); a=np.load(w_(f's2_{key}_{w}.npy')); h=np.load(w_(f'surfh_{key}_{w}.npy')); s[w]=(clean(a,h,T,cell if key=='jaws' else 0),R,cell)
    aa,rr=np.meshgrid(A,r); o=0; da=A[1]-A[0]; dr=np.gradient(r)[:,None]
    for i in(-.25,.25):
        for j in(-.25,.25): a=aa+i*da; R=rr+j*dr; X=C[0]+R*np.cos(a); Z=C[1]+R*np.sin(a); m=np.maximum(abs(X),abs(Z)); k=np.clip((m-4800)/900,0,1)[...,None]; o=o+(bil(s['near'][0],X,Z,*s['near'][1:])*(1-k)+bil(s['far'][0],X,Z,*s['far'][1:])*k)/4
    return o,q

L=5; U0,U1=.1,.00025; QH,QY,QC=2.,.03,.066; AMAX=.7
def stream(n,parts):
    for a,b,c,d in bands(n.shape,L): z=n[a:b,c:d].ravel(); z=np.where(z<0,-2*z-1,2*z).astype('u4'); assert z.max()<65536; parts[0].append((z>>8).astype('u1')); parts[1].append((z&255).astype('u1'))
def cover(key,C,h0): # 10 m squares near the break: 1 trees, 2 buildings
    n=np.load(w_(f'wc_{key}_near.npy')); R,cell=6000,10; w=COVER; i0=int(round((C[0]+R)/cell)); j0=int(round((C[1]+R)/cell)); c=n[j0-w:j0+w,i0:i0+w]; o=np.zeros(c.shape,'u1'); o[c==10]=1; o[c==50]=2; return o # x from 0 to w cells shoreward
COVER=240
def pack(keys):
    p=os.path.join(REPO,'data/coast.json'); J=json.load(open(p)) if os.path.exists(p) else {}
    J.update(version=1,levels=L,max=AMAX,warning='Not for navigation.'); J.setdefault('breaks',{})
    for key in keys:
        QH,QY,QC={'nazare':(2.,.04,.088),'steamer':(2.9,.056,.125),'jaws':(2.4,.044,.1),'waimea':(2.4,.044,.1),'wedge':(3.,.072,.17)}.get(key,(2.,.03,.066)) # towns and fields take more bytes than forest
        o,q=albedo(key); h,A,r,C,T=q['h'],q['A'],q['r'],q['C'],float(q['T']);
        v=visible(q); np.save(w_(f'vis_{key}.npy'),v); keep=v&(h>T-4); u=(U0+U1*r)[:,None]; f=pushpull(h,keep|((h<=T-4)&v)); hi,lo=[],[]; parts=(hi,lo); n=quant(fwd((f-T)/u,L),QH); stream(n,parts); dec=inv(n*QH,L)*u+T
        g=np.clip(o/AMAX,0,1)**(1/2.2); k2=v&(h>T-.5)&~((h<T+9)&(o[...,2]>o[...,0]*.93));  # wash and shallows in the satellite's pixels are not sand
        f=np.stack([pushpull(g[...,c],k2) for c in range(3)],-1); Y=f@np.array([.25,.5,.25]); Cg=f[...,1]-(f[...,0]+f[...,2])/2; Co=f[...,0]-f[...,2]; half=lambda x:np.pad(blur(x,.7),((0,1),(0,1)),'edge')[0:-1:2,0:-1:2]; means=[round(float(x.mean()),4) for x in(Y,Co,Cg)]
        for x,t,m in((Y,QY,means[0]),(half(Co),QC,means[1]),(half(Cg),QC,means[2])): stream(quant(fwd(x-m,L),t),parts)
        cv=cover(key,C,h); hb=np.concatenate(hi).tobytes(); lb=np.concatenate(lo).tobytes(); z=gzip.compress(hb+lb+cv.tobytes(),9,mtime=0); open(os.path.join(REPO,f'data/coast-{key}.bin.gz'),'wb').write(z)
        J['breaks'][key]=dict(at=[float(c) for c in C],tide=T,w=len(A),h=len(r),a0=round(float(A[0]),8),da=float(A[1]-A[0]),d0=7,k=.007,s0=float(np.log(1+.007*r[0]/7)/.007),s1=float(np.log(1+.007*r[-1]/7)/.007),unit=[U0,U1],step=[QH,QY,QC],mean=means,cover=[COVER,10],bearing=round(Site(key).brg,3),bytes=len(z),**({'isles':isles(key)} if key in ISLES else {})); e=(dec-h)[keep&(r[:,None]<8000)]; print(key,len(z),'colour from',len(gzip.compress(lb[1025*513:],9)),'cover',len(gzip.compress(cv.tobytes(),9)),'rms m within 8 km',round(float(np.sqrt((e**2).mean())),2))
    json.dump(J,open(p,'w'),indent=1)

# ---- raw source heights for the test: 60 random places that can be seen, and named tops ----
PK={'teahupoo':[("Mont Orohena",-149.4833,-17.6217,1500),("Mont Ronui",-149.2000,-17.8300,2500)],'pipeline':[("Mount Ka'ala",-158.1430,21.5070,1500),("Konahuanui",-157.7870,21.3490,1500)],'mavericks':[("Montara Mountain",-122.4670,37.5630,1500),("Scarper Peak",-122.4250,37.5290,1500),("Pillar Point",-122.4990,37.4985,400)],'steamer':[("Loma Prieta",-121.8440,37.1110,1500),("Ben Lomond Mountain",-122.1500,37.1000,2500)],'jaws':[("Haleakalā",-156.2533,20.7097,1500),("Puʻu Kukui",-156.5861,20.8900,1500)],'wedge':[("Santiago Peak",-117.5340,33.7105,1500)],'waimea':[("Mount Ka'ala",-158.1430,21.5070,1500)],'nazare':[("Sitio cliff top",-9.0750,39.6050,400)]}
PK={'rincon':[],'sunset':[("Mount Ka'ala",-158.1430,21.5070,1500)],'teahupoo':[("Mont Orohena",-149.4833,-17.6217,1500),("Mont Ronui",-149.2000,-17.8300,2500)],'pipeline':[("Mount Ka'ala",-158.1430,21.5070,1500),("Konahuanui",-157.7870,21.3490,1500)],'mavericks':[("Montara Mountain",-122.4670,37.5630,1500),("Scarper Peak",-122.4250,37.5290,1500),("Pillar Point",-122.4990,37.4985,400)],'nazare':[("Sitio cliff top",-9.0750,39.6050,400)]}
def samples():
    p=os.path.join(REPO,'tests/coast-samples.json'); out=json.load(open(p)) if os.path.exists(p) else {}; rng=np.random.default_rng(4)
    for k in keys:
        H=Height(k); C=CENTRE[k]; T=TIDE.get(k,0); pts=[]; q=np.load(w_(f'polar_{k}.npz')); A=q['A']; R1=q['r'][-1]
        a=rng.uniform(A[0]+.03,A[-1]-.03,6000); r=np.exp(rng.uniform(np.log(600),np.log(26e3),6000)); X=C[0]+r*np.cos(a); Z=C[1]+r*np.sin(a); h=np.where(np.maximum(abs(X),abs(Z))<5000,H.src(X,Z,True),H.src(X,Z,False))+T; f,d=H.floor(X,Z); V=np.load(w_(f'vis_{k}.npy')); ia=np.clip(((a-A[0])/(A[1]-A[0])).round().astype(int),0,1024); sr=np.log(1+.001*r)/.007; s0=np.log(1+.001*q['r'][0])/.007; s1=np.log(1+.001*R1)/.007; ir=np.clip(((sr-s0)/(s1-s0)*512).round().astype(int),0,512); ok=(d>200)&(h>T+6)&V[ir,ia]; i=np.where(ok)[0][:60]; pts=[[round(float(X[j]),1),round(float(Z[j]),1),round(float(h[j]),1)] for j in i]
        pk=[]
        for n,lo,la,rad in PK[k]:
            x,z=H.site.xz(lo,la); g=np.arange(-rad,rad+1,10. if rad<900 else 20.); XX,ZZ=np.meshgrid(x+g,z+g); m=np.hypot(XX-x,ZZ-z)<=rad; hh=H.src(XX,ZZ,rad<900 or np.hypot(x,z)<5000)*m; j=hh.argmax(); x,z,h=float(XX.flat[j]),float(ZZ.flat[j]),float(hh.flat[j]); L=H.site.lonlat(np.array([x]),np.array([z])); dx,dz=x-C[0],z-C[1]; r=np.hypot(dx,dz); pk.append(dict(name=n,at=[round(x),round(z)],lonlat=[round(float(L[0][0]),4),round(float(L[1][0]),4)],height=round(h+T,1),bearing=round(float((H.site.brg+np.degrees(np.arctan2(dz,dx)))%360),2),range=round(float(r)))); print(k,pk[-1])
        out[k]=dict(points=pts,peaks=pk); print(k,len(pts))
    s='{\n'+',\n'.join(f'"{k}": {{"peaks": {json.dumps(v["peaks"],ensure_ascii=False)},\n  "points": {json.dumps(v["points"],separators=(",",":"))}}}' for k,v in out.items())+'\n}\n'
    open(os.path.join(REPO,'tests/coast-samples.json'),'w').write(s)

if __name__=='__main__':
    need=lambda f,go:None if os.path.exists(w_(f)) else go()
    need('stac.json',scenes)
    for k in keys:
        need(f'wc_{k}_far.npy',lambda:landcover(k)); need(f'polar_{k}.npz',lambda:polar(k))
        for v in('near','far'): need(f's2_{k}_{v}.npy',lambda:picture(k,v))
    pack(keys)
    if all(os.path.exists(w_(f'vis_{k}.npy')) for k in keys): samples()
