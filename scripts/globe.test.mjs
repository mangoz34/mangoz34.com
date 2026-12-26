import { flightStatistics, flightView, cityByAirport, publicAirports } from "../src/components/globe/flightData.ts";
import { hitTest, placeLabels } from "../src/components/globe/hitTest.ts";
import {
  clusterPlaces,
  createTierTracker,
  zoomTier,
  REGIONAL_TARGET_ZOOM,
  CITY_TARGET_ZOOM,
} from "../src/components/photography/mapClusters.ts";
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  center, routeArc, location, maxZoom, projection, rotate, scaled, vector, zoomFrame, coastTarget, response,
} from "../src/components/globe/camera.ts";

const pin = { id: "test", label: "Test", lat: 35, lon: 139 };
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-8,
  `Expected ${expected}, received ${actual}`);

test("the default globe, city and single airport have valid reset views", () => {
  assert.equal(center().zoom, 1);
  const city = center(pin);
  const airport = center({ from: pin });
  near(airport.lat, city.lat);
  near(airport.lon, city.lon);
  const [x,y,z] = projection(city)(vector(pin.lat,pin.lon));
  near(x,0);
  near(y,0);
  near(z,1);
});

test("the shorter route across the date line centers on the Pacific", () => {
  const view = center({from:{...pin,lon:170}, to:{...pin,lon:-170}});
  near(Math.abs(view.lon),180);
  const project = projection(view);
  assert.ok(project(vector(35,170))[2] > 0);
  assert.ok(project(vector(35,-170))[2] > 0);
  assert.ok(project(vector(0,0))[2] < 0);
});

test("projected points round trip at multiple zoom levels", () => {
  for (const zoom of [1, 3, maxZoom]) {
    const view = {...center(pin),zoom};
    const [x,y] = projection(view)(vector(38,137));
    const result = location(view,{x,y});
    near(result.lat,38);
    near(result.lon,137);
  }
});

test("zoom clamps, preserves its input and ignores a cursor off the globe", () => {
  const view = Object.freeze(center(pin));
  assert.equal(scaled(view,0.1), view);
  assert.equal(scaled(view,100).zoom, maxZoom);
  assert.deepEqual(scaled(view,2,{x:350,y:350}),scaled(view,2));
  const cursor = {x:0,y:60};
  near(location(view,cursor).lat,location(scaled(view,3,cursor),cursor).lat);
});

test("rotation clamps at the poles and slows down as the globe enlarges", () => {
  const view = center(pin);
  assert.equal(rotate(view,0,150).lat,90);
  assert.equal(rotate(view,0,-150).lat,-90);
  near(rotate(scaled(view,2),10,0).lon,view.lon+5);
});

test("zoom advances monotonically in either direction and stops on the exact target", () => {
  for (const [start, end] of [[1,8], [8,1]]) {
    let view = {...center(pin),zoom:start};
    const target = scaled(view,end/start,{x:70,y:20});
    for(let i=0;i<40 && view !== target;i++) {
      const next = zoomFrame(view,target,16);
      assert.ok(Math.abs(next.zoom-end)<Math.abs(view.zoom-end));
      assert.ok(next.zoom>=1 && next.zoom<=8);
      if (i===0) assert.notEqual(next.zoom,end);
      view=next;
    }
    assert.equal(view,target);
  }
});

test("zoom progress depends on elapsed time rather than display refresh rate", () => {
  const start = center(pin);
  const target = scaled(start,3,{x:75,y:40});
  const slow = zoomFrame(start,target,32);
  const fast = zoomFrame(zoomFrame(start,target,16),target,16);
  for (const key of ["zoom","lat","lon"]) near(slow[key],fast[key]);
  assert.equal(zoomFrame(start,target,2000),target);
  assert.equal(zoomFrame(start,start,16),start);
});

test("release momentum is bounded and holding still cancels it", () => {
  const start = center(pin);
  assert.deepEqual(coastTarget(start,start), start);
  const end = rotate(start,10,0);
  const flick = coastTarget(start,end);
  assert.ok(flick.lon > end.lon && flick.lon <= end.lon + 24);
  assert.ok(coastTarget(rotate(start,9,0),end).lon < flick.lon);
  assert.ok(coastTarget(start,scaled(start,2)).zoom > 2);
  assert.equal(coastTarget(start,scaled(start,8)).zoom,8);
  assert.equal(coastTarget(scaled(start,3),start).zoom,1);
});

