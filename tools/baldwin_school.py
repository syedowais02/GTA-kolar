import json,zipfile,math,sys
from pathlib import Path
from shapely.geometry import Polygon,shape,LineString,Point
from shapely.ops import transform
from shapely import union_all
repo=Path('.') if (Path('public/pilot/buildings.json')).exists() else next(Path('..').glob('GTA-kolar-*'))
pin=[(78.1365151-78.12648)*108300,(13.1322-13.1399851)*111200]
def local(x,y):return ((x-78.12648)*108300,(13.1322-y)*111200)
def ring(g):return [[round(x,3),round(z,3)] for x,z in g.exterior.coords[:-1]]
D=repo/'public'
def load(p):return json.loads((D/p).read_text())
scope=Point(pin).buffer(120)
archive=zipfile.ZipFile(sys.argv[1] if len(sys.argv)>1 else '../library-read-vzta8vec/KOLAR_DIGITAL_TWIN.zip')
desired={'overture:9d7cc447-f5d0-4a70-9a54-3b274b2034a0','overture:2645468b-2212-4d42-b241-ebd575cfbec5'}
recs={}
for f in json.load(archive.open('KOLAR_DIGITAL_TWIN/geography/buildings.geojson'))['features']:
 if f['geometry']['type']!='Polygon':continue
 x,z=local(*f['geometry']['coordinates'][0][0][:2])
 if abs(x-pin[0])>170 or abs(z-pin[1])>170:continue
 g=transform(local,shape(f['geometry']))
 if g.is_valid and g.intersects(scope):recs[f['id']]=(f,g)
roads,_,_,outer=load('kolar.json')
lane=union_all([LineString(r[1]).buffer(r[2]*.5+.8) for r in roads if len(r[1])>1 and LineString(r[1]).intersects(scope)])
existing=[]
for p in ['pilot/buildings.json','mission1/street.json','mission1/street-detail-roofs.json','landmarks/antaragange-context.json','landmarks/amarapete-context.json','landmarks/gangamma-temple.json','landmarks/market-corridor.json','landmarks/bilal-layout.json']:
 x=load(p)
 for id,h,rs in x if isinstance(x,list) else x.get('buildings',x.get('context',[])):
  if len(rs[0])<3:continue
  g=Polygon(rs[0])
  if g.is_valid and g.intersects(scope):existing.append((id,g))
for i,(r,h) in enumerate(outer):
 if len(r)<3:continue
 g=Polygon(r)
 if g.is_valid and g.intersects(scope):existing.append(('outer:'+str(i),g))
# The adjoining lower connector is a review-only detection with visual roof continuity corroborated
# by the public aerial view; retain only free area after subtracting the accepted roofs.
reviewid='overture:9e317ea6-ea72-4813-9598-06c3358513db'
review=next(f for f in json.load(archive.open('KOLAR_DIGITAL_TWIN/validation/uncertain_buildings.geojson'))['features'] if f['id']==reviewid)
reviewg=transform(local,shape(review['geometry']))
occupied=union_all([g for _,g in existing]+[g for id,(f,g) in recs.items() if id in desired])
adjoining=reviewg.difference(occupied.buffer(.06)).difference(lane)
if adjoining.geom_type=='MultiPolygon':adjoining=max(adjoining.geoms,key=lambda x:x.area)
assert adjoining.geom_type=='Polygon' and adjoining.area/reviewg.area>.7
source={}
blocks=[]
for id in ['overture:9d7cc447-f5d0-4a70-9a54-3b274b2034a0',reviewid,'overture:2645468b-2212-4d42-b241-ebd575cfbec5']:
 f,g=(review,reviewg) if id==reviewid else recs[id]
 geom=adjoining if id==reviewid else g
 assert geom.intersection(lane).area<.001
 role='west-main' if id.startswith('overture:9d7c') else 'connective-volume' if id==reviewid else 'east-wing'
 h={'west-main':6.8,'connective-volume':6.8,'east-wing':6.4}[role]
 source[id]={'source':f['properties']['source'],'license':f['properties']['license'],'sourceClass':'review roof; approximate visual corroboration, not promoted' if id==reviewid else 'accepted source roof','sourceConfidence':f['properties']['detection_confidence'],'sourceEstimatedHeight':f['properties']['height_m'],'originalRing':ring(g),'retainedRatio':round(geom.area/g.area,4),'renderHeightStatus':'approximate two-storey exterior from public photo'}
 blocks.append({'id':id,'ring':ring(geom),'role':role,'height':h})
 # accepted roof areas stay unchanged; source-supported lower-confidence connector retained only.
 occupied=occupied.union(geom)
