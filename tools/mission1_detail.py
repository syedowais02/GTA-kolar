"""Source-based frontage expansion. Run from repo with ZIP and M1 evidence path.
No Street View geometry or pixels. Store source-derived roofs separately from
candidate shop associations, fictional labels and illustrative art directions.
Requires numpy, shapely 2, pyproj, Pillow, scipy.
"""
import json, sys, zipfile, subprocess, hashlib, math
from pathlib import Path
from collections import Counter
from shapely.geometry import Polygon, LineString, Point, shape
from shapely.ops import transform, nearest_points
from shapely import union_all, contains_xy, intersects_xy
import numpy as np
from PIL import Image
from pyproj import Transformer
from scipy.ndimage import label
def read(p):return json.loads(Path(p).read_text())
def save(p,d):Path(p).write_text(json.dumps(d,separators=(',',':'),ensure_ascii=False)+'\n')
def project(x,y):return (np.asarray(x)-78.12648)*108300,(13.1322-np.asarray(y))*111200
def ring(p):return [[round(x,2),round(y,2)] for x,y in p.exterior.coords[:-1]]
path=json.loads(subprocess.check_output(['node','--input-type=module','-e',"""import fs from 'node:fs';import {init,route} from './src/roads.js';import {home,station} from './src/drive.js';init(JSON.parse(fs.readFileSync('public/kolar.json'))[0]);console.log(JSON.stringify([home,...route(home,station)]))"""]))
line=LineString(path);area=line.buffer(62);road_data=read('public/kolar.json')[0]
artery=union_all([LineString(p) for t,p,w,s,id,*_ in road_data if id in ['133159111','792443180','172959137'] and len(p)>1]).intersection(area)
near_roads=[(LineString(p),w,id) for t,p,w,s,id,*_ in road_data if len(p)>1 and LineString(p).intersects(area.buffer(12))]
roadclip=union_all([g.buffer(w/2+.7,cap_style=2) for g,w,id in near_roads])
pilot=read('public/pilot/buildings.json');mission=read('public/mission1/street.json');old=mission['buildings']
terminal=read('public/landmarks/ksrtc-layout.json');station=Polygon(terminal['boundary'])
custom=set(b['id'] for b in terminal['buildings'])|{'osm:way/868202183','osm:way/510645556','osm:way/808433399','overture:a0a34224-bead-45ad-aa37-0459f2b2ac09','overture:305b57b1-bbe8-44b4-ba21-f0151a2867cc'}
custom.update(['overture:7d15df31-6b15-4b48-ac1f-f4321e3b3769','overture:229a26ca-9aa4-442f-9896-af65c074cabb'])
# Existing bank is a bespoke model; skip its face.
bank=Point(218.82,-365.08)
existing={b[0]:b for b in pilot+old}
outer_osm=[Polygon(r) for r,h in read('public/kolar.json')[3] if len(r)>3 and all(math.hypot(*p)>500 for p in r) and Polygon(r).intersects(area)]
buildings=[];meta={};review=[];stats=Counter();rendered=[]
for id,h,rings in existing.values():
 if len(rings[0])<3:continue
 g=Polygon(rings[0])
 if g.is_valid and g.intersects(area):
  rendered.append((id,h,g))
already=union_all([g for _,_,g in rendered]+outer_osm)
z=zipfile.ZipFile(sys.argv[1])
for f in json.load(z.open('KOLAR_DIGITAL_TWIN/geography/buildings.geojson'))['features']:
 g=transform(project,shape(f['geometry']))
 if not g.intersects(area):continue
 p=f['properties'];id=f['id']
 if id in existing or id in custom or g.intersection(station).area>g.area*.5 or g.intersection(already).area>g.area*.45:
  stats['existing_or_duplicate']+=1;continue
 if g.geom_type!='Polygon' or not g.is_valid:continue
 if g.intersection(roadclip).area>max(.5,.015*g.area):
  review.append({'id':id,'reason':'road_overlap','rings':[ring(g)]});stats['review_road']+=1;continue
 h=p.get('height_m')
 if not h:
  review.append({'id':id,'reason':'unknown_height','rings':[ring(g)]});stats['review_height']+=1;continue
 if not area.covers(g.centroid):continue
 buildings.append([id,h,[ring(g)]])
 meta[id]={k:p.get(k) for k in ['height_source','height_status','source','source_id','source_timestamp','sources','license','detection_confidence']}
 rendered.append((id,h,g));stats['added']+=1
