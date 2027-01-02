"""Source-plan Tamaka NH75/SH96 junction. Geometry from local OSM snapshot.
Accepted roof polygons from Kolar Digital Twin, visual heights estimates.
Do not use street-view/satellite pixels in the game.
"""
import json,sys,zipfile,math,random
from pathlib import Path
from shapely.geometry import shape,Polygon,LineString,Point
from shapely.ops import transform,unary_union
root=Path('public');roads,_,_,outer=json.loads((root/'kolar.json').read_text());by={r[4]:r for r in roads}
paths=[]
def chain(name,ids,reverse=False,xlim=None):
 pts=[];seg=[]
 for id in ids:
  q=by[id][1][::-1] if reverse else by[id][1]
  for a,b in zip(q,q[1:]):
   if xlim and (min(a[0],b[0])<xlim[0] or max(a[0],b[0])>xlim[1]):continue
   if pts and pts[-1]!=a:raise ValueError((name,id,pts[-1],a))
   if not pts:pts.append(a)
   pts.append(b);seg.append(id)
 paths.append(dict(name=name,points=pts,ids=seg))
chain('eastbound',['1049891897','1049891892','1363006108','249319002','1363006110','1363006109','1363006116'],xlim=(2800,4300))
chain('westbound',['1049891898','1049891893','1363006107','72098821','1363006112','1363006111','1363006114'],True,xlim=(2800,4300))
lower=['160209521','1049891894','1049891895','160209943','249319005','249319350']
service=['249319349','249319348','249319876','249319879','1049891896','1537990624','791672163','791672170','791763279','791763280','791763281','791763282','791763283','791763284','791763285','791763286','791763287','791763289','791763290','791763291','791763292','791763293','791763295','791763296','791763297','791763299','791778720']
plan=dict(paths=paths,bridges=['1363006110','1363006112'],lower=lower,service=service)
Path('src/tamaka-layout.json').write_text(json.dumps(plan,separators=(',',':'))+'\n')
bounds=Polygon([(2780,-180),(4300,-180),(4300,830),(2780,830)])
scope=unary_union([LineString(p['points']).buffer(120) for p in paths]+[LineString(by[id][1]).intersection(bounds).buffer(50) for id in lower+service])
road_clear=unary_union([LineString(r[1]).buffer(r[2]/2+1.1,cap_style=2) for r in roads if len(r[1])>1 and LineString(r[1]).distance(scope)<50])
bridge_clear=unary_union([LineString(p['points']).buffer(6,cap_style=2) for p in paths])
exclude=unary_union([road_clear,bridge_clear])
src=zipfile.ZipFile(sys.argv[1]);context=[];accepted=[];skipped=0
for f in json.load(src.open('KOLAR_DIGITAL_TWIN/geography/buildings.geojson'))['features']:
 if f['geometry']['type']!='Polygon':continue
 h=f['properties'].get('height_m')
 if h is None or not 1<=h<=26:continue
 q=transform(lambda x,y:((x-78.12648)*108300,(13.1322-y)*111200),shape(f['geometry']))
 if not q.is_valid or q.area<7 or not scope.contains(q.centroid):continue
 if q.intersection(exclude).area>.7:skipped+=1;continue
 if any(r.intersection(q).area/min(r.area,q.area)>.4 for r in accepted):continue
 accepted.append(q);context.append([f['id'],round(h,2),[[[round(x,2),round(z,2)] for x,z in q.exterior.coords[:-1]]]])
replaced=[]
for i,(r,h) in enumerate(outer):
 q=Polygon(r)
 if not q.is_valid or not q.area:continue
 if any(g.intersection(q).area/q.area>.62 for g in accepted) or (q.centroid.within(scope) and q.intersection(exclude).area/q.area>.4):replaced.append(i)
# Source OSM industrial land-use polygon guides industrial roof typology.
industrial_zone=None
for f in json.load(src.open('KOLAR_DIGITAL_TWIN/geography/land_use.geojson'))['features']:
 if f['id']=='osm:way/249319878':
  industrial_zone=transform(lambda x,y:((x-78.12648)*108300,(13.1322-y)*111200),shape(f['geometry']))
industrial=[]
for (id,h,[ring]),poly in zip(context,accepted):
 if not industrial_zone or not industrial_zone.contains(poly.centroid) or poly.area<120 or h>11:continue
 x,z=poly.centroid.x,poly.centroid.y
 # Visible blue / pale sheet roofs are typical here. The individual
 # roof colour is representative, not a surveyed colour classification.
 palette=['blue','silver','silver','blue','gray','blue','rust','silver']
 color=palette[sum(ord(c) for c in id)%len(palette)]
 industrial.append(dict(id=id,color=color,gable=len(ring)==4 and poly.area/poly.minimum_rotated_rectangle.area>.89))
