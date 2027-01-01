"""Street-view supported *approximate* continuous roadside buildings.
No copied map pixels or asserted survey geometry. Existing licensed roofs are
never shifted. Generate bounded exterior shell opportunities only in visually
built-up sections, leave mapped side roads and observed open yards.
Run from approved source root, only once.
"""
import json,math,sys,zipfile
from pathlib import Path
from shapely.geometry import Polygon,LineString,Point,shape
from shapely.ops import substring,nearest_points,transform
from shapely import union_all
def load(p):return json.loads(Path('public',p).read_text())
def rr(g):return [[round(x,3),round(z,3)] for x,z in g.exterior.coords[:-1]]
def xy(p):return (p.x,p.y)
path=Path('public/landmarks/market-corridor.json');d=load('landmarks/market-corridor.json')
assert 'streetwallPass' not in d
roads,_,_,outer=load('kolar.json')
paths=[LineString(d['route']),LineString(d['opposite'])]
line=substring(paths[0],0,402.3);other=substring(paths[1],0,402.3);corr=union_all([line,other]);scope=corr.buffer(58)
roadclip=union_all([LineString(r[1]).buffer(r[2]*.5+.85,cap_style=1,join_style=1) for r in roads if LineString(r[1]).intersects(scope.buffer(12))])
station=Polygon(load('landmarks/ksrtc-layout.json')['boundary'])
existing=[]
for p in ['pilot/buildings.json','mission1/street.json','mission1/street-detail-roofs.json','landmarks/antaragange-context.json','landmarks/amarapete-context.json','landmarks/gangamma-temple.json','landmarks/market-corridor.json']:
 x=load(p);bs=x if isinstance(x,list) else x.get('buildings',x.get('context',[]))
 for id,h,rs in bs:
  if len(rs[0])<3:continue
  g=Polygon(rs[0])
  if g.is_valid and g.intersects(scope):existing.append((id,h,g))
for i,(r,h) in enumerate(outer):
 if i in d['replaceOuter'] or len(r)<3:continue
 g=Polygon(r)
 if g.is_valid and g.intersects(scope):existing.append(('outer:'+str(i),h,g))
covered=union_all([g for _,_,g in existing]+[station])
before=covered
new_ids=[];front_ids=[];source_ids=[];new=[]
def add_roof(id,g,h,source):
 global covered
 assert g.is_valid and g.geom_type=='Polygon' and not g.interiors
 g=Polygon(rr(g))
 assert g.intersection(roadclip).area<.015
 d['buildings'].append([id,h,[rr(g)]])
 d['sources'][id]=source;d['styles'][id]={'style':sum(map(ord,id))%7,'commercial':True,'storeys':max(1,round(h/3.4)),'height_m':h}
 existing.append((id,h,g));covered=covered.union(g);new.append((id,h,g));new_ids.append(id)
# Two accepted licensed archival roof records beyond earlier 33 m cutoff.
# No review-only records promoted.
if len(sys.argv)>1:
 archive=zipfile.ZipFile(sys.argv[1])
 def local(lon,lat):return ((lon-78.12648)*108300,(13.1322-lat)*111200)
 wanted={'overture:0cb62d17-3f13-4c2c-8a11-069f9ced240a','overture:0086a3dd-f675-4f00-bb1f-a41e9a7d4e87'}
 for f in json.load(archive.open('KOLAR_DIGITAL_TWIN/geography/buildings.geojson'))['features']:
  if f['id'] not in wanted:continue
  g=transform(local,shape(f['geometry']));candidate=g.difference(roadclip).difference(covered.buffer(.15))
  if candidate.geom_type=='MultiPolygon':candidate=max(candidate.geoms,key=lambda x:x.area)
  if candidate.geom_type!='Polygon' or not candidate.is_valid or candidate.interiors or candidate.area<g.area*.78:continue
  p=f['properties'];h=round(p.get('height_m') or 4.2,2)
  add_roof(f['id'],candidate,h,{**{k:p.get(k) for k in ['source','license','height_status','height_source','height_method','detection_confidence']},'source_geometry_class':'accepted','status':'accepted archive roof from 35m back; clearance clipped; height estimate, not surveyed','originalRing':rr(g),'retained_area_fraction':round(candidate.area/g.area,3)})
  source_ids.append(f['id'])
# 2023 observations + 2027-displayed satellite roof rows. These spans identify
# apparent built frontage on each side, never imply cadastral outlines. World
# distances are local projections of observed rows, and coverage is approximate.
# Preserve genuine empty yards at Kumbarpet and tree/apron near bus stop.
spans=[[(53,83),(94,190),(200,250),(308,374),(380,393)],
       [(6,47),(61,78),(83,173),(183,244),(277,301),(309,369)]]
