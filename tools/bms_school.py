"""BMS exterior and immediate surrounding source-roof restoration.
Run from repository root with original KOLAR_DIGITAL_TWIN.zip argument.
No proprietary map pixels or private internal layouts are shipped.
"""
import json,sys,zipfile,math
from pathlib import Path
from shapely.geometry import Polygon,LineString,Point,shape
from shapely.ops import transform
from shapely import union_all
D=Path('public');load=lambda p:json.loads((D/p).read_text())
def local(x,y):return ((x-78.12648)*108300,(13.1322-y)*111200)
def ring(g):return [[round(x,3),round(z,3)] for x,z in g.exterior.coords[:-1]]
pin=Point(local(78.1339498,13.1394549));scope=pin.buffer(76)
roads,_,_,outer=load('kolar.json')
lanes=[(r,LineString(r[1])) for r in roads if len(r[1])>1]
clip=union_all([g.buffer(r[2]*.5+.72) for r,g in lanes if g.intersects(scope.buffer(16))])
existing=[]
for p in ['pilot/buildings.json','mission1/street.json','mission1/street-detail-roofs.json','landmarks/antaragange-context.json','landmarks/amarapete-context.json','landmarks/gangamma-temple.json','landmarks/market-corridor.json','landmarks/bilal-layout.json']:
 x=load(p);items=x if isinstance(x,list) else x.get('buildings',x.get('context',[]))
 for id,h,rs in items:
  if len(rs[0])<3:continue
  g=Polygon(rs[0])
  if g.is_valid and g.intersects(scope):existing.append((id,g))
q=load('landmarks/police-quarters.json')
for block in q['blocks']:
 for r in block.get('bodyRings',block['rings']):
  g=Polygon(r)
  if g.is_valid and g.intersects(scope):existing.append((block['id'],g))
for i,(r,h) in enumerate(outer):
 if len(r)<3:continue
 g=Polygon(r)
 if g.is_valid and g.intersects(scope):existing.append(('outer:'+str(i),g))
already=union_all([g for _,g in existing]);known={id for id,_ in existing}|set(q['sourceIds'])
arc=zipfile.ZipFile(sys.argv[1]);records=[]
for f in json.load(arc.open('KOLAR_DIGITAL_TWIN/geography/buildings.geojson'))['features']:
 if f['geometry']['type']!='Polygon':continue
 x,z=local(*f['geometry']['coordinates'][0][0][:2])
 if not 715<x<930 or not -900<z<-700:continue
 g=transform(local,shape(f['geometry']))
 if g.is_valid and g.area>=12 and g.intersects(scope):records.append((f,g))
schoolIds=['overture:9da6b363-761f-4743-a27e-5b132c4ebcd2','overture:08d464dd-be42-4208-9944-02e56a7674cf']
blocks=[];sources={};context=[];replace=[]
def trimmed(g,occupied,ratio=.80):
 c=g.difference(clip).difference(occupied.buffer(.10))
 if c.geom_type=='MultiPolygon':c=max(c.geoms,key=lambda q:q.area)
 if c.geom_type!='Polygon' or c.interiors or not c.is_valid or c.area<max(12,g.area*ratio):return None
 return c
def save_source(f,g,r,role):
 p=f['properties'];return {'source':p.get('source'),'license':p.get('license'),'heightStatus':p.get('height_status'),'heightM':p.get('height_m'),'detectionConfidence':p.get('detection_confidence'),'sourceClass':'accepted','originalRing':ring(g),'retainedFraction':round(r.area/g.area,4),'role':role}
occupied=already
for n,id in enumerate(schoolIds):
 f,g=next((f,g) for f,g in records if f['id']==id)
 # The old and new roof polygons are independently accepted archival
 # detections. Source height is an estimate. User reports old block and
 # newer 3–4 storeys; current aerial shows blue older roof + pale long roof.
 r=trimmed(g,occupied,.78)
 if r is None:raise RuntimeError('school footprint has unexpected clearance conflict')
 h=round(f['properties']['height_m'],2)
 blocks.append({'id':id,'kind':'old' if n==0 else 'new','floors':2 if n==0 else 4,'height':h,'ring':ring(r)})
 sources[id]=save_source(f,g,r,'school exterior; association inferred from map and resident')
 occupied=occupied.union(r)
