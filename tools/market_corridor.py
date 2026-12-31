"""Build the MB Road commercial first row from the existing licensed city archive.
No photographic pixels or proprietary map vector data are copied into the game.
Street-view observations inform facade typologies; points are not tenant surveys.
"""
import json,zipfile,sys,math
from pathlib import Path
from collections import Counter
from shapely.geometry import Polygon,Point,LineString,shape
from shapely.ops import transform,nearest_points
from shapely import union_all
def load(p):return json.loads(Path('public',p).read_text())
def local(x,y): return ((x-78.12648)*108300,(13.1322-y)*111200)
def ring(g):return [[round(x,2),round(y,2)] for x,y in g.exterior.coords[:-1]]
def pt(p):return [round(p.x,2),round(p.y,2)]
def dist(a,b):return math.dist(a,b)
roads,_,_,outer=load('kolar.json')
p1=next(r[1] for r in roads if r[4]=='133159111')
p2=next(r[1] for r in roads if r[4]=='792443180')
p1=p1[p1.index([345.9,-523.8]):p1.index([752.1,-882.5])+1]
p2=p2[p2.index([757.8,-877.2]):p2.index([351.9,-521.1])+1][::-1]
line=LineString(p1); corridor=union_all([line,LineString(p2)])
sidePath=next(r[1] for r in roads if r[4]=='792185986')[:6]
sideLine=LineString(sidePath)
area=corridor.buffer(42).union(sideLine.buffer(23))
roadclip=union_all([LineString(r[1]).buffer(r[2]/2+.42,cap_style=2) for r in roads if LineString(r[1]).intersects(area.buffer(20))])
gang=load('landmarks/gangamma-temple.json');station=Polygon(load('landmarks/ksrtc-layout.json')['boundary'])
theatre='overture:eedb4359-9242-4d28-92b5-92fddcf9c187'
riti='overture:6b54ec20-ccfb-49f9-8b9d-4b23410a104b'
honda='overture:99291216-abe7-463e-8c78-693bf86c69ae'
jawa='overture:572c9e7f-1c60-4932-923a-f5185f833e93'
special=[Polygon(gang['ring']),Polygon(gang['jamia']['ring']),station]
custom={gang['buildingId'],gang['jamia']['buildingId'],theatre}|{r['id'] for r in gang['jamia'].get('rearSections',[])}
# Existing full-detail roof IDs remain the authority; no duplicates.
existing=[]
for p in ['pilot/buildings.json','mission1/street.json','mission1/street-detail-roofs.json','landmarks/antaragange-context.json','landmarks/amarapete-context.json','landmarks/gangamma-temple.json']:
 d=load(p);bs=d if isinstance(d,list) else d.get('buildings',d.get('context',[]))
 for id,h,rs in bs:
  if len(rs[0])>=3:
   g=Polygon(rs[0])
   if g.is_valid and g.intersects(area):existing.append((id,h,g))
existingIds={i for i,_,_ in existing}
source=zipfile.ZipFile(sys.argv[1])
roofData=json.load(source.open('KOLAR_DIGITAL_TWIN/geography/buildings.geojson'))['features']
new=[];selected=list(existing);review=[];sources={};cinema=None
for f in roofData:
 id=f['id'];g=transform(local,shape(f['geometry']));h=f['properties'].get('height_m')
 if id==theatre:
  cinema={'id':id,'ring':ring(g),'sourceHeight':h,'center':[647,-916.15],'road':[641.6,-883.3]};special.append(g);continue
 if id==riti:
  full=ring(g)
  g=g.difference(roadclip.buffer(.20))
  if g.geom_type=='MultiPolygon':g=max(g.geoms,key=lambda p:p.area)
  assert g.geom_type=='Polygon' and g.area>85
 if id in existingIds or id in custom or g.geom_type!='Polygon' or not g.is_valid or g.area<9 or not area.covers(g.centroid):continue
 if any(g.intersection(q).area>g.area*.4 for q in special):continue
 if not h or h<2 or roadclip.intersection(g).area>max(.55,g.area*.015):
  review.append({'id':id,'reason':'height/road conflict','ring':ring(g)});continue
 if any(g.intersection(q).area>g.area*.45 for _,_,q in selected):continue
 selected.append((id,h,g));new.append([id,h,[ring(g)]]);sources[id]={k:f['properties'].get(k) for k in ('source','license','height_source','height_status','detection_confidence')}
 if id==riti:
  sources[id]['originalRing']=full;sources[id]['status']='Jan 2023 storefront verified; roof clipped away from mapped service lane'