test("rotation glides across the longitude wrap without spinning backwards", () => {
  const start = {...center(pin),lon:359};
  const end = rotate(start,3,0);
  const destination = coastTarget(start,end);
  assert.ok(destination.lon>2 && destination.lon<10);
  const mid = zoomFrame(start,destination,16,response.coast);
  assert.ok(mid.lon>359 && mid.lon<362);
  assert.equal(zoomFrame(mid,destination,2000,response.coast),destination);
  assert.equal(zoomFrame(mid,end,0,response.direct),end);
});


test("a city preview and a tap resolve the same offset label or nearest pin", () => {
  const a = {id:"A", x:90, y:0, width:100, height:46, pinX:0, pinY:0};
  const b = {...a, id:"B", x:-90, pinX:5};
  assert.equal(hitTest([a,b], {x:90,y:0}), a);
  assert.equal(hitTest([a,b], {x:4,y:0}), b);
  assert.equal(hitTest([a,b], {x:0,y:1}), a);
  assert.equal(hitTest([a,b], {x:0,y:80}), undefined);
  assert.equal(hitTest([a,{...b,pinX:90}], {x:90,y:0}), a);
});


const stops = Object.fromEntries(["SEA", "HND", "NRT", "TPE", "FAI"].map(id => [id, { id }]));
const log = {
  routes: [
    { from: stops.SEA, to: stops.FAI },
    { from: stops.HND, to: stops.TPE },
    { from: stops.TPE, to: stops.HND },
    { from: stops.NRT },
  ],
  entries: [0, 1, 2, 1, 3].map(route => ({ route, flightNumber: null })),
};

test("airport selection keeps both directions and repeated flights in editor order", () => {
  const all = flightView(log, "");
  const view = flightView(log, "HND");
  assert.equal(all.airports.size, 5);
  assert.equal(view.airport.id, "HND");
  assert.deepEqual(view.pins.map(p => p.id), ["HND", "TPE"]);
  assert.deepEqual(view.rows.map(row => row.key), all.rows.slice(1, 4).map(row => row.key));
  assert.equal(new Set(view.rows.map(row => row.key)).size, 3);
  assert.deepEqual(view.rows.map(row => row.route), [0, 1, 0]);
  assert.deepEqual(view.available, log.routes.slice(1, 3));
  for (const row of view.rows) {
    assert.equal(row.from, view.available[row.route].from);
    assert.equal(row.to, view.available[row.route].to);
  }
});

test("an airport pin can exist without a flight and an unknown filter shows all", () => {
  const view = flightView(log, "NRT");
  assert.equal(view.rows.length, 1);
  assert.equal(view.rows[0].to, undefined);
  assert.deepEqual(flightView(log, "XXX"), flightView(log, ""));
  assert.equal(flightView({routes: [], entries: []}, "HND").rows.length, 0);
});

test("only published airports in the selected city appear on a return link", () => {
  const tokyo = routes => [...publicAirports(routes).keys()].filter(id => cityByAirport[id] === "1850147");
  assert.deepEqual(tokyo(log.routes), ["HND", "NRT"]);
  assert.deepEqual(tokyo(log.routes.slice(0, 2)), ["HND"]);
  assert.deepEqual(tokyo(log.routes.slice(0, 1)), []);
});

test("flight samples are shared between frames, symmetric, and end on the globe", () => {
  const from = { ...pin, lat: 12, lon: 165 };
  const to = { ...pin, lat: 48, lon: -145 };
  const route = { from, to };
  const arc = routeArc(route);
  assert.equal(arc.length, 101);
  assert.equal(arc, routeArc(route));
  const reverse = routeArc({ from: to, to: from });
  for (const [i, sample] of arc.entries()) {
    near(Math.hypot(...sample.position), 1);
    near(sample.height, reverse[100-i].height);
    sample.position.forEach((coordinate,k) => near(coordinate, reverse[100-i].position[k]));
  }
  near(arc[0].height, 0);
  near(arc.at(-1).height, 0);
  assert.ok(arc[50].height > 0);
  assert.deepEqual(routeArc({from}), []);
  assert.deepEqual(routeArc({from, to:from}), []);
  assert.deepEqual(routeArc({from, to:{ ...pin, lat:-12, lon:-15 }}), []);
});

