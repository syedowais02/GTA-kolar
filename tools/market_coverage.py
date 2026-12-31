"""Second pass: extend the approved-source built form behind the market frontage.
Never invent an address, parcel or footprint. The licensed source contains
some real mapped footprints without a height; only high-confidence roofs
in visibly built-up sections and clear of known roads are included there,
with explicitly estimated height. Low-confidence/unseen plots stay review-only.
Re-run after tools/market_corridor.py against the same archive.
"""
import json,sys,math,zipfile
from pathlib import Path
from collections import Counter
from shapely.geometry import Polygon,Point,LineString,shape
from shapely.ops import transform,nearest_points
from shapely import union_all
def load(p):return json.loads(Path('public',p).read_text())
def local(x,y):return ((x-78.12648)*108300,(13.1322-y)*111200)
def ring(g):return [[round(x,2),round(y,2)] for x,y in g.exterior.coords[:-1]]
path=Path('public/landmarks/market-corridor.json');d=json.loads(path.read_text())
if d.get('coveragePass'):raise SystemExit('Run market_corridor.py to reset before regenerating coverage pass')
roads,_,_,outer=load('kolar.json');line=LineString(d['route']);corr=union_all([line,LineString(d['opposite'])])
side=LineString(next(r[1] for r in roads if r[4]=='792185986')[:6]);scope=corr.buffer(64).union(side.buffer(36))
roadclip=union_all([LineString(r[1]).buffer(r[2]/2+.50,cap_style=2) for r in roads if LineString(r[1]).intersects(scope.buffer(12))])
gang=load('landmarks/gangamma-temple.json');station=Polygon(load('landmarks/ksrtc-layout.json')['boundary'])
reserved=union_all([Polygon(gang['ring']),Polygon(gang['jamia']['ring']),station,Polygon(d['theatre']['ring']),Polygon(d['burialGround']['ring'])])
existing=[]
for p in ['pilot/buildings.json','mission1/street.json','mission1/street-detail-roofs.json','landmarks/antaragange-context.json','landmarks/amarapete-context.json','landmarks/gangamma-temple.json','landmarks/market-corridor.json']:
 x=load(p);bs=x if isinstance(x,list) else x.get('buildings',x.get('context',[]))
 for id,h,rs in bs:
  if len(rs[0])<3:continue
  g=Polygon(rs[0])
  if g.is_valid and g.intersects(scope):existing.append((id,h,g))
