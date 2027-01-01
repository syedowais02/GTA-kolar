"""Restore the missing source roofs along KSRTC–Riti, not synthetic lots.

Run from repo root: python tools/market_infill.py /path/KOLAR_DIGITAL_TWIN.zip
This appends to the approved market JSON and retains the exact source IDs,
source metadata, original polygons for any cropped road-border roofs, and
all other sections. Accepted source geometry remains distinct from the
confidence-only candidates with independently joined height evidence.
"""
import json,sys,math,zipfile
from pathlib import Path
from collections import Counter
from shapely.geometry import Polygon,LineString,Point,shape
from shapely.ops import transform,nearest_points,substring
from shapely import union_all

def load(p):return json.loads(Path('public',p).read_text())
def local(x,y):return ((x-78.12648)*108300,(13.1322-y)*111200)
def ring(g):return [[round(x,2),round(z,2)] for x,z in g.exterior.coords[:-1]]
path=Path('public/landmarks/market-corridor.json');d=load('landmarks/market-corridor.json')
if d.get('ksrtcRitiInfill'):raise SystemExit('Already applied. Start with pre-infill market JSON.')
roads,_,_,outer=load('kolar.json')
route=LineString(d['route']);end=route.project(Point(472.76,-907.58))+9
line=substring(route,0,end);other=substring(LineString(d['opposite']),0,end+4);corr=union_all([line,other])
scope=corr.buffer(47)
roadclip=union_all([LineString(r[1]).buffer(r[2]*.5+.47,cap_style=1) for r in roads if LineString(r[1]).intersects(scope.buffer(16))])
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
covered=union_all([g for _,_,g in existing]+[reserved]);source=zipfile.ZipFile(sys.argv[1]);stats=Counter();added=[]
# Indexed geographic envelope prefilter: only inspect the corridor,
# rather than transform tens of thousands of city polygons.
def inspect(f):
 if f['id'] in seen:return None
 if f['geometry']['type']!='Polygon':return None
 coords=f['geometry']['coordinates'][0]
 x,z=local(*coords[0][:2])
 if not (260<x<570 and -980<z<-455):return None
 g=transform(local,shape(f['geometry']))
 if not g.is_valid or g.area<11 or not scope.covers(g.centroid) or g.distance(corr)>33:return None
 if g.intersection(reserved).area>.03:return None
 return g
def record(f,g,h,status,original,kind):
 global covered
 id=f['id'];p=f['properties']
 d['buildings'].append([id,round(h,2),[ring(g)]])
 added.append((id,h,g));existing.append((id,h,g));seen.add(id);covered=covered.union(g)
 x={k:p.get(k) for k in ('source','license','height_source','height_status','height_method','detection_confidence','review_reasons')}
 x['source_geometry_class']=kind;x['status']=status
 if p.get('height_model_estimate'):x['height_model_estimate']=p['height_model_estimate']
 if p.get('source_dataset_names'):x['source_dataset_names']=p['source_dataset_names']
 if not p.get('height_m'):x['height_status']='modeled_median_neighbor_height'
 if original.area-g.area>.02:
  x['originalRing']=ring(original);x['original_area_m2']=round(original.area,2);x['retained_area_fraction']=round(g.area/original.area,3)
 d['sources'][id]=x
 print(id,kind,round(g.area),round(h,2),round(g.distance(corr),1),x.get('retained_area_fraction',1))
