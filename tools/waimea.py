#!/usr/bin/env python3
# Builds the seafloor and the shore of Waimea Bay: data/floor-waimea.json and data/floor-waimea.bin.gz. See docs/WAIMEA.md.
#   python3 tools/waimea.py WORK
# WORK is a folder outside the repo; about 35 MB of map tiles are kept in it. Needs numpy and Pillow. The map: +x bears 125 on the UTM grid, 125.34 from true north, which is also the way the wave runs; zero is mean sea level.
import numpy as np
from coast import w_, blur, pushpull
from reef import Grid, smooth, write, SAND, ROCK, ALGAE, SURVEYED, INTERPOLATED
TILE='https://noaa-nos-coastal-lidar-pds.s3.amazonaws.com/dem/USACE_Oahu_HI_LMSL_DEM_2013_9365/2013_NCMP_HI_Oahu_4QEJ%s_BareEarth_1mGrid.tif'
G=Grid(596510,2393727,4,125,-620,-600,1300,1380)
def build():
    raw=G.read([TILE%t for t in('9693','9694','9593','9594','9592','9692','9793','9794')]); gap=np.isnan(raw)
    # Holes: the river behind the beach, whose water the lidar did not see through; and spots in the shore break, where the sea bed around each is carried across.
    river=gap&(G.X>555)&(G.Z>-140)&(G.Z<160); hole=gap&~river; sea=~gap&(raw<1); e=np.where(hole,np.minimum(pushpull(np.nan_to_num(raw),sea),-.4),raw); m=np.where(river,.3,e).astype('f4'); origin=np.where(gap,INTERPOLATED,SURVEYED)
    d=G.distance(~river); m=np.where(river&(d<6),np.minimum(m+np.maximum(0,.4-.07*d),.6),m).astype('f4')
    print('not surveyed:',int((hole&(m<0)).sum()),'m2 of the sea,',round((hole&(m<0)).sum()/(m<0).sum()*100,3),'%; river',int(river.sum()),'m2; elsewhere',int((hole&(m>=0)).sum())); assert not np.isnan(m).any()
    rough=np.sqrt(np.maximum(blur((m-blur(m,4.))**2,7.),0)); steep=np.hypot(*np.gradient(blur(m,3.)))
    beach=(G.X>470)&(G.X<645)&(G.Z>-135)&(G.Z<450)&(m<np.where(G.Z>340,6,7.5))&(steep<.35); smooth_=(rough<.10)&(steep<.15)&(m<-1.5)
    kind=np.where(smooth_|beach|river,SAND,np.where((m<.3)&(m>-22),ALGAE,ROCK)); return m,gap,kind,origin,rough
if __name__=='__main__':
    m,gap,kind,origin,rough=build(); np.savez(w_('waimea.npz'),m=m,gap=gap,kind=kind,rough=rough)
    write('waimea',dict(usace=dict(credit='US Army Corps of Engineers (USACE), JALBTCX: 2013 NCMP topobathy lidar, Oahu, 1 m, local mean sea level (NOAA Digital Coast 9365)',licence='US Government data',url='https://noaa-nos-coastal-lidar-pds.s3.amazonaws.com/dem/USACE_Oahu_HI_LMSL_DEM_2013_9365/')),
      dict(place='Waimea Bay, Oahu',zero='mean sea level',cell='1 m lidar',x=125.34,growth='algae',tile=dict(style='pits',grain=0,seed=33),source='usace'),
      [G.layer('reef',m,kind,origin,rough,-600,-560,4,312,320,.1,.4),G.layer('point',m,kind,origin,rough,180,-170,2,190,105,.05,.25,blend=10)])
