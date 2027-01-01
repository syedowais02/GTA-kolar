"""Rebuild the indicative cemetery open-ground envelope from mapped road
control points, archived licensed roofs, and a small Meta/WRI CHMv2 crop.
No cadastral map, proprietary map pixel or measured wall is copied.
Run from repository root with city archive and bounded 2019 canopy GeoTIFF.
"""
import json, math, random, sys, zipfile
from collections import defaultdict
from pathlib import Path
import numpy as np
import rasterio
from shapely.geometry import Polygon, Point, LineString, shape, box
from shapely.ops import transform, nearest_points
from shapely import union_all
def load(p): return json.loads(Path('public',p).read_text())
def local(x,y): return (x-78.12648)*108300,(13.1322-y)*111200
def xy(p): return [round(float(p[0]),2),round(float(p[1]),2)]
def road(id):return next(r for r in roads if r[4]==id)
def exterior(g):return [xy(p) for p in g.exterior.coords[:-1]]
roads,_,_,outer=load('kolar.json');d=load('landmarks/market-corridor.json');pin=Point(*d['burialGround']['center'])
west=road('792185986');east=road('792127904');north=road('792127905');service=road('792961353')
# Road-bounded open scene. North closure joins existing way vertices; the
# vacant gap between the northern spur and east road is NOT a new address
# or inferred legal boundary. Public imagery supports an elongated wooded
# cemetery next to the tertiary road, but does not measure the limits.
raw=Polygon(west[1][3:9]+north[1][-1:-3:-1]+east[1][8:4:-1]+[service[1][-2]])
assert raw.is_valid
scope=raw.buffer(25)
roads_near=[(LineString(r[1]),r[2],r[4]) for r in roads if LineString(r[1]).intersects(scope)]
roadclip=union_all([g.buffer(w/2+1.6) for g,w,ident in roads_near])
z=zipfile.ZipFile(sys.argv[1]);roof=[];review=[]
for f in ('geography/buildings.geojson','validation/uncertain_buildings.geojson'):
 for p in json.load(z.open('KOLAR_DIGITAL_TWIN/'+f))['features']:
  g=transform(local,shape(p['geometry']))
  if g.geom_type!='Polygon' or not g.is_valid or not g.intersects(scope):continue
  if f.startswith('validation'):review.append((p['id'],g))
  else:roof.append((p['id'],g))
# Also check the actual game roofs and not just source archive. No mapped
# building removed by cemetery creation. Review-only roofs do not become
# invented buildings; their ambiguous space is excluded from grave rows.
game_roof=[]
for fn in ('pilot/buildings.json','mission1/street.json','mission1/street-detail-roofs.json','landmarks/antaragange-context.json','landmarks/amarapete-context.json','landmarks/gangamma-temple.json','landmarks/market-corridor.json'):
 a=load(fn);bs=a if isinstance(a,list) else a.get('buildings',a.get('context',[]))
 for ident,h,rs in bs:
  if len(rs[0])<3:continue
  g=Polygon(rs[0])
  if g.is_valid and g.intersects(scope):game_roof.append((ident,g))
for i,(r,h) in enumerate(outer):
 if len(r)<3:continue
 g=Polygon(r)
 if g.is_valid and g.intersects(scope):game_roof.append((str(i),g))
roofclip=union_all([g.buffer(.8) for _,g in roof+game_roof])
cut=raw.difference(roadclip.union(roofclip));patches=[cut] if cut.geom_type=='Polygon' else list(cut.geoms)
g=max((p for p in patches if p.geom_type=='Polygon'),key=lambda p:p.area)
assert g.covers(pin) and g.area>4500
g=g.simplify(.07,preserve_topology=True)
assert g.is_valid
near_roofs=[(ident,p) for ident,p in roof+game_roof if p.distance(g)<12]
for ident,p in near_roofs:assert g.intersection(p).area<.01,ident
holes=[[xy(p) for p in r.coords[:-1]] for r in g.interiors]
# 7m sampling cells from licensed historical model (not measured trees).
# Keep canopy outside asphalt and game/real roof footprints.
samples=defaultdict(list);src_cells=0
with rasterio.open(sys.argv[2]) as ds:
 a=ds.read(1);rows,cols=np.where((a>=3)&(a<255))
 xs,zs=ds.xy(rows,cols)
 for lon,lat,r,c in zip(xs,zs,rows,cols):
  x,y=local(lon,lat)
  if not g.covers(Point(x,y)):continue
  samples[(math.floor(x/7),math.floor(y/7))].append((x,y,int(a[r,c])))
  src_cells+=1
