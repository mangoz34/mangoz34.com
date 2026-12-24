import { flightView, cityByAirport, publicAirports } from "../src/components/globe/flightData.ts";
import { hitTest, placeLabels } from "../src/components/globe/hitTest.ts";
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
