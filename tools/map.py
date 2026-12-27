import xml.etree.ElementTree as ET,json,sys,math,collections
root=ET.parse(sys.argv[1]).getroot()
nodes={i.get('id'):[round((float(i.get('lon'))-78.12648)*108300,1),round((13.1322-float(i.get('lat')))*111200,1)] for i in root.findall('node')}
overrides=json.load(open('tools/widths.json'))
def width(key,h,d):
 if key in overrides:return overrides[key],'survey'
 if d.get('width','').isdigit():return float(d['width']),'OSM'
 if d.get('lanes','').isdigit():return int(d['lanes'])*(3.5 if h in ('primary','trunk','motorway') else 3.1),'lanes'
 if d.get('junction')=='roundabout':return 5.5,'estimate'
 if h.endswith('_link'):return 4,'estimate'
 if d.get('oneway') in ('yes','1','-1'):
  return {'trunk':7,'motorway':7,'primary':4.5,'secondary':4}.get(h,3.5),'estimate'
 if d.get('service') in ('alley','driveway','parking_aisle'):return 3,'estimate'
 if d.get('surface') in ('dirt','unpaved','ground'):return 3.4,'estimate'
 return {'motorway':7,'trunk':7,'primary':7,'secondary':6.2,'tertiary':5.5,'unclassified':4.8,'residential':4,'service':3.5,'living_street':3}.get(h,4.5),'estimate'
roads=[]
places=[]
features=[]
buildings=[]
for i in root:
 d={a.get('k'):a.get('v') for a in i.findall('tag')}
 pts=[nodes[a.get('ref')] for a in i.findall('nd')] if i.tag=='way' else [nodes[i.get('id')]] if i.tag=='node' else []
 if not pts:continue
 kind=("water" if d.get("natural")=="water" or d.get("landuse") in ("reservoir","basin") or d.get("leisure")=="swimming_pool" else "stream" if d.get("waterway")=="stream" else "tower" if d.get("power") in ("tower","pole") else None)
 if kind:features.append([kind,pts,d.get("name","")])
 if "building" in d and d["building"]!="no" and len(pts)>3 and pts[0]==pts[-1]:
  levels=d.get("building:levels","2")
  buildings.append([pts,3.2*min(15,max(1,int(levels))) if levels.isdigit() else 6.4])
 h=d.get('highway')
 if h and len(pts)>1 and h.split('_')[0] in 'motorway trunk primary secondary tertiary residential unclassified living service road'.split() and d.get('access')!='private':
  key=i.get('id')
  w,source=width(key,h,d)
  roads.append([h,pts,w,source,key,d.get('name',d.get('ref','')),d.get('oneway')=='yes' or d.get('junction')=='roundabout'])
  if min(map(lambda p:math.hypot(*p),pts))<65:print(h,d.get('name'),[p for p in pts if math.hypot(*p)<105])
 k=d.get('amenity',d.get('office',d.get('historic','')))
 if k in 'bus_station hospital police place_of_worship townhall government post_office school college monument clock courthouse'.split() or 'clock tower' in d.get('name','').lower():
  p=[round(sum(v)/len(v)) for v in zip(*pts)]
  places.append([i.get('id'),k,d.get('name',''),*p])
  if k=='bus_station' or math.hypot(*p)<250:print(places[-1])
print(len(roads),len(places))
from layout import build
scenery=build(roads,places,features,buildings)
print(len(buildings),"mapped buildings,",len(scenery),"generated lots")
json.dump([roads,places,features,buildings],open('public/kolar.json','w'),separators=(',',':'))
import struct
with open("public/lots.bin","wb") as out:
 for x,z,r in scenery:out.write(struct.pack("<hhh",round(x*5),round(z*5),round(r*10000)))