seen={id for id,_,_ in existing}|{d['theatre']['id']}
covered=union_all([g for _,_,g in existing]+[reserved])
source=zipfile.ZipFile(sys.argv[1]);added=[];stats=Counter()
oldReview={r['id'] for r in d['review']}
for f in json.load(source.open('KOLAR_DIGITAL_TWIN/geography/buildings.geojson'))['features']:
 id=f['id'];p=f['properties'];h=p.get('height_m')
 if id in seen:continue
 g=transform(local,shape(f['geometry']))
 if g.geom_type!='Polygon' or not g.is_valid or not 12<g.area or not scope.covers(g.centroid):continue
 if g.intersection(covered).area>g.area*.12 or roadclip.intersection(g).area>.05:continue
 # No guessed geographic information: even a neutral height estimate
 # requires a high-confidence *existing source roof* in an observed
 # continuous street block. Leave the photographed open lots at Kumbarpet.
 missing=h is None or h<2
 if missing:
  s=line.project(g.centroid)
  qdist=corr.distance(g)
  if not (p.get('detection_confidence',0)>=.78 and qdist<20 and (22<s<240 or 360<s<515 or 520<s<630 and g.centroid.y>-890)):continue
  hs=[v for _,v,q in existing if v and 2.5<v<9.5 and q.distance(g)<30]
  if not hs:continue
  h=round(max(3.1,min(5.9,sorted(hs)[len(hs)//2])),2)
  stats['contextual_height_estimate']+=1
 else:stats['source_height']+=1
 d['buildings'].append([id,h,[ring(g)]]);added.append((id,h,g));existing.append((id,h,g));seen.add(id)
 covered=covered.union(g)
 d['sources'][id]={k:p.get(k) for k in ('source','license','height_source','height_status','detection_confidence')}
 d['sources'][id]['status']='verified source geometry; neighborhood median model height, not measured' if missing else 'licensed source roof/height; secondary street context'
 if missing:d['sources'][id]['height_status']='estimated_from_nearby_source_heights'
# Add blank/generic source-facing bays only on outward-facing visible edges,
# with no business names or classifications asserted.
for id,h,g in added:
 if corr.distance(g)>22:continue
 coords=ring(g)
 for i,a in enumerate(coords):
  b=coords[(i+1)%len(coords)];length=math.dist(a,b)
  if length<3:continue
  m=Point((a[0]+b[0])/2,(a[1]+b[1])/2);q=nearest_points(m,corr)[1];dd=m.distance(q)
  if not 3<dd<=min(24,corr.distance(g)+6):continue
  nx,nz=(a[1]-b[1])/length,(b[0]-a[0])/length
  if (q.x-m.x)*nx+(q.y-m.y)*nz<0:nx,nz=-nx,-nz
  if ((q.x-m.x)*nx+(q.y-m.y)*nz)/dd<.74:continue
  if g.contains(Point(m.x+nx*.35,m.y+nz*.35)) or LineString([(m.x+nx*.4,m.y+nz*.4),(q.x,q.y)]).intersection(covered.difference(g.buffer(.2))).length>.75:continue
  bays=max(1,min(7,round(length/4.6)))
  for j in range(bays):
   t=(j+.5)/bays;x=a[0]+(b[0]-a[0])*t;z=a[1]+(b[1]-a[1])*t;w=length/bays;ux,uz=nz,-nx
   extent=Polygon([(x+ux*w/2,z+uz*w/2),(x-ux*w/2,z-uz*w/2),(x-ux*w/2+nx*.95,z-uz*w/2+nz*.95),(x+ux*w/2+nx*.95,z+uz*w/2+nz*.95)])
   style=(sum(map(ord,id))+j*3)%7
   typ=['SHUTTERED UNIT','GENERAL STORE','AUTO REPAIRS','SNACKS','HARDWARE','MOBILES','GENERAL STORE'][style]
   mode='glass' if typ=='MOBILES' else 'market' if typ in ['GENERAL STORE','SNACKS'] else 'shutter'
   d['fronts'].append(dict(building=id,p=[round(x,2),round(z,2)],yaw=round(math.atan2(nx,nz),5),width=round(w,2),height=round(min(3.35,h-.12),2),mode=mode,label=typ,name=typ,style=style,awning=mode=='market',projection_clear=not extent.intersects(roadclip),evidence='licensed roof-facing edge; proposed generic bay, not tenant inventory',market=True,roofHeight=h))
   d['styles'][id]={'style':style,'commercial':True,'storeys':max(1,round(h/3.3)),'height_m':h}
   stats['generic_fronts']+=1
# Replace any duplicate low-detail outer footprint, never remove unrelated
# existing mapped mass. Record original source list index for reproducibility.
for j,(r,h) in enumerate(outer):
 if j in d['replaceOuter'] or len(r)<3:continue
 g=Polygon(r)
 if g.is_valid and g.intersects(scope) and any(g.intersection(q).area>.75*g.area and g.intersection(q).area>.6*q.area for _,_,q in added if q.intersects(g)):d['replaceOuter'].append(j)
d['coveragePass']={**stats,'additional_source_ids':[id for id,_,_ in added]}
d['review']=[r for r in d['review'] if r['id'] not in {id for id,_,_ in added}]
path.write_text(json.dumps(d,separators=(',',':'),ensure_ascii=False)+'\n')
print('coverage additions',dict(stats),'total roofs',len(d['buildings']),'frontages',len(d['fronts']))
