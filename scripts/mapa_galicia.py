"""Genera src/galiciaGeo.ts: las cuatro provincias de Galicia y las zonas
vecinas como trazados SVG, a partir de Natural Earth (dominio público).

Uso:
  curl -L -o ne10.geojson https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_1_states_provinces.geojson
  python scripts/mapa_galicia.py ne10.geojson
"""
import json
import math
import os
import sys

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
OUT = os.path.join(ROOT, "src", "galiciaGeo.ts")

# Encuadre (longitud, latitud) y escala.
LON0, LON1 = -9.75, -6.55
LAT0, LAT1 = 41.7, 43.92
KX = math.cos(math.radians(42.8))
W = 1000.0
H = W * (LAT1 - LAT0) / ((LON1 - LON0) * KX)

GALICIA = {"La Coruña": "A Coruña", "A Coruña": "A Coruña", "Lugo": "Lugo", "Orense": "Ourense", "Ourense": "Ourense", "Pontevedra": "Pontevedra"}
NEIGHBOURS_ES = {"Asturias", "León", "Zamora"}
NEIGHBOURS_PT = {"Viana do Castelo", "Braga", "Vila Real", "Bragança", "Porto"}


def proj(lon, lat):
    return ((lon - LON0) / (LON1 - LON0) * W, (LAT1 - lat) / (LAT1 - LAT0) * H)


def rdp(pts, eps):
    if len(pts) < 3:
        return pts
    a, b = pts[0], pts[-1]
    dx, dy = b[0] - a[0], b[1] - a[1]
    norm = math.hypot(dx, dy) or 1e-12
    best, idx = 0.0, 0
    for i in range(1, len(pts) - 1):
        p = pts[i]
        d = abs(dy * p[0] - dx * p[1] + b[0] * a[1] - b[1] * a[0]) / norm
        if d > best:
            best, idx = d, i
    if best > eps:
        return rdp(pts[: idx + 1], eps)[:-1] + rdp(pts[idx:], eps)
    return [a, b]


def rings(geom):
    polys = geom["coordinates"] if geom["type"] == "MultiPolygon" else [geom["coordinates"]]
    for poly in polys:
        for ring in poly:
            yield ring


def path(geom, eps):
    out = []
    for ring in rings(geom):
        pts = [proj(lon, lat) for lon, lat in ring]
        # Anillo cerrado: se simplifica en dos mitades (si no, el primer y el último punto coinciden).
        mid = len(pts) // 2
        pts = rdp(pts[: mid + 1], eps)[:-1] + rdp(pts[mid:], eps)
        if len(pts) < 4:
            continue
        out.append("M" + " L".join(f"{x:.1f} {y:.1f}" for x, y in pts) + "Z")
    return "".join(out)


def main():
    src = sys.argv[1] if len(sys.argv) > 1 else "ne10.geojson"
    data = json.load(open(src, encoding="utf-8"))
    provinces = []
    neighbours = []
    for f in data["features"]:
        p = f["properties"]
        name = p.get("name") or ""
        admin = p.get("admin")
        if admin == "Spain" and p.get("region") == "Galicia":
            provinces.append((GALICIA.get(name, name), path(f["geometry"], 0.45)))
        elif (admin == "Spain" and name in NEIGHBOURS_ES) or (admin == "Portugal" and name in NEIGHBOURS_PT):
            neighbours.append(path(f["geometry"], 0.9))
    provinces.sort()
    with open(OUT, "w", encoding="utf-8") as fh:
        fh.write("// Generado por scripts/mapa_galicia.py a partir de Natural Earth (dominio público). No editar a mano.\n\n")
        fh.write(f"export const MAP_W = {W:.0f}\nexport const MAP_H = {H:.0f}\n")
        fh.write(f"const LON0 = {LON0}\nconst LON1 = {LON1}\nconst LAT0 = {LAT0}\nconst LAT1 = {LAT1}\n\n")
        fh.write("/** Longitud y latitud a coordenadas del mapa. */\n")
        fh.write("export function project(lon: number, lat: number): [number, number] {\n")
        fh.write("  return [((lon - LON0) / (LON1 - LON0)) * MAP_W, ((LAT1 - lat) / (LAT1 - LAT0)) * MAP_H]\n}\n\n")
        fh.write("export const PROVINCES: { name: string; d: string }[] = [\n")
        for name, d in provinces:
            fh.write(f"  {{ name: {json.dumps(name, ensure_ascii=False)}, d: {json.dumps(d)} }},\n")
        fh.write("]\n\n")
        fh.write(f"export const NEIGHBOURS = {json.dumps(''.join(neighbours))}\n")
    print("hecho", OUT, len(provinces), "provincias,", len(neighbours), "vecinas", f"{os.path.getsize(OUT) / 1024:.0f} KB")


if __name__ == "__main__":
    main()
