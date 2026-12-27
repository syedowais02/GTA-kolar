"""Rebuild bounded stadium layer from 1m nominal canopy GeoTIFF and Kolar dataset ZIP. See docs/landmarks.md."""
from osgeo import gdal
from scipy.ndimage import label
from matplotlib.path import Path
import sys
import numpy as np, json, zipfile, math
D=gdal.Open(sys.argv[1]);a=D.ReadAsArray();y,x=np.mgrid[:a.shape[0],:a.shape[1]];lon,dx,_,lat,_,dy=D.GetGeoTransform();x=(lon+dx*(x+.5)-78.12648)*108300;z=(13.1322-lat-dy*(y+.5))*111200
boundary=[[-440.1,-338.7],[-531.8,-599.0],[-347.7,-560.1],[-294.8,-415.4],[-335.5,-333.5],[-440.1,-338.7]]
inside=Path(boundary).contains_points(np.stack([x,z],axis=-1).reshape(-1,2)).reshape(a.shape);c,s=np.cos(.3615971),np.sin(.3615971);u=(x+385.1028)*c-(z+454.7006)*s;v=(x+385.1028)*s+(z+454.7006)*c;distance=np.hypot(u,np.maximum(abs(v)-40.771,0));
polygon=zipfile.ZipFile(sys.argv[2]);f=json.loads(polygon.read('KOLAR_DIGITAL_TWIN/geography/buildings.geojson'))['features']; buildings=[]; excluded=np.zeros(a.shape,bool)
for ft in f:
 g=ft['geometry']; polys=g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']];
 for pp in polys:
  pts=[[(u-78.12648)*108300,(13.1322-v)*111200] for u,v in pp[0]];cx=sum(a[0]for a in pts[:-1])/max(len(pts)-1,1);cz=sum(a[1]for a in pts[:-1])/max(len(pts)-1,1)
  if Path(boundary).contains_point([cx,cz]):
   props=ft['properties'];id=props['id']; height={k:props[k] for k in props if ('height' in k or 'confidence' in k)};pass
   buildings.append({'id':id,'ring':[[round(u,1),round(v,1)]for u,v in pts],'height':height,'sources':props['sources']}); excluded|=Path(pts).contains_points(np.stack([x,z],axis=-1).reshape(-1,2),radius=3).reshape(a.shape)
valid=inside&(a>=3)&(a<255)&(distance>54)&~excluded
labels,n=label(valid,np.ones((3,3))); bins=np.bincount(labels.ravel());large=np.isin(labels,np.flatnonzero(bins>=4)[1:]);mask=valid&large
results=[]
for px in range(math.floor(x.min()/5),math.ceil(x.max()/5)):
 for pz in range(math.floor(z.min()/5),math.ceil(z.max()/5)):
  m=mask&(np.floor(x/5)==px)&(np.floor(z/5)==pz)
  if m.sum()<3:continue
  results.append([round(float(x[m].mean()),1),round(float(z[m].mean()),1),int(a[m].max()),round(math.sqrt(m.sum()*.976*1.0008/math.pi),2)])
print('pixels inside',inside.sum(),'canopy >=3m total preclear',np.sum(inside&(a>=3)&(a<255)),'filtered',mask.sum(),'samples',len(results),'range max',a[mask].max());

fit={'center':[-385.1028,-454.7006],'yaw':.3615971,'innerRadius':37.366,'halfStraight':40.771,'outerRadius':49.61,'source':'2026-11-23 Sentinel-2C 10m RGB robust fit (approximate)'}
json.dump({'buildings':buildings,'boundary':boundary,'trackFit':fit},open('public/landmarks/stadium-layout.json','w'),separators=(',',':'))
json.dump([r for r in results if math.hypot(*r[:2])>506],open('public/landmarks/stadium-canopy.json','w'),separators=(',',':'))
