"""Build separate attributed layers from the Kolar 500 m pack, without network access."""
import sys,json,shutil
from pathlib import Path
root=Path(sys.argv[1])
out=Path('public/pilot')
out.mkdir(parents=True,exist_ok=True)
def local(pair):
    x,y=pair[:2]
    return [round((x-78.12648)*108300,2),round((13.1322-y)*111200,2)]
def save(name,data):
    (out/name).write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')))
buildings=[]
for f in json.loads((root/'buildings.geojson').read_text())['features']:
    assert f['geometry']['type']=='Polygon'
    rings=[[local(p) for p in ring[:-1]] for ring in f['geometry']['coordinates']]
    buildings.append([f['id'],f['properties']['height_m'],rings])
save('buildings.json',buildings)
pins=[]
for f in json.loads(next((root/'places/permissive').glob('*.geojson')).read_text())['features']:
    p=f['properties']
    if p.get('name') and p['basic_category'] in ('hindu_place_of_worship','muslim_place_of_worship','christian_place_of_worship','religious_organization','police_station','government_office','park','elementary_school','public_school'):
        pins.append([p['name'],local(f['geometry']['coordinates']),p['basic_category'],p['id']])
save('pins.json',pins)
for name in ['LICENSE_CDLA-Permissive-2.0.txt','ODbL-1.0.html','ATTRIBUTION_PLACES.md','BUILDING_SOURCES.md']:
    shutil.copyfile((root/'licenses'/name if (root/'licenses'/name).exists() else root.parent/'licenses'/name),out/name)
print(len(buildings),'footprints;',len(pins),'pins')
