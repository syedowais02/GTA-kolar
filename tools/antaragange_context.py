"""Extract actual selected roofs, visible facade edges and historical canopy
from the existing licensed corpus. No image tracing or new building geometry.
Usage: PYTHONPATH=... python tools/antaragange_context.py ZIP canopy_crop.tif
"""
import sys,json,zipfile,math,hashlib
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
def poly(r):return Polygon(r)
road_data,_,_,outer=read('kolar.json')
ids={'495847903','495847904','495847905','795920999','795921000','792828022','792828021'}
artery=union_all([LineString(pts) for _,pts,_,_,id,*_ in road_data if id in ids])
# Rail underpass is an already independent model. Clip only the corridor
# from the station frontage to the stadium, extending north over known
# institutional roof locations; this is not a property parcel boundary.
area=artery.buffer(68).intersection(box(-590,-710,255,-370)).union(box(-224,-672,-95,-551))
near=[(LineString(p),w,id) for _,p,w,_,id,*_ in road_data if LineString(p).intersects(area.buffer(13))]
roadclip=union_all([g.buffer(w/2+.7,cap_style=2) for g,w,id in near])
park=poly([[-144.8,-522.6],[30.4,-488.3],[-25.4,-447.3],[-64,-462.4],[-117.5,-420],[-145.7,-432.2],[-145.4,-501.4]])
stadium=poly(read('landmarks/stadium-layout.json')['boundary'])
station=poly(read('landmarks/ksrtc-layout.json')['boundary'])
rail=LineString(read('places.json')['1296006604'][1]).buffer(10)
reserved=union_all([park,stadium,station,rail])
school={'overture:1a51b2d1-e60d-4b86-aaa7-d6d54299eed2','overture:5a25011d-a0e1-40ab-8bef-15961b727c4c','overture:faa1485b-3700-4835-b752-659f7f6bfc8f'}
campus={'osm:way/496076053','overture:7335ffab-b497-49b4-831d-7befcea6c82d','overture:befa99b4-1f48-4afc-8100-11dc37603574','overture:42ca59b0-d223-4932-bcd6-cd1f237bc6a0','overture:2764ca5e-b5e0-48ef-8ab1-c63ca3bace93'}
oldfront=read('mission1/street-detail-fronts.json')
old=read('pilot/buildings.json')+read('mission1/street.json')['buildings']+read('mission1/street-detail-roofs.json')['buildings']
old += [[b['id'],b['height_m'],b['ring']] for b in read('landmarks/stadium-context.json')['buildings'] if b['display_status']=='render']
old_ids={b[0] for b in old}
existing=[]
for id,h,rs in old:
 if len(rs[0])<3:continue
 g=poly(rs[0])
 if g.is_valid and g.intersects(area):existing.append((id,h,g))
reviews=[];new=[];sources={};stats=Counter();accepted=list(existing);replace=[]
archive=zipfile.ZipFile(sys.argv[1]);fs=json.load(archive.open('KOLAR_DIGITAL_TWIN/geography/buildings.geojson'))['features']
known=union_all([g for _,_,g in existing])
for f in fs:
 g=transform(local,shape(f['geometry']));id=f['id'];p=f['properties'];h=p.get('height_m')
 if not g.intersects(area) or not area.covers(g.centroid):continue
 if g.geom_type!='Polygon' or not g.is_valid or g.area<8:stats['unsupported_geometry']+=1;continue
 if id in old_ids or g.intersection(known).area>g.area*.45:stats['existing']+=1;continue
 if reserved.intersection(g).area>g.area*.2:stats['landmark_review']+=1;continue
 reason=None
 if not h or h<2:reason='unknown_height'
 elif roadclip.intersection(g).area>max(.8,g.area*.02):reason='road_overlap'
 elif any(g.intersection(q).area>g.area*.45 for _,_,q in accepted[len(existing):]):reason='duplicate_selected'
 if reason:
  reviews.append({'id':id,'reason':reason,'ring':[ring(g)]});stats[reason]+=1;continue
 new.append([id,h,[ring(g)]]);sources[id]={k:p.get(k) for k in ('source','source_id','source_timestamp','sources','license','height_source','height_status','detection_confidence')}
 accepted.append((id,h,g));stats['added']+=1
# Replace the duplicate older outer OSM block only where a newer selected
# source footprint overlaps its area substantially. Never delete data.
# We also remove exact duplicates of older pilot/district roofs here.
for i,(r,h) in enumerate(outer):
 if len(r)<4 or not all(math.hypot(*p)>500 for p in r):continue
 g=poly(r)
 if g.is_valid and g.intersects(area) and any(g.intersection(q).area>g.area*.8 and g.intersection(q).area>q.area*.65 for _,_,q in accepted):
  replace.append(i)