# Public aerial inspection near junction, zoom 17. Approximate visible
# land-cover polygons by hand; no imagery bytes or satellite textures.
# The source image is a qualitative dated-unknown reference, not survey.
def m(p):return (3525+(p[0]-469.46)*1.16,160+(p[1]-468.27)*1.16)
fields=[]
field_px=[
 ('fallow',[(401,318),(454,315),(487,347),(476,392),(416,400),(394,366)]),
 ('crop',[(367,138),(388,137),(390,209),(375,213),(365,190)]),
 ('fallow',[(200,144),(264,141),(278,239),(216,263),(198,215)]),
 ('crop',[(140,190),(169,180),(185,229),(166,253),(144,243)]),
 ('fallow',[(286,149),(343,140),(363,203),(347,243),(290,232)]),
 ('crop',[(366,252),(391,244),(403,276),(382,285)]),
 ('crop',[(341,297),(363,296),(372,321),(353,331),(335,312)]),
 ('fallow',[(535,473),(585,464),(626,491),(653,539),(605,559),(563,521)]),
 ('fallow',[(498,310),(548,305),(557,349),(520,362),(495,344)]),
 ('fallow',[(595,214),(657,199),(673,247),(643,284),(610,269)]),
 ('fallow',[(658,144),(709,141),(746,197),(697,215),(663,190)])]
roof_union=unary_union(accepted)
for kind,px in field_px:
 q=Polygon([m(p) for p in px]).difference(exclude.buffer(1.5)).difference(roof_union.buffer(2))
 for v in ([q] if q.geom_type=='Polygon' else getattr(q,'geoms',[])):
  if v.geom_type!='Polygon' or v.area<75 or v.interiors:continue
  fields.append([kind,[[round(x,2),round(z,2)] for x,z in v.exterior.coords[:-1]]])
# Representative tree crowns at visually obvious roadside canopy clusters.
# Sparse sampling inside those areas, clear of accepted roofs/road envelopes.
trees=[]
rng=random.Random(4290)
clusters=[(103,412,20,16),(70,502,16,11),(217,508,18,12),(349,457,10,7),(421,415,18,10),(512,467,20,14),(542,462,15,9),(507,492,21,14),(555,518,28,16),(596,542,30,13),(618,556,21,11),(672,571,16,9),(677,641,20,10),(350,636,24,16),(303,658,15,9),(272,699,15,9),(476,601,15,9),(494,582,16,8),(650,662,18,11),(710,621,20,12),(329,255,16,8),(508,221,12,7),(472,297,12,7),(612,342,11,7)]
for px,py,rx,rz in clusters:
 for j in range(max(1,int(rx/4))):
  a=rng.random()*math.tau;rad=rng.uniform(.1,.85);x,z=m((px+rx*rad*math.cos(a),py+rz*rad*math.sin(a)))
  q=Point(x,z);d=rng.uniform(2.2,4.2)
  if not scope.contains(q) or exclude.distance(q)<d+1 or roof_union.distance(q)<d*.7 or any(math.hypot(x-v[0],z-v[1])<d+v[3]*.5 for v in trees):continue
  trees.append([round(x,2),round(z,2),round(rng.uniform(5,9),1),round(d,1)])
rng=random.Random(83529);scrub=[]
ground=Polygon([(3080,260),(3420,-40),(3970,-100),(4010,350),(3450,580),(3160,720)])
roof_union=unary_union(accepted)
for z in range(-60,650,11):
 for x in range(3080,3990,11):
  if rng.random()<.27:continue
  q=Point(x+rng.uniform(-4,4),z+rng.uniform(-4,4));r=rng.uniform(2.4,7.0)
  if not ground.contains(q) or not scope.contains(q) or any(Polygon(v[1]).distance(q)<r for v in fields) or exclude.distance(q)<r+1.2 or roof_union.distance(q)<r+1.5:continue
  scrub.append([round(q.x,2),round(q.y,2),round(r,2),round(r*rng.uniform(.44,.91),2),rng.randrange(0,10000)])
industrial_ground=[[round(x,2),round(z,2)] for x,z in industrial_zone.exterior.coords[:-1]]
data=dict(industrialGround=industrial_ground,context=context,replaceOuter=replaced,trees=trees,scrub=scrub,industrial=industrial,fields=fields,sourceNotes='Source roof plan and accepted heights from Kolar Digital Twin; representative vegetation, not measured tree inventory.')
(root/'landmarks/tamaka-highway.json').write_text(json.dumps(data,separators=(',',':'))+'\n')
print('paths',[(p['name'],len(p['ids']),round(LineString(p['points']).length)) for p in paths], 'context roofs',len(context),'rejected overlaps',skipped,'replaced',replaced,'representative trees',len(trees),'scrub patches',len(scrub),'industrial roofs',len(industrial),'fields',len(fields))