trees=[]
for p in samples.values():
 if len(p)<9:continue
 x,y=np.mean([(v[0],v[1]) for v in p],axis=0);height=float(np.percentile([v[2] for v in p],80))
 r=min(4.4,max(1.7,math.sqrt(len(p)*.97/math.pi)))
 if height<4 or not g.buffer(-.3).covers(Point(x,y)):continue
 if any(l.distance(Point(x,y))<w/2+r*.74 for l,w,_ in roads_near):continue
 trees.append([*xy((x,y)),round(height,1),round(r,2)])
assert trees
reviewClip=union_all([p.buffer(1.0) for _,p in review])
rng=random.Random(4417);graveCandidates=[]
# Anonymous visual rows; cardinal orientation and individual counts not
# verified. Vary density and keep lanes around trees and the border.
for i,x in enumerate(np.arange(math.floor(g.bounds[0])+2,g.bounds[2],3.7)):
 for j,y in enumerate(np.arange(math.floor(g.bounds[1])+2,g.bounds[3],3.65)):
  p=Point(x+rng.uniform(-.5,.5),y+rng.uniform(-.37,.37))
  if not g.buffer(-1.6).covers(p) or reviewClip.covers(p):continue
  if any(math.dist((p.x,p.y),t[:2])<1.35 for t in trees):continue
  if i%7==3 or j%11==7 or rng.random()<.25:continue
  graveCandidates.append(xy((p.x,p.y)))
# Browser-friendly representative distribution, not inventory.
rng.shuffle(graveCandidates);graves=sorted(graveCandidates[:265])
# Road-aligned approximate landscape edge (not a claim of barrier/gate).
# Use the source roadway offsets, then sample only those actually on the
# envelope boundary. Leave gaps close to junctions, lanes and roof edges.
edgeSegments=[]
road_ids={'792185986','792127904'}
for i,a in enumerate(list(g.exterior.coords[:-1])):
 b=list(g.exterior.coords[:-1])[(i+1)%(len(g.exterior.coords)-1)]
 length=math.dist(a,b)
 if length<.4:continue
 for j in range(max(1,math.ceil(length/3.1))):
  count=max(1,math.ceil(length/3.1));v=(j+.5)/count;mid=Point(a[0]+(b[0]-a[0])*v,a[1]+(b[1]-a[1])*v)
  nearest=min(roads_near,key=lambda item:item[0].distance(mid)-item[1]*.5)
  l,w,ident=nearest
  if ident not in road_ids or not 1.45<l.distance(mid)-w/2<1.75:continue
  if any(other.distance(mid)<ow/2+3.1 for other,ow,oid in roads_near if oid!=ident):continue
  if any(p.distance(mid)<1.5 for _,p in near_roofs):continue
  # Make edge segments clear the road and situated just inside the patch.
  # Slightly intermittent dry stone/earth edging, no enclosed wall.
  if (i+j)%11==6:continue
  a1=(j+.03)/count;b1=(j+.97)/count
  edgeSegments.append([xy((a[0]+(b[0]-a[0])*a1,a[1]+(b[1]-a[1])*a1)),xy((a[0]+(b[0]-a[0])*b1,a[1]+(b[1]-a[1])*b1))])
d['burialGround']={'center':xy((pin.x,pin.y)),'ring':exterior(g),'holes':holes,'graves':graves,'canopy':trees,'edgeSegments':edgeSegments,'status':'Indicative road-and-roof-clipped wooded burial ground scene, not a verified parcel boundary. Roadside stone edging is approximate; no confirmed wall, gate, or grave identities.',
 'source':{'roadIds':['792185986','792127904','792127905','792961353'],'area_m2':round(g.area,1),'canopyModel':'Meta/WRI CHMv2, historical 2019-04-25, CC BY 4.0','canopyValidPixels':src_cells,'edgeStatus':'Indicative landscape shoulder only; surveyed wall/entrance unknown','sourceRoofClearances':len(near_roofs),'graveCountStatus':'Illustrative low anonymous surrounds only'}}
out=Path('public/landmarks/market-corridor.json')
latest=json.loads(out.read_text());latest['burialGround']=d['burialGround']
out.write_text(json.dumps(latest,separators=(',',':'),ensure_ascii=False)+'\n')
print('envelope area',g.area,'ring',len(g.exterior.coords)-1,'holes',len(holes),'canopy',len(trees),'graves',len(graves),'edge segments',len(edgeSegments),'bounds',g.bounds,'roof clearances',len(near_roofs))