test("nearby airport and city labels avoid all dots, edges and each other", () => {
  for (const offset of [true, false]) {
    const pins = [[-32, 20], [-30, 19], [-2, 40], [260, -300], [245, -310], [344, 349]]
      .map(([pinX, pinY], id) => ({ id:String(id), label:String(id), pinX, pinY, width:offset ? 132 : 75, height:44 }));
    const placed = placeLabels(pins, offset);
    assert.equal(placed.length, pins.length);
    for (const hit of placed) {
      assert.ok(hit.width > 0);
      assert.ok(Math.abs(hit.x) + hit.width / 2 <= 352);
      assert.ok(Math.abs(hit.y) + hit.height / 2 <= 352);
      assert.equal(hitTest(placed, hit), hit);
      assert.equal(hitTest(placed, {x:hit.pinX, y:hit.pinY}), hit);
      for (const other of placed) {
        assert.ok(Math.abs(other.pinX - hit.x) >= hit.width/2 + 12 ||
          Math.abs(other.pinY - hit.y) >= hit.height/2 + 12);
        if (other !== hit) assert.ok(Math.abs(other.x - hit.x) >= (other.width + hit.width)/2 ||
          Math.abs(other.y - hit.y) >= (other.height + hit.height)/2);
      }
    }
  }
});

test("photo map clusters Japan across overview, prefecture and city zoom tiers", () => {
  const sample = [
    { id: "1850147", name: "Tokyo", country: "JP", region: "Tokyo", lat: 35.69, lon: 139.69, frames: ["t1", "t2", "t3", "t4"] },
    { id: "1860672", name: "Kamakura", country: "JP", region: "Kanagawa", lat: 35.31, lon: 139.55, frames: ["k1", "k2"] },
    { id: "1848354", name: "Yokohama", country: "JP", region: "Kanagawa", lat: 35.43, lon: 139.65, frames: ["y1"] },
    { id: "1858428", name: "Kumagaya", country: "JP", region: "Saitama", lat: 36.13, lon: 139.39, frames: ["s1"] },
    { id: "1853909", name: "Osaka", country: "JP", region: "Osaka", lat: 34.69, lon: 135.5, frames: ["o1", "o2"] },
  ];

  assert.equal(zoomTier(1), "overview");
  assert.equal(zoomTier(3.5), "regional");
  assert.equal(zoomTier(5.5), "city");

  const overview = clusterPlaces(sample, 1);
  assert.deepEqual(overview.map((c) => c.label), ["Tokyo", "Osaka"]);
  assert.equal(overview[0].frames.length, 8);
  assert.equal(overview[0].nextZoom, REGIONAL_TARGET_ZOOM);
  // Osaka has only one city whose name matches its region, so clicking selects it directly.
  assert.equal(overview[1].id, "1853909");
  assert.equal(overview[1].nextZoom, null);

  const regional = clusterPlaces(sample, 3.5);
  assert.deepEqual(regional.map((c) => c.label), ["Tokyo", "Kanagawa", "Osaka", "Saitama"]);
  const kanagawa = regional.find((c) => c.label === "Kanagawa");
  const saitama = regional.find((c) => c.label === "Saitama");
  const tokyo = regional.find((c) => c.label === "Tokyo");
  assert.equal(kanagawa?.frames.length, 3);
  assert.equal(kanagawa?.nextZoom, CITY_TARGET_ZOOM);
  assert.equal(saitama?.frames.length, 1);
  assert.equal(saitama?.nextZoom, CITY_TARGET_ZOOM);
  assert.equal(tokyo?.id, "1850147");
  assert.equal(tokyo?.nextZoom, null);

  const cities = clusterPlaces(sample, 5.5);
  assert.equal(cities.length, sample.length);
  assert.ok(cities.every((c) => c.nextZoom === null));
  assert.ok(cities.some((c) => c.label === "Kumagaya" && c.id === "1858428"));
  assert.ok(cities.some((c) => c.label === "Kamakura" && c.id === "1860672"));
});

