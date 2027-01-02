"""Build selected current OSM source-plan data from the repository snapshot.
Roof context uses only the user-owned Kolar digital twin archive accepted roofs.
No Street View or video pixels are copied. This is a visual estimate, not a survey.
"""
import json,sys,zipfile,math,random
from pathlib import Path
from shapely.geometry import shape,Polygon,LineString,Point
from shapely.ops import transform,unary_union
root=Path('public'); roads,_,_,outer=json.loads((root/'kolar.json').read_text())
rail=json.loads((root/'places.json').read_text()); by={r[4]:r for r in roads}
paths=[]
def chain(name,ids,reverse=False,xlim=None):
 pts=[]; seg=[]
 for id in ids:
  r=by[id]; q=r[1][::-1] if reverse else r[1]
  for a,b in zip(q,q[1:]):
   if xlim and (min(a[0],b[0])<xlim[0] or max(a[0],b[0])>xlim[1]):continue
   if pts and pts[-1]!=a: raise ValueError((name,id,pts[-1],a))
   if not pts:pts.append(a)
   pts.append(b);seg.append(id)
 paths.append(dict(name=name,points=pts,ids=seg))
chain('eastbound',['1362257259','1021927143','219730379','1021927145','219730378'],xlim=(680,1691))
chain('westbound',['1362257262','1021927144','219730377','249319003'],True,xlim=(680,1691))
chain('northExit',['219730381'])
chain('southEntry',['219730380'])
lower=['1049888179','1049888180','792421585','1049888177','1049888178']
service=['219730383','219730385','219730386','219730387','219730388','249318769','249318777','249318782','795128597','133157042','792421583']
rail_pts=rail['1453349056'][1][-6:]+rail['72098803'][1][1:3]
all_rail=LineString(rail_pts)
plan=dict(paths=paths,bridges=['219730377','219730379'],lower=lower,service=service,rail=rail_pts)
Path('src/bangarpet-layout.json').write_text(json.dumps(plan,separators=(',',':'))+'\n')
scope=unary_union([LineString(p['points']).buffer(95) for p in paths]+[LineString(by[id][1]).intersection(Polygon([(680,1500),(1700,1500),(1700,2180),(680,2180)])).buffer(65) for id in lower+service])
road_clear=unary_union([LineString(r[1]).buffer(r[2]/2+1.25,cap_style=2) for r in roads if len(r[1])>1 and LineString(r[1]).distance(scope)<50])
bridge_clear=unary_union([LineString(p['points']).buffer(8 if i<2 else 5.5,cap_style=2) for i,p in enumerate(paths)])
exclude=unary_union([road_clear,bridge_clear,all_rail.buffer(4)])
src=zipfile.ZipFile(sys.argv[1]); context=[]; accepted=[]; skipped=0
for f in json.load(src.open('KOLAR_DIGITAL_TWIN/geography/buildings.geojson'))['features']:
 if f['geometry']['type']!='Polygon':continue
 h=f['properties'].get('height_m')
 if h is None or not 1<=h<=26:continue
 q=transform(lambda x,y:((x-78.12648)*108300,(13.1322-y)*111200),shape(f['geometry']))
 if not q.is_valid or q.area<7 or not scope.contains(q.centroid):continue
 if q.intersection(exclude).area>.70:skipped+=1;continue
 if any(r.intersection(q).area/min(r.area,q.area)>.4 for r in accepted):continue
 accepted.append(q);context.append([f['id'],round(h,2),[[[round(x,2),round(z,2)] for x,z in q.exterior.coords[:-1]]]])
replaced=[]
for i,(r,h) in enumerate(outer):
 q=Polygon(r)
 if not q.is_valid or not q.area:continue
 if any(g.intersection(q).area/q.area>.62 for g in accepted) or (q.centroid.within(scope) and q.intersection(exclude).area/q.area>.4):replaced.append(i)
# Hand-selected representative foliage, visually motivated by the scrub,
# roadside palms & shade trees visible in the 2026 rail journey (not inventory).
trees=[]
for x,z,h,d in [(1156,1814,8,4),(1148,1830,7,3),(1170,1851,5,3),(1201,1940,8,4),(1158,1930,5,2.8),(1174,1950,7,4),(1298,1793,6,3),(1322,1823,7,3),(1374,1849,8,4),(1439,1855,7,3.5),(1414,1955,7,4),(1379,1970,8,3),(1332,2034,7,3),(1420,2060,8,4),(1462,1980,7,3),(1080,1841,7,4),(1083,1785,6,3),(1517,1808,7,3),(1527,1890,7,3),(1130,1921,6,3.2),(1045,1900,8,4),(1227,1986,5,2.6),(1405,2080,7,3)]:
 q=Point(x,z)
 if exclude.distance(q)>d+1 and all(g.distance(q)>d*.6 for g in accepted):trees.append([x,z,h,d])
# The open scrub/grass is an illustrative ground finish from the video,
# not purported precise vegetation. Avoid every accepted roof and source
# travel envelope, and leave the rail formation itself bare.
rng=random.Random(223519);scrub=[]
ground=Polygon([(1080,1760),(1510,1720),(1555,2070),(1070,2100)])
roof_union=unary_union(accepted)
for z in range(1740,2085,10):
 for x in range(1090,1530,10):
  if rng.random()<.34:continue
  q=Point(x+rng.uniform(-4,4),z+rng.uniform(-4,4))
  r=rng.uniform(2.7,7.4)
  if not ground.contains(q) or exclude.distance(q)<r+1.2 or roof_union.distance(q)<r+1.5:continue
  scrub.append([round(q.x,2),round(q.y,2),round(r,2),round(r*rng.uniform(.44,.91),2),rng.randrange(0,10000)])
data=dict(context=context,replaceOuter=replaced,trees=trees,scrub=scrub,sourceNotes='Source roof plan, modeled 2023/accepted heights from Kolar digital twin archive; representative greenery from 2026 railway journey, not measured individual trees.')
(root/'landmarks/bangarpet-highway.json').write_text(json.dumps(data,separators=(',',':'))+'\n')
print('paths',[(p['name'],len(p['ids']),round(LineString(p['points']).length)) for p in paths], 'context roofs',len(context),'rejected overlaps',skipped,'replaced',replaced,'representative trees',len(trees),'scrub patches',len(scrub))
