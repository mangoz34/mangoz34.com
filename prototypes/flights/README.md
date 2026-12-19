# Offline flight log

This standalone prototype stays outside the Next.js routes. Generate a single HTML file for a browser with Python 3.9 or later. The template alone does not contain data or behavior.

```sh
curl -fsSL https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_land.geojson -o /tmp/mango-land.json
curl -fsSL https://davidmegginson.github.io/ourairports-data/airports.csv -o /tmp/mango-airports.csv
python3 prototypes/flights/build.py /tmp/mango-land.json /tmp/mango-airports.csv ../Flight-log.html
```

The builder samples [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) polygons and indexes [OurAirports](https://ourairports.com/data/) locations with three-letter IATA codes, excluding closed facilities. The source data can change. Example trips are synthetic. Route curves connect airport coordinates and do not represent tracking data.

Open the generated file in the same browser at the same path. File URL storage varies by browser. Use Download records to save a JSON copy before moving the file or clearing browser data. This prototype has no server sync or import. Keep personal exports outside source control.
