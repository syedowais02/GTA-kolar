"""Restore only accepted, road-clear archive roofs along the public Mekke Circle frontage."""
import json,sys,zipfile
from pathlib import Path
from shapely.geometry import Polygon,LineString,Point,shape,box
from shapely.ops import transform
from shapely import union_all
D=Path('public');load=lambda p:json.loads((D/p).read_text())
def local(x,y):return ((x-78.12648)*108300,(13.1322-y)*111200)
def ring(g):return [[round(x,3),round(z,3)] for x,z in g.exterior.coords[:-1]]
# This pass deliberately excludes the bus stand/market and upcoming school
# campuses, and only restores the adjacent public frontage and local roofs.
scope=union_all([box(895,-1025,1082,-855),box(1082,-1025,1205,-900),box(1082,-900,1220,-815),box(960,-800,1100,-675)])
rset,_,_,outer=load('kolar.json')
roads=[(r,LineString(r[1])) for r in rset if len(r[1])>1 and LineString(r[1]).intersects(scope.buffer(20))]
clip=union_all([g.buffer(r[2]*.5+.70) for r,g in roads])
existing=[];known=set()
for p in ['pilot/buildings.json','mission1/street.json','mission1/street-detail-roofs.json','landmarks/antaragange-context.json','landmarks/amarapete-context.json','landmarks/gangamma-temple.json','landmarks/market-corridor.json','landmarks/bilal-layout.json','landmarks/bms-school.json']:
 x=load(p);items=x if isinstance(x,list) else x.get('buildings',x.get('context',[]))
 for id,h,rs in items:
  if len(rs[0])<3:continue
  g=Polygon(rs[0])
  if g.is_valid and g.intersects(scope):existing.append(g);known.add(id)
q=load('landmarks/police-quarters.json');known.update(q['sourceIds'])
for block in q['blocks']:
 for r in block.get('bodyRings',block['rings']):
  g=Polygon(r)
  if g.is_valid and g.intersects(scope):existing.append(g)
bms=load('landmarks/bms-school.json')
for b in bms['blocks']:existing.append(Polygon(b['ring']));known.add(b['id'])
church=load('landmarks/immaculate-church.json');known.update(church['sourceIds']);existing.append(Polygon(church['ring']).buffer(.25))
mini=load('landmarks/mini-vidhana.json');known.update(mini['sourceIds']);existing.append(Polygon(mini['visualReserve']))
baldwin=load('landmarks/baldwin-school.json');known.update(baldwin['sourceIds']);existing.extend(Polygon(b['ring']) for b in baldwin['blocks']);existing.append(Polygon(baldwin['dryGround']))
for id,h,rs in baldwin['context']:known.add(id);existing.append(Polygon(rs[0]))
ranga=load('landmarks/rangamandira.json');known.update(ranga['sourceIds']);existing.extend(Polygon(b['ring']) for b in ranga['records']);existing.append(box(1028,-740,1055,-705))
old=load('landmarks/old-bus-stand.json');known.add(old['shelter']['sourceId']);existing.append(Polygon(old['yard']))
# Exclude public church frontage landscaping and the immediate Bhavana court.
existing.extend([box(1028.5,-937.5,1054.5,-922.5),box(970,-932,1005,-920)])
replace=[]
for i,(r,h) in enumerate(outer):
 if len(r)<3:continue
 g=Polygon(r)
 if g.is_valid and g.intersects(scope):
  if i==133:replace.append(i) # replaced with accepted precise OSM ring, not duplicated
  else:existing.append(g)
occupied=union_all(existing)
archive=zipfile.ZipFile(sys.argv[1]);records=[]
for f in json.load(archive.open('KOLAR_DIGITAL_TWIN/geography/buildings.geojson'))['features']:
 if f['geometry']['type']!='Polygon' or f['id'] in known:continue
 x,z=local(*f['geometry']['coordinates'][0][0][:2])
 if not 860<x<1250 or not -1050<z<-650:continue
 g=transform(local,shape(f['geometry']))
 if g.is_valid and g.area>=12 and scope.covers(g.centroid):records.append((f,g))
land=[];provenance={}
for f,g in sorted(records,key=lambda fg:fg[1].distance(Point(1020,-930))):
 p=f['properties'];r=g.difference(clip).difference(occupied.buffer(.12))
 if r.geom_type=='MultiPolygon':r=max(r.geoms,key=lambda q:q.area)
 if r.geom_type!='Polygon' or not r.is_valid or r.interiors or r.area<max(12,g.area*.79):continue
 h=p.get('height_m') or 3.6
 if not 2<=h<=16:continue
 # Map-based roof location, anonymous frontage type inferred only as general
 # commercial context on major road/small lanes; named sign assignments not
 # asserted without exact facade evidence.
 road=min(roads,key=lambda it:g.distance(it[1]));commercial=road[0][4] in ['133159111','792443180','792455496','792455499','1049888182'] and g.distance(road[1])<15
 id=f['id'];land.append({'id':id,'height':round(h,2),'ring':ring(r),'commercial':commercial})
 provenance[id]={'source':p.get('source'),'license':p.get('license'),'originalRing':ring(g),'sourceHeight':p.get('height_m'),'heightStatus':p.get('height_status') if p.get('height_m') else 'illustrative 3.6m','retainedFraction':round(r.area/g.area,4)}
 occupied=occupied.union(r)
