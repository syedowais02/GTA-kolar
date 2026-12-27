"""Extract rail, pedestrian and compound geometry from the same OSM snapshot."""
import sys,json,xml.etree.ElementTree as ET
root=ET.parse(sys.argv[1])
nodes={n.get('id'):[round((float(n.get('lon'))-78.12648)*108300,1),round((13.1322-float(n.get('lat')))*111200,1)] for n in root.findall('node')}
data={}
for w in root.findall('way'):
    key=w.get('id')
    tags={t.get('k'):t.get('v') for t in w.findall('tag')}
    if tags.get('railway') in ['rail','platform'] or key in ['496076059','496076075','868202181','510645556','72098813']:
        data[key]=[tags.get('railway','area'),[nodes[a.get('ref')] for a in w.findall('nd')]]
with open('public/places.json','w') as f:
    json.dump(data,f,separators=(',',':'))