outer_unmatched=[poly(r) for i,(r,h) in enumerate(outer) if i not in replace and len(r)>3 and poly(r).is_valid and poly(r).intersects(area) and all(math.hypot(*p)>500 for p in r)]
allroof=union_all([g for _,_,g in accepted]+outer_unmatched)
fronts=[];styles={};seen={f['building'] for f in oldfront['fronts']}
prefix=['Fern','Jade','Sunrise','Rose','Pearl','Golden Leaf','Bluebird','Lotus']
cat=['GENERAL STORE','BAKERY','SNACKS','TAILORS','TEA','PROVISION','HARDWARE','SERVICES']
for id,h,g in accepted:
 if id in seen or id in campus or id in school or not h or h<2.8 or g.intersects(reserved):continue
 if g.distance(artery)>31:continue
 # Preserve primarily institutional/house character near park, school and
 # stadium; business fronts concentrated toward the bus stand and visible
 # north side block opposite park from dated street reference, but not
 # claimed as verified stores.
 coords=ring(g);cx=g.centroid.x;seed=stable(id)
 for i,a in enumerate(coords):
  b=coords[(i+1)%len(coords)];L=math.dist(a,b)
  if L<3.4:continue
  mid=Point((a[0]+b[0])/2,(a[1]+b[1])/2);q=nearest_points(mid,artery)[1];d=mid.distance(q)
  if not 3<d<min(30,g.distance(artery)+9):continue
  yaw=math.atan2(a[1]-b[1],b[0]-a[0]);n=np.array([math.sin(yaw),math.cos(yaw)])
  p=np.array(mid.coords[0]);face=np.dot(np.array(q.coords[0])-p,n)/d
  if abs(face)<.65:continue
  if face<0:yaw+=math.pi;n=-n
  if g.contains(Point(p+n*.4)) or LineString([p+n*.35,q.coords[0]]).intersection(allroof.difference(g.buffer(.1))).length>1.1:continue
  count=max(1,min(9,round(L/4.7)));w=L/count
  for j in range(count):
   t=(j+.5)/count;p=np.array(a)+(np.array(b)-a)*t
   close=Point(p).distance(artery)
   if not 3<close<=31:continue
   commercial=(((cx>10 and close<23) or (-135<cx<0 and p[1]<-507 and close<15)) and seed%4!=0)
   mode=('shutter' if seed%3==0 else 'market') if commercial else 'house'
   label_=cat[(seed+j)%len(cat)] if commercial else 'RESIDENCE'
   u=np.array([n[1],-n[0]]);ext=Polygon([p-u*w/2,p+u*w/2,p+u*w/2+n*1.1,p-u*w/2+n*1.1])
   clear=not ext.intersects(roadclip)
   fronts.append({'building':id,'p':[round(x,2) for x in p],'yaw':round(yaw,5),'width':round(w,2),'height':round(min(3.05,h-.1),2),'mode':mode,'style':(seed+j)%9,'label':label_,'name':prefix[seed%len(prefix)]+' '+label_+' A'+str(len(fronts)+1) if commercial else '', 'evidence':'illustrative_unverified_facade','projection_clear':clear,'awning':bool(clear and commercial and seed%3!=0)})
   styles[id]={'style':seed%7,'commercial':bool(commercial or styles.get(id,{}).get('commercial')),'storeys':round(h/3.1),'height_m':h}
# Historical model canopy limited to newly covered areas, using the same
# CHMv2 crop dataset already attributed by the project.
samples=[]
if len(sys.argv)>2 and Path(sys.argv[2]).exists():
 im=Image.open(sys.argv[2]);h=np.asarray(im);sx,sy,*_=im.tag_v2[33550];_,_,_,lon,lat,_=im.tag_v2[33922]
 yy,xx=np.indices(h.shape);x,z=local(lon+(xx+.5)*sx,lat-(yy+.5)*sy)
 exclude=union_all([allroof.buffer(1.2),roadclip,reserved,box(-686,-716,-229,-294)])
 valid=(h>=3)&(h<255)&contains_xy(area,x,z)&~intersects_xy(exclude,x,z)&(x*x+z*z>506**2)
 # Existing MB corridor canopy outside pilot radius must not be duplicated.
 oldtrees=read('mission1/street-detail-canopy.json')
 exclude_trees=union_all([Point(v[:2]).buffer(4.2) for v in oldtrees])
 valid &= ~intersects_xy(exclude_trees,x,z)
 labels,_=label(valid,np.ones((3,3)));ct=np.bincount(labels.ravel());valid &= np.isin(labels,np.flatnonzero(ct>=4)[1:])
 ix=np.floor(x/5).astype(int);iz=np.floor(z/5).astype(int)
 for u,v in sorted(set(zip(ix[valid],iz[valid]))):
  m=valid&(ix==u)&(iz==v);num=m.sum()
  if num>=3:samples.append([round(float(x[m].mean()),1),round(float(z[m].mean()),1),int(h[m].max()),round(math.sqrt(num*sx*108300*sy*111200/math.pi),2)])
# Polygon used only for procedural art suppression, not a property boundary.
data={'buildings':new,'sources':sources,'review':reviews,'stats':dict(stats),'replaceOuter':replace,'fronts':fronts,'styles':styles,'canopy':samples,'scope':ring(area) if area.geom_type=='Polygon' else [],'campusIds':sorted(campus)}
save('landmarks/antaragange-context.json',data)
print('statistics',stats,'fronts',len(fronts),'commercial',sum(f['mode']!='house' for f in fronts),'replace outer',replace,'canopy',len(samples),'campus',[(i,ht) for i,ht,_ in new if i in campus])