assert cinema
# The street-view samples corroborate dense built-up rows near the bus
# stop and the theatre, with an intermittent open plot near Kumbarpet.
# Preserve the review status of these roofs. Only candidates with a source
# height, near the road, and no conflict or existing overlap are adopted
# in these bounded observed strips. Exclude the observed open plot zones.
corroborated=[]
for f in json.load(source.open('KOLAR_DIGITAL_TWIN/validation/uncertain_buildings.geojson'))['features']:
 prop=f['properties'];id=f['id'];h=prop.get('height_m')
 if id==jawa:
  g=transform(local,shape(f['geometry']))
  g=g.difference(roadclip.buffer(.20))
  if g.geom_type=='MultiPolygon':g=max(g.geoms,key=lambda p:p.area)
  if g.geom_type=='Polygon' and g.area>25 and not any(g.intersection(q).area>.16*g.area for _,_,q in selected):
   h=4.0;selected.append((id,h,g));new.append([id,h,[ring(g)]])
   sources[id]={k:prop.get(k) for k in ('source','license','height_source','height_status','detection_confidence')}
   sources[id]['status']='official dealer and public photo corroborated; approximate single-floor 4m height, review candidate roof'
   corroborated.append(id)
  continue
 if id in existingIds or id in custom or not h or h<2.7 or (prop.get('detection_confidence') or 0)<.64:continue
 if any(not x.startswith('confidence_below') for x in prop.get('review_reasons',[])):continue
 g=transform(local,shape(f['geometry']))
 if g.geom_type!='Polygon' or not g.is_valid or g.area<11 or corridor.distance(g)>17 or not area.covers(g.centroid):continue
 x,z=g.centroid.x,g.centroid.y;chain=line.project(g.centroid)
 # 179 SH99: densely built both sides northbound. 45 MB Road: visual
 # sample shows a vacant plot on west and east, so don't fill them.
 # Cinema vicinity: dense commercial frontage on south/right near junction.
 if not (25<chain<240 or 350<chain<510 or 515<chain<630 and z>-890):continue
 if 250<chain<350:continue
 if any(g.intersection(q).area>.2*g.area for q in special):continue
 if roadclip.intersection(g).area>max(.4,g.area*.01):continue
 if any(g.intersection(q).area>.16*g.area for _,_,q in selected):continue
 selected.append((id,h,g));new.append([id,h,[ring(g)]])
 sources[id]={k:prop.get(k) for k in ('source','license','height_source','height_status','detection_confidence')}
 sources[id]['status']='review_only_source_roof; built street segment visually corroborated, individual footprint unverified'
 corroborated.append(id)
replaced=[]
for j,(r,h) in enumerate(outer):
 if len(r)<3:continue
 g=Polygon(r)
 if not g.is_valid or not g.intersects(area):continue
 if any(g.intersection(q).area>.72*g.area and g.intersection(q).area>.57*q.area for _,_,q in selected if q.intersects(g)) or g.intersection(special[-1]).area>g.area*.6:replaced.append(j)
allroof=union_all([q for _,_,q in selected]+special+[Polygon(r) for j,(r,h) in enumerate(outer) if j not in replaced and len(r)>=3 and Polygon(r).is_valid and Polygon(r).intersects(area)])
# Don't overwrite the approved places or the pre-existing station frontages.
blocked={f['building'] for f in load('mission1/street-detail-fronts.json')['fronts']}|{f['building'] for f in load('landmarks/antaragange-context.json')['fronts']}|{f['building'] for f in gang.get('contextFronts',[])}|custom
pois=[];cats={'restaurant':'MEALS','indian_restaurant':'DARSHINI','mobile_phone_store':'MOBILES','electronics_store':'ELECTRONICS','automotive_repair':'AUTO REPAIRS','automotive_service':'AUTO SERVICE','motorcycle_dealer':'MOTORCYCLE SHOWROOM','jewelry_store':'JEWELLERY','mens_clothing_store':'MENSWEAR','furniture_store':'FURNITURE','furniture_manufacturer':'FURNITURE','home_goods_store':'HOMEWARE','pharmacy':'MEDICALS','hospital':'CLINIC','bank':'BANK','bank_or_credit_union':'BANK','credit_union':'FINANCE','food_and_beverage_store':'BAKERY','grocery_store':'GROCERIES','hardware_store':'HARDWARE','gym':'FITNESS'}
for group in ('permissive','apache'):
 for f in json.load(source.open(f'KOLAR_DIGITAL_TWIN/places/{group}/overture_places_{group}_city.geojson'))['features']:
  g=shape(f['geometry']);prop=f['properties'];cat=prop.get('taxonomy',{}).get('primary') or prop.get('basic_category')
  if g.geom_type!='Point' or cat not in cats:continue
  p=Point(local(g.x,g.y))
  if corridor.distance(p)>35:continue
  pois.append({'id':f['id'],'p':pt(p),'type':cats[cat],'license':prop.get('license'),'table':group})
