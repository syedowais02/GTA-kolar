"""Extract a small source-grounded context around the Bilal mosque candidate.
Usage: PYTHONPATH=... python tools/bilal_context.py KOLAR_DIGITAL_TWIN.zip canopy_crop.tif
No imagery tracing; all building and road outlines retain original IDs.
"""
import json, math, sys, zipfile
from pathlib import Path
from collections import Counter
import numpy as np
from PIL import Image
from shapely import contains_xy, intersects_xy, union_all
from shapely.geometry import Polygon, Point, LineString, box, shape
from shapely.ops import transform
from scipy.ndimage import label
ROOT=Path(__file__).resolve().parent.parent
def read(p): return json.loads((ROOT/'public'/p).read_text())
def local(x,y): return (np.asarray(x)-78.12648)*108300,(13.1322-np.asarray(y))*111200
def ring(g): return [[round(float(x),2),round(float(y),2)] for x,y in g.exterior.coords[:-1]]
bounds=[610,-1250,800,-1040]
area=box(*bounds)
landmarks={
 'mosque':'overture:63a33e64-e70a-48bf-b4b5-93a655886f48',
 'dargah':'overture:dd3a1164-1f14-4e49-a9cd-f6afb213754d',
}
road_data,_,_,outer=read('kolar.json')
roads=[(LineString(pts),w,id) for _,pts,w,_,id,*_ in road_data if len(pts)>1 and LineString(pts).intersects(area.buffer(15))]
roadclip=union_all([g.buffer(w/2+.4,cap_style=2) for g,w,_ in roads])
archive=zipfile.ZipFile(sys.argv[1]);pre='KOLAR_DIGITAL_TWIN/'
selected=json.load(archive.open(pre+'geography/buildings.geojson'))['features']
uncertain=json.load(archive.open(pre+'validation/uncertain_buildings.geojson'))['features']
stats=Counter();buildings=[];review=[];sources={};features={};roof=[]
def accept(f,selected):
 g=shape(f['geometry'])
 # Cheap geographic prefilter avoids projecting the entire city.
 if not 78.1318<g.centroid.x<78.1342 or not 13.1414<g.centroid.y<13.1437:return
 g=transform(local,g)
 if not area.covers(g.centroid) or g.is_empty or not g.is_valid or g.geom_type!='Polygon':return
 p=f['properties'];i=f['id'];h=p.get('height_m')
 record={'id':i,'ring':ring(g),'wgs84':f['geometry'],'height_m':h,
  **{k:p.get(k) for k in ('source','source_id','source_timestamp','sources','license','height_source','height_status','detection_confidence','height_model_estimate')}}
 kind=next((name for name,key in landmarks.items() if i==key),None)
 if kind:
  assert selected and h and not roadclip.intersects(g)
  record['geometry_confidence']='probable assignment; relative north/south exterior corroborated, outline from selected Overture roof, not field surveyed'
  features[kind]=record;stats['custom_landmark']+=1;roof.append(g);return
 reason=None
 if not selected:reason='source_review_only'
 elif h is None or h<2:reason='height_unavailable'
 elif g.intersection(roadclip).area>max(.8,g.area*.02):reason='road_overlap'
 if reason:
  review.append({**record,'reason':reason});stats[reason]+=1
  if selected and reason=='height_unavailable':roof.append(g)
  return
 buildings.append([i,h,[record['ring']]])
 sources[i]={k:v for k,v in record.items() if k not in ('ring','wgs84','id','height_m')}
 roof.append(g);stats['render_context']+=1
for f in selected:accept(f,True)
for f in uncertain:accept(f,False)
assert set(features)==set(landmarks)
# Suppress only duplicate generic outer building meshes that overlap accepted
# source roofs substantially. Original kolar.json remains untouched.
replace=[]
for i,(r,h) in enumerate(outer):
 if len(r)<4 or not all(math.hypot(*pt)>500 for pt in r):continue
 g=Polygon(r)
 if g.is_valid and area.intersects(g) and any(g.intersection(q).area>g.area*.8 and g.intersection(q).area>q.area*.65 for q in roof):
  replace.append(i)
canopy=[]
if len(sys.argv)>2:
 im=Image.open(sys.argv[2]);h=np.asarray(im);sx,sy,*_=im.tag_v2[33550];_,_,_,lon,lat,_=im.tag_v2[33922]
 yy,xx=np.indices(h.shape);x,z=local(lon+(xx+.5)*sx,lat-(yy+.5)*sy)
 exclusion=union_all(roof).buffer(1.15);valid=(h>=3)&(h<255)&contains_xy(area,x,z)&~intersects_xy(exclusion,x,z)&~intersects_xy(roadclip,x,z)
 labels,_=label(valid,np.ones((3,3)));counts=np.bincount(labels.ravel());valid&=np.isin(labels,np.flatnonzero(counts>=4)[1:])
 ix=np.floor(x/5).astype(int);iz=np.floor(z/5).astype(int)
 for u,v in sorted(set(zip(ix[valid],iz[valid]))):
  m=valid&(ix==u)&(iz==v);n=m.sum()
  if n<3:continue
  canopy.append([round(float(x[m].mean()),1),round(float(z[m].mean()),1),int(h[m].max()),round(math.sqrt(n*sx*108300*sy*111200/math.pi),2)])
 stats['canopy_samples']=len(canopy)
data={'bounds':bounds,'origin':[78.12648,13.1322],'source_release':'OpenStreetMap + Overture Maps 2026-12-16.0, licensed KOLAR_DIGITAL_TWIN corpus',
 'identity':{'mosque':'Masjid-e-Bilal, Khaki Shah Mohalla (official Awkaf No80)',
  'dargah':'Adjacent dargah; exact institution/building identity unverified',
  'confirmed_relationship':'Resident report and Jan 2023 street-level reference: white-domed mosque north of green-domed dargah, west of main street',
  'placement':'Probable matches to separate open building roofs; not a surveyed site/entrance'},
 'landmarks':features,'buildings':sorted(buildings),'sources':sources,
 'review':sorted(review,key=lambda b:b['id']),'canopy':canopy,'replaceOuter':replace,'stats':dict(stats)}
data['renderOverrides']={'overture:ef16cdbe-3d2d-4d00-8b7f-a0cda9bcdc6c': {'height_m': 3.35, 'source_height_m': 5.15, 'reason': 'January 2023 frontal and south street views show same foreground low single-storey shutter/timber row; render height is a provisional visual estimate, not an alteration of the source footprint or measured height.'}}
reviewed=next(b for b in review if b['id']=='overture:8b46f060-1720-42ca-99c3-bb45b29c8159')
data['visuallyCorroborated']=[{'id':reviewed['id'],'ring':reviewed['ring'],'render_height_m':3.35,'source_height_m':reviewed['height_m'],'detection_confidence':reviewed['detection_confidence'],'status':'probable_source_roof_visual_corroboration','reason':'The January 2023 public view directly across the street shows the contiguous low shutter and timber storefront row at this position; this candidate source footprint adjoins the already accepted southern shop roof. Source model uncertainty retained.'}]
roof_review=Polygon(reviewed['ring']).buffer(1.15)
data['canopy']=[v for v in data['canopy'] if not roof_review.covers(Point(v[:2]))]
data['stats']['canopy_samples']=len(data['canopy'])
out=ROOT/'public'/'landmarks'/'bilal-layout.json'
out.write_text(json.dumps(data,separators=(',',':'),ensure_ascii=False)+'\n')
print(dict(stats),'duplicate outer ids',replace,'bytes',out.stat().st_size)
