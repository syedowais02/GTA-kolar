import json,zipfile,sys
from pathlib import Path
from shapely.geometry import Polygon,shape
from shapely.ops import transform,unary_union
a=zipfile.ZipFile(sys.argv[1])
ids=['overture:fcb0c150-b8e8-4bd5-be60-a299410cb424','overture:87eb45c8-82a0-41a5-8ecc-3318340c6f23']
fs=[f for f in json.load(a.open('KOLAR_DIGITAL_TWIN/geography/buildings.geojson'))['features'] if f['id'] in ids]
records=[]
for key in ids:
 f=next(f for f in fs if f['id']==key);g=transform(lambda x,y: ((x-78.12648)*108300,(13.1322-y)*111200),shape(f['geometry']))
 r=[[round(x,3),round(y,3)] for x,y in g.exterior.coords[:-1]]
 records.append({'id':key,'ring':r,'source':f['properties'],'heightM':f['properties']['height_m']})
 print(key,r)
g=unary_union([Polygon(r['ring']) for r in records])
roads,places,features,outer=json.loads(Path('public/kolar.json').read_text())
replace=[]
for i,(r2,h) in enumerate(outer):
 p=Polygon(r2)
 if p.is_valid and p.area and p.intersection(g).area/p.area>.65:
  replace.append(i)
  print('duplicate',i,round(p.area),h)
data={'name':'T. Channaiah Rangamandira','sourceIds':ids,'records':records,'listingPin':[1035.608,-826.127],'roadReference':[1050.723,-722.6332],'actualSiteApprox':[1012,-724],'replaceOuter':replace,
'sources':['https://kolar.nic.in/en/t-channaiah-theatre/','https://kolar.nic.in/en/janaparauthsava_about_en/','https://www.google.com/maps/place/T.+Channaiah+Rangamandira/@13.1396292,78.1360424,272m/data=!3m1!1e3!4m6!3m5!1s0x3badf0f28d7e6b6d:0xdc8dd6d0c6469ccd!8m2!3d13.1396292!4d78.1360424','https://www.google.com/maps/@?api=1&map_action=pano&pano=q6uLllq-XNkPto-OXIpbvA&heading=267.82&pitch=0','Aug 2022 venue exterior photo and Jan 2023 signed Street View observed directly. Listing pin lands on market stall 103m north, corrected by street panorama and archive roof correspondence.'],
'status':'Accepted licensed roof detections; photographic façade and streetscape manually modeled, approximate; no survey, interior/security/personnel details.'}
Path('public/landmarks/rangamandira.json').write_text(json.dumps(data,separators=(',',':'))+'\n')

# Build the sign masks from the existing licensed Kannada font. This is
# rasterized original text, converted to geometry runs, not photo texture.
from fontTools.ttLib import TTFont
from PIL import Image,ImageDraw,ImageFont
from io import BytesIO
font=next(Path('../').glob('GTA-kolar-*/public/art/NotoSansKannada-Bold.woff'))
fnt=TTFont(font);fnt.flavor=None;mem=BytesIO();fnt.save(mem);mem.seek(0)
f=ImageFont.truetype(mem,42)
txt='ಶ್ರೀ ಟಿ. ಚನ್ನಯ್ಯ ರಂಗಮಂದಿರ, ಕೋಲಾರ'
bb=f.getbbox(txt);im=Image.new('L',(bb[2]-bb[0]+2,bb[3]-bb[1]+2))
ImageDraw.Draw(im).text((1-bb[0],1-bb[1]),txt,font=f,fill=255)
w,h=im.size;im=im.resize((int(w*25/h),25));w,h=im.size
runs=[]
for y in range(h):
 x=0
 while x<w:
  if im.getpixel((x,y))<110:x+=1;continue
  a0=x
  while x<w and im.getpixel((x,y))>=110:x+=1
  runs.append([a0,y,x-a0])
data['sign']={'text':txt,'width':w,'height':h,'runs':runs,'font':'Noto Sans Kannada Bold (SIL OFL; existing project font). Original rendered text geometry only.'}
Path('public/landmarks/rangamandira.json').write_text(json.dumps(data,separators=(',',':'),ensure_ascii=False)+'\n')
