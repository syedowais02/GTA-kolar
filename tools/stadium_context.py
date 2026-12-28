"""Extract the bounded stadium/rail surroundings from the existing licensed Kolar corpus.

Usage: python tools/stadium_context.py KOLAR_DIGITAL_TWIN.zip cropped-canopy.tif
Requires numpy, shapely 2, Pillow, scipy. The game keeps source geometries and
height estimates distinct from local display exclusions and procedural scenery.
"""
import json, math, sys, zipfile
from collections import Counter
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import label
from shapely import contains_xy, intersects_xy, union_all
from shapely.geometry import Polygon, LineString, box, shape
from shapely.ops import transform

root=Path(__file__).resolve().parent.parent
def read(path):return json.loads((root/'public'/path).read_text())
def save(path,value): (root/'public'/path).write_text(json.dumps(value,ensure_ascii=False,separators=(',',':'))+'\n')
def local(x,y):return (np.asarray(x)-78.12648)*108300,(13.1322-np.asarray(y))*111200
bounds=[-680,-710,-235,-300]
area=box(*bounds)
stad=Polygon(read('landmarks/stadium-layout.json')['boundary'])
rail=LineString(read('places.json')['1296006604'][1])
roads=read('kolar.json')[0]
# Only use road widths already in the game (source-reported or estimated).
carriageways=union_all([LineString(pts).buffer(w/2-.15,cap_style=2) for _,pts,w,*_ in roads if len(pts)>1 and LineString(pts).intersects(area.buffer(30))])
pilot=read('pilot/buildings.json')+read('mission1/street.json')['buildings']
already={b[0] for b in pilot}|{b['id'] for b in read('landmarks/stadium-layout.json')['buildings']}
existing=union_all([Polygon(rings[0]).buffer(.2) for _,_,rings in pilot if len(rings[0])>=3 and Polygon(rings[0]).intersects(area)])
# Historical canopy inside the mapped stadium has its own extraction.
# A modest no-procedural-building review zone lies immediately outside the
# southern side of the north road and rail. This is the user's correction,
# not a claim of surveyed land ownership or exact vacant-parcel boundaries.
north_edges=LineString([[-543.5,-611.2],[-526.6,-607.7],[-390.4,-579.8],[-382.2,-577.9],[-376.4,-570.5],[-369.8,-568.5],[-320,-559.7]])
frontage=north_edges.buffer(16,single_sided=True) # south in game x/z coordinates
rail_clear=rail.buffer(12)
archive=zipfile.ZipFile(sys.argv[1])
features=json.load(archive.open('KOLAR_DIGITAL_TWIN/geography/buildings.geojson'))['features']
accepted=[];review=[];stats=Counter();canopy_conflicts=[]
for f in features:
 g=transform(local,shape(f['geometry']))
 if not g.intersects(area):continue
 p=g.centroid
 if not area.covers(p):continue
 props=f['properties'];id=props['id']
 if id in already or g.intersection(stad).area>g.area*.5 or g.intersection(existing).area>g.area*.5:
  stats['handled_by_existing_layer']+=1;continue
 status='render' if props.get('height_m') else 'height_unknown'
 if g.intersection(rail_clear).area>0: status='rail_clearance_review'
 elif g.intersection(carriageways).area>max(1,g.area*.025):status='road_overlap_review'
 elif g.intersection(frontage).area>g.area*.5:status='frontage_review_user_report'
 if g.geom_type=='MultiPolygon':
  polys=list(g.geoms)
 elif g.geom_type=='Polygon':polys=[g]
 else:continue
 for i,poly in enumerate(polys):
  if not poly.is_valid or poly.is_empty:continue
  # Keep the original closed rings and source ids. The game uses the outer
  # ring for its building meshes, and never fills reviewed footprints.
  rings=[[[round(x,2),round(y,2)] for x,y in ring.coords] for ring in [poly.exterior,*poly.interiors]]
  pid=id if len(polys)==1 else id+':part'+str(i)
  feature={'id':pid,'height_m':props.get('height_m'),'height_status':props.get('height_status'),'ring':rings,'source':props.get('source'),'source_id':props.get('source_id'),'source_timestamp':props.get('source_timestamp'),'sources':props.get('sources',[]),'license':props.get('license','ODbL-1.0'),'detection_confidence':props.get('detection_confidence'),'height_source':props.get('height_source'),'display_status':status}
  stats[status]+=1
  if status=='render':accepted.append(feature)
  else:review.append(feature)
  # Canopy conflicts use roofs even when height is unknown, but not source
  # detections excluded due to road/rail conflicts or the user correction.
  if status in ('render','height_unknown'):canopy_conflicts.append(poly)
# Distinct selected source geometry and review geometry in a separate file.
accepted.sort(key=lambda f:f['id']);review.sort(key=lambda f:f['id'])
data={'bounds':bounds,'origin':[78.12648,13.1322],'source_release':'Overture 2026-12-16.0 / OpenStreetMap, KOLAR_DIGITAL_TWIN licensed extract','stats':dict(stats),'buildings':accepted,'review':review}
save('landmarks/stadium-context.json',data)
# Read geographic raster using GeoTIFF tie point and pixel scale.
im=Image.open(sys.argv[2]);h=np.asarray(im)
sx,sy,*_=im.tag_v2[33550];_,_,_,lon,lat,_=im.tag_v2[33922]
yy,xx=np.indices(h.shape)
x,z=local(lon+(xx+.5)*sx,lat-(yy+.5)*sy)
roof=union_all([*canopy_conflicts,existing]).buffer(1.15)
valid=(h>=3)&(h<255)&contains_xy(area,x,z)&~intersects_xy(stad,x,z)&~intersects_xy(roof,x,z)&~intersects_xy(carriageways,x,z)&~intersects_xy(rail.buffer(2.3),x,z)&(x*x+z*z>506**2)
labels,_=label(valid,np.ones((3,3)));counts=np.bincount(labels.ravel())
valid &= np.isin(labels,np.flatnonzero(counts>=4)[1:])
samples=[]
ix=np.floor(x/5).astype(int);iz=np.floor(z/5).astype(int)
for u,v in sorted(set(zip(ix[valid],iz[valid]))):
 m=valid&(ix==u)&(iz==v)
 n=m.sum()
 if n<3:continue
 samples.append([round(float(x[m].mean()),1),round(float(z[m].mean()),1),int(h[m].max()),round(math.sqrt(n*sx*108300*sy*111200/math.pi),2)])
save('landmarks/stadium-context-canopy.json',samples)
print('Roof statistics',dict(stats),'retained historical model canopy samples',len(samples),'pixels',int(valid.sum()))
