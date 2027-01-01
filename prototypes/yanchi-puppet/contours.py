"""Trace the opaque skin, including internal windows. Build-time dependency only."""
from pathlib import Path
import json
import sys
import numpy as np
import cv2
from shapely.geometry import Polygon
from shapely.geometry.polygon import orient

folder = Path(sys.argv[1])
parts = {}
for source in folder.glob("*.png"):
    alpha = cv2.imdecode(np.frombuffer(source.read_bytes(), np.uint8), cv2.IMREAD_UNCHANGED)[:, :, 3]
    curves, links = cv2.findContours((alpha >= 128).astype('uint8'), cv2.RETR_CCOMP, cv2.CHAIN_APPROX_SIMPLE)
    largest = max(range(len(curves)), key=lambda i: cv2.contourArea(curves[i]))
    holes = [c[:,0] for c,link in zip(curves, links[0]) if link[3] == largest and cv2.contourArea(c)>8]
    surface = Polygon(curves[largest][:,0], holes).buffer(0)
    if surface.geom_type != "Polygon":
        surface = max(surface.geoms, key=lambda g: g.area)
    clean = orient(surface.simplify(1.22, preserve_topology=True))
    assert clean.is_valid and abs(clean.area/surface.area-1)<0.02
    def loop(ring):
        return [[round(x,2),round(y,2)] for x,y in ring.coords[:-1]]
    parts[source.stem] = [loop(clean.exterior)] + [loop(ring) for ring in clean.interiors]
print(json.dumps(parts, separators=(',',':')))
