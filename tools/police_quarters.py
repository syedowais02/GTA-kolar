"""Build exterior scene records from archived Overture footprint candidates.
Usage: python tools/police_quarters.py /path/KOLAR_DIGITAL_TWIN.zip
No map imagery or private interior information is shipped. Roof records
have been visually corroborated as a repeated housing row / event-hall
site, not individually surveyed. Heights and front details are modeled.
"""
import json, sys, zipfile
from pathlib import Path
from shapely.geometry import Polygon, LineString, shape
from shapely.ops import transform, unary_union

D=Path('public'); archive=zipfile.ZipFile(sys.argv[1])
def local(x,y):return ((x-78.12648)*108300,(13.1322-y)*111200)
def load(p):return json.loads((D/p).read_text())
def poly(g):
 clean=g.simplify(.025,preserve_topology=True)
 return [[round(x,2),round(z,2)] for x,z in clean.exterior.coords[:-1]]
sources={}
for key,kind in [('geography/buildings.geojson','accepted'),('validation/uncertain_buildings.geojson','review')]:
 for f in json.load(archive.open('KOLAR_DIGITAL_TWIN/'+key))['features']:
  p=f['properties']; id=f['id'];prefix=id.split(':')[-1][:4]
  if prefix not in set('b307 bf6f 8c63 1cb1 6546 7dfb c164 d4be b4f2 2f54 57e9 9d11 c803 3804 cc85 d8e2 77ba 29d4 2b28 b85e 910b 4df1 f47b 7810 13d9 5306'.split()):continue
  g=transform(local,shape(f['geometry']))
  if not 795<g.centroid.x<1010 or not -930<g.centroid.y<-820:continue
  if prefix in sources:raise ValueError('ambiguous source prefix '+prefix)
  sources[prefix]=(id,g,p,kind)

