"""Regenerate the accepted roof and approximate public exterior volumes.
Run with python3 tools/mini-vidhana-source.py ARCHIVE.zip GAME_PUBLIC_DIR.
Requires Shapely. No map imagery embedded or traced."""
import json,zipfile,sys,math
from pathlib import Path
from shapely.geometry import Polygon,shape,LineString
from shapely.ops import transform,unary_union
a=zipfile.ZipFile(sys.argv[1]); public=Path(sys.argv[2])
id='overture:d518261d-0ddb-4b46-8a93-0773deccc02a'
f=next(f for f in json.load(a.open('KOLAR_DIGITAL_TWIN/geography/buildings.geojson'))['features'] if f['id']==id)
local=lambda x,y:((x-78.12648)*108300,(13.1322-y)*111200)
g=transform(local,shape(f['geometry']))
ring=lambda p:[[round(x,3),round(z,3)] for x,z in p.exterior.coords[:-1]]
# Derive frame from original long edge. South source roof is retained; the
# photographed mass toward road is approximated using simple original volumes.
r=ring(g);p,q=r[:2]
L=math.dist(p,q);u=((q[0]-p[0])/L,(q[1]-p[1])/L);v=(-u[1],u[0]);x,z=(p[0]+q[0])/2,(p[1]+q[1])/2
pt=lambda a,b:(x+u[0]*a+v[0]*b,z+u[1]*a+v[1]*b)
rect=lambda a,b,c,d:Polygon([pt(a,c),pt(b,c),pt(b,d),pt(a,d)])
# Main mass, two slightly projecting front wings and broad portico.
body=rect(-L/2,L/2,-14,11.63)
left=rect(-L/2,-L/2+9,-16,1)
right=rect(L/2-9,L/2,-16,1)
portico=rect(-6.5,6.5,-24,-14)
outline=unary_union([body,left,right,portico])
# Include visual eaves margin while preserving mapped road widths.
visual=outline.buffer(.75,join_style=2)
roads,_,_,outer=json.load(open(public/'kolar.json'))
replacement=[]
for i,(r2,h) in enumerate(outer):
 p=Polygon(r2)
 if p.is_valid and p.area and p.intersection(visual).area/p.area>.65:replacement.append(i)
assert all(LineString(a[1]).distance(visual)>a[2]/2+.6 for a in roads if len(a[1])>1)
data={'name':'Mini Vidhana Soudha, Kolar','sourceId':id,'sourceIds':[id],
'source':f['properties'],'ring':r,'pin':[1132.212,-915.732],'heightM':11.05,'replaceOuter':replacement,
'frame':{'origin':[round(x,3),round(z,3)],'yaw':math.atan2(-u[1],u[0]),'length':L},
'exteriorOutline':ring(outline),'visualReserve':ring(visual),
'sources':['https://www.google.com/maps/place/Sub+Registrar+Office+Mini+Vidhan+Soudha,+Kolar/','https://www.google.com/maps/@13.140435,78.1369344,272m/data=!3m1!1e3','https://koneapp.cmsuat.co.in/Public/AvailableCentersServiceCityWise?param=WUVUQW1acVpYQ0krditwTS82L3BsQT09','August 2019 exterior photo on the same public place listing; roof viewed January 2, 2027.'],
'status':'Accepted archival source rectangle represents southern roof portion; front architectural mass, porch, exact heights, proportions, exterior outline and roof forms are original visual estimates, not a surveyed footprint. Exterior only; no interior access details, layouts, security or personnel.'}
Path('public/landmarks/mini-vidhana.json').write_text(json.dumps(data,separators=(',',':'))+'\n')
print('source area',g.area,'visual envelope',round(visual.area,1),'outer replacements',replacement)