# Find street-facing edges of source buildings, not arbitrary isolated
# facades. Visibility through other roofs must be clear. No new house mass.
visible=[]
allroof=union_all([g for _,_,g in rendered]+outer_osm)
def stable(id):return int(hashlib.sha256(id.encode()).hexdigest()[:8],16)
for id,h,g in rendered:
 if id in custom or not h or h<2.8 or g.intersects(station) or g.distance(bank)<5:continue
 coords=ring(g);max_front=min(38,line.distance(g)+10.5)
 for i,a in enumerate(coords):
  b=coords[(i+1)%len(coords)];L=math.dist(a,b)
  if L<3.15:continue
  mid=Point((a[0]+b[0])/2,(a[1]+b[1])/2);q=nearest_points(mid,artery if line.project(mid)<740 else line)[1]
  d=mid.distance(q)
  if d>max_front or d<3 or line.project(mid)>810:continue
  yaw=math.atan2(a[1]-b[1],b[0]-a[0]); n=np.array([math.sin(yaw),math.cos(yaw)]);p=np.array(mid.coords[0]);target=np.array(q.coords[0]);face=np.dot(target-p,n)/d
  if abs(face)<.65:continue
  if face<0:yaw+=math.pi;n=-n
  if g.contains(Point(p+n*.4)):continue
  # Only visible from the public street; skip a roof hidden behind others.
  los=LineString([p+n*.35,target])
  if los.intersection(allroof.difference(g.buffer(.10))).length>1.3:continue
  bays=max(1,min(6,round(L/4.5)))
  for j in range(bays):
   f=(j+.5)/bays;x=a[0]+(b[0]-a[0])*f;y=a[1]+(b[1]-a[1])*f
   w=L/bays
   if w<=3.0:continue
   pp=Point(x,y);chain=line.project(pp);distance=artery.distance(pp)
   visible.append({'building':id,'p':[round(x,2),round(y,2)],'yaw':round(yaw,5),'width':round(w,2),'height':round(min(3.05,h-.10),2),'metres':round(chain,1),'offset':round(distance,2),'ref':None})
# Anonymous POIs only from previous licensed reference extract. Place points
# do not prove exact shop doorway: candidate association, no brand names.
places=[]
for n in ['features.geojson','geometry/features-shops-cdla-cc0.geojson','geometry/features-shops-apache.geojson']:
 for f in read(Path(sys.argv[2])/n)['features']:
  if str(f.get('id','')).startswith('SHOP-') and f['geometry']['type']=='Point':places.append(f)
categories={'shopping':'GENERAL STORE','clinic':'CLINIC','restaurant':'MEALS','atm':'ATM','financial_service':'FINANCE','professional_service':'SERVICES','property_management':'PROPERTY OFFICE','pharmacy':'MEDICAL STORE','electronics_store':'ELECTRONICS','credit_union':'CREDIT SOCIETY','florist':'FLOWERS','guest_house':'LODGE','bookstore':'BOOK SHOP','jewelry_store':'JEWELS','agricultural_cooperative':'AGRI SUPPLIES','hardware_store':'HARDWARE','bank':'BANK','agricultural_service':'AGRI SUPPLIES','ice_cream_shop':'ICE CREAM','hospital':'CLINIC','fast_food_restaurant':'SNACKS','industrial_equipment_manufacturer':'TOOLS','indian_restaurant':'MEALS','lodge':'LODGE','bank_or_credit_union':'BANK','stock_and_bond_broker':'FINANCE','bakery':'BAKERY','auto_dealer':'MOTORS','mobile_phone_shop':'MOBILE STORE','grocery_store':'GROCERY'}
assignments=[]
for f in sorted(places,key=lambda f:(-float(f['properties'].get('confidence') or 0.5),f['id'])):
 p=f['properties'];id=f['id'];cat=p.get('category');label_=categories.get(cat)
 if not label_ or id=='SHOP-024' or p.get('centerline_offset_m',999)>39:continue
 q=Point(*project(*f['geometry']['coordinates']));m=line.project(q)
 options=[v for v in visible if not v['ref'] and abs(v['metres']-m)<25 and q.distance(Point(*v['p']))<=21]
 if not options:continue
 v=min(options,key=lambda v:q.distance(Point(*v['p']))+.3*abs(v['metres']-m))
 if q.distance(Point(*v['p']))>15 and not any(g.buffer(1.5).contains(q) for id_,_,g in rendered if id_==v['building']):continue
 v.update(ref=id,label=label_,evidence='candidate_category_association',category=cat)
 assignments.append({'ref':id,'building':v['building'],'category':cat,'source_id':p.get('source_id'),'license':p.get('licenses') or [p.get('license','ODbL-1.0')],'offset_m':round(q.distance(Point(*v['p'])),2)})
