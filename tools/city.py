"""City land use, public sites and neighbourhoods from the same OSM XML as map.py."""
import json,sys,xml.etree.ElementTree as ET
from pathlib import Path
root=ET.parse(sys.argv[1]).getroot()
nodes={n.get('id'):[round((float(n.get('lon'))-78.12648)*108300,1),round((13.1322-float(n.get('lat')))*111200,1)] for n in root.findall('node')}
ways={w.get('id'):[nodes[n.get('ref')] for n in w.findall('nd')] for w in root.findall('way')}
areas=[]
paths=[]
edits={}
labels=[]
for item in root:
    d={t.get('k'):t.get('v') for t in item.findall('tag')}
    key=item.get('id')
    name=d.get('name','')
    if item.tag=='node' and name and d.get('place') in ('suburb','village','hamlet'):
        labels.append([name,nodes[key],d['place']])
    if item.tag=='relation' and d.get('natural')=='scrub':
        rings=[ways[m.get('ref')] for role in ('outer','inner') for m in item.findall('member') if m.get('role')==role]
        assert all(r[0]==r[-1] for r in rings)
        areas.append([key,'scrub',name,rings])
    if item.tag!='way':continue
    ring=ways[key]
    if 'highway' in d:
        edits[key]=item.get('timestamp')[:10]
        if d['highway'] in ('footway','steps','track','path') and d.get('access')!='private':
            paths.append([d['highway'],ring])
    if len(ring)<4 or ring[0]!=ring[-1]:continue
    kind=next((d[k] for k in ('leisure','amenity','landuse','natural') if d.get(k) in
        'stadium pitch playground park school university college police bus_station industrial garages commercial farmland railway scrub'.split()),None)
    if kind:areas.append([key,kind,name,[ring]])
Path('public/city.json').write_text(json.dumps([areas,labels,paths,edits],ensure_ascii=False,separators=(',',':')))
print(len(areas),len(labels))
for key,kind,name,rings in areas:
    if kind in ('stadium','park','pitch','garages'):print(key,kind,rings[0])
