"""Relieve real y foto de satélite de Galicia para el viaje 3D.

Descarga y junta piezas (teselas) de dos fuentes abiertas y las reproyecta al
marco del mapa (el mismo de src/galiciaGeo.ts):
  - Elevación (y fondo del mar): AWS Terrain Tiles, formato «terrarium»
    (Mapzen; datos de SRTM, GMTED, ETOPO1 y otros). Uso libre con atribución.
  - Satélite: Sentinel-2 cloudless 2020 de EOX (https://s2maps.eu),
    CC BY-NC-SA 4.0. Contiene datos modificados de Copernicus Sentinel 2020.

Salida (public/geo/):
  relieve.png   altura en metros, de -400 a 2200: h = (R*256 + G) / 65535 * 2600 - 400
  satelite.jpg  2048 px de ancho; satelite-1k.jpg para móviles
  parada-N.jpg  detalle de cada parada (zoom 13, unos 16 x 16 km), se carga al llegar

Uso: python scripts/datos_galicia.py [--paradas]   (--paradas: solo el detalle; las teselas se guardan en .shots/tiles)
"""
import io
import math
import os
import sys
import time
import urllib.request

import numpy as np
from PIL import Image

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
CACHE = os.path.join(ROOT, ".shots", "tiles")
OUT = os.path.join(ROOT, "public", "geo")

# Marco del mapa (igual que scripts/mapa_galicia.py).
LON0, LON1 = -9.75, -6.55
LAT0, LAT1 = 41.7, 43.92
KX = math.cos(math.radians(42.8))
ASPECT = (LAT1 - LAT0) / ((LON1 - LON0) * KX)

DEM_URL = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"
SAT_URL = "https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2020_3857/default/g/{z}/{y}/{x}.jpg"


def tile_xy(lon, lat, z):
    n = 2 ** z
    x = (lon + 180) / 360 * n
    lr = math.radians(lat)
    y = (1 - math.log(math.tan(lr) + 1 / math.cos(lr)) / math.pi) / 2 * n
    return x, y


def fetch(url, path):
    if not os.path.exists(path):
        req = urllib.request.Request(url, headers={"User-Agent": "portafolio-mapa/1.0"})
        for attempt in range(5):
            try:
                with urllib.request.urlopen(req, timeout=60) as r:
                    data = r.read()
                break
            except OSError:
                if attempt == 4:
                    raise
                time.sleep(1.5 * (attempt + 1))
        with open(path, "wb") as f:
            f.write(data)
    return Image.open(path)


# Centro de cada parada (el sitio en tierra de src/tourData.ts) y el medio ancho del detalle.
STOP_PINS = [(-9.058, 42.776), (-9.27, 42.885), (-9.21, 43.16), (-8.406, 43.386), (-8.395, 43.335), (-8.87, 42.565), (-8.905, 42.22), (-8.72, 42.24)]
DETAIL_LON = 0.1
DETAIL_LAT = 0.075


def mosaic(kind, url, z, box=None):
    lon0, lat0, lon1, lat1 = box or (LON0, LAT0, LON1, LAT1)
    x0, y0 = tile_xy(lon0, lat1, z)
    x1, y1 = tile_xy(lon1, lat0, z)
    tx0, ty0, tx1, ty1 = int(x0), int(y0), int(x1), int(y1)
    w = (tx1 - tx0 + 1) * 256
    h = (ty1 - ty0 + 1) * 256
    img = Image.new("RGB", (w, h))
    os.makedirs(os.path.join(CACHE, kind), exist_ok=True)
    total = (tx1 - tx0 + 1) * (ty1 - ty0 + 1)
    k = 0
    for tx in range(tx0, tx1 + 1):
        for ty in range(ty0, ty1 + 1):
            t = fetch(url.format(z=z, x=tx, y=ty), os.path.join(CACHE, kind, f"{z}_{tx}_{ty}" + (".png" if kind == "dem" else ".jpg")))
            img.paste(t.convert("RGB"), ((tx - tx0) * 256, (ty - ty0) * 256))
            k += 1
        print(f"  {kind} z{z}: {k}/{total}", end="\r")
    print()
    return img, tx0, ty0