# There are both retail and residences. For unidentified units use a clearly
# labeled *scene dressing* mix, on actual footprint edges only. No fictitious
# POIs or new geographical building records. Unknown residential/store units
# stay neutral, especially leafy sections with no corroborated retail.
prefix=['Mango','Neemba','Coral','Blue Kite','Little Palm','Silver Fern','Sunbird','Copper Leaf','Jade','Rain Lily','Red Banyan','Star Finch','Dawn Lotus','Hill Bloom','Cedar','Saffron','Green Finch','Amber','Riverstone','Skyline']
fallback=['GENERAL STORE','SNACKS','MOBILE STORE','TAILORS','HARDWARE','BAKERY','GROCERY','ELECTRICALS']
fronts=[];styles={}
for i,v in enumerate(sorted(visible,key=lambda v:(v['metres'],v['building'],v['p']))):
 seed=stable(v['building']+str(v['p']));m=v['metres'];id=v['building'];x,z=v['p'];h=next(h for i_,h,g in rendered if i_==id)
 # Only first row close to roadway receives illustrative storefronts. Mixed
 # taller mid-route buildings include houses/office bays.
 commercial= v['ref'] or (v['offset']<22 and (m<260 or m>520 or (seed%5<2 and v['offset']<17)))
 label_=v.get('label',fallback[seed%len(fallback)] if commercial else 'RESIDENCE')
 if commercial:
  v['mode']='glass' if label_ in ['CLINIC','BANK','FINANCE','LODGE','PROPERTY OFFICE','ELECTRONICS','SERVICES','CREDIT SOCIETY'] else ('shutter' if seed%5==0 else 'market')
  v['label']=label_;v['name']=prefix[seed%len(prefix)]+' '+label_+' '+str(i+1)
  v.setdefault('evidence','illustrative_unverified_storefront')
 else:
  v['mode']='house';v['label']='RESIDENCE';v['name']='';v['evidence']='illustrative_unverified_facade'
 v['style']=seed%9;v['awning']=bool(commercial and v['offset']>4.4 and seed%4!=0 and v['mode']!='glass')
 # Add steps/awning only if the outside edge does not intersect road.
 n=np.array([math.sin(v['yaw']),math.cos(v['yaw'])]);u=np.array([n[1],-n[0]]);q=np.array(v['p'])
 ext=Polygon([q-u*v['width']/2,q+u*v['width']/2,q+u*v['width']/2+n*1.1,q-u*v['width']/2+n*1.1])
 v['projection_clear']=not ext.intersects(roadclip)
 v['awning'] &= v['projection_clear']
 fronts.append(v)
 styles[id]={'style':stable(id)%7,'commercial':bool(commercial or styles.get(id,{}).get('commercial')),'storeys':max(1,round(h/3.1)),'height_m':h}