groups=[
 ('west-front-01',2,['b307','bf6f']),
 ('west-front-02',3,['8c63','1cb1']),
 ('west-front-03',3,['6546','7dfb','c164']),
 ('west-front-04',3,['d4be','b4f2','2f54']),
 ('west-front-05',3,['57e9','9d11','c803']),
 ('west-rear-01',3,['3804','cc85','d8e2']),
 ('west-rear-02',3,['77ba','29d4']),
 ('east-front-01',3,['2b28']),
 ('east-front-02',3,['b85e']),
 ('east-front-03',3,['910b']),
 ('east-rear-01',3,['4df1']),
 ('east-rear-02',3,['f47b','7810','13d9']),
 ('bhavana',0,['5306'])
]
# Direct road clearances are based on existing licensed road widths,
# not modifying topology/access in the base game.
roads,_,_,outer=load('kolar.json')
road_geom=[LineString(r[1]).buffer(r[2]*.5+.45) for r in roads if len(r[1])>1]
clip=unary_union([g for g in road_geom if g.bounds[0]<1030 and g.bounds[2]>790 and g.bounds[1]<-810 and g.bounds[3]>-940])
all_sources={}; blocks=[]
for name,n,ids in groups:
 parts=[sources[k] for k in ids]
 ring_union=unary_union([g.buffer(.012) for _,g,_,_ in parts]).buffer(-.012)
 # No fabricated road footprint. If clipping is needed, document it.
 orig=ring_union
 ring_union=ring_union.difference(clip)
 if ring_union.area<orig.area*.95:raise ValueError('unexpected road width conflict '+name)
 # Aerial and street photographs show discrete apartment blocks, whereas
 # several detections abut or merge nearby roofs. Use only inward
 # separations, never increase mapped area or create new speculative roofs.
 if n:
  # Long merged detections are visibly repetitive; split their mass only
  # where large width supports a conservative additional architectural
  # break. The original roof rings remain untouched in provenance.
  import math
  t=[.982,-.189]; nrm=[.189,.982]
  def at(u,v):return [u*t[0]+v*nrm[0],u*t[1]+v*nrm[1]]
  out=[]
  subpolys=list(ring_union.geoms) if ring_union.geom_type=='MultiPolygon' else [ring_union]
  for g in subpolys:
   uv=[(p[0]*t[0]+p[1]*t[1],p[0]*nrm[0]+p[1]*nrm[1]) for p in g.exterior.coords]
   a,c=min(u for u,v in uv),max(u for u,v in uv);b,d=min(v for u,v in uv),max(v for u,v in uv)
   chunks=max(1,round((c-a)/17)) if c-a>26 else 1
   for j in range(chunks):
    u=a+(c-a)*j/chunks;v=a+(c-a)*(j+1)/chunks
    segment=g.intersection(Polygon([at(u-.002,b-1),at(v+.002,b-1),at(v+.002,d+1),at(u-.002,d+1)]))
    if segment.area<1: continue
    w=segment.buffer(-.55,join_style=2)
    if w.area<segment.area*.70:w=segment.buffer(-.30,join_style=2)
    if w.area<segment.area*.70:w=segment
    out.extend(list(w.geoms) if w.geom_type=='MultiPolygon' else [w])
  polys=out
 else:
  polys=list(ring_union.geoms) if ring_union.geom_type=='MultiPolygon' else [ring_union]
 rings=[poly(g) for g in polys if g.geom_type=='Polygon' and g.area>1]
 h=8.55 if name=='bhavana' else 6.35 if n==2 else 9.25
 record={'id':'barline-exterior:'+name,'kind':'hall' if not n else 'housing','floors':n,'height':h,'rings':rings,'sourceIds':[id for id,_,_,_ in parts],'geometryStatus':'source-envelope inward setbacks; visible row divisions interpreted' if n else 'source envelope with interpreted public porch'}
 if name=='bhavana':
  # The archive's irregular front may include the entrance/porch.
  # Keep the full source ring above and use its broad rectangular core
  # for the opaque hall mass so the modeled staircase has visible depth.
  r=rings[0]; import math
  a,b=max(zip(r,r[1:]+r[:1]),key=lambda e:math.dist(*e))
  n=[(b[0]-a[0])/math.dist(a,b),(b[1]-a[1])/math.dist(a,b)]
  if n[1]>0:n=[-v for v in n]
  t=[-n[1],n[0]]
  uv=[(p[0]*t[0]+p[1]*t[1],p[0]*n[0]+p[1]*n[1]) for p in r]
  u0,u1=min(u for u,v in uv),max(u for u,v in uv)
  v0,v1=min(v for u,v in uv),max(v for u,v in uv)
  def at(u,v):return [u*t[0]+v*n[0],u*t[1]+v*n[1]]
  front=v0+(v1-v0)*.69
  core=Polygon([at(u0-1,v0-1),at(u1+1,v0-1),at(u1+1,front),at(u0-1,front)])
  sub=ring_union.intersection(core)
  record['bodyRings']=[poly(sub)] if sub.geom_type=='Polygon' else [poly(q) for q in sub.geoms if q.geom_type=='Polygon']
 blocks.append(record)
 for id,g,p,kind in parts:
  all_sources[id]={'status':kind+' source polygon; public aerial/street front context corroborated, exact individual division and height provisional','originalRing':poly(g),'heightEstimateM':p.get('height_m'),'detectionConfidence':p.get('detection_confidence'),'source':p.get('source'),'license':p.get('license')}
# Remove *only* matching coarse outer mass or exact selected source roof.
selected=unary_union([g for _,g,_,_ in sources.values()])
replaced=[]
for i,(r,h) in enumerate(outer):
 g=Polygon(r)
 if g.is_valid and g.area>0 and selected.intersection(g).area/g.area>.85:
  replaced.append(i)
data={'status':'Exterior-only artistic reconstruction. Public photo evidence and source roofs, not site survey or access map. Roof division/height, walls, trees and cars illustrative.',
      'housing':'Resident confirms housing name. Public map listing District Arm Reserve Police Quarters, immediately east of Jamia Barline Masjid.',
      'hall':'Shathashrunga Police Bhavana, public wedding venue, 44RP+674, Gulpet, Gowripete.',
      'hallPin':[998.86,-924.35],
      'sourceIds':list(all_sources),
      'sources':all_sources,'blocks':blocks,'replaceOuter':replaced,
      'streetEvidence':[
        'https://www.google.com/maps/@?api=1&map_action=pano&pano=qgt-uI1_QccBhMP_4fIHZQ&heading=148&pitch=0',
        'https://www.google.com/maps/place/Shathashrunga+police+bhavana/@13.1405125,78.1357031,19z/data=!4m6!3m5!1s0x3badf1f70bc64b93:0xcb0dec6f3a2e1d26!8m2!3d13.1405125!4d78.1357031',
        'https://bookmyvenue.co.in/venues/kolar'
      ]}
(D/'landmarks/police-quarters.json').write_text(json.dumps(data,separators=(',',':'))+'\n')
print(len(blocks), 'blocks',len(all_sources),'roof source records',len(replaced),'outer duplicates',replaced)
