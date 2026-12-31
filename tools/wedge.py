#!/usr/bin/env python3
# Builds the seafloor, the jetties and the shore of the Wedge: data/floor-wedge.json and data/floor-wedge.bin.gz. See docs/WEDGE.md.
#   python3 tools/wedge.py WORK
# WORK is a folder outside the repo; about 40 MB of map tiles are kept in it. Needs numpy and Pillow. The map: +x bears 10 on the UTM grid, 9.51 from true north, square to the beach beside the jetty; zero is mean sea level, 0.79 m above NAVD88 at the harbour entrance (NOAA 9410580).
import numpy as np
import os
from coast import w_, blur, pushpull, landcover
from reef import Grid, smooth, write, SAND, ROCK, ALGAE, SURVEYED, INTERPOLATED
TILE='https://noaa-nos-coastal-lidar-pds.s3.us-east-1.amazonaws.com/dem/California_Topobathy_DEM_2011_2616/ca_topo_bathy/block_1a/SMOOTHED_VOIDS/11SMT%s.tif'
G=Grid(418191,3717463,11,10,-900,-800,1700,1500); MSL=.79
def line(G,a,b): # metres from the straight line between two places of the UTM grid
    ax,ay=a; dx,dy=b[0]-ax,b[1]-ay; f=np.clip(((G.E-ax)*dx+(G.N-ay)*dy)/(dx*dx+dy*dy),0,1); return np.hypot(G.E-ax-f*dx,G.N-ay-f*dy)
def build():
    raw=G.read([TILE%t for t in('170170','170155','185170','185155','155170','155155')])-MSL; gap=np.isnan(raw); m=pushpull(np.nan_to_num(raw),~gap).astype('f4'); m=np.where(gap,np.minimum(m,-.5),m); m=np.maximum(m,-45); origin=np.where(gap,INTERPOLATED,SURVEYED)
    rough=np.sqrt(np.maximum(blur((m-blur(m,4.))**2,7.),0)); steep=np.hypot(*np.gradient(blur(m,3.)))
    print('not surveyed:',round(gap.mean()*100,2),'% of the map, in the harbour mostly'); return m,gap,origin,rough,steep
def kinds(m,rough,steep): # sand, but for the two jetties of dumped stone the rocky shore on the far side of the harbour mouth, and the town
    west=line(G,(418388.6,3716838.5),(418176,3717654)); east=line(G,(418571,3717293),(418581,3716987)); far=(G.E>418340)&(rough>.12)&(m<12)&(m>-8)&(east>14)&(west>40); stone=((west<15)|(east<13))&(m>-9)
    if not os.path.exists(w_('wc_wedge_near.npy')): landcover('wedge')
    c=np.load(w_('wc_wedge_near.npy')); c=c[np.round((G.Z+6000)/10).astype(int),np.round((G.X+6000)/10).astype(int)]; town=(blur(np.isin(c,(10,20,30,40,50)).astype('f4'),6.)>.5)&(m>2.2)&(stone==0) # streets, houses and gardens by the land cover map, its 10 m squares rounded off: not sand
    return np.where(stone|far|town,ROCK,SAND)
if __name__=='__main__':
    m,gap,origin,rough,steep=build(); kind=kinds(m,rough,steep); np.savez(w_('wedge.npz'),m=m,gap=gap,origin=origin,rough=rough,steep=steep,kind=kind)
    write('wedge',dict(ccc=dict(credit='California Coastal Conservancy, USACE JALBTCX and NOAA: 2009-2011 coastal topobathy, merged, 1 m (NOAA Digital Coast 2616)',licence='US Government data',url='https://www.fisheries.noaa.gov/inport/item/49417')),
      dict(place='The Wedge, Newport Beach, California',zero='mean sea level',cell='1 m lidar and sonar, merged',x=9.51,growth='algae',tile=dict(style='pits',grain=0,seed=35),source='ccc'),
      [G.layer('coast',m,kind,origin,rough,-760,-720,4,290,340,.1,.4),G.layer('beach',m,kind,origin,rough,-230,-380,2,186,256,.05,.25,blend=10)])
