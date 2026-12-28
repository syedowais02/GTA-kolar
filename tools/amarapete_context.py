"""Source-geometry corridors from KSRTC through Kalamma Street / Ammavaripet
to Tippu Sultan Road (Bamboo Bazar). Input old licensed city ZIP + bounded
CHMv2 crop. Preserve separate model uncertainty. No map imagery used."""
import sys,json,zipfile,math,hashlib,subprocess
from pathlib import Path
from collections import Counter
import numpy as np
from shapely import union_all,contains_xy,intersects_xy
from shapely.geometry import Polygon,LineString,Point,box,shape
from shapely.ops import transform,nearest_points
from scipy.ndimage import label
from PIL import Image

def read(p):return json.loads(Path('public',p).read_text())
def save(p,d):Path('public',p).write_text(json.dumps(d,separators=(',',':'),ensure_ascii=False)+'\n')
def local(x,y):return (np.asarray(x)-78.12648)*108300,(13.1322-np.asarray(y))*111200
def ring(g):return [[round(x,2),round(y,2)] for x,y in g.exterior.coords[:-1]]
def stable(s):return int(hashlib.sha256(s.encode()).hexdigest()[:8],16)
road_data,_,_,outer=read('kolar.json')
# Actual graph nodes along direct candidate road, independent of imagery.
# The exact left-turn interpretation remains provisional: preserve both
# before-temple branch ways already mapped as neighborhood streets.
path=[[351.9,-521.1],[373.6,-517.7],[382.9,-515.9],[392.8,-513.3],[445.5,-504.8],[455.6,-503.3],[459.8,-502.7],[506,-502.8],[525.5,-503.1],[551.6,-509.9],[558.9,-511.8],[603.2,-521.8],[659.2,-530.9],[662,-568.3],[662.9,-621.7],[668.7,-666.3],[692.5,-751.8],[699.8,-782.6],[720.3,-869.9],[720,-879],[731.4,-960.2],[738.7,-1011.9],[739.5,-1017.7],[742.2,-1040.6],[743.7,-1052.7],[746.9,-1078.5],[747.3,-1082.5],[748.5,-1098.1],[749.4,-1111],[751.6,-1124.4],[754.8,-1144],[756,-1153.3]]
line=LineString(path)
branch_ids={'795931586','133639078','792510366'}
branches=[LineString(pts) for _,pts,_,_,id,*_ in road_data if id in branch_ids]
artery=union_all([line,*branches,LineString([[553.3,-573.2],[565.4,-573.9],[576.7,-572.3],[605.7,-570],[616.2,-569.2],[640.3,-567.6],[662,-568.3]])])
bilal=read('landmarks/bilal-layout.json')
temple=read('landmarks/amarapete-temple.json')
custom={temple['buildingId']}|{b['id'] for b in bilal['landmarks'].values()}
customPolys=[Polygon(temple['ring'])]+[Polygon(b['ring']) for b in bilal['landmarks'].values()]
station=Polygon(read('landmarks/ksrtc-layout.json')['boundary'])
area=artery.buffer(60).union(box(*bilal['bounds'])).intersection(box(295,-1250,840,-430))
near=[(LineString(p),w,id) for _,p,w,_,id,*_ in road_data if LineString(p).intersects(area.buffer(12))]
roadclip=union_all([g.buffer(w/2+.58,cap_style=2) for g,w,id in near])
oldFront=read('mission1/street-detail-fronts.json')
antar=read('landmarks/antaragange-context.json')
old=read('pilot/buildings.json')+read('mission1/street.json')['buildings']+read('mission1/street-detail-roofs.json')['buildings']+antar['buildings']+bilal['buildings']
old += [[b['id'],b['render_height_m'],[b['ring']]] for b in bilal.get('visuallyCorroborated',[])]
old += [[b['id'],b['height_m'],b['ring']] for b in read('landmarks/stadium-context.json')['buildings'] if b['display_status']=='render']
old_ids={b[0] for b in old};existing=[]
for id,h,rs in old:
 if len(rs[0])<3:continue
 g=Polygon(rs[0])
 if g.is_valid and g.intersects(area):existing.append((id,h,g))