# The archive's default geometry records were previously omitted for small
# road border intersections or missing estimated heights. Preserve the
# source roof and crop only the conflict, never invent/translate the outline.
for f in json.load(source.open('KOLAR_DIGITAL_TWIN/geography/buildings.geojson'))['features']:
 g=inspect(f)
 if g is None:continue
 p=f['properties'];h=p.get('height_m');original=g
 if g.intersection(covered).area>max(.08,g.area*.035):continue
 roadArea=g.intersection(roadclip).area
 if roadArea>g.area*.17:continue
 if roadArea>.015:
  g=g.difference(roadclip)
  if g.geom_type=='MultiPolygon':g=max(g.geoms,key=lambda p:p.area)
 if g.geom_type!='Polygon' or not g.is_valid or g.area<11 or g.area<original.area*.83 or len(g.interiors):continue
 missing=not h or h<2
 if missing:
  # Geometry is already accepted in the licensed archive. Its height is
  # modeled from surrounding source estimates; never claim field accuracy.
  if not (p.get('source')=='OpenStreetMap' or (p.get('detection_confidence') or 0)>=.76):continue
  hs=sorted(v for _,v,q in existing if v and 2.5<=v<=12 and q.distance(g)<35)
  if len(hs)<2:continue
  h=max(3,min(7,hs[len(hs)//2]));stats['modeled_heights']+=1
 else:stats['source_estimated_heights']+=1
 if original.area-g.area>.02:stats['road_margin_clips']+=1
 state='licensed accepted source roof; '+('neighbor-height modeling, not measured' if missing else 'existing source estimated height')
 if original.area-g.area>.02:state+='; source ring clipped at mapped road clearance margin'
 record(f,g,h,state,original,'accepted')
# Review-only candidates: low confidence alone, sufficient independent
# 2023 temporal-height support, near an accepted built-up block, clear of
# roads and no overlap with existing source fabric. Broad dated storefront
# imagery supports a built-up context, not individually verified roofs.
for f in json.load(source.open('KOLAR_DIGITAL_TWIN/validation/uncertain_buildings.geojson'))['features']:
 g=inspect(f)
 if g is None:continue
 p=f['properties'];h=p.get('height_m');hm=p.get('height_model_estimate') or {};why=p.get('review_reasons',[])
 if not why or any(not s.startswith('confidence_below_') for s in why):continue
 if not h or h<2.5 or h>12 or (p.get('detection_confidence') or 0)<.70 or hm.get('valid_in_polygon_pixel_count',0)<3 or hm.get('presence_score_uncalibrated',0)<.65:continue
 # Preserve the dated bare yard on the west side of Kumbarpet rather
 # than promote uncertain roofs based solely on a detection there.
 chain=line.project(g.centroid);q=line.interpolate(chain)
 if 245<chain<305 and g.centroid.x<q.x:continue
 if g.intersection(covered).area>max(.05,g.area*.025) or g.intersection(roadclip).area>.025:continue
 if not any(g.distance(b)<9 for _,_,b in existing):continue
 record(f,g,h,'unverified confidence-only candidate with joined temporal height and adjacent mapped block; modeled source approximation, not a confirmed building',g,'confidence_candidate')
 stats['confidence_candidates']+=1
# Preserve all named frontage associations; add blank fascia at exposed
# edges of newly supported source building envelopes. No made-up shop.
for id,h,g in added:
 if g.distance(corr)>23:continue
 coords=ring(g);others=covered.difference(g.buffer(.12))
 for i,a in enumerate(coords):
  b=coords[(i+1)%len(coords)];length=math.dist(a,b)
  if length<2.8:continue
  m=Point((a[0]+b[0])*.5,(a[1]+b[1])*.5);q=nearest_points(m,corr)[1];dd=m.distance(q)
  if not 2.6<dd<=min(24,g.distance(corr)+6):continue
  nx,nz=(a[1]-b[1])/length,(b[0]-a[0])/length
  if (q.x-m.x)*nx+(q.y-m.y)*nz<0:nx,nz=-nx,-nz
  if ((q.x-m.x)*nx+(q.y-m.y)*nz)/dd<.75:continue
  if g.contains(Point(m.x+nx*.25,m.y+nz*.25)) or LineString([(m.x+nx*.25,m.y+nz*.25),(q.x,q.y)]).intersection(others).length>.45:continue
  bays=max(1,min(8,round(length/4.6)));base=sum(map(ord,id))%7
  for j in range(bays):
   t=(j+.5)/bays;x=a[0]+(b[0]-a[0])*t;z=a[1]+(b[1]-a[1])*t;w=length/bays;ux,uz=nz,-nx
   extent=Polygon([(x+ux*w*.47,z+uz*w*.47),(x-ux*w*.47,z-uz*w*.47),(x-ux*w*.47+nx*.95,z-uz*w*.47+nz*.95),(x+ux*w*.47+nx*.95,z+uz*w*.47+nz*.95)])
   # The underlying use isn't surveyed; neutral unlabelled storefronts
   # are illustrative, with opaque/closed units or glass where building
   # mass warrants it, not invented specific tenants.
   mode=['shutter','glass','shutter','market','glass','shutter','market'][(base+j)%7]
   d['fronts'].append(dict(building=id,p=[round(x,2),round(z,2)],yaw=round(math.atan2(nx,nz),5),width=round(w,2),height=round(min(3.35,h-.12),2),mode=mode,label='UNLABELLED FRONTAGE',name='',style=base,awning=mode=='market',projection_clear=not extent.intersects(roadclip) and not extent.intersects(others),evidence='licensed source-facing roof edge; architectural interpretation, no tenant or use asserted',unlabelled=True,market=True,roofHeight=round(h,2)))
   d['styles'][id]={'style':base,'commercial':True,'storeys':max(1,round(h/3.3)),'height_m':round(h,2)}
   stats['unlabelled_frontages']+=1
# Suppress only a duplicate generic outer mass when the new precise source
# roof represents that same building.
for j,(r,h) in enumerate(outer):
 if j in d['replaceOuter'] or len(r)<3:continue
 g=Polygon(r)
 if g.is_valid and g.intersects(scope) and any(g.intersection(q).area>.75*g.area and g.intersection(q).area>.6*q.area for _,_,q in added if q.intersects(g)):d['replaceOuter'].append(j)
d['ksrtcRitiInfill']={**stats,'scope_route_metres':[0,round(end,1)],'added_source_ids':[id for id,_,_ in added],'source_roof_area_m2':round(sum(g.area for _,_,g in added),1),'reservedRings':[ring(station)],'confidence_candidate_ids':[id for id,_,_ in added if d['sources'][id]['source_geometry_class']=='confidence_candidate']}
d['review']=[r for r in d['review'] if r['id'] not in {id for id,_,_ in added}]
path.write_text(json.dumps(d,separators=(',',':'),ensure_ascii=False)+'\n')
print('infill',d['ksrtcRitiInfill'],'total roofs',len(d['buildings']),'frontages',len(d['fronts']))
