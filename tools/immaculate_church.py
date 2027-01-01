import json,zipfile,sys
from pathlib import Path
from shapely.geometry import Polygon,shape
from shapely.ops import transform
a=zipfile.ZipFile(sys.argv[1])
key='overture:c240521b-e3bf-4bbc-b28f-1b3a0baa77e1'
f=next(f for f in json.load(a.open('KOLAR_DIGITAL_TWIN/geography/buildings.geojson'))['features'] if f['id']==key)
g=transform(lambda x,y: ((x-78.12648)*108300,(13.1322-y)*111200),shape(f['geometry']))
r=[[round(x,3),round(y,3)] for x,y in g.exterior.coords[:-1]]
roads,places,features,outer=json.loads(Path('public/kolar.json').read_text())
print('ring',r)
replace=[]
for i,(r2,h) in enumerate(outer):
 p=Polygon(r2)
 if p.is_valid and p.area and p.intersection(g).area/p.area>.65:
  replace.append(i)
  print('duplicate',i,round(p.area),round(p.intersection(g).area/p.area,2),h)
data={'name':'Immaculate Heart of Mary Church','sourceId':key,'sourceIds':[key],'source':f['properties'],'ring':r,'pin':[1038.467,-915.8432],'heightM':9.39,'replaceOuter':replace,
'sources':['https://www.bangalorearchdiocese.org/parish-directory','https://www.google.com/maps/place/Immaculate+Heart+of+Mary+Church/@13.140436,78.1360688,17z/data=!3m1!4b1!4m6!3m5!1s0x3badf0ed79eb32f5:0xce5399aef949823f!8m2!3d13.140436!4d78.1360688','April 2021 exterior and August 2021 portico photos, same place listing; satellite imagery viewed 2027-01-02.'],
'status':'Accepted licensed source roof detection; photographic appearance manually modeled, dimensions approximated; no survey, interior, security or access details.'}
Path('public/landmarks/immaculate-church.json').write_text(json.dumps(data,separators=(',',':'))+'\n')
