"""Convert the atlas to independent game layers. Requires Pillow."""
import json, shutil, sys
from pathlib import Path
from PIL import Image, ImageDraw
from pilot import local, save, out

atlas=Path(sys.argv[1]).parent
manifest=json.loads((atlas/'manifest.json').read_text())
assert manifest['origin_lonlat']==[78.12648,13.1322]
ids=set()
patches=set()
samples=[]
tiles=sorted(manifest['tiles'],key=lambda t:sum((v+50)**2 for v in t['bounds_local_xz_m'][:2]))
for tile in tiles:
    folder=atlas/'tiles'/tile['tile_id']
    geometry=json.loads((folder/'geometry_odbl.json').read_text())['datasets']
    ids.update(b['id'] for b in geometry['building_default'])
    layer=json.loads((folder/'canopy_ccby.json').read_text())
    raster=Image.open(folder/'canopy_height_m.png')
    assert raster.size==(100,100) and raster.mode=='L'
    x0,z0,_,_=layer['bounds_local_xz_m']
    # Rasterize at twice the sample resolution to test pixel centres.
    mask=Image.new('1',(200,200))
    pen=ImageDraw.Draw(mask)
    for patch in layer['patches']:
        patches.add(patch['id'])
        geom=patch['geometry_local_xz_m']
        polygons=[geom['coordinates']] if geom['type']=='Polygon' else geom['coordinates']
        for rings in polygons:
            for i,ring in enumerate(rings):
                pen.polygon([((x-x0)*2,(z-z0)*2) for x,z in ring],fill=int(i==0))
    # Bilinear interpolation from the tile corners registers the UTM samples
    # to the same lon/lat projection as the existing roads and full footprints.
    nw,ne,se,sw=map(local,layer['corner_lonlat_NW_NE_SE_SW'])
    for i in range(0,100,5):
        for j in range(0,100,5):
            cells=[(x+.5,z+.5,raster.getpixel((x,z))) for x in range(i,i+5) for z in range(j,j+5)
                   if mask.getpixel((x*2+1,z*2+1)) and 3<=raster.getpixel((x,z))<255]
            n=len(cells)
            if not n: continue
            u,v=[sum(c[k] for c in cells)/n/100 for k in (0,1)]
            x,z=[round((1-v)*((1-u)*a+u*b)+v*((1-u)*d+u*c),1) for a,b,c,d in zip(nw,ne,se,sw)]
            samples.append([x,z,max(c[2] for c in cells),round(.68*n**.5,1)])
buildings=json.loads((out/'buildings.json').read_text())
assert ids=={b[0] for b in buildings}
assert len(patches)==433
save('canopy.json',samples)
for source in [atlas/'licenses/CANOPY_LICENSE.md',atlas/'canopy_metadata.json']:
    shutil.copy(source,out/source.name)
print(len(tiles),'tiles',len(patches),'patches',len(samples),'canopy samples')
# Keep the ODbL obstruction mask separate from the unfiltered CC BY data.
canvas=Image.new('1',(2200,2200))
draw=ImageDraw.Draw(canvas)
def pixel(p):
    return tuple(round(1100+v*2) for v in p)
for _,_,rings in buildings:
    for i,ring in enumerate(rings):
        draw.polygon(list(map(pixel,ring)),fill=int(i==0))
for _,points,width,*_ in json.load(open('public/kolar.json'))[0]:
    draw.line(list(map(pixel,points)),fill=1,width=round(2*width),joint='curve')
from PIL import ImageFilter
masks=[canvas]+[canvas.filter(ImageFilter.MaxFilter(4*i+1)) for i in range(1,5)]
conflicts=[i for i,(x,z,h,r) in enumerate(samples) if masks[round(r)].getpixel(pixel((x,z)))]
save('conflicts.json',conflicts)
print(len(conflicts),'samples hidden near buildings and roads')
