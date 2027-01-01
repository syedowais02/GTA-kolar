"""Reproduce source-aligned Old Bus Stand layout (not a surveyed lot)."""
import json,zipfile,sys,math
from pathlib import Path
from shapely.geometry import Polygon,shape,box,Point,LineString
from shapely.ops import transform,unary_union
from shapely.affinity import rotate,translate
a=zipfile.ZipFile(sys.argv[1])
def local(g):return transform(lambda x,y:((x-78.12648)*108300,(13.1322-y)*111200),shape(g))
def exterior(g):return [[round(x,3),round(z,3)] for x,z in list(g.exterior.coords)[:-1]]
accepted=json.load(a.open('KOLAR_DIGITAL_TWIN/geography/buildings.geojson'))['features']
review=json.load(a.open('KOLAR_DIGITAL_TWIN/validation/uncertain_buildings.geojson'))['features']
roads,places,features,outer=json.loads(Path('public/kolar.json').read_text())
pin=[round((78.1359223-78.12648)*108300,3),round((13.1322-13.1395998)*111200,3)]
# Source-mapped flank access roads 792519534 / 792519533, road widths
# and empty court between them. No proprietary boundary reconstruction.
area=box(988.2,-832,1068.3,-803.1)
roadbuf=unary_union([LineString(r).buffer(w/2+.36) for _,r,w,*_ in roads if LineString(r).distance(area)<8])
area=area.difference(roadbuf)
assert area.geom_type=='Polygon'
# The January 2021 place photograph supports a low market shelter with
# clock tower. Use the exact archived *review-only* candidate; not an
# independently measured footprint. Preserve a separate confidence flag.
f=next(f for f in review if f['id']=='overture:dbd06388-2256-4f0f-a311-281f92c7d06e')
shelter=local(f['geometry'])
assert shelter.geom_type=='Polygon' and area.buffer(.1).covers(shelter) and not shelter.intersects(roadbuf)
props={'sourceId':f['id'],'ring':exterior(shelter),'source':f['properties'],'status':'Review-only roof candidate corroborated qualitatively by Jan 2021 market shelter photograph and visible aerial shelter; not a surveyed footprint or measured tower location.'}
# Accepted source-roofs in immediate surrounding neighbourhood only;
# no east-side source or church ID, which distinct landmarks own.
ids=['overture:027d4acc-e5be-4a47-b3f1-69633ed89ee2','overture:76dd443f-cef9-4df0-902b-44d391456871','overture:3aaea139-bb55-4451-a141-d97660c7e6de','overture:27635a0f-0c5f-4dc2-a766-cdd82f766382','overture:89deb6d3-12a0-48c8-a260-e6f31b2e94dc','overture:9d7023fa-50a9-44fd-9c8b-18c4d71cb441','overture:7553fdf7-3ce6-4e8a-bb0b-f08dd7f944b8','overture:1b699919-53da-4d63-950a-848fa0bfc2d7','overture:e9fcba42-bd14-4ad6-9ce2-4085f9586209','overture:7c054b22-c426-43b0-a3de-8bec05c5bfc9','overture:b3c40083-efc1-4062-a62f-1eaf4a14b7a3','overture:13d90342-a0ff-4763-a109-3ddf77da55e9','overture:691b9b7b-3d46-424b-b115-6d5768636d3c','overture:ec7b2806-a831-4818-8549-f22a4e4a0dea']
context=[];records=[];replace=[];excluded=[]
for f in accepted:
 if f['id'] not in ids:continue
 g=local(f['geometry']);h=f['properties'].get('height_m')
 if any(LineString(r).distance(g)<w/2+.15 for _,r,w,*_ in roads):
  excluded.append({'id':f['id'],'reason':'accepted source roof too close to mapped road end; not rendered pending local review'})
  continue
 records.append({'id':f['id'],'source':f['properties'],'modeledHeight':h if h else 3.3,'heightStatus':'existing AI estimate' if h else 'illustrative one-storey context mass; no source estimate'})
 context.append([f['id'],h if h else 3.3,[exterior(g)]])
 for i,(r2,h2) in enumerate(outer):
  p=Polygon(r2)
  if p.is_valid and p.area and p.intersection(g).area/p.area>.65:replace.append(i)