test("photo map shows US states at 1x, US cities at 3.5x+, and never merges across borders", () => {
  const sample = [
    { id: "5809844", name: "Seattle", country: "US", region: "Washington", lat: 47.61, lon: -122.33, frames: ["s1", "s2", "s3"] },
    { id: "5786882", name: "Bellevue", country: "US", region: "Washington", lat: 47.61, lon: -122.2, frames: ["b1"] },
    { id: "5368361", name: "Los Angeles", country: "US", region: "California", lat: 34.05, lon: -118.24, frames: ["la1", "la2"] },
    { id: "6173331", name: "Vancouver", country: "CA", region: "British Columbia", lat: 49.25, lon: -123.12, frames: ["v1"] },
  ];

  const overview = clusterPlaces(sample, 1);
  assert.deepEqual(overview.map((c) => c.label), ["Washington", "California", "British Columbia"]);
  assert.equal(overview[0].frames.length, 4);
  assert.equal(overview[0].nextZoom, REGIONAL_TARGET_ZOOM);
  assert.equal(overview[1].nextZoom, REGIONAL_TARGET_ZOOM);

  const regional = clusterPlaces(sample, 3.5);
  assert.deepEqual(regional.map((c) => c.label), ["Seattle", "Los Angeles", "Bellevue", "Vancouver"]);
  assert.ok(regional.every((c) => c.nextZoom === null));

  assert.deepEqual(clusterPlaces([], 1), []);
});

test("zoomFrame threshold crossings update pin tiers in both directions without toFixed(1) stalls", () => {
  const sample = [
    { id: "1850147", name: "Tokyo", country: "JP", region: "Tokyo", lat: 35.69, lon: 139.69, frames: ["t1", "t2", "t3", "t4"] },
    { id: "1860672", name: "Kamakura", country: "JP", region: "Kanagawa", lat: 35.31, lon: 139.55, frames: ["k1", "k2"] },
    { id: "1848354", name: "Yokohama", country: "JP", region: "Kanagawa", lat: 35.43, lon: 139.65, frames: ["y1"] },
    { id: "1858428", name: "Kumagaya", country: "JP", region: "Saitama", lat: 36.13, lon: 139.39, frames: ["s1"] },
    { id: "5809844", name: "Seattle", country: "US", region: "Washington", lat: 47.61, lon: -122.33, frames: ["u1", "u2"] },
    { id: "5786882", name: "Bellevue", country: "US", region: "Washington", lat: 47.61, lon: -122.2, frames: ["u3"] },
  ];

  const cases = [
    {
      name: "zoom in across 2.2x",
      start: 2.1,
      end: 2.22,
      expectedTier: "regional",
      expectedLabels: ["Tokyo", "Kanagawa", "Seattle", "Bellevue", "Saitama"],
    },
    {
      name: "zoom out across 2.2x",
      start: 2.3,
      end: 2.18,
      expectedTier: "overview",
      expectedLabels: ["Tokyo", "Washington"],
    },
    {
      name: "zoom in across 4.5x",
      start: 4.4,
      end: 4.52,
      expectedTier: "city",
      expectedLabels: ["Tokyo", "Kamakura", "Yokohama", "Kumagaya", "Seattle", "Bellevue"],
    },
    {
      name: "zoom out across 4.5x",
      start: 4.6,
      end: 4.48,
      expectedTier: "regional",
      expectedLabels: ["Tokyo", "Kanagawa", "Seattle", "Bellevue", "Saitama"],
    },
  ];

  for (const { name, start, end, expectedTier, expectedLabels } of cases) {
    const notifications = [];
    const tracker = createTierTracker((tier) => notifications.push(tier), start);
    let view = { ...center(pin), zoom: start };
    const target = { ...view, zoom: end };
    for (let i = 0; i < 120 && view !== target; i++) {
      view = zoomFrame(view, target, 16.67);
      tracker.update(view.zoom);
    }
    assert.equal(view, target, `${name}: animation should reach target`);
    assert.deepEqual(notifications, [expectedTier], `${name}: should notify exactly once on tier crossing`);
    assert.equal(tracker.tier, expectedTier, `${name}: tracker tier should match`);
    assert.deepEqual(
      clusterPlaces(sample, tracker.tier).map((c) => c.label),
      expectedLabels,
      `${name}: resulting pins should reflect new tier`,
    );
  }
});