known=union_all([g for _,_,g in existing]+customPolys)
reviews=[];new=[];sources={};stats=Counter();accepted=list(existing);replace=[]
archive=zipfile.ZipFile(sys.argv[1]);fs=json.load(archive.open('KOLAR_DIGITAL_TWIN/geography/buildings.geojson'))['features']
bilalReviewed={b['id'] for b in bilal['review']}
for f in fs:
 g=transform(local,shape(f['geometry']));id=f['id'];p=f['properties'];h=p.get('height_m')
 if not g.intersects(area) or not area.covers(g.centroid):continue
 if g.geom_type!='Polygon' or not g.is_valid or g.area<8:stats['unsupported_geometry']+=1;continue
 if id in old_ids or id in custom or id in bilalReviewed or g.intersection(known).area>g.area*.45:stats['existing_or_reviewed_district']+=1;continue
 if station.intersection(g).area>g.area*.2:stats['station_review']+=1;continue
 reason=None
 if not h or h<2:reason='unknown_height'
 elif roadclip.intersection(g).area>max(.7,g.area*.018):reason='road_overlap'
 elif any(g.intersection(q).area>g.area*.45 for _,_,q in accepted[len(existing):]):reason='duplicate_selected'
 if reason:
  reviews.append({'id':id,'reason':reason,'ring':[ring(g)]});stats[reason]+=1;continue
 new.append([id,h,[ring(g)]]);sources[id]={k:p.get(k) for k in ('source','source_id','source_timestamp','sources','license','height_source','height_status','detection_confidence')}
 accepted.append((id,h,g));stats['added']+=1
for i,(r,h) in enumerate(outer):
 if len(r)<4 or not all(math.hypot(*p)>500 for p in r):continue
 g=Polygon(r)
 if g.is_valid and g.intersects(area) and any(g.intersection(q).area>g.area*.77 and g.intersection(q).area>q.area*.65 for _,_,q in accepted):
  replace.append(i)
allroof=union_all([g for _,_,g in accepted]+customPolys+[Polygon(r) for i,(r,h) in enumerate(outer) if i not in replace and len(r)>3 and Polygon(r).is_valid and Polygon(r).intersects(area) and all(math.hypot(*p)>500 for p in r)])
visible=[]
seen={f['building'] for f in oldFront['fronts']+antar['fronts']}
for id,h,g in accepted:
 if id in seen or id in custom or not h or h<2.5 or g.intersects(station):continue
 if g.distance(artery)>28:continue
 coords=ring(g)
 for i,a in enumerate(coords):
  b=coords[(i+1)%len(coords)];L=math.dist(a,b)
  if L<2.65:continue
  mid=Point((a[0]+b[0])/2,(a[1]+b[1])/2);q=nearest_points(mid,artery)[1];d=mid.distance(q)
  if not 2.3<d<min(25,g.distance(artery)+7):continue
  yaw=math.atan2(a[1]-b[1],b[0]-a[0]);n=np.array([math.sin(yaw),math.cos(yaw)])
  p=np.array(mid.coords[0]);face=np.dot(np.array(q.coords[0])-p,n)/d
  if abs(face)<.66:continue
  if face<0:yaw+=math.pi;n=-n
  if g.contains(Point(p+n*.35)) or LineString([p+n*.32,q.coords[0]]).intersection(allroof.difference(g.buffer(.10))).length>1.0:continue
  count=max(1,min(10,round(L/3.9)));w=L/count
  for j in range(count):
   t=(j+.5)/count;p=np.array(a)+(np.array(b)-a)*t;close=Point(p).distance(artery)
   if not 2.3<close<=26:continue
   u=np.array([n[1],-n[0]]);ext=Polygon([p-u*w/2,p+u*w/2,p+u*w/2+n*1.1,p-u*w/2+n*1.1])
   clear=not ext.intersects(roadclip)
   visible.append({'building':id,'p':[round(x,2) for x in p],'yaw':round(yaw,5),'width':round(w,2),'height':round(min(3.05,h-.10),2),'offset':round(close,2),'projection_clear':clear})
# Licensed anonymous source categories where nearest first-row front
# plausible (not actual business tenant/door verification).
category={'shopping':'GENERAL STORE','restaurant':'MEALS','fast_food_restaurant':'SNACKS','grocery_store':'GROCERY','bakery':'BAKERY','furniture_store':'WOODWORK','hardware_store':'HARDWARE','clothing_store':'CLOTHING','apparel_store':'CLOTHING','electronics_store':'ELECTRICALS','electronics':'ELECTRICALS','jewelry_store':'JEWELLERY','pharmacy':'MEDICAL STORE','medical_store':'MEDICAL STORE','mobile_phone_shop':'MOBILES','tailor':'TAILORS','general_store':'GENERAL STORE','shoe_store':'FOOTWEAR','home_goods_store':'HOME GOODS','bank':'BANK','auto_repair':'REPAIRS'}
associations=[]
for group in ('permissive','apache'):
 for f in json.load(archive.open(f'KOLAR_DIGITAL_TWIN/places/{group}/overture_places_{group}_city.geojson'))['features']:
  prop=f['properties'];cat=prop.get('taxonomy',{}).get('primary') or prop.get('basic_category')
  if cat not in category:continue
  q=Point(*local(*f['geometry']['coordinates']))
  if not area.covers(q) or q.distance(artery)>25:continue
  options=[v for v in visible if 'ref' not in v and q.distance(Point(*v['p']))<15]
  if not options:continue
  v=min(options,key=lambda v:q.distance(Point(*v['p'])))
  v.update(ref=f['id'],label=category[cat],evidence='candidate_category_association')
  associations.append({'ref':f['id'],'building':v['building'],'category':cat,'license':prop.get('primary_source_licenses'),'offset_m':round(q.distance(Point(*v['p'])),2),'source_release':prop.get('source_release')})
