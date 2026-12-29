"""Road-facing evidence, not a survey. Use the pre-existing licensed city ZIP.
  PYTHONPATH=... python tools/mb_roadside.py /path/to/KOLAR_DIGITAL_TWIN.zip
"""
import json, math, sys, zipfile, io
from pathlib import Path
from shapely.geometry import Polygon, LineString, Point, box
from shapely.ops import unary_union, triangulate
from PIL import Image
def read(p): return json.loads(Path('public/'+p).read_text())
def rounded(p): return [round(x,3) for x in p]
f=read('mission1/street-detail-fronts.json')
route=LineString(f['route']); scope=route.buffer(26,cap_style=2)
roads,_,_,outer=read('kolar.json')
roofs=read('pilot/buildings.json')+read('mission1/street.json')['buildings']+read('mission1/street-detail-roofs.json')['buildings']
allroof={id:Polygon(ring) for id,h,[ring,*_] in roofs if h and len(ring)>2 and Polygon(ring).is_valid and Polygon(ring).intersects(scope.buffer(15))}
roofunion=unary_union(list(allroof.values())+[Polygon(r) for r,h in outer if len(r)>2 and Polygon(r).is_valid and Polygon(r).intersects(scope.buffer(15))])
roadclear=unary_union([LineString(pts).buffer(w/2+1.05) for _,pts,w,*_ in roads if len(pts)>1 and LineString(pts).intersects(scope.buffer(18))])
station=Polygon(read('landmarks/ksrtc-layout.json')['boundary'])
# Keep the already bespoke clock circle, worship grounds, tank yard, bank and station unmodified.
special=unary_union([Point(0,0).buffer(48),box(142,-263,174,-223),box(191,-251,223,-235),box(203,-379,235,-345),station.buffer(5)])
available=scope.difference(unary_union([roadclear,roofunion.buffer(.28),special]))
# The 10m land-cover categories are 2021 model labels, not exact field boundaries.
z=zipfile.ZipFile(sys.argv[1]); im=Image.open(io.BytesIO(z.read('KOLAR_DIGITAL_TWIN/terrain/landcover_wgs84.tif')))
dx=108300/12000; dz=111200/12000; ox=(78.08-78.12648)*108300; oz=(13.1322-13.175)*111200
xmin,zmin,xmax,zmax=scope.bounds
patches=[]; pocket=[]
def savepatch(poly,kind,source):
 for g in getattr(poly,'geoms',[poly]):
  if g.geom_type!='Polygon' or g.area<1.7:continue
  # Constrained by intersection, not convex hull; use only interior triangles.
  tris=[t for t in triangulate(g) if g.covers(t) and t.area>.03]
  if tris:patches.append({'kind':kind,'source':source,'triangles':[[rounded(p) for p in list(t.exterior.coords)[:3]] for t in tris]})
for i in range(max(0,int((xmin-ox)/dx)),min(im.width,int((xmax-ox)/dx)+2)):
 for j in range(max(0,int((zmin-oz)/dz)),min(im.height,int((zmax-oz)/dz)+2)):
  cls=im.getpixel((i,j))
  if cls not in (10,20,30,40,60): continue
  plain=box(ox+i*dx,oz+j*dz,ox+(i+1)*dx,oz+(j+1)*dz)
  g=plain.intersection(available)
  if g.is_empty:continue
  savepatch(g,{10:'tree_ground',20:'scrub',30:'grass',40:'crop_ground',60:'bare'}[cls],f'ESA WorldCover 2021 pixel {i},{j} class {cls}')
# Surface-only frontages on actual selected roof edges. Cut to road, neighboring
# buildings, source corridor. Do not infer property boundaries or construct lots.
for i,b in enumerate(f['fronts']):
 if b['mode']=='house' or not b.get('projection_clear') or not b['building'] in allroof or b['offset']>29:continue
 x,z=b['p']; yaw=b['yaw']; c,s=math.cos(yaw),math.sin(yaw); w=b['width']*.45
 at=lambda u,v:(x+c*u+s*v,z-s*u+c*v)
 g=Polygon([at(-w,.1),at(w,.1),at(w,4.4),at(-w,4.4)]).intersection(available)
 if g.area<2:continue
 savepatch(g,'paving' if i%4!=0 else 'concrete',b['building'])
 for q in getattr(g,'geoms',[g]):
  if q.geom_type!='Polygon' or q.area<4:continue
  p=q.buffer(-.55).representative_point()
  if p.is_empty:continue
  pocket.append({'p':rounded(p.coords[0]),'yaw':round(yaw,4),'building':b['building'],'facade':i,'category':b['label'],'type':'litter' if i%9==0 else 'display' if i%3==0 else 'threshold'})
# Roadside evidence table, first visible doors only, with left/right relative
# to the directed source route. Distinct from current business verification.
inventory=[]
for i,b in enumerate(f['fronts']):
 p=Point(*b['p']); m=route.project(p)
 if p.distance(route)>30:continue
 a=route.interpolate(max(0,m-1)); c=route.interpolate(min(route.length,m+1))
 side='left' if (c.x-a.x)*(p.y-a.y)-(c.y-a.y)*(p.x-a.x)<0 else 'right'
 inventory.append({'metres':round(m,1),'side':side,'building':b['building'],'category':b['label'],'basis':b['evidence'],'p':b['p'],'ref':b['ref']})
# Commercial listing references establish scale/locality only, not roof IDs.
# The 60x20 ft listing is near the station; host is an illustrative mapped roof.
board_id='overture:7b386a0d-60c5-4cf8-9264-b832457edc9c'
g=allroof[board_id]; r=list(g.minimum_rotated_rectangle.exterior.coords)
a,b=max(zip(r,r[1:]),key=lambda e:math.dist(*e)); yaw=math.atan2(a[1]-b[1],b[0]-a[0])
h=next(h for id,h,_ in roofs if id==board_id)
board={'building':board_id,'p':rounded(g.centroid.coords[0]),'yaw':round(yaw,5),'height':h,'width':18.288,'boardHeight':6.096,'lift':.9,'ref':'10xmt inventory 1710','status':'illustrative roof association; dimensions and locality from advertiser only'}
# Second independent portrait listing near the bus stand. Placement is a
# scenic estimate on a separate source roof, not an advertised exact pin.
board2id='overture:61681883-25b6-4aea-b80f-588e5d494d95'
g2=allroof[board2id]; r2=list(g2.minimum_rotated_rectangle.exterior.coords); a2,b2=max(zip(r2,r2[1:]),key=lambda e:math.dist(*e))
board2={'building':board2id,'p':rounded(g2.centroid.coords[0]),'yaw':round(math.atan2(a2[1]-b2[1],b2[0]-a2[0]),5),'height':next(h for id,h,_ in roofs if id==board2id),'width':4.572,'boardHeight':6.096,'lift':.6,'ref':'10xmt inventory 2212','status':'illustrative roof association; dimensions and locality from advertiser only'}
out={'patches':patches,'pockets':pocket,'inventory':inventory,'board':board,'boards':[board,board2],'scopeM':26,'source':'ESA WorldCover 2021 v200 (CC BY 4.0), ODbL roof and roads, previous mission references'}
Path('public/mission1/mb-roadside.json').write_text(json.dumps(out,separators=(',',':'))+'\n')
print('patches',len(patches),'triangles',sum(len(p['triangles']) for p in patches),'pockets',len(pocket),'inventory',len(inventory),'types',sorted({p['kind'] for p in patches}))