# Open sandy ground is an original representative surface behind the school building,
# not a cadastral boundary. No internal navigation, detailed facility locations, or access.
open_area=Polygon([(1095,-869.5),(1196,-868.5),(1197,-846),(1100,-846)])
block_union=union_all([Polygon(b['ring']) for b in blocks])
roof_union=union_all([g for _,g in recs.values()] + [g for _,g in existing]+[block_union])
ground=open_area.difference(lane).difference(roof_union.buffer(.4))
if ground.geom_type=='MultiPolygon':ground=max(ground.geoms,key=lambda x:x.area)
assert ground.geom_type=='Polygon' and ground.area>1400
# Source-based anonymous roof context nearby (no identity claimed). Keep existing other named
# models out, and do not add any extra blocks into the school's open yard.
context=[]
for id,(f,g) in recs.items():
 if id not in ['overture:c5ddc1a0-f257-4cd4-873d-72e876bff0a9','overture:9f5b14ab-26ed-4c8d-be78-1f268f67d908']:continue
 if g.intersection(lane).area or g.intersects(occupied.buffer(.05)) or g.intersects(ground):continue
 h=f['properties']['height_m']
 context.append([id,h,[ring(g)]])
 source[id]={'source':f['properties']['source'],'license':f['properties']['license'],'sourceClass':'accepted anonymous neighbourhood roof','sourceEstimatedHeight':h,'originalRing':ring(g)}
 occupied=occupied.union(g)
print('ground area',ground.area,'blocks',[(b['role'],Polygon(b['ring']).area) for b in blocks],'context',len(context))
# Representative scenery planting only on clear land, exclude exact actual campus tree positions.
trees=[]
for x,z in [(1092,-887),(1105,-887),(1105,-876),(1198,-894),(1202,-877),(1202,-850),(1198,-837),(1094,-843),(1105,-842),(1118,-843),(1189,-836),(1211,-856),(1120,-845)]:
 pt=Point(x,z)
 if pt.distance(lane)>2.0 and pt.distance(roof_union)>2.4 and pt.distance(ground)>1.4:
  trees.append([x,z])
out={'name':'Baldwin School, Kolar','status':'Public-facing exterior only; approximated finish and grounds; no interiors or access/security details.', 'lookup':'44QP+XJR Gowripete, Kolar (CISCE KA377)','pin':pin,'blocks':blocks,'sourceIds':[b['id'] for b in blocks],'replaceOuter':[], 'sources':source,'context':context,'dryGround':ring(ground),'trees':trees,'sourceReferences':['https://devlocate.cisce.org/?page=88','https://preprimaryschools.com/school/baldwin-school-8949','https://www.google.com/maps/place/Baldwin+School/@13.1399851,78.1365151,1087m/data=!3m2!1e3!4b1!4m6!3m5!1s0x3badf0ed8006d959:0x75050af8a9db57d7!8m2!3d13.1399851!4d78.1365151!16s%2Fg%2F11g6hzgkbs','https://www.google.com/maps/@13.1399851,78.1365151,272m/data=!3m1!1e3']}
Path('public/landmarks/baldwin-school.json').write_text(json.dumps(out,separators=(',',':'))+'\n')
