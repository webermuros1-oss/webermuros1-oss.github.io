"""Fondo de la web: carta náutica de la ría de Muros e Noia en líneas finas.

Curvas de nivel (tierra, cada 50 m), línea de costa y veriles (mar, cada 10 m),
sacados de AWS Terrain Tiles (formato «terrarium»; Mapzen, datos SRTM, GMTED,
ETOPO1 y otros; uso libre con atribución).

Salida: public/carta-muros.svg  (trazo fino, sin relleno; la web lo pinta casi invisible)
Uso: python scripts/carta_muros.py   (las teselas se guardan en .shots/tiles)
"""
import io
import math
import os
import time
import urllib.request

import numpy as np
from PIL import Image

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
CACHE = os.path.join(ROOT, ".shots", "tiles")
OUT = os.path.join(ROOT, "public", "carta-muros.svg")
DEM_URL = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"

# Encuadre: la ría de Muros e Noia con el cabo de Fisterra al norte-oeste.
LON0, LON1 = -9.36, -8.80
LAT0, LAT1 = 42.58, 42.92
Z = 12


def tile_xy(lon, lat, z):
    n = 2 ** z
    x = (lon + 180) / 360 * n
    lr = math.radians(lat)
    y = (1 - math.log(math.tan(lr) + 1 / math.cos(lr)) / math.pi) / 2 * n
    return x, y


def fetch(x, y, z):
    d = os.path.join(CACHE, f"dem{z}")
    os.makedirs(d, exist_ok=True)
    path = os.path.join(d, f"{x}_{y}.png")
    if not os.path.exists(path):
        req = urllib.request.Request(DEM_URL.format(z=z, x=x, y=y), headers={"User-Agent": "portafolio-carta/1.0"})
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
    return Image.open(path).convert("RGB")


def dem(z=Z):
    x0, y0 = tile_xy(LON0, LAT1, z)
    x1, y1 = tile_xy(LON1, LAT0, z)
    tx0, ty0, tx1, ty1 = int(x0), int(y0), int(x1), int(y1)
    img = Image.new("RGB", ((tx1 - tx0 + 1) * 256, (ty1 - ty0 + 1) * 256))
    for ty in range(ty0, ty1 + 1):
        for tx in range(tx0, tx1 + 1):
            img.paste(fetch(tx, ty, z), ((tx - tx0) * 256, (ty - ty0) * 256))
    a = np.asarray(img).astype(np.float64)
    h = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
    # Recorte exacto al encuadre (en píxeles de la tesela, Mercator).
    px0, py0 = (x0 - tx0) * 256, (y0 - ty0) * 256
    px1, py1 = (x1 - tx0) * 256, (y1 - ty0) * 256
    return h[int(py0):int(py1), int(px0):int(px1)]


def blur(a, r):
    k = np.exp(-0.5 * (np.arange(-3 * r, 3 * r + 1) / r) ** 2)
    k /= k.sum()
    pad = 3 * r
    b = np.pad(a, pad, mode="edge")
    b = np.apply_along_axis(lambda v: np.convolve(v, k, mode="same"), 0, b)
    b = np.apply_along_axis(lambda v: np.convolve(v, k, mode="same"), 1, b)
    return b[pad:-pad, pad:-pad]


def upsample(a, f):
    im = Image.fromarray(a.astype(np.float32), mode="F")
    return np.asarray(im.resize((a.shape[1] * f, a.shape[0] * f), Image.BICUBIC)).astype(np.float64)