def frame(side,s):
 l=paths[side];p=l.interpolate(s);a=l.interpolate(max(0,s-.5));b=l.interpolate(s+.5);dx,dz=b.x-a.x,b.y-a.y;L=math.hypot(dx,dz);n=(-dz/L,dx/L)
 q=nearest_points(p,paths[1-side])[1]
 if (q.x-p.x)*n[0]+(q.y-p.y)*n[1]>0:n=(-n[0],-n[1])
 return p,n
def pos(side,s,offset):
 p,n=frame(side,s);return (p.x+n[0]*offset,p.y+n[1]*offset)
def ray_hits(g,side,s,depth=12.5):return LineString([pos(side,s,3.9),pos(side,s,depth)]).intersects(g)
def runs(side,lo,hi):
 marks=[];step=1.0
 for i in range(math.ceil(lo),math.floor(hi)+1):
  p,n=frame(side,i)
  # no known roof on close-road ray, and no crossing road in its footprint
  ray=LineString([pos(side,i,5.75),pos(side,i,12.5)])
  if ray.intersects(covered.buffer(.22)) or ray.intersects(roadclip):continue
  marks.append(i)
 result=[]
 for v in marks:
  if not result or v>result[-1][-1]+1:result.append([v])
  else:result[-1].append(v)
 return [(max(lo,x[0]-.4),min(hi,x[-1]+.4)) for x in result if x[-1]-x[0]>=3]
def add_front(id,h,g,side,s):
 coords=rr(g);best=None
 for i,a in enumerate(coords):
  b=coords[(i+1)%len(coords)];L=math.dist(a,b)
  if L<2.7:continue
  m=Point((a[0]+b[0])/2,(a[1]+b[1])/2)
  q=nearest_points(m,paths[side])[1];off=m.distance(q)
  nx,nz=(a[1]-b[1])/L,(b[0]-a[0])/L
  if (q.x-m.x)*nx+(q.y-m.y)*nz<0:nx,nz=-nx,-nz
  if off>16 or off<3.5 or ((q.x-m.x)*nx+(q.y-m.y)*nz)/off<.72:continue
  if g.contains(Point(m.x+nx*.2,m.y+nz*.2)):continue
  if LineString([(m.x+nx*.25,m.y+nz*.25),xy(q)]).intersection(covered.difference(g.buffer(.15))).length>.55:continue
  if not best or L>best[0]:best=(L,a,b,nx,nz)
 if not best:return
 L,a,b,nx,nz=best
 count=max(1,round(L/4.8));base=sum(map(ord,id))%7
 for j in range(count):
  t=(j+.5)/count;p=[round(a[0]+(b[0]-a[0])*t,3),round(a[1]+(b[1]-a[1])*t,3)]
  w=L/count
  mode=['glass','market','shutter','glass','market','glass','shutter'][(base+j)%7]
  ux,uz=nz,-nx
  ext=Polygon([(p[0]+ux*w*.45,p[1]+uz*w*.45),(p[0]-ux*w*.45,p[1]-uz*w*.45),(p[0]-ux*w*.45+nx*.85,p[1]-uz*w*.45+nz*.85),(p[0]+ux*w*.45+nx*.85,p[1]+uz*w*.45+nz*.85)])
  clear=not ext.intersects(roadclip) and not ext.intersects(covered.difference(g.buffer(.15)))
  d['fronts'].append({'building':id,'p':p,'yaw':round(math.atan2(nx,nz),5),'width':round(w,2),'height':round(min(3.42,h-.1),2),'mode':mode,'label':'UNLABELLED FRONTAGE','name':'','style':base,'awning':mode=='market','projection_clear':clear,'evidence':'visually corroborated built roadside interval; modeled exterior, no individual tenant asserted','unlabelled':True,'market':True,'roofHeight':h,'streetwall':True})
  front_ids.append(id)
