"""Build an offline prototype. Pass ne_110m_land.geojson, airports.csv and the HTML output path."""
import csv
import json
import math
import re
import sys
from pathlib import Path

root = Path(__file__).parent
land, source, output = map(Path, sys.argv[1:])
airports = {}
with source.open(encoding="utf-8-sig") as stream:
    for row in csv.DictReader(stream):
        code = row["iata_code"]
        if re.fullmatch("[A-Z]{3}", code) and row["type"] != "closed":
            airports[code] = [row["municipality"] or row["name"], row["name"],
                              round(float(row["latitude_deg"]), 3), round(float(row["longitude_deg"]), 3)]

# Sample evenly spaced scan lines, reducing dot density near the poles.
polygons = [f["geometry"]["coordinates"] for f in json.loads(land.read_text())["features"]]
points = []
for lat in range(-89, 90):
    step = 360 / round(360 * math.cos(math.radians(lat)))
    for polygon in polygons:
        hits = []
        for ring in polygon:
            for (x, y), (u, v) in zip(ring, ring[1:]):
                if (y <= lat < v) or (v <= lat < y):
                    hits.append(x + (lat-y)*(u-x)/(v-y))
        hits.sort()
        for left, right in zip(hits[::2], hits[1::2]):
            for i in range(math.ceil(left/step), math.ceil(right/step)):
                points.append([lat, round(i*step, 3)])

def encode(data):
    return json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')

page = (root/'index.html').read_text()
page = page.replace('/* STYLE */', (root/'style.css').read_text())
page = page.replace('/* SCRIPT */', (root/'globe.js').read_text())
output.write_text(page.replace('/* LAND */', encode(points)).replace('/* AIRPORTS */', encode(airports)))
print(len(airports), len(points))