# Placement is illustrative, not a surveyed stall inventory. Use explicit
# vehicle envelopes/road clearance and retain a vehicle-width central route.
# Dimensions are w×l, heading radians clockwise from +z.
plans=[]
def envelope(p,w,l,yaw):
 return translate(rotate(box(-w/2,-l/2,w/2,l/2),-math.degrees(yaw),origin=(0,0)),*p)
lane=box(989,-810.2,1066,-804.0)
slots=[
 ('bus',[996.3,-827.5],2.7,10.6,math.pi/2),
 ('bus',[1047,-827.0],2.7,10.5,math.pi/2),
 ('bus',[1060,-827.0],2.7,10.5,math.pi/2),
 ('bus',[993.6,-816.0],2.7,9.5,math.pi/2),
 ('bus',[1005,-816.4],2.7,9.9,math.pi/2),
 ('bus',[1057.4,-817.5],2.7,9.2,0),
 ('bus',[1063,-817.5],2.7,8.6,0),
 # Central stalls and stalls at west/east corners.
 ('stall',[1018.7,-820.5],3.1,2.8,0),
 ('stall',[1023.3,-819],3.1,2.8,0),
 ('stall',[1028.0,-819.8],3.1,2.8,0),
 ('stall',[1032.7,-819],3.1,2.8,0),
 ('stall',[1037.4,-820.1],3.1,2.8,0),
 ('stall',[1018.7,-813.3],3.1,2.8,math.pi),
 ('stall',[1023.3,-813.3],3.1,2.8,math.pi),
 ('stall',[1028.0,-813.3],3.1,2.8,math.pi),
 ('stall',[1032.7,-813.3],3.1,2.8,math.pi),
 ('stall',[1037.4,-813.3],3.1,2.8,math.pi),
 ('stall',[992.4,-822.2],2.7,2.8,math.pi/2),
 ('stall',[998.4,-822.2],2.7,2.8,math.pi/2),
 ('stall',[1004,-822.2],2.7,2.8,math.pi/2),
 ('stall',[1046.5,-818.5],3.1,2.8,math.pi/2),
 ('stall',[1046.5,-813.4],3.1,2.8,math.pi/2),
]
reserved=[shelter,lane]
for k,p,w,l,y in slots:
 g=envelope(p,w,l,y)
 if not area.buffer(-.15).covers(g) or g.intersects(roadbuf) or any(g.buffer(.25).intersects(r) for r in reserved):
  print('SKIP',k,p);continue
 reserved.append(g);plans.append({'kind':k,'p':p,'width':w,'length':l,'yaw':round(y,6),'ring':exterior(g)})
# Document optional access and lane only as representative unobstructed
# apron; stationary bus props do not fabricate a service or route.
data={'name':'Kolar Old Bus Stand · flower market','pin':pin,'yard':exterior(area),'yardStatus':'Indicative road-bounded scene envelope of open court between mapped access lanes, visually checked with aerial; not a cadastral boundary.','shelter':props,'context':context,'contextRecords':records,'excludedContext':excluded,'sourceIds':[props['sourceId']]+[x[0] for x in context],'replaceOuter':sorted(set(replace)),'slots':plans,'lane':exterior(lane),'roadIds':['792421584','792519533','792519534'],'sources':['https://www.google.com/maps/place/Kolar+Old+Bus+Stand/@13.1395998,78.1359223,17z/data=!4m6!3m5!1s0x3badf1b3d5210319:0xd102908312e4bee!8m2!3d13.1395998!4d78.1359223','https://www.google.com/maps/@?api=1&map_action=pano&pano=H3A7PAwexE2Mnn4kX6-l6w&heading=261','https://www.google.com/maps/@13.1395998,78.1359223,150m/data=!3m1!1e3']}
Path('public/landmarks/old-bus-stand.json').write_text(json.dumps(data,separators=(',',':'))+'\n')
print('yard area',area.area,'slots',len(plans),'buses',sum(p['kind']=='bus' for p in plans),'stalls',sum(p['kind']=='stall' for p in plans),'context',len(context),'replace',replace)
