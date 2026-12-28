"""Extend the existing park canopy only beyond pilot coverage.
Input: bounded CHMv2 raster created by the command in docs/kuvempu-park.md.
Output: CC-BY-only canopy sample layer (not individual verified trees).
"""
from osgeo import gdal
from scipy.ndimage import label
from matplotlib.path import Path
import json
import math
import sys
import numpy as np

D = gdal.Open(sys.argv[1])
a = D.ReadAsArray()
y, x = np.mgrid[:a.shape[0], :a.shape[1]]
lon, dx, _, lat, _, dy = D.GetGeoTransform()
x = (lon + dx * (x + .5) - 78.12648) * 108300
z = (13.1322 - lat - dy * (y + .5)) * 111200
boundary = next(r[3][0] for r in json.load(open('public/city.json'))[0] if r[0] == '485554988')
inside = Path(boundary).contains_points(np.stack([x, z], axis=-1).reshape(-1, 2)).reshape(a.shape)
valid = inside & (a >= 3) & (a < 255)
labels, n = label(valid, np.ones((3, 3), dtype=np.uint8))
counts = np.bincount(labels.ravel())
clusters = np.flatnonzero(counts >= 4)
clusters = clusters[clusters != 0]
# Leave the existing <=500 m pilot's canopy unchanged. The additional six
# metre buffer matches the stadium extension and avoids overlapping crowns.
mask = valid & np.isin(labels, clusters) & (np.hypot(x,z) > 506)
results = []
for ix in range(math.floor(x.min()/5), math.ceil(x.max()/5)):
    for iz in range(math.floor(z.min()/5), math.ceil(z.max()/5)):
        m = mask & (np.floor(x/5) == ix) & (np.floor(z/5) == iz)
        if m.sum() < 3:
            continue
        results.append([round(float(x[m].mean()),1), round(float(z[m].mean()),1),
                        int(a[m].max()), round(math.sqrt(m.sum()*abs(dx*108300*dy*111200)/math.pi),2)])
print('park_pixels', int(inside.sum()), 'canopy_pixels_ge3m', int(valid.sum()),
      'extra_cells', int(mask.sum()), 'extra_samples', len(results))
json.dump(results,open('public/landmarks/kuvempu-canopy.json','w'),separators=(',',':'))
