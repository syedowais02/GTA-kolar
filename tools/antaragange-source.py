"""Source DEM/landcover crop and exact mapped approach/pedestrian plan. All rocks,
vegetation, exterior public architecture and parking are visual estimates."""
import json,math,base64,struct,zipfile,random,sys
from pathlib import Path
from shapely.geometry import shape,LineString,Point,Polygon
from shapely.ops import transform,unary_union
root=Path('public');m=json.loads((root/'mountains.json').read_text());w=m['width'];H=m['height'];elev=struct.unpack('<'+'h'*(w*H),base64.b64decode(m['heights_base64']))
bounds=(-3820,-1150,-1760,-400)
i0=math.floor((bounds[0]-m['x0'])/m['dx']);i1=math.ceil((bounds[1]-m['x0'])/m['dx']);j0=math.floor((bounds[2]-m['z0'])/m['dz']);j1=math.ceil((bounds[3]-m['z0'])/m['dz'])
vals=[elev[j*w+i] for j in range(j0,j1+1) for i in range(i0,i1+1)]
dem=dict(x0=m['x0']+i0*m['dx'],z0=m['z0']+j0*m['dz'],dx=m['dx'],dz=m['dz'],width=i1-i0+1,height=j1-j0+1,values=vals)
def sample(x,z):
 u=(x-dem['x0'])/dem['dx'];v=(z-dem['z0'])/dem['dz'];i=max(0,min(dem['width']-2,math.floor(u)));j=max(0,min(dem['height']-2,math.floor(v)));f=max(0,min(1,u-i));g=max(0,min(1,v-j));k=j*dem['width']+i
 a,b=vals[k:k+2];c,d=vals[k+dem['width']:k+dem['width']+2];return (a+(b-a)*f)*(1-g)+(c+(d-c)*f)*g