test("cluster previews keep the primary cluster label and member frame order across zoom tiers", () => {
  const sample = Object.freeze([
    Object.freeze({
      id: "1850147",
      name: "Tokyo",
      country: "JP",
      region: "Tokyo",
      lat: 35.69,
      lon: 139.69,
      frames: Object.freeze(["t1", "t2", "t3", "t4"]),
    }),
    Object.freeze({
      id: "1860672",
      name: "Kamakura",
      country: "JP",
      region: "Kanagawa",
      lat: 35.31,
      lon: 139.55,
      frames: Object.freeze(["k1", "k2"]),
    }),
    Object.freeze({
      id: "1848354",
      name: "Yokohama",
      country: "JP",
      region: "Kanagawa",
      lat: 35.43,
      lon: 139.65,
      frames: Object.freeze(["y1"]),
    }),
    Object.freeze({
      id: "1858428",
      name: "Kumagaya",
      country: "JP",
      region: "Saitama",
      lat: 36.13,
      lon: 139.39,
      frames: Object.freeze(["s1"]),
    }),
    Object.freeze({
      id: "1853909",
      name: "Osaka",
      country: "JP",
      region: "Osaka",
      lat: 34.69,
      lon: 135.5,
      frames: Object.freeze(["o1", "o2"]),
    }),
  ]);

  const overview = clusterPlaces(sample, 1);
  const tokyoOverview = overview[0];
  assert.equal(tokyoOverview.label, "Tokyo");
  assert.deepEqual(
    tokyoOverview.cities.map((c) => c.name),
    ["Tokyo", "Kamakura", "Yokohama", "Kumagaya"],
  );
  // PR #6 design: overview cluster cycles all member frames in order under the primary label ("Tokyo"),
  // so frame 5 (k1 from Kamakura), frame 7 (y1 from Yokohama), and frame 8 (s1 from Kumagaya) keep "Tokyo".
  assert.deepEqual(tokyoOverview.frames, ["t1", "t2", "t3", "t4", "k1", "k2", "y1", "s1"]);
  assert.equal(tokyoOverview.frames[0], "t1");
  assert.equal(tokyoOverview.frames[4], "k1");
  assert.equal(tokyoOverview.frames[6], "y1");
  assert.equal(tokyoOverview.frames[7], "s1");

  const regional = clusterPlaces(sample, 3.5);
  const kanagawa = regional.find((c) => c.label === "Kanagawa");
  const saitama = regional.find((c) => c.label === "Saitama");
  assert.deepEqual(kanagawa?.cities.map((c) => c.name), ["Kamakura", "Yokohama"]);
  assert.deepEqual(kanagawa?.frames, ["k1", "k2", "y1"]);
  assert.deepEqual(saitama?.cities.map((c) => c.name), ["Kumagaya"]);
  assert.deepEqual(saitama?.frames, ["s1"]);

  const cities = clusterPlaces(sample, 5.5);
  assert.deepEqual(
    cities.map((c) => ({ id: c.id, label: c.label, frames: c.frames })),
    sample.map((c) => ({ id: c.id, label: c.name, frames: c.frames })),
  );
});

test("dense clusters avoid label collisions and keep unlabelled pins selectable", () => {
  for (const offset of [true, false]) {
    // 20 tightly packed pins around the center exhaust all 16 label candidates for later pins.
    const pins = Array.from({ length: 20 }, (_, i) => ({
      id: `p${i}`,
      label: `City ${i}`,
      pinX: (i % 5) * 20 - 40,
      pinY: Math.floor(i / 5) * 20 - 30,
      width: 120,
      height: 44,
    }));
    const placed = placeLabels(pins, offset);
    assert.equal(placed.length, pins.length);

    const labelled = placed.filter((hit) => hit.width > 0);
    const unlabelled = placed.filter((hit) => hit.width === 0);
    assert.ok(labelled.length > 0, "at least some pins should receive labels");
    assert.ok(unlabelled.length > 0, "dense cluster should produce unlabelled fallback pins");

    for (const hit of labelled) {
      assert.ok(Math.abs(hit.x) + hit.width / 2 <= 352);
      assert.ok(Math.abs(hit.y) + hit.height / 2 <= 352);
      assert.equal(hitTest(placed, { x: hit.x, y: hit.y }), hit);
      for (const pin of pins) {
        assert.ok(
          Math.abs(pin.pinX - hit.x) >= hit.width / 2 + 12 ||
            Math.abs(pin.pinY - hit.y) >= hit.height / 2 + 12,
          `label ${hit.id} should not overlap dot ${pin.id}`,
        );
      }
      for (const other of labelled) {
        if (other !== hit) {
          assert.ok(
            Math.abs(other.x - hit.x) >= (other.width + hit.width) / 2 + 7 ||
              Math.abs(other.y - hit.y) >= (other.height + hit.height) / 2 + 7,
            `label ${hit.id} should not collide with label ${other.id}`,
          );
        }
      }
    }

    for (const dot of unlabelled) {
      assert.equal(dot.x, dot.pinX);
      assert.equal(dot.y, dot.pinY);
      assert.equal(dot.height, 0);
      assert.equal(hitTest(placed, { x: dot.pinX, y: dot.pinY }), dot);
      assert.equal(hitTest(placed, { x: dot.pinX + 6, y: dot.pinY }), dot);
    }
  }
});