for side,segments in enumerate(spans):
 for lo,hi in segments:
  for a,b in runs(side,lo,hi):
   L=b-a
   n=max(1,round(L/8.5))
   for j in range(n):
    aa=a+j*L/n+.15;bb=a+(j+1)*L/n-.15
    seed=int(aa*10)+side*891
    depth=8.5+(seed%5)*.65
    offset=5.8+(seed%3)*.43
    footprint=Polygon([pos(side,aa,offset),pos(side,bb,offset),pos(side,bb,offset+depth),pos(side,aa,offset+depth)])
    if not footprint.is_valid:continue
    g=footprint.difference(roadclip).difference(covered.buffer(.22))
    if g.geom_type=='MultiPolygon':g=max(g.geoms,key=lambda q:q.area)
    if g.geom_type!='Polygon' or g.interiors or g.area<22 or g.area<footprint.area*.64:continue
    # keep usable road-facing minimum footprint; do not place rear slivers
    if g.distance(paths[side])>8.1:continue
    h=[4.0,6.7,7.3,5.6,8.6,6.1,7.0][(seed//7)%7]
    id='visual-mb-2023:'+str(side)+':'+str(int(aa*10))
    add_roof(id,g,h,{'source':'original architectural interpretation from Jan 2023 street-level observations and visually inspected aerial roof rows; game road coordinates from OSM','license':'original game geometry; source streets under existing ODbL attribution','source_geometry_class':'visual_streetwall_approximation','status':'approximate exterior massing only; not a surveyed or licensed individual roof polygon','observedSpan':[lo,hi],'side':side,'modelChainage':[round(aa,2),round(bb,2)]})
    add_front(id,h,g,side,(aa+bb)/2)
# Known named storefronts: select facing bay nearest observed chain/side,
# not blindly nearest anywhere. Named associations remain approximate.
# Quantitative positions from visible labels relative to existing road anchors.
names=[
 ('PHONORANGE','MOBILES',1,44,11,'Map label beside Poorvika; official PhonoRange locator'),
 ('SANGEETHA GADGETS','MOBILES',0,93,15,'Map label on station-facing west row; official BLK Square outlet'),
 ('SARA MOBILES','MOBILES',1,111,15,'Map label east row; official MB Road locator'),
 ('APOLLO PHARMACY','MEDICALS',0,151,15,'Clear green sign in Jan 2023 Street View; official Santhe Gate branch'),
 ('ROYAL FURNITURES','FURNITURE',0,163,18,'Red tall glazed facade and vertical sign seen Jan 2023; map label'),
 ('ROYAL PLYWOOD & CERAMICS','HARDWARE',1,159,13,'January 2023 coils and hardware frontage; map label'),
 ('MI SERVICE CENTRE','MOBILES',1,194,12,'Map label near Santhe Gate; exact unit unverified'),
 ('AL MADEENA MEDICALS','MEDICALS',1,143,14,'Map label on central east row'),
 ('SURYA BAR & RESTAURANT','MEALS',1,128,14,'Map label central east row; 2023 red bar signage'),
 ('CITY GARAGE','AUTO REPAIRS',1,285,12,'Clear Jan 2023 sign beside Ashok/Zain near Kumbarpet'),
 ('B.S. ENTERPRISES','AUTO REPAIRS',1,315,13,'Map label north of Kumbarpet crossing'),
 ('HK FURNITURE','FURNITURE',0,332,14,'Map label north-west of Kumbarpet'),
 ('BAJAJ FINANCE','FINANCE',0,359,16,'Map label at northern commercial block')]
for name,label,side,ch,maxdist,evidence in names:
 opts=[]
 for f in d['fronts']:
  p=Point(f['p']);q=paths[side].project(p);otherDist=p.distance(paths[1-side]);thisDist=p.distance(paths[side])
  if f.get('signature') or (f['name'] and f['name']!=f['label'] and f['name']!='SHUTTERED UNIT') or thisDist>otherDist or abs(q-ch)>maxdist or thisDist>21 or f['width']<2.8:continue
  # keep business sign on correct local frontage, not on a side-facing wall
  target=paths[side].interpolate(q);tow=(target.x-p.x,target.y-p.y);yaw=f['yaw']
  if (tow[0]*math.sin(yaw)+tow[1]*math.cos(yaw))/max(0.1,thisDist)<.72:continue
  opts.append((abs(q-ch)+.15*thisDist,f))
 if not opts:continue
 f=min(opts,key=lambda x:x[0])[1];f.update(name=name,label=label,mode='glass' if label in ('MOBILES','MEDICALS','FURNITURE','FINANCE') else 'market',evidence=evidence+'; approximate source/scene bay association',unlabelled=False,streetwallNamed=True)
 d['named']=[q for q in d['named'] if q['name']!=name];d['named'].append({'name':name,'p':f['p'],'building':f['building'],'evidence':f['evidence']})
# Reddy: use the nearest existing east-facing source roof's west frontage
# just north of Kumbarpet. Actual Jan 2026 storefront exterior verified;
# public pin is at junction, so unit boundary remains approximate.
rid='overture:2a3be91d-2f9b-4e79-b2e2-5cb186869399'
record=next(b for b in d['buildings'] if b[0]==rid);a,b=record[2][0][:2]
w=math.dist(a,b);nx,nz=(a[1]-b[1])/w,(b[0]-a[0])/w
if nx>0:nx,nz=-nx,-nz
p=[round((a[0]+b[0])/2,3),round((a[1]+b[1])/2,3)]
d['fronts']=[f for f in d['fronts'] if f['building']!=rid]
f={'building':rid,'p':p,'yaw':round(math.atan2(nx,nz),5),'width':round(w,2),'height':3.55,'mode':'glass','label':'ELECTRONICS','name':'REDDY ELECTRONICS & HOME APPLIANCES','style':4,'awning':False,'projection_clear':True,'evidence':'January 2026 exterior photo: red fascia, orange-peach advertisement, alternating dark and silver metal cladding, broad glass and gray steps; near public Kumbarpet pin, association approximate','market':True,'roofHeight':record[1],'feature':'reddy','streetwallNamed':True}
d['fronts'].append(f);d['named'].append({'name':f['name'],'p':p,'building':rid,'evidence':f['evidence']})
d['styles'][rid]={**d['styles'][rid],'customStreetFacade':True}
coverage=[]
for side in range(2):
 for depth in [12,20]:
  prior=sum(1 for s in range(1,402) if ray_hits(before,side,s,depth))
  after=sum(1 for s in range(1,402) if ray_hits(covered,side,s,depth))
  coverage.append({'side':side,'depth':depth,'before_m':prior,'after_m':after})
# Existing median generator required a broad 0.45m shoulder *in addition*
# to the separator, leaving long bare strips even where 0.53m walls fit.
# Restore missing pieces only where the ACTUAL rendered lane widths permit
# them, keeping side junction openings. No navigation change.
def paved_width(r):
 if r[3]!='estimate':return r[2]
 if r[0] in ('motorway','trunk','primary','secondary'):return r[2]+(.36 if r[6] else .76)
 return r[2]
median_roads=union_all([LineString(r[1]).buffer(paved_width(r)*.5+.10,cap_style=1) for r in roads if LineString(r[1]).intersects(scope.buffer(10))])
physical_margin=union_all([LineString(r[1]).buffer(r[2]*.5+.51,cap_style=1) for r in roads if LineString(r[1]).intersects(scope.buffer(10))])
def median_point(j):
 q=paths[0].interpolate(j);k=nearest_points(q,paths[1])[1]
 return ((q.x+k.x)*.5,(q.y+k.y)*.5)
# Match the exact 1m index of the previous pieces rather than overlapping them.
have={int(round(paths[0].project(Point((a[0]+b[0])*.5,(a[1]+b[1])*.5))-.51)) for a,b in d['medianPieces']}
new_median=[]
for j in range(12,401):
 if j in have:continue
 a,b=median_point(j),median_point(j+1.02)
 if math.dist(a,b)<.55:continue
 seg=LineString([a,b]).buffer(.285,cap_style=2)
 if seg.intersects(median_roads):continue
 # Preserve original collision plan margin at both endpoints and centre.
 if LineString([a,b]).intersects(physical_margin):continue
 new_median.append([[round(v,2) for v in a],[round(v,2) for v in b]])
d['medianPieces'].extend(new_median);d['medianPieces'].sort(key=lambda ab:paths[0].project(Point(ab[0])))
d['streetwallPass']={'addedIds':new_ids,'acceptedSourceIds':source_ids,'approximateIds':[id for id in new_ids if id not in source_ids],'addedFacadeBays':len(front_ids),'medianSegmentsAdded':len(new_median),'coverage':coverage,'observedSpans':spans,'reservedOpenYard':'west 250–305m (except previously mapped buildings); east 245–276m observed yard and open junction; bus stand compound and tree buffer at 47–60m retained','sources':['Jan 2023 EpEWgM2tLxMa2KBtGhQonw, TwX0MZ9y2qaQ_-muAnKLug, m2f0QBNgO1jC5MFdsf21MA','aerial visual review at 13.1382,78.1301 and 13.1392422,78.1301; no imagery embedded','Reddy January 2026 user-contributed public exterior photo, pin 13.1394019,78.1305461']}
d['review']=[r for r in d['review'] if r['id'] not in source_ids]
path.write_text(json.dumps(d,separators=(',',':'),ensure_ascii=False)+'\n')
print(json.dumps(d['streetwallPass'],indent=2));print('names',[(f['name'],f['p']) for f in d['fronts'] if f.get('streetwallNamed')])