# Use long coherent facade runs, permit geometry only where it faces road and
# has a clear sightline. Mapped front edge widths, not inferred shop counts.
fronts=[];styles={}
fallback=['GENERAL STORE','MOBILES','AUTO REPAIRS','MEALS','HARDWARE','MENSWEAR','ELECTRICALS','BAKERY','TAILORS','MEDICALS','SHUTTERED UNIT','HOMEWARE']
for id,h,g in selected:
 if id in blocked or not h or h<2.5 or corridor.distance(g)>24:continue
 coords=ring(g);edges=[]
 for j,a in enumerate(coords):
  b=coords[(j+1)%len(coords)];L=dist(a,b)
  if L<2.4:continue
  mid=Point((a[0]+b[0])/2,(a[1]+b[1])/2);q=nearest_points(mid,corridor)[1];offset=mid.distance(q)
  if not 2.85<offset<=min(24,g.distance(corridor)+6):continue
  nx,nz=(a[1]-b[1])/L,(b[0]-a[0])/L
  if ((q.x-mid.x)*nx+(q.y-mid.y)*nz)<0:nx,nz=-nx,-nz
  if ((q.x-mid.x)*nx+(q.y-mid.y)*nz)/offset<.66:continue
  if g.contains(Point(mid.x+nx*.3,mid.y+nz*.3)) or LineString([(mid.x+nx*.35,mid.y+nz*.35),(q.x,q.y)]).intersection(allroof.difference(g.buffer(.15))).length>.9:continue
  edges.append((a,b,L,nx,nz))
 if not edges:continue
 # Choose categories from licensed nearby mapped points; not a tenant match.
 nearest=sorted(pois,key=lambda p:g.distance(Point(p['p'])))
 cat=nearest[0]['type'] if nearest and g.distance(Point(nearest[0]['p']))<9 else None
 style=sum(ord(x) for x in id)%7
 for a,b,L,nx,nz in edges:
  count=1 if id in (riti,honda) else max(1,min(8,round(L/(6.8 if cat in ('ELECTRONICS','MOTORCYCLE SHOWROOM','FURNITURE') else 4.4))))
  for j in range(count):
   t=(j+.5)/count; x=a[0]+(b[0]-a[0])*t;z=a[1]+(b[1]-a[1])*t;w=L/count
   if corridor.distance(Point(x,z))<2.85:continue
   label=cat if cat and (count<3 or j==count//2) else fallback[(style*3+j+len(fronts))%len(fallback)]
   glass=label in ['ELECTRONICS','MOBILES','MOTORCYCLE SHOWROOM','MEDICALS','BANK','JEWELLERY','FITNESS','CLINIC']
   mode='glass' if glass else 'textile' if label in ['MENSWEAR','TAILORS'] else 'wood' if label=='FURNITURE' else 'shutter' if label=='SHUTTERED UNIT' or (j+style)%6==0 else 'market'
   ux,uz=nz,-nx;extent=Polygon([(x+ux*w/2,z+uz*w/2),(x-ux*w/2,z-uz*w/2),(x-ux*w/2+nx*1.05,z-uz*w/2+nz*1.05),(x+ux*w/2+nx*1.05,z+uz*w/2+nz*1.05)])
   clear=not extent.intersects(roadclip)
   fronts.append({'building':id,'p':[round(x,2),round(z,2)],'yaw':round(math.atan2(nx,nz),5),'width':round(w,2),'height':round(min(3.35,h-.1),2),'mode':mode,'label':label,'name':label,'style':style,'awning':not glass and (j+style)%3!=0,'projection_clear':clear,'evidence':'source-facing roof; inferred storefront type','market':True,'roofHeight':h})
   styles[id]={'style':style,'commercial':True,'storeys':max(1,round(h/3.3)),'height_m':h}
# Observed dated signage, approximate assignment by closest visible block,
# with a constrained side and road-chainage rather than claiming a survey.
# A named sign is used only if it can be attached to a compatible roof.
named=[
 ('BS MOBILES','MOBILES',[650,-865],25,'glass'),('CITY MEHFIL','MEALS',[682,-863],28,'market'),
 ('ZAIN AUTOMOBILES','AUTO REPAIRS',[447,-790],35,'market'),('ASHOK ELECTRICALS','ELECTRICALS',[439,-776],35,'market'),
 ('CITY LINKS','AUTO SERVICE',[410,-793],35,'market'),('JUST BAKE','BAKERY',[406,-746],27,'glass'),
 ('SARALA MOBILES','MOBILES',[394,-662],36,'glass'),
 ('SRI KAUSTHUBH HONDA','MOTORCYCLE SHOWROOM',[490,-902],16,'glass'),('MOON STAR HOTEL','MEALS',[495,-876],18,'market'),('UNILET APPLIANCES','ELECTRONICS',[509,-877],18,'glass'),('METRO HOTEL','MEALS',[485,-873],18,'market'),
 ('SARAVANA ENTERPRISES TVS','MOTORCYCLE SHOWROOM',[446,-901],40,'glass'),
 ('REDDY ELECTRONICS','ELECTRONICS',[424,-828],32,'glass'),
 ('PRAJA ENTERPRISES','PAINTS',[637,-866],34,'glass'),
 ('CITY HOTEL','MEALS',[621,-865],35,'market'),
 ('MEDPLUS','MEDICALS',[360,-612],28,'glass'),('AIRTEL STORE','MOBILES',[437,-753],22,'glass'),('PAI MOBILES','MOBILES',[400,-757],23,'glass')]
# Some coordinates are indicative estimates from visual relative location.
# Prevent assigning a shop to the opposite side when uncertainty is large.
used=set();matched=[]
for name,label,target,maxd,mode in named:
 candidates=[(dist(f['p'],target),i,f) for i,f in enumerate(fronts) if i not in used and dist(f['p'],target)<maxd and (f['p'][0]-target[0])**2+(f['p'][1]-target[1])**2<maxd**2]
 if not candidates:continue
 _,i,f=min(candidates,key=lambda v:v[0]+(0 if v[2]['mode']==mode else 5))
 if dist(f['p'],target)>maxd*.85:continue
 f.update(name=name,label=label,mode=mode,evidence='dated street-view or independently listed business; approximate storefront association')
 used.add(i);matched.append({'name':name,'p':f['p'],'building':f['building']})
# Choose small lane-facing apron furniture from first row. The renderer adds
# no off-road object unless the complete footprint clears nearby carriageways.
# The corner jewellery shop is directly identifiable in Jan 2023 imagery.
# Preserve one long fascia across the source footprint, rather than multiple
# imaginary tenants. Honda is likewise one coordinated showroom frontage.
for id,name,label in [(riti,'MANAPPURAM RITI JEWELLERS','JEWELLERY'),(honda,'SRI KAUSTHUBH HONDA','MOTORCYCLE SHOWROOM'),(jawa,'JAWA YEZDI · AFFINE AUTOMOTIVES','MOTORCYCLE SHOWROOM')]:
 cand=[f for f in fronts if f['building']==id]
 if not cand:
  g=next((q for rid,h,q in selected if rid==id),None)
  if g is None:continue
  # source south edge faces main road, clip preserved the street frontage
  a,b=max(zip(ring(g),ring(g)[1:]+ring(g)[:1]),key=lambda e:(e[0][1]+e[1][1])*.5 if dist(*e)>3 else -9999)
  L=dist(a,b);nx,nz=(a[1]-b[1])/L,(b[0]-a[0])/L
  if nz<0:nx,nz=-nx,-nz
  p=[round((a[0]+b[0])/2,2),round((a[1]+b[1])/2,2)]
  f={'building':id,'p':p,'yaw':round(math.atan2(nx,nz),5),'width':round(L,2),'height':3.05,'roofHeight':4.0 if id==jawa else 6.11,'market':True,'projection_clear':False,'style':4,'awning':False}
  fronts.append(f)
 else:
  f=max(cand,key=lambda f:f['width'])
 frontIds={id}
 fronts=[q for q in fronts if q['building']!=id or q is f]
 f.update(name=name,label=label,mode='glass',evidence='official dealer and photograph; approximate source envelope' if id==jawa else 'direct Jan 2023 storefront reference, approximate source envelope',signature='riti' if id==riti else 'jawa' if id==jawa else 'honda',awning=False)
 styles[id]={'style':4,'commercial':True,'storeys':2,'height_m':f['roofHeight']}
 matched=[r for r in matched if r['building']!=id and r['name']!=name]
 matched.append({'name':name,'p':f['p'],'building':id})
median=[]
op=LineString(p2)
# Unit-length black/yellow concrete center divider, as visible in both years.
# Keep any piece whose full polygon is separated from all mapped asphalt.
for j in range(12,int(line.length)-39):
 a=line.interpolate(j);b=line.interpolate(j+1.02)
 def mid(q):
  r=nearest_points(q,op)[1]
  return [(q.x+r.x)/2,(q.y+r.y)/2],q.distance(r)
 A,wa=mid(a);B,wb=mid(b)
 if min(wa,wb)<5.5 or max(wa,wb)>11 or dist(A,B)<.55:continue
 segment=LineString([A,B]).buffer(.31,cap_style=2)
 if segment.intersects(roadclip):continue
 median.append([list(map(lambda x:round(x,2),A)),list(map(lambda x:round(x,2),B))])
burialPoint=Point(420.36,-1025.89)
# Road-oriented conservative scenic envelope, not circular/artificial
# plot and not a traced commercial map parcel. Clipped to actual source
# roofs and the OSM side road below.
burialArea=Polygon([(402,-998),(427,-994),(443,-1003),(448,-1018),(445,-1045),(430,-1057),(407,-1056),(391,-1041),(393,-1020)])
otherRoof=[]
for f in roofData:
 g=transform(local,shape(f['geometry']))
 if g.is_valid and g.geom_type=='Polygon' and g.distance(burialPoint)<45:otherRoof.append(g.buffer(1.25))
burialRoads=union_all([LineString(r[1]).buffer(r[2]/2+2) for r in roads if LineString(r[1]).distance(burialPoint)<65])
burialArea=burialArea.difference(union_all([burialRoads,*otherRoof]))
if burialArea.geom_type=='MultiPolygon':burialArea=max(burialArea.geoms,key=lambda g:g.area)
assert burialArea.geom_type=='Polygon' and burialArea.area>600
# Not a grave inventory: small representative visible graves inside a
# conservative open-ground patch; trees and generic markers honor reference.
graves=[];trees=[]
# Scenic canopy clusters around three open-ground areas instead of a
# mathematically straight row. Keep exact tree/grave counts unspecified.
for i,(x,z) in enumerate([(405,-1041),(410,-1038),(434,-1036),(439,-1032),(418,-1015),(423,-1013),(403,-1019),(427,-1047),(444,-1022),(413,-1049),(400,-1029),(405,-1032),(433,-1012),(437,-1017),(433,-1051),(410,-1007),(417,-1001),(439,-1041)]):
 if burialArea.buffer(-1.4).covers(Point(x,z)):trees.append([x,z,5+i%4,2.2+(i%4)*.35])
for i in range(14):
 for j in range(12):
  off=lambda n:math.sin(n*17.421+5.77)*.46
  x=396+i*3.55+off(i*9+j)+(.7 if j%2 else 0);z=-1049+j*3.90+off(j*7+i)
  q=Point(x,z)
  if burialArea.buffer(-1.9).covers(q) and all(dist((x,z),t[:2])>t[3]+.75 for t in trees) and (i*7+j*11)%9!=0:graves.append([round(x,2),round(z,2)])
burial={'center':pt(burialPoint),'ring':ring(burialArea),'graves':graves,'canopy':trees,'status':'Conservative approximate scene envelope centred on publicly listed burial ground; exact plot boundaries, grave positions, tree counts and orientation unverified'}
data={'burialGround':burial,'medianPieces':median,'route':p1,'opposite':p2,'buildings':new,'sources':sources,'review':review,'corroborated':corroborated,'replaceOuter':replaced,'fronts':fronts,'styles':styles,'pois':pois,'named':matched,'theatre':cinema,'median':[],'billboards':[],'corridorWidth':25,'scope':[],'tileScale':.5}
Path('public/landmarks/market-corridor.json').write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n')
print('length',round(line.length),'new roofs',len(new),'visible fronts',len(fronts),'source buildings',len(styles),'named',len(matched),'review-candidates accepted as approximate',len(corroborated),'review left out',len(review),'replace',len(replaced));print(*matched,sep='\n')