rows=[tuple(map(float,s.split())) for s in Path(sys.argv[2]).read_text().splitlines()];lon0,lat0,_=rows[0];ww=sum(1 for a,b,c in rows if abs(b-lat0)<1e-8)
lcs=[int(v) for _,_,v in rows]
lc=dict(x0=(lon0-78.12648)*108300,z0=(13.1322-lat0)*111200,dx=(rows[1][0]-lon0)*108300,dz=(lat0-rows[ww][1])*111200,width=ww,height=len(rows)//ww,base64=base64.b64encode(bytes(lcs)).decode())
def cover(x,z):
 i=round((x-lc['x0'])/lc['dx']);j=round((z-lc['z0'])/lc['dz'])
 return lcs[j*ww+i] if 0<=i<ww and 0<=j<lc['height'] else 20
roads,places,features,outer=json.loads((root/'kolar.json').read_text());main=next(r[1] for r in roads if r[4]=='40006691');city=json.loads((root/'city.json').read_text())
keys={(p[0][0],p[0][1],p[-1][0],p[-1][1]):(k,p) for k,p in city[2]}
chain=[keys[k] for k in [(-2351.,-1046.8,-2614.8,-1110.5),(-2614.8,-1110.5,-2715.6,-1129.3),(-2715.6,-1129.3,-2796.7,-1144.5),(-2796.7,-1144.5,-2822.2,-1148.5)]]
ped=[v for v in city[2] if any(-2910<x<-2345 and -1190<z<-1020 for x,z in v[1]) and v[0] in ['steps','footway','path']]
roadline=LineString(main);pedline=LineString([p for _,ps in chain for p in ps])
scope=unary_union([roadline.buffer(130),pedline.buffer(210)]).intersection(Polygon([(bounds[0],bounds[2]),(bounds[1],bounds[2]),(bounds[1],bounds[3]),(bounds[0],bounds[3])]))
road_clear=unary_union([LineString(r[1]).buffer(r[2]/2+1.6,cap_style=2) for r in roads if LineString(r[1]).distance(scope)<75]);walk_clear=unary_union([LineString(p).buffer(2.7) for _,p in ped])
terrace=Polygon([(-2848,-1166),(-2815,-1166),(-2815,-1139),(-2848,-1139)])
source=zipfile.ZipFile(sys.argv[1]);ctx=[];accepted=[];skipped=0
for f in json.load(source.open('KOLAR_DIGITAL_TWIN/geography/buildings.geojson'))['features']:
 if f['geometry']['type']!='Polygon':continue
 h=f['properties'].get('height_m')
 if h is None or not 1<=h<=24:continue
 q=transform(lambda x,y:((x-78.12648)*108300,(13.1322-y)*111200),shape(f['geometry']))
 if not q.is_valid or q.area<7 or not scope.contains(q.centroid):continue
 if q.intersection(road_clear).area>.7 or q.intersection(walk_clear).area>.7 or terrace.intersects(q):skipped+=1;continue
 if any(r.intersection(q).area/min(r.area,q.area)>.4 for r in accepted):continue
 accepted.append(q);ctx.append([f['id'],round(h,2),[[[round(x,2),round(z,2)] for x,z in q.exterior.coords[:-1]]]])
replace=[]
for i,(r,h) in enumerate(outer):
 q=Polygon(r)
 if q.is_valid and q.area>.001 and (any(g.intersection(q).area/q.area>.62 for g in accepted) or (q.centroid.within(scope) and q.intersection(road_clear).area/q.area>.4)):replace.append(i)
roof=unary_union(accepted);parking=Polygon([(-2337,-1037),(-2336,-1024),(-2321,-1016),(-2308,-1023),(-2315,-1036),(-2328,-1042)]).difference(roof.buffer(1.0)).difference(road_clear)
if parking.geom_type=='MultiPolygon':parking=max(parking.geoms,key=lambda q:q.area)
parking_ring=[[round(x,2),round(z,2)] for x,z in parking.exterior.coords[:-1]] if parking.geom_type=='Polygon' else []
exclude=unary_union([road_clear,walk_clear,terrace.buffer(2),roof.buffer(2),parking]);rng=random.Random(196230);trees=[];rocks=[];bush=[]
def good(x,z,r,pad=.5):return exclude.distance(Point(x,z))>r+pad
scover=scope.buffer(130);local=scope.buffer(100)
# Vegetation representatives from ESA class, denser photographed eucalyptus canopy along the trail.
for z in range(-1600,-510,13):
 for x in range(-3520,-1320,13):
  X=x+rng.uniform(-5,5);Z=z+rng.uniform(-5,5);p=Point(X,Z);c=cover(X,Z);h=sample(X,Z);near=pedline.distance(p)
  if not scover.contains(p):continue
  density=.78 if c==10 else .42 if c==20 else .13 if c==30 else .05
  if near<75 and h>33:density=max(density,.87)
  if rng.random()<density:
   rad=rng.uniform(2,4.7);height=rng.uniform(6.4,13.2) if near<95 else rng.uniform(4.4,9.8)
   if good(X,Z,rad,1.5):trees.append([round(X,2),round(Z,2),round(height,2),round(rad,2),rng.randrange(99999)])
for s in range(7,int(pedline.length),6):
 p=pedline.interpolate(s);q=pedline.interpolate(min(pedline.length,s+1));dx=q.x-p.x;dz=q.y-p.y;n=math.hypot(dx,dz)
 if n<.001:continue
 for side in [-1,1]:
  d=rng.uniform(4.8,8.4)*side;X=p.x+dz/n*d;Z=p.y-dx/n*d;rad=rng.uniform(2,3.1)
  if good(X,Z,rad,.7) and all(math.hypot(X-a[0],Z-a[1])>4 for a in trees):trees.append([round(X,2),round(Z,2),round(rng.uniform(9.5,14.5),2),round(rad,2),rng.randrange(99999)])
for z in range(-1490,-640,15):
 for x in range(-3410,-2050,15):
  X=x+rng.uniform(-5,5);Z=z+rng.uniform(-5,5);p=Point(X,Z);h=sample(X,Z);c=cover(X,Z);slope=math.hypot(sample(X+8,Z)-sample(X-8,Z),sample(X,Z+8)-sample(X,Z-8))/16
  if not local.contains(p) or h<34 or rng.random()>.15+.6*min(1,slope)+(.14 if c==60 else .06 if c==20 else 0):continue
  r=rng.uniform(1.2,4.6)*(1.4 if h>90 and rng.random()<.15 else 1)
  if good(X,Z,r*1.25,1):rocks.append([round(X,2),round(Z,2),round(r,2),round(r*rng.uniform(.50,1.0),2),round(r*rng.uniform(.68,1.22),2),rng.randrange(99999)])
for X,Z,R in [(-2357.7,-1041.6,3),(-2362,-1037,4.1),(-2373,-1048,4.3),(-2390,-1058,4.6),(-2398,-1089,4),(-2829,-1177,5.4),(-2845,-1180,7.5),(-2855,-1167,5.8)]:
 if good(X,Z,R*1.2,.85):rocks.append([X,Z,R,R*.7,R*.89,rng.randrange(99999)])
for z in range(-1420,-620,12):
 for x in range(-3260,-1920,12):
  X=x+rng.uniform(-4,4);Z=z+rng.uniform(-4,4);p=Point(X,Z)
  if rng.random()>.35 or not local.contains(p) or cover(X,Z) not in (10,20,30):continue
  r=rng.uniform(.7,2)
  if good(X,Z,r,.5):bush.append([round(X,2),round(Z,2),round(r,2),rng.randrange(99999)])
# Dense shrubs alongside the photographed wooded stair flights, keep the 
# original path clear and do not infer surveyed plant positions.
for s in range(4,int(pedline.length),4):
 p=pedline.interpolate(s);q=pedline.interpolate(min(pedline.length,s+1));dx=q.x-p.x;dz=q.y-p.y;n=math.hypot(dx,dz)
 if n<.001:continue
 for side in [-1,1]:
  d=rng.uniform(4.2,6.4)*side;X=p.x+dz/n*d;Z=p.y-dx/n*d;r=rng.uniform(.8,1.65)
  if good(X,Z,r,.3):bush.append([round(X,2),round(Z,2),round(r,2),rng.randrange(99999)])
# Visually corroborated mature canopy around the temple perimeter.
for X,Z,H,R in [(-2851,-1154,12.4,4.8),(-2851,-1140,12.0,4.4),(-2847,-1170,11.5,4.4),(-2815,-1134,11.7,4.0),(-2810,-1167,12.2,4.3)]:
 if good(X,Z,1.0,.4):trees.append([X,Z,H,R,rng.randrange(99999)])
trees=[t for t in trees if all(math.hypot(t[0]-r[0],t[1]-r[1])>max(r[2],r[4])*.88 for r in rocks)]
bush=[t for t in bush if all(math.hypot(t[0]-r[0],t[1]-r[1])>max(r[2],r[4])*.72 for r in rocks)]
Path('src/hill-plan-data.json').write_text(json.dumps(dict(dem=dem,cover=lc,bounds=bounds,stairs=chain,ped=ped,approach=main,terrace=[list(p) for p in terrace.exterior.coords[:-1]]),separators=(',',':'))+'\n')
(root/'landmarks/antaragange-hill.json').write_text(json.dumps(dict(context=ctx,replaceOuter=replace,trees=trees,rocks=rocks,bush=bush,parking=parking_ring,sourceNotes='Actual Copernicus DSM, ESA WorldCover and OSM step/road plan; procedure-based boulders and vegetation; approximate exterior terrace and parking from public references.'),separators=(',',':'))+'\n')
print('DEM',dem['width'],dem['height'],'landcover',ww,lc['height'],'roof',len(ctx),'rejected',skipped,'trees',len(trees),'rocks',len(rocks),'shrubs',len(bush))