# Keep a small, representative open exterior schoolyard near the older
# blue roof. No assertion of a surveyed property or individual access.
groundEnvelope=Polygon([(810.2,-815.8),(820.0,-816.4),(821.3,-793.4),(811.6,-792.9)])
ground=groundEnvelope.difference(clip).difference(occupied.buffer(.30))
if ground.geom_type=='MultiPolygon':ground=max(ground.geoms,key=lambda q:q.area)
if ground.geom_type!='Polygon' or ground.area<100:raise RuntimeError('ground conflict')
occupied=occupied.union(ground)
for f,g in sorted(records,key=lambda fg:fg[1].distance(pin)):
 id=f['id'];p=f['properties'];h=p.get('height_m')
 if id in known or id in schoolIds or not h or h<2.5 or h>15 or g.distance(pin)>69 or not scope.covers(g.centroid):continue
 r=trimmed(g,occupied,.82)
 if r is None:continue
 # surrounding source-supported anonymous shop/house footprints, never
 # promote uncertain candidates or guess a particular current occupant.
 context.append([id,round(h,2),[ring(r)]])
 sources[id]=save_source(f,g,r,'anonymous surrounding building')
 occupied=occupied.union(r)
# Add weathered off-road verge strips along existing local lanes near BMS.
# Subdivide then intersect off-road space, retaining short valid polygons.
strips=[]
paved=union_all([g.buffer(r[2]*.5+.15) for r,g in lanes if g.intersects(scope.buffer(16))])
for r,g in lanes:
 if r[4] not in ['133639505','133639506','133639507','792127908','133639509']:continue
 for a,b in zip(r[1],r[1][1:]):
  if math.dist(a,b)<.1:continue
  L=math.dist(a,b);n=math.ceil(L/4);tx,tz=(b[0]-a[0])/L,(b[1]-a[1])/L
  for j in range(n):
   A=(a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n);B=(a[0]+(b[0]-a[0])*(j+1)/n,a[1]+(b[1]-a[1])*(j+1)/n)
   if Point((A[0]+B[0])/2,(A[1]+B[1])/2).distance(pin)>65:continue
   for side in [-1,1]:
    nx,nz=-tz*side,tx*side;off=r[2]/2+.30
    poly=Polygon([(A[0]+nx*off,A[1]+nz*off),(B[0]+nx*off,B[1]+nz*off),(B[0]+nx*(off+.75),B[1]+nz*(off+.75)),(A[0]+nx*(off+.75),A[1]+nz*(off+.75))])
    poly=poly.difference(occupied.buffer(.10)).difference(paved)
    if poly.geom_type=='Polygon' and not poly.interiors and poly.area>1 and poly.area<=4.1: strips.append(ring(poly))
out={'status':'Exterior-only interpretation of accepted roof geometry and the resident-provided old/new school distinction; not a cadastral survey. No school interiors, identifying pupils, access details, or invented roads.','pin':list(pin.coords[0]),'blocks':blocks,'context':context,'sources':sources,'ground':ring(ground),'groundStatus':'representative open schoolyard indicated by current aerial imagery and resident; not a surveyed playground boundary','verges':strips,'sourceIds':schoolIds,'replaceOuter':replace,'reference':'https://www.google.com/maps/place/44QM%2BQGX+Bangalore+Montessori+School,+Behind+DAR+Police+Quarters,+Kolar,+Karnataka+563101/','groundSource':'original approximation; current aerial reviewed qualitatively, no pixels traced or copied'}
(D/'landmarks/bms-school.json').write_text(json.dumps(out,separators=(',',':'))+'\n')
print('BMS',[(b['kind'],b['id'],sources[b['id']]['retainedFraction'],b['height']) for b in blocks],'context',len(context),'ground',round(ground.area),'verges',len(strips))