def reproject(src, tx0, ty0, z, out_w, box=None):
    """Del mosaico (Mercator) al marco del mapa (equirectangular), con interpolación bilineal."""
    lon0, lat0, lon1, lat1 = box or (LON0, LAT0, LON1, LAT1)
    out_h = int(round(out_w * (lat1 - lat0) / ((lon1 - lon0) * KX)))
    a = np.asarray(src).astype(np.float64)
    lon = lon0 + (np.arange(out_w) + 0.5) / out_w * (lon1 - lon0)
    lat = lat1 - (np.arange(out_h) + 0.5) / out_h * (lat1 - lat0)
    n = 2 ** z
    px = ((lon + 180) / 360 * n - tx0) * 256 - 0.5
    lr = np.radians(lat)
    py = ((1 - np.log(np.tan(lr) + 1 / np.cos(lr)) / math.pi) / 2 * n - ty0) * 256 - 0.5
    X, Y = np.meshgrid(px, py)
    x0 = np.clip(np.floor(X).astype(int), 0, a.shape[1] - 2)
    y0 = np.clip(np.floor(Y).astype(int), 0, a.shape[0] - 2)
    fx = (X - x0)[..., None]
    fy = (Y - y0)[..., None]
    c = a[y0, x0] * (1 - fx) * (1 - fy) + a[y0, x0 + 1] * fx * (1 - fy) + a[y0 + 1, x0] * (1 - fx) * fy + a[y0 + 1, x0 + 1] * fx * fy
    return c


def paradas():
    print("Detalle de las paradas…")
    for i, (lo, la) in enumerate(STOP_PINS):
        box = (lo - DETAIL_LON, la - DETAIL_LAT, lo + DETAIL_LON, la + DETAIL_LAT)
        det, dx0, dy0 = mosaic("sat", SAT_URL, 13, box)
        d = reproject(det, dx0, dy0, 13, 1024, box)
        Image.fromarray(np.clip(d, 0, 255).astype(np.uint8)).save(os.path.join(OUT, f"parada-{i}.jpg"), quality=82, optimize=True, progressive=True)


def main():
    os.makedirs(OUT, exist_ok=True)
    if "--paradas" in sys.argv:
        paradas()
        return 0
    print("Elevación…")
    dem, tx0, ty0 = mosaic("dem", DEM_URL, 10)
    # Se decodifica antes de interpolar (interpolar los bytes codificados daría saltos).
    d = np.asarray(dem).astype(np.float64)
    meters = d[..., 0] * 256 + d[..., 1] + d[..., 2] / 256 - 32768
    m_img = np.stack([meters, meters, meters], axis=-1)
    m = reproject(m_img, tx0, ty0, 10, 768)[..., 0]
    # 16 bits en rojo y verde (el azul a cero comprime mejor): basta de -400 a 2200 m.
    enc = np.round((np.clip(m, -400, 2200) + 400) / 2600 * 65535)
    r = np.floor(enc / 256)
    g = enc - r * 256
    Image.fromarray(np.stack([r, g, np.zeros_like(r)], axis=-1).astype(np.uint8)).save(os.path.join(OUT, "relieve.png"), optimize=True)
    print(f"  relieve.png {m.shape[1]}x{m.shape[0]}, de {m.min():.0f} a {m.max():.0f} m")

    print("Satélite…")
    sat, sx0, sy0 = mosaic("sat", SAT_URL, 11)
    s = reproject(sat, sx0, sy0, 11, 2048)
    img = Image.fromarray(np.clip(s, 0, 255).astype(np.uint8))
    img.save(os.path.join(OUT, "satelite.jpg"), quality=84, optimize=True, progressive=True)
    img.resize((1024, int(round(1024 * ASPECT))), Image.LANCZOS).save(os.path.join(OUT, "satelite-1k.jpg"), quality=82, optimize=True, progressive=True)
    paradas()
    for f in ("relieve.png", "satelite.jpg", "satelite-1k.jpg") + tuple(f"parada-{i}.jpg" for i in range(len(STOP_PINS))):
        print(f"  {f}: {os.path.getsize(os.path.join(OUT, f)) / 1024:.0f} KB")
    return 0


if __name__ == "__main__":
    sys.exit(main())
