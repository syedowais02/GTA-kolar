"""Build small CC BY 4.0 canopy sample layer for the post-bridge Eidgah scene.
Use the bounded GeoTIFF command in docs/landmarks.md, not a global download.
The output is canopy observations, not tree coordinates or a property survey.
"""
import json, math, sys
from collections import defaultdict
import numpy as np
from osgeo import gdal
from pyproj import Transformer

ds=gdal.Open(sys.argv[1]); a=ds.ReadAsArray();g=ds.GetGeoTransform()
row,col=np.indices(a.shape)
lon,lat=Transformer.from_crs(32644,4326,always_xy=True).transform(g[0]+(col+.5)*g[1],g[3]+(row+.5)*g[5])
x,z=(lon-78.12648)*108300,(13.1322-lat)*111200
groups=defaultdict(list)
for r,c in np.argwhere((a>=3)&(a<255)&(x>-520)&(x<-382)&(z>224)&(z<352)&(np.hypot(x,z)>506)):
    u,v=float(x[r,c]),float(z[r,c])
    groups[(math.floor(u/5),math.floor(v/5))].append((u,v,int(a[r,c])))
roads,_,_,buildings=json.load(open('public/kolar.json'))
lines=[(q,p,w) for _,pts,w,*_ in roads for q,p in zip(pts,pts[1:]) if any(-550<t[0]<-350 and 170<t[1]<385 for t in [q,p])]
def gap(u,v,a,b):
    dx,dz=b[0]-a[0],b[1]-a[1];d=dx*dx+dz*dz
    t=max(0,min(1,((u-a[0])*dx+(v-a[1])*dz)/d)) if d else 0
    return math.hypot(u-a[0]-t*dx,v-a[1]-t*dz)
def inside(u,v,ring):
    return sum((a[1]>v)!=(b[1]>v) and u<a[0]+(b[0]-a[0])*(v-a[1])/(b[1]-a[1]) for a,b in zip(ring,ring[1:]))%2
result=[]
for _,points in sorted(groups.items()):
    if len(points)<4:continue
    u,v=np.mean(np.array(points)[:,:2],axis=0)
    r=min(3.4,math.sqrt(len(points)/math.pi))
    if any(gap(u,v,p,q)<w/2+r for p,q,w in lines):continue
    if any(inside(u,v,ring) for ring,h in buildings):continue
    # Exclude the scenic wall itself to avoid foliage intersecting masonry.
    if gap(u,v,[-470.2,273],[-485.8,321])<r+1.5:continue
    result.append([round(float(u),2),round(float(v),2),max(p[2] for p in points),round(r,2)])
json.dump(result,open('public/landmarks/eidgah-canopy.json','w'),separators=(',',':'))
print(len(result),'5m canopy samples')
