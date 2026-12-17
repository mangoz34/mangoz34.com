"""Build the local city index from GeoNames cities15000.zip, countryInfo.txt
and admin1CodesASCII.txt. Pass the directory containing these files.
https://download.geonames.org/export/dump/ (CC BY 4.0)
"""
import gzip
import json
import re
import sys
import zipfile
from pathlib import Path

source = Path(sys.argv[1])
def rows(name):
    for line in (source / name).read_text().splitlines():
        if line and not line.startswith('#'):
            yield line.split('\t')

countries = {row[0]: row[4] for row in rows('countryInfo.txt')}
regions = {row[0]: row[2] for row in rows('admin1CodesASCII.txt')}
cities = []
with zipfile.ZipFile(source / 'cities15000.zip') as archive:
    for line in archive.open('cities15000.txt'):
        row = line.decode().split('\t')
        if row[7] == 'PPLX':
            continue
        country = row[8]
        name = row[2] or row[1]
        aliases = {row[1], *[alias for alias in row[3].split(',') if re.fullmatch(r'[一-鿿ぁ-ヿ가-힣]{2,12}', alias)]}
        aliases.discard(name)
        cities.append([int(row[0]), name, country, row[10], round(float(row[4]), 2),
                       round(float(row[5]), 2), sorted(aliases)])
data = dict(countries=countries, regions=regions, cities=cities)
raw = json.dumps(data, ensure_ascii=False, separators=(',', ':')).encode()
Path('public/photo-cities.gz').write_bytes(gzip.compress(raw, mtime=0))
print(len(cities))