# Keep actual mapped carriageways. Create narrow verge edge segments through
# the commercial corridor only, omitting junction gaps and roof overlaps.
paved=union_all([g.buffer(r[2]/2+.13) for r,g in roads])
verges=[]
for r,g in roads:
 if r[4] not in ['133159111','792443180','792455496']:continue
 for a,b in zip(r[1],r[1][1:]):
  import math
  L=math.dist(a,b)
  if L<.1:continue
  n=math.ceil(L/4);t=((b[0]-a[0])/L,(b[1]-a[1])/L)
  for k in range(n):
   A=[a[j]+(b[j]-a[j])*k/n for j in (0,1)];B=[a[j]+(b[j]-a[j])*(k+1)/n for j in (0,1)]
   if not scope.covers(Point((A[0]+B[0])/2,(A[1]+B[1])/2)):continue
   for sign in [-1,1]:
    u=(-t[1]*sign,t[0]*sign);w=r[2]/2+.24
    P=Polygon([[P[j]+u[j]*off for j in (0,1)] for P,off in [(A,w),(B,w),(B,w+.9),(A,w+.9)]])
    P=P.difference(occupied.buffer(.1)).difference(paved)
    if P.geom_type=='Polygon' and P.is_valid and not P.interiors and P.area>.7:verges.append(ring(P))
island_raw=Polygon([(1070,-952.1),(1086.3,-958.2),(1085.9,-939.2),(1080,-913.8),(1080.3,-903.6),(1074,-926.3),(1072.5,-936.5)])
island=island_raw.difference(clip)
assert island.geom_type=='Polygon' and island.area>120
small=Polygon([(1050.7,-947.3),(1063.3,-946.8),(1072.5,-936.5),(1070,-952.1)]).difference(clip)
# Public aerial qualitatively shows mature canopy behind the church and
# along the side street. These are representative, not measured trees.
# Preserve visible streets and accepted roofs; do not fill the functioning
# bus stand yard, school yards, precincts, or actual building interiors.
old=load('landmarks/old-bus-stand.json');treeOcclusion=occupied.union(Polygon(old['yard'])).union(union_all([Polygon(b[2][0]) for b in old['context']]))
trees=[]
for x,z in [(1049,-880),(1040,-879),(1037,-866),(1049,-864),(1057,-872),(1011,-880),(1012,-860),(1006,-888),(1033,-857),(1056,-856),(1070,-875),(1069,-891),(1067,-859),(1014,-850),(1005,-875),(1043,-869)]:
 q=Point(x,z)
 if treeOcclusion.distance(q)<2.6 or clip.distance(q)<1.7 or any(Point(*p[:2]).distance(q)<6 for p in trees):continue
 trees.append([x,z,5.5+((x+z)%3)*.6,2.6+((x-z)%4)*.25])
data={'contextTrees':trees,'contextTreesStatus':'Representative mature public streetscape canopy inferred qualitatively from aerial, not an individual-tree inventory.','island':ring(island),'sideIsland':ring(small) if small.geom_type=='Polygon' else [],'status':'Source-aligned public exterior context; facade materials and generic shop frontages are approximations; unverified property uses are not identified. No interiors or exact parcel boundaries.','blocks':land,'sourceIds':[b['id'] for b in land],'replaceOuter':replace,'sources':provenance,'verges':verges,'bounds':[895,1220,-1025,-675],'auditMasks':[[895,1082,-1025,-855],[1082,1205,-1025,-900],[1082,1220,-900,-815],[960,1100,-800,-675]],'signal':{'status':'Resident confirms signal and provided January 2023 Street View reference of long fenced median, mature shade tree and white booth with yellow post trim. Footprint derived from mapped road split; booth/tree exact dimensions approximate.'}}
if 'osm:way/808433389' not in data['sourceIds']:raise RuntimeError('existing roof replacement not regenerated')
(D/'landmarks/mekke-context.json').write_text(json.dumps(data,separators=(',',':'))+'\n')
print('Mekke:',len(land),'accepted roof restorations including existing OSM replacement',sum(b['commercial'] for b in land),'roadside commercial approximations,',len(verges),'verges')