test("edge pins clamp labels inside the canvas and honor exact hit boundaries", () => {
  const edgePins = [
    { id: "top-right", label: "Top Right", pinX: 344, pinY: -344, width: 120, height: 44 },
    { id: "bottom-left", label: "Bottom Left", pinX: -344, pinY: 344, width: 120, height: 44 },
    { id: "right-edge", label: "Right Edge", pinX: 348, pinY: 0, width: 120, height: 44 },
    { id: "bottom-edge", label: "Bottom Edge", pinX: 0, pinY: 348, width: 120, height: 44 },
  ];
  const placed = placeLabels(edgePins, true);
  assert.equal(placed.length, edgePins.length);
  for (const hit of placed) {
    if (hit.width > 0) {
      assert.ok(Math.abs(hit.x) + hit.width / 2 <= 352);
      assert.ok(Math.abs(hit.y) + hit.height / 2 <= 352);
      // Inclusive box edge hits; just outside misses.
      assert.equal(hitTest([hit], { x: hit.x + hit.width / 2, y: hit.y + hit.height / 2 }), hit);
      assert.equal(
        hitTest([hit], { x: hit.x + hit.width / 2 + 0.5, y: hit.y + hit.height / 2 + 0.5 }),
        undefined,
      );
    }
    assert.equal(hitTest(placed, { x: hit.pinX, y: hit.pinY }), hit);
  }

  // Unlabelled pin touch radius is strictly < 15 px, and labels take priority over nearby pins.
  const dotOnly = { id: "dot", x: 348, y: 348, width: 0, height: 0, pinX: 348, pinY: 348 };
  assert.equal(hitTest([dotOnly], { x: 348 - 14.9, y: 348 }), dotOnly);
  assert.equal(hitTest([dotOnly], { x: 348 - 15, y: 348 }), undefined);

  const labelHit = { id: "lbl", x: 300, y: 300, width: 80, height: 40, pinX: 250, pinY: 300 };
  const nearDot = { id: "near", x: 335, y: 300, width: 0, height: 0, pinX: 335, pinY: 300 };
  assert.equal(hitTest([labelHit, nearDot], { x: 335, y: 300 }), labelHit);
});

test("public flight totals count legs separately and sum before rounding", () => {
  const a = { id: "AAA", lat: 0, lon: 179 };
  const b = { id: "BBB", lat: 0, lon: -179 };
  const leg = { from: a, to: b, carrier: "BR", aircraft: "A320" };
  const stats = flightStatistics([leg, { ...leg, aircraft: " a320 " },
    { from: b, to: a, carrier: "CI", aircraft: null },
    { from: a, aircraft: "invalid", carrier: "ignored" }]);
  assert.deepEqual(stats, { flights: 3, airports: 2, visits: 1, carriers: 2, models: 1, km: 667 });
});

test("visits, missing details and empty filters do not manufacture flight totals", () => {
  const empty = { flights: 0, visits: 0, airports: 0, carriers: 0, models: 0, km: null };
  assert.deepEqual(flightStatistics([]), empty);
  assert.deepEqual(flightStatistics(flightView(log, "NRT").rows), { ...empty, airports: 1, visits: 1 });
  assert.deepEqual(flightStatistics(flightView(log, "HND").rows), { ...empty, airports: 2, flights: 3 });
});
