"""Extract bounded smoothed GLO-30 source context for Mother Teresa school.
Usage: /usr/bin/python3 tools/campus_terrain.py /path/to/KOLAR_DIGITAL_TWIN.zip
Uses existing archive only; no downloads.
"""
from pathlib import Path
import sys, zipfile, tempfile, json, hashlib, numpy as np
from osgeo import gdal
from scipy.ndimage import gaussian_filter,map_coordinates
with tempfile.TemporaryDirectory() as tmp:
    fname=Path(tmp)/"elevation_wgs84.tif"
    with zipfile.ZipFile(sys.argv[1]) as src:
        fname.write_bytes(src.read("KOLAR_DIGITAL_TWIN/terrain/elevation_wgs84.tif"))
    gdal.UseExceptions()
    ds=gdal.Open(str(fname));a=ds.ReadAsArray().astype(np.float64)
    g=ds.GetGeoTransform();nd=ds.GetRasterBand(1).GetNoDataValue()
    mask=np.isfinite(a) if nd is None else np.isfinite(a)&(a!=nd)
    sm=gaussian_filter(np.where(mask,a,0),1)/np.maximum(gaussian_filter(mask.astype(float),1),1e-9)
    x0,z0,step=-360,-810,30
    X,Z=np.meshgrid(np.arange(x0,1,step),np.arange(z0,-449,step))
    lon=78.12648+X.ravel()/108300;lat=13.1322-Z.ravel()/111200
    col=(lon-g[0])/g[1]-.5;row=(lat-g[3])/g[5]-.5
    samples=map_coordinates(sm,[row,col],order=1)
    assert np.isfinite(samples).all()
    out={
      "source":"Copernicus DEM GLO-30 Public 2021 release; KOLAR_DIGITAL_TWIN/terrain/elevation_wgs84.tif",
      "source_sha256":hashlib.sha256(fname.read_bytes()).hexdigest(),
      "licence":"https://documentation.dataspace.copernicus.eu/APIs/SentinelHub/Data/DEM/resources/license/License-COPDEM-30.pdf",
      "attribution":"Produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.",
      "disclaimer":"The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability for any use of the Copernicus WorldDEM-30.",
      "quality":"Digital surface model incl. roofs/vegetation; 1 arcsecond native resolution; Gaussian filter sigma 1 source pixel, bilinear sampling into game axes; context not surveyed pavement/finished ground levels.",
      "datum_m_EGM2008":840.0,"origin_game_xz":[x0,z0],"spacing_game_m":step,
      "width":X.shape[1],"height":X.shape[0],"relative_elevation_m":np.round(samples-840,3).tolist()
    }
    dest=Path(__file__).resolve().parents[1]/"src"/"campus-terrain-grid.json"
    dest.write_text(json.dumps(out,separators=(",",":"))+"\n")
    print(f"Extracted {samples.size} contextual samples; {samples.min():.2f} to {samples.max():.2f}m EGM2008.")

    # Keep the independent categorical landcover layer separate from DEM.
    land=Path(tmp)/"landcover_wgs84.tif"
    with zipfile.ZipFile(sys.argv[1]) as src:
        land.write_bytes(src.read("KOLAR_DIGITAL_TWIN/terrain/landcover_wgs84.tif"))
    ld=gdal.Open(str(land));lc=ld.ReadAsArray();lg=ld.GetGeoTransform()
    lx,lz=np.meshgrid(np.arange(-350,-19,10),np.arange(-810,-499,10))
    lon=78.12648+lx.ravel()/108300;lat=13.1322-lz.ravel()/111200
    ix=np.floor((lon-lg[0])/lg[1]).astype(int);iz=np.floor((lat-lg[3])/lg[5]).astype(int)
    klass=lc[iz,ix]
    out={
      "source":"ESA WorldCover 2021 v200, nominal 10m classes; KOLAR_DIGITAL_TWIN/terrain/landcover_wgs84.tif",
      "source_sha256":hashlib.sha256(land.read_bytes()).hexdigest(),
      "licence":"CC BY 4.0",
      "attribution":"Contains modified ESA WorldCover 2021 data, © ESA WorldCover project 2021, funded by ESA.",
      "quality":"Categorical model, not measured vegetation or individual trees; nearest source class at each game grid point.",
      "origin_game_xz":[-350,-810],"spacing_game_m":10,"width":lx.shape[1],"height":lx.shape[0],
      "classes":klass.astype(int).tolist()
    }
    dest=Path(__file__).resolve().parents[1]/"src"/"campus-landcover-grid.json"
    dest.write_text(json.dumps(out,separators=(",",":"))+"\n")
    print("Independent landcover classes and counts:",np.unique(klass,return_counts=True))
