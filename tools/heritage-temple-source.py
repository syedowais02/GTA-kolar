import json,zipfile,sys
from pathlib import Path
from shapely.geometry import shape,Polygon,LineString
from shapely.ops import transform,unary_union
src=zipfile.ZipFile(sys.argv[1]);root=Path('public')
places=json.loads((root/'places.json').read_text());roads,_,_,outer=json.loads((root/'kolar.json').read_text())
names={'someshwara':'496076075','kolaramma':'868202181'}
boundaries={key:places[id][1][:-1] for key,id in names.items()}
compounds=unary_union([Polygon(ring) for ring in boundaries.values()]);target=compounds.buffer(54)
roadshapes=unary_union([LineString(r[1]).buffer(r[2]/2+.50,cap_style=2) for r in roads if r[4]!='792961353' and len(r[1])>1 and LineString(r[1]).distance(target)<50])
context=[];seen=[]
for f in json.load(src.open('KOLAR_DIGITAL_TWIN/geography/buildings.geojson'))['features']:
 if f['geometry']['type']!='Polygon':continue
 h=f['properties'].get('height_m')
 if h is None or not 1<=h<=25:continue
 q=transform(lambda x,y:((x-78.12648)*108300,(13.1322-y)*111200),shape(f['geometry']))
 if not q.is_valid or q.area<6 or not target.contains(q.centroid) or q.intersects(compounds.buffer(.5)) or q.intersection(roadshapes).area>.7:continue
 if any(r.intersection(q).area/min(r.area,q.area)>.4 for r in seen):continue
 seen.append(q);context.append([f['id'],round(h,2),[[[round(x,2),round(z,2)] for x,z in q.exterior.coords[:-1]]]])
replaced=[]
for i,(r,h) in enumerate(outer):
 q=Polygon(r)
 if not q.is_valid or not q.area:continue
 if q.intersection(compounds).area/q.area>.65 or any(g.intersection(q).area/q.area>.65 for g in seen):replaced.append(i)
data={'sourceIds':[f'osm:way/{names[k]}' for k in names], 'someshwara':{'name':'Someshwara Temple','ring':boundaries['someshwara'],'id':'osm:way/496076075','gate':[1304.5,-602.5]},'kolaramma':{'name':'Kolaramma Temple','ring':boundaries['kolaramma'],'id':'osm:way/868202181','gate':[1358,-695.9]},'context':context,'replaceOuter':replaced,'sourceNotes':'Retained OSM area polygons; source roof exterior context extracted from Kolar Digital Twin archive. Monument architecture and arrangement are photo-informed visual estimates; exact sizes, roof outlines, gate and paving positions are not surveyed.'}
(root/'landmarks/heritage-temples.json').write_text(json.dumps(data,separators=(',',':'))+'\n')
print('Context:',len(context),'outer replacements:',replaced)