# Use source roof data and anonymous source/illustrative associations in two
# data files. Never release copied street imagery.
save('public/mission1/street-detail-roofs.json',{'buildings':buildings,'sources':meta,'review':review,'stats':dict(stats)})
# Utility poles and cable spans are generic street-art details; visual
# references establish their presence but locations are not surveyed.
# Choose safe edge pockets using only existing road and roof geometry,
# not Street View, and omit rather than invent a new building.
poles=[]
for side in [-1,1]:
 last=None
 for m in range(45,680,29):
  a=line.interpolate(max(0,m-1));b=line.interpolate(min(line.length,m+1));d=np.array(b.coords[0])-np.array(a.coords[0]);d=d/np.linalg.norm(d)
  n=np.array([d[1],-d[0]])*side;mid=np.array(line.interpolate(m).coords[0])
  candidate=None
  for setback in [9,11,13,15,17,19]:
   q=Point(mid+n*setback)
   if artery.distance(q)<4.1 or q.distance(roadclip)<1.3 or q.distance(allroof)<.65 or station.contains(q):continue
   if q.distance(Point(218.82,-365.08))<13 or q.distance(Point(159,-249))<15:continue
   # Keep the actual terminal's pedestrian forecourt open all the way
   # from road to doorway. This uses the existing game entrance alignment.
   portal=np.array([277.4514,-497.7105]); insideDoor=np.array([258.7,-506.275])
   axis=(portal-insideDoor)/np.linalg.norm(portal-insideDoor);relative=np.array(q.coords[0])-portal
   along=float(np.dot(relative,axis));across=abs(float(relative[0]*axis[1]-relative[1]*axis[0]))
   if -7<along<65 and across<13:continue
   candidate=[round(i,2) for i in q.coords[0]];break
  if candidate:
   item={'p':candidate,'height':7.2+(m%4)*.25,'side':side}
   if last is not None and math.dist(candidate,poles[last]['p'])<45:item['previous']=last
   poles.append(item);last=len(poles)-1
# Billboards on actual roof volumes (illustrative positions and original
# artwork, no advert identities), supported by the regional reference type.
billboards=[]
for id,h,g in rendered:
 if id not in styles or not styles[id]['commercial'] or h<4.5 or g.area<70:continue
 q=g.representative_point();m=line.project(q)
 if not 90<m<590 or any(abs(m-v['metres'])<105 for v in billboards):continue
 q2=nearest_points(q,line)[1];yaw=math.atan2(q2.x-q.x,q2.y-q.y)
 if g.distance(q)<1:billboards.append({'building':id,'p':[round(q.x,2),round(q.y,2)],'metres':round(m,1),'yaw':round(yaw,4),'height':h,'width':min(5.8,round(math.sqrt(g.area)*.55,1))})
save('public/mission1/street-detail-fronts.json',{'fronts':fronts,'styles':styles,'associations':assignments,'route':path,'corridorWidth':62,'poles':poles,'billboards':billboards,'stats':{'visible_bays':len(fronts),'source_category_associations':len(assignments),'illustrative_commercial':sum(v['evidence']=='illustrative_unverified_storefront' for v in fronts),'neutral_house_facades':sum(v['mode']=='house' for v in fronts),'existing_source_roofs_in_scope':len(rendered)-len(buildings),'additional_roofs':len(buildings)}})
# Extra historical model canopy beyond the already included pilot. Re-use
# bounded Mission 1 raster, not new downloads. Avoid roofs and mapped roads.
im=Image.open(Path(sys.argv[2])/'source_data/canopy_2019_model.tif');h=np.asarray(im)
sx,sy,*_=im.tag_v2[33550];_,_,_,E,N,_=im.tag_v2[33922];yy,xx=np.indices(h.shape)
lon,lat=Transformer.from_crs(32644,4326,always_xy=True).transform(E+(xx+.5)*sx,N-(yy+.5)*sy);x,z=project(lon,lat)
mask=(h>=3)&(h<255)&contains_xy(area,x,z)&~intersects_xy(allroof.buffer(1.1),x,z)&~intersects_xy(roadclip,x,z)&(x*x+z*z>506**2)
# Station foliage only where mapped canopy is outside the terminal yard.
mask &= ~intersects_xy(station,x,z)
labs,_=label(mask,np.ones((3,3)));cnt=np.bincount(labs.ravel());mask &= np.isin(labs,np.flatnonzero(cnt>=4)[1:])
samples=[];ix=np.floor(x/5).astype(int);iz=np.floor(z/5).astype(int)
for u,v in sorted(set(zip(ix[mask],iz[mask]))):
 m=mask&(ix==u)&(iz==v);n=m.sum()
 if n>=3:samples.append([round(float(x[m].mean()),1),round(float(z[m].mean()),1),int(h[m].max()),round(math.sqrt(n/math.pi),2)])
save('public/mission1/street-detail-canopy.json',samples)
print('Extra roofs',stats,'visible facades',len(fronts),'candidate shop records',len(assignments),'historic canopy samples',len(samples))
