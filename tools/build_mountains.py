"""Turn the KOLAR_DIGITAL_TWIN native WGS84 elevation.tif into a compact game skyline grid."""
import argparse
import base64
import hashlib
import json
from pathlib import Path

from osgeo import gdal
import numpy as np

SOURCE = "https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N13_00_E078_00_DEM/Copernicus_DSM_COG_10_N13_00_E078_00_DEM.tif"
LICENSE = "https://documentation.dataspace.copernicus.eu/APIs/SentinelHub/Data/DEM/resources/license/License-COPDEM-30.pdf"
ATTRIBUTION = "Produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved."
DISCLAIMER = "The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability for any use of the Copernicus WorldDEM-30."

def main():
    p = argparse.ArgumentParser()
    p.add_argument("dem", type=Path, help="KOLAR_DIGITAL_TWIN/terrain/elevation_wgs84.tif")
    p.add_argument("output", type=Path)
    args = p.parse_args()
    gdal.UseExceptions()
    ds = gdal.Open(str(args.dem))
    crs = ds.GetSpatialRef()
    if not crs.IsGeographic() or str(crs.GetAuthorityCode(None)) != "4326":
        raise ValueError("WGS84 EPSG:4326 source required")
    gt = ds.GetGeoTransform()
    if not (gt[1] > 0 and gt[5] < 0 and gt[2] == 0 and gt[4] == 0):
        raise ValueError("Expected north-up rectangular grid")
    a = ds.ReadAsArray()
    valid = np.isfinite(a)
    nodata = ds.GetRasterBand(1).GetNoDataValue()
    if nodata is not None:
        valid &= a != nodata
    # Existing game's flat vertical zero is anchored to the nearest native
    # source sample to the Clock Tower. This is a datum, not a surveyed height.
    origin_lon, origin_lat = 78.12648, 13.1322
    row = round((origin_lat - gt[3]) / gt[5] - .5)
    col = round((origin_lon - gt[0]) / gt[1] - .5)
    if not valid[row, col]:
        raise ValueError("No data at origin")
    base = int(round(float(a[row, col])))
    sx, sz = 108300, 111200
    x0 = (gt[0] + gt[1] / 2 - origin_lon) * sx
    z0 = (origin_lat - (gt[3] + gt[5] / 2)) * sz
    dx, dz = gt[1] * sx, -gt[5] * sz
    offsets = np.rint(a[valid] - base)
    if not ((offsets > -32768).all() and (offsets <= 32767).all()):
        raise ValueError("Height offsets exceed int16")
    grid = np.full(a.shape, -32768, dtype="<i2")
    grid[valid] = offsets.astype("<i2")
    i, j = np.unravel_index(np.argmax(np.where(valid, a, -np.inf)), a.shape)
    out = dict(
        version=1, source="Copernicus DEM GLO-30 Public 2021 release",
        source_url=SOURCE, license_url=LICENSE, attribution=ATTRIBUTION,
        disclaimer=DISCLAIMER, source_sha256=hashlib.sha256(args.dem.read_bytes()).hexdigest(),
        native_crs="EPSG:4326", vertical_datum="EGM2008 orthometric metres",
        description="Source-derived visual skyline. Elevation is a DSM, not surveyed terrain; observed 2011–2015 with possible infill. Rounded to 1m for compact storage.",
        origin_lon=origin_lon, origin_lat=origin_lat, x_scale=sx, z_scale=sz,
        x0=x0,z0=z0,dx=dx,dz=dz,width=a.shape[1],height=a.shape[0],
        base_m=base, origin_native_height_m=float(a[row,col]), encoding="signed little-endian int16 offsets from base_m; -32768 means no data",
        min_m=float(a[valid].min()),max_m=float(a[valid].max()),
        peak_native={"lon":gt[0]+gt[1]*(j+.5),"lat":gt[3]+gt[5]*(i+.5),"elevation_m":float(a[i,j])},
        valid_cells=int(valid.sum()),
        heights_base64=base64.b64encode(grid.tobytes()).decode("ascii"),
    )
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":"))+"\n")
    print("grid", grid.shape, "valid", valid.sum(), "datum", base, "peak", out["peak_native"])
    print("file bytes", args.output.stat().st_size)

if __name__ == "__main__":
    main()