def contour(a, level):
    """Marching squares: devuelve polilíneas (listas de (x, y))."""
    H, W = a.shape
    segs = []
    b = a >= level
    idx = (b[:-1, :-1].astype(int) << 3) | (b[:-1, 1:].astype(int) << 2) | (b[1:, 1:].astype(int) << 1) | b[1:, :-1].astype(int)
    ys, xs = np.nonzero((idx != 0) & (idx != 15))

    def interp(p, q, vp, vq):
        t = (level - vp) / (vq - vp) if vq != vp else 0.5
        return (p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t)

    for y, x in zip(ys, xs):
        tl, tr, br, bl = a[y, x], a[y, x + 1], a[y + 1, x + 1], a[y + 1, x]
        T = interp((x, y), (x + 1, y), tl, tr)
        R = interp((x + 1, y), (x + 1, y + 1), tr, br)
        B = interp((x, y + 1), (x + 1, y + 1), bl, br)
        L = interp((x, y), (x, y + 1), tl, bl)
        c = idx[y, x]
        table = {1: [(L, B)], 2: [(B, R)], 3: [(L, R)], 4: [(T, R)], 5: [(L, T), (B, R)], 6: [(T, B)], 7: [(L, T)],
                 8: [(L, T)], 9: [(T, B)], 10: [(T, R), (L, B)], 11: [(T, R)], 12: [(L, R)], 13: [(B, R)], 14: [(L, B)]}
        segs.extend(table[c])
    # Unir segmentos en polilíneas.
    key = lambda p: (round(p[0], 4), round(p[1], 4))
    ends = {}
    for i, (p, q) in enumerate(segs):
        ends.setdefault(key(p), []).append(i)
        ends.setdefault(key(q), []).append(i)
    used = [False] * len(segs)
    lines = []
    for i in range(len(segs)):
        if used[i]:
            continue
        used[i] = True
        line = [segs[i][0], segs[i][1]]
        for forward in (True, False):
            while True:
                tip = line[-1] if forward else line[0]
                nxt = None
                for j in ends.get(key(tip), []):
                    if not used[j]:
                        nxt = j
                        break
                if nxt is None:
                    break
                used[nxt] = True
                p, q = segs[nxt]
                other = q if key(p) == key(tip) else p
                if forward:
                    line.append(other)
                else:
                    line.insert(0, other)
        lines.append(line)
    return lines


def simplify(pts, eps):
    if len(pts) < 3:
        return pts
    a, b = np.array(pts[0]), np.array(pts[-1])
    d = b - a
    n = math.hypot(*d)
    arr = np.array(pts[1:-1])
    if n == 0:
        dist = np.hypot(*(arr - a).T)
    else:
        dist = np.abs(d[0] * (arr[:, 1] - a[1]) - d[1] * (arr[:, 0] - a[0])) / n
    i = int(np.argmax(dist))
    if dist[i] > eps:
        return simplify(pts[: i + 2], eps)[:-1] + simplify(pts[i + 1:], eps)
    return [pts[0], pts[-1]]


def path(lines, scale, min_len):
    out = []
    for ln in lines:
        if len(ln) < min_len:
            continue
        ln = simplify(ln, 0.35)
        out.append("M" + " ".join(f"{x * scale:.1f},{y * scale:.1f}" for x, y in ln))
    return "".join(out)


def main():
    import sys
    sys.setrecursionlimit(100000)
    h = dem()
    land = upsample(blur(h, 1), 2)
    # A zoom 12 el mar sale plano (0 m); el fondo viene de ETOPO a zoom 9, muy suavizado.
    deep = dem(9)
    im = Image.fromarray(deep.astype(np.float32), mode="F").resize((land.shape[1], land.shape[0]), Image.BICUBIC)
    sea = blur(np.asarray(im).astype(np.float64), 10)
    sea = np.where(land > 0.5, 1.0, np.minimum(sea, -1.0))  # los veriles no pisan tierra
    sea = blur(sea, 3)
    H, W = land.shape
    scale = 1600 / W
    groups = []
    # Veriles (bajo el mar)
    sea_lines = []
    for d in (5, 10, 20, 30, 40, 50, 60, 80, 100, 120, 150):
        sea_lines += contour(-sea, d)
    groups.append(('class="v"', path(sea_lines, scale, 12)))
    land_lines = []
    for e in range(50, 700, 50):
        land_lines += contour(land, e)
    groups.append(('class="n"', path(land_lines, scale, 10)))
    groups.append(('class="c"', path(contour(land, 1), scale, 8)))
    w, hh = 1600, round(H * scale)
    body = "".join(f'<path {c} d="{d}"/>' for c, d in groups)
    svg = (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {hh}" preserveAspectRatio="xMidYMid slice">'
        "<style>path{fill:none;stroke-linejoin:round;stroke-linecap:round}"
        ".v{stroke:#4f7ea8;stroke-width:.7}.n{stroke:#8fa3b8;stroke-width:.6}.c{stroke:#b9c9d8;stroke-width:1.3}</style>"
        f"{body}</svg>"
    )
    with open(OUT, "w", encoding="utf-8") as f:
        f.write(svg)
    print(OUT, f"{len(svg) / 1024:.0f} KB", w, hh)


if __name__ == "__main__":
    main()
