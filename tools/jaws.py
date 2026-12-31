#!/usr/bin/env python3
# Builds the seafloor and the cliffs of Jaws: data/floor-jaws.json and data/floor-jaws.bin.gz. See docs/FLOOR.md.
#   python3 tools/jaws.py WORK
# WORK is a folder outside the repo; about 30 MB of map tiles are kept in it. Needs numpy and Pillow. The map: +x bears 139 on the UTM grid, 140 from true north; the wave runs ten degrees to the right of that, see FLOORS in src/floor.js; zero is mean sea level.
import numpy as np
from coast import w_, blur, pushpull
from reef import Grid, smooth, write, SAND, ROCK, ALGAE, SURVEYED, INTERPOLATED
TILE='https://noaa-nos-coastal-lidar-pds.s3.amazonaws.com/dem/USACE_Maui_HI_LMSL_DEM_2013_9337/2013_NCMP_HI_Maui_4QGJ%s_BareEarth_1mGrid.tif'
DEEP='https://noaa-nos-coastal-lidar-pds.s3.amazonaws.com/dem/NCEI_ninth_Topobathy_Hawaii_9428/tiles/ncei19_n21x00_w156x50_2021v1.tif' # NOAA's own map, 3.4 m, for the deep water that the lidar did not reach
G=Grid(780945,2318374,4,139,-820,-760,1560,1520)
def build():
    raw=G.read([TILE%t for t in('8018','8118','7918','8017','8117','7917','8019','8119','7919','8219','8218','8119')]); gap=np.isnan(raw); deep=G.read([DEEP]); far=gap&(deep<-25)
    off=np.where(gap,0,np.clip(raw-np.nan_to_num(deep),-3,3)); on=(~gap).astype('f4'); off=blur(off.astype('f4'),25.)/np.maximum(blur(on,25.),1e-3)*smooth(0,.3,blur(on,25.)); print('deep water from the coarser map:',round((far&~np.isnan(deep)).sum()/1e4,1),'ha; step at its edge taken up:',round(float(abs(off[far]).max()),2),'m'); raw=np.where(far,deep+off,raw).astype('f4'); gap&=~far
    # A few holes, together about a hectare: in the white water at the foot of the cliff, where the light did not get through. The sea bed around each is carried across, never the cliff, with relief copied from the reef further out.
    sea=~gap&(raw<1); far0=far; e=np.where(gap,np.minimum(pushpull(np.nan_to_num(raw),sea),-.4),raw).astype('f4'); far=G.distance(~gap)
    relief=np.where(gap,0,e-blur(e,12.)); ok=blur((~gap&(e<-2)).astype('f4'),4.); left=np.ones(e.shape,'f4'); r=np.zeros(e.shape,'f4')
    for n in range(1,7): q=smooth(.9,1,G.shift(ok,-60*n,-9*n))*left; r+=q*G.shift(relief,-60*n,-9*n); left-=q
    m=np.where(gap,np.minimum(e+r*smooth(0,5,far),-.3),raw).astype('f4'); origin=np.where(gap|far0,INTERPOLATED,SURVEYED)
    print('not surveyed:',round(gap[m<0].mean()*100,2),'% of the water,',int(gap.sum()),'m2'); assert not np.isnan(m).any()
    rough=np.sqrt(np.maximum(blur((m-blur(m,4.))**2,7.),0)); inland=smooth(5,20,G.distance(m<5))*(m>5); fields=smooth(1.2,.5,rough)*inland; m=m+(blur(m,7.)-m)*fields # the fields on top without their furrows
    kind=np.where((m<-6)&(rough<.05)&~gap,SAND,np.where((m<.3)&(m>-30),ALGAE,ROCK)); return m,gap,kind,origin,rough
if __name__=='__main__':
    m,gap,kind,origin,rough=build(); np.savez(w_('jaws.npz'),m=m,gap=gap,kind=kind,rough=rough)
    write('jaws',dict(usace=dict(credit='US Army Corps of Engineers (USACE), JALBTCX: 2013 NCMP topobathy lidar, Maui, 1 m, local mean sea level (NOAA Digital Coast 9337)',licence='US Government data',url='https://www.fisheries.noaa.gov/inport/item/64845'),cudem=dict(credit='NOAA NCEI: CUDEM 1/9 arc-second, Hawaii, 2021 (NOAA Digital Coast 9428), beyond the lidar, deeper than 25 m',licence='US Government data',url='https://coast.noaa.gov/htdata/raster2/elevation/NCEI_ninth_Topobathy_Hawaii_9428/')),
      dict(place='Pe\u02bbahi (Jaws), Maui',zero='mean sea level',cell='1 m lidar',x=139.97,growth='algae',tile=dict(style='pits',grain=0,seed=21),source='usace'),
      [G.layer('reef',m,kind,origin,rough,-700,-640,4,336,306,.1,.4),G.layer('cliff',m,kind,origin,rough,156,-140,2,126,271,.05,.25,blend=10)])
