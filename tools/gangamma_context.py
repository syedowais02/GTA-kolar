"""Small, bounded pass from licensed city dataset around Barline.
Preserve accepted roof polygons, height estimates and source metadata;
uncertain detections remain review-only. No proprietary imagery imported."""
import json,sys,zipfile,math
from pathlib import Path
from shapely.geometry import Polygon,LineString,Point
from shapely.ops import unary_union
load=lambda f:json.loads(Path('public',f).read_text())
layout=load('landmarks/gangamma-temple.json')
amara=load('landmarks/amarapete-context.json')
roads,_,_,outer=load('kolar.json')
origin=Point(754.5,-869)
known=load('pilot/buildings.json')+load('mission1/street.json')['buildings']+load('mission1/street-detail-roofs.json')['buildings']+amara['buildings']+load('landmarks/antaragange-context.json')['buildings']+load('landmarks/bilal-layout.json')['buildings']
knownIds={b[0] for b in known}|{layout['buildingId']}
def poly(r):
 try:
  p=Polygon(r)
  return p if p.is_valid and p.area>1 else None
 except: return None
knownPoly=[p for b in known if(p:=poly(b[2][0])) and p.distance(origin)<100]
custom=[Polygon(layout['ring']),Polygon(layout['jamia']['ring']),Polygon(layout['market']['ring'])]+[Polygon(r['ring']) for r in layout['jamia'].get('rearSections',[])]
roadGeos=[(LineString(pts),w) for _,pts,w,*_ in roads if LineString(pts).distance(origin)<100]
roadClip=unary_union([g.buffer(w/2+.58,cap_style=2) for g,w in roadGeos])
cover=unary_union(knownPoly+custom)
def local(lon,lat):return ((lon-78.12648)*108300,(13.1322-lat)*111200)
context=[];sources={};review=[];replaced=[]
with zipfile.ZipFile(sys.argv[1]) as z:
 data=json.loads(z.read('KOLAR_DIGITAL_TWIN/geography/buildings.geojson'))['features']
 for f in data:
  if f['id'] in knownIds or f['geometry']['type']!='Polygon':continue
  c=f['geometry']['coordinates'][0]
  q=local(*c[0])
  if math.dist(q,(origin.x,origin.y))>100:continue
  ring=[[round(x,2),round(y,2)] for x,y in map(lambda p:local(*p),c[:-1])]
  g=poly(ring)
  if not g or g.distance(origin)>75:continue
  p=f['properties'];h=p.get('height_m')
  if not h or h<2 or roadClip.intersection(g).area>max(.7,g.area*.018) or cover.intersection(g).area>g.area*.45:
   review.append({'id':f['id'],'reason':'height, duplicate or road overlap','ring':ring});continue
  context.append([f['id'],h,[ring]]);sources[f['id']]={k:p.get(k) for k in ('source','source_id','sources','license','height_source','height_status','detection_confidence')}
  for i,(r,_) in enumerate(outer):
   q=poly(r)
   if q and q.intersection(g).area>q.area*.77 and q.intersection(g).area>g.area*.65:replaced.append(i)
layout['context']=context;layout['contextSources']=sources;layout['contextReview']=review;layout['replaceOuter']=sorted(set(replaced))
Path('public/landmarks/gangamma-temple.json').write_text(json.dumps(layout,separators=(',',':'),ensure_ascii=False)+'\n')
print('new licensed roofs:',len(context),'review:',len(review),'replaced coarse roofs:',len(replaced))
for row in context:print(row[0],row[1],row[2][0])