prefix=['Cedar','Pearl','Silver Leaf','Amber','Lotus','Saffron','Jade','Copper','Blue Bird','New Star','Fern','Mango']
fallback=['GENERAL STORE','SNACKS','CLOTHING','ELECTRICALS','TAILORS','GROCERY','MEALS','HARDWARE','FOOTWEAR']
wood=['TIMBER','WOODWORK','FURNITURE','DOOR FRAMES','LAMINATES','PLYWOOD']
fronts=[];styles={}
for v in visible:
 id=v['building'];x,z=v['p'];seed=stable(id+str(v['p']));height=next(h for i,h,g in accepted if i==id)
 # Reference shows almost continuous mixed retail along the main road;
 # side lanes become mixed housing. In Bamboo Bazaar the documented
 # timber/furniture typology receives original visual props. Business
 # identities and their precise storefront positions remain fictional.
 retail=bool(v.get('ref') or (line.distance(Point(x,z))<19 and v['offset']<17 and seed%5!=0) or (line.distance(Point(x,z))<11 and seed%4!=0) or (v['offset']<13 and seed%5==0))
 label_=v.get('label',wood[seed%len(wood)] if z<-980 and retail and seed%3==0 else fallback[seed%len(fallback)] if retail else 'RESIDENCE')
 if id in ('overture:ef16cdbe-3d2d-4d00-8b7f-a0cda9bcdc6c','overture:8b46f060-1720-42ca-99c3-bb45b29c8159'):
  retail=True;label_=wood[seed%len(wood)] if seed%3!=0 else 'HARDWARE'
 mode='house' if not retail else 'wood' if label_ in wood else 'textile' if label_ in ('CLOTHING','TAILORS','FOOTWEAR') else 'glass' if label_ in ('BANK','MEDICAL STORE','ELECTRICALS','MOBILES','JEWELLERY') else 'shutter' if seed%4==0 else 'market'
 v.update(mode=mode,label=label_,style=seed%9,name=prefix[seed%len(prefix)]+' '+label_+' B'+str(len(fronts)+1) if retail else '',awning=bool(v['projection_clear'] and retail and mode not in ('glass','wood') and seed%3!=0))
 v.setdefault('evidence','illustrative_unverified_facade')
 fronts.append(v)
 styles[id]={'style':seed%7,'commercial':bool(retail or styles.get(id,{}).get('commercial')),'storeys':round(height/3.1),'height_m':height}
samples=[]
if len(sys.argv)>2 and Path(sys.argv[2]).exists():
 im=Image.open(sys.argv[2]);h=np.asarray(im);sx,sy,*_=im.tag_v2[33550];_,_,_,lon,lat,_=im.tag_v2[33922]
 yy,xx=np.indices(h.shape);x,z=local(lon+(xx+.5)*sx,lat-(yy+.5)*sy)
 exclude=union_all([allroof.buffer(1.2),roadclip,station,box(*bilal['bounds'])])
 existingTrees=read('mission1/street-detail-canopy.json')+antar['canopy']
 valid=(h>=3)&(h<255)&contains_xy(area,x,z)&~intersects_xy(exclude,x,z)&(x*x+z*z>506**2)
 valid &= ~intersects_xy(union_all([Point(v[:2]).buffer(4.2) for v in existingTrees]),x,z)
 strict=exclude.buffer(.15)
 labels,_=label(valid,np.ones((3,3)));ct=np.bincount(labels.ravel());valid &= np.isin(labels,np.flatnonzero(ct>=4)[1:])
 ix=np.floor(x/5).astype(int);iz=np.floor(z/5).astype(int)
 for u,v in sorted(set(zip(ix[valid],iz[valid]))):
  m=valid&(ix==u)&(iz==v);num=m.sum()
  if num>=3:
   pos=[round(float(x[m].mean()),1),round(float(z[m].mean()),1)]
   if not strict.covers(Point(*pos)):samples.append([*pos,int(h[m].max()),round(math.sqrt(num*sx*108300*sy*111200/math.pi),2)])
data={'buildings':new,'sources':sources,'review':reviews,'stats':dict(stats),'replaceOuter':replace,'fronts':fronts,'styles':styles,'canopy':samples,'route':path,'scope':ring(area),'corridorWidth':60,'landmarkIds':sorted(custom),'associations':associations}
save('landmarks/amarapete-context.json',data)
print('statistics',stats,'fronts',len(fronts),'modes',Counter(f['mode'] for f in fronts),'associated',len(associations),'outer duplicate',len(replace),'canopy',len(samples))
