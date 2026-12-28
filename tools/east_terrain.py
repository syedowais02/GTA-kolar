"""Extract a small, smoothed DSM grid for KSRTC to Bilal using the prior licensed city archive.
Requires Python GDAL, NumPy and SciPy; no network requests.
Usage: python tools/east_terrain.py /path/to/KOLAR_DIGITAL_TWIN.zip
"""
from pathlib import Path
import sys, zipfile, tempfile, json, hashlib, numpy as np
from osgeo import gdal
from scipy.ndimage import gaussian_filter, map_coordinates

origin=(78.12648,13.1322)
scales=(108300,111200)
with tempfile.TemporaryDirectory() as tmp:
    fname=Path(tmp)/"elevation_wgs84.tif"
    with zipfile.ZipFile(sys.argv[1]) as src:
        fname.write_bytes(src.read("KOLAR_DIGITAL_TWIN/terrain/elevation_wgs84.tif"))
    gdal.UseExceptions()
    ds=gdal.Open(str(fname))
    a=ds.ReadAsArray().astype(np.float64)
    g=ds.GetGeoTransform()
    nd=ds.GetRasterBand(1).GetNoDataValue()
    if nd is not None:
        mask=np.isfinite(a)&(a!=nd)
    else:
        mask=np.isfinite(a)
    # One source pixel (~30m) sigma, reducing building/tree-induced noise.
    # This is a low-pass DSM, not a ground-only LiDAR or level survey.
    a=gaussian_filter(np.where(mask,a,0.),1)/np.maximum(gaussian_filter(mask.astype(float),1),1e-9)
    def sample(x,z):
        lon=origin[0]+np.asarray(x)/scales[0];lat=origin[1]-np.asarray(z)/scales[1]
        col=(lon-g[0])/g[1]-.5;row=(lat-g[3])/g[5]-.5
        return map_coordinates(a,[np.atleast_1d(row),np.atleast_1d(col)],order=1)
    step=30;x0=270;z0=-1410
    x=np.arange(x0,1081,step);z=np.arange(z0,-299,step)
    X,Z=np.meshgrid(x,z)
    datum=float(sample(0,0)[0])
    grid=(sample(X.ravel(),Z.ravel())-datum).reshape(len(z),len(x))
    # Source elevations are retained relative to the smoothed Clock Tower
    # datum; the JS renderer blends the bounded field into the old world.
    out={
      "source":"Copernicus DEM GLO-30 (2021 release; TanDEM-X acquisitions 2011–2015), GLO-30 Public licence; KOLAR_DIGITAL_TWIN/terrain/elevation_wgs84.tif",
      "source_sha256":hashlib.sha256(fname.read_bytes()).hexdigest(),
      "licence":"https://documentation.dataspace.copernicus.eu/APIs/SentinelHub/Data/DEM/resources/license/License-COPDEM-30.pdf",
      "attribution":"Produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.",
      "disclaimer":"The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability for any use of the Copernicus WorldDEM-30.",
      "qualification":"Original digital surface model (roofs and vegetation included), nominal 1 arcsecond. Gaussian sigma 1 native pixel + bilinear sampling; only broad contextual elevation. Not surveyed pavement or exact slopes.",
      "datum_m_EGM2008":round(datum,4),
      "origin_game_xz":[x0,z0],"spacing_game_m":step,
      "width":len(x),"height":len(z),
      "relative_elevation_m":np.round(grid,3).ravel().tolist()
    }
    dest=Path(__file__).resolve().parents[1]/"src"/"east-terrain-grid.json"
    dest.write_text(json.dumps(out,separators=(",",":"))+"\n")
    print("Datum",datum,"relative model range",grid.min(),grid.max(),"samples",grid.size)
