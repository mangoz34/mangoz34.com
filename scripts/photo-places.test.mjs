import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import test from "node:test";
import { createPlaceLookup } from "../public/photo-places.js";

const data = JSON.parse(gunzipSync(readFileSync(new URL("../public/photo-cities.gz", import.meta.url))));
const lookup = createPlaceLookup(data);

test("current location formats resolve to city centers", () => {
  for (const [value, city] of [
    ["Ueno, Tokyo", "Tokyo"], ["Mikata, Tokyo", "Tokyo"],
    ["Kumagaya, Saitama", "Kumagaya"], ["Kamakura, JP", "Kamakura"],
  ]) assert.equal(lookup(value)?.name, city);
});

test("aliases, region and country qualifiers", () => {
  for (const [value, city] of [
    ["臺北市，台灣", "Taipei"], ["京都市、日本", "Kyoto"], ["東京", "Tokyo"],
    ["Seattle, WA, US", "Seattle"], ["Paris, France", "Paris"],
    ["São Paulo, BR", "Sao Paulo"], ["Sydney, Australia", "Sydney"],
  ]) assert.equal(lookup(value)?.name, city, value);
  assert.equal(lookup("Vancouver, WA")?.country, "US");
  assert.equal(lookup("Vancouver, Canada")?.country, "CA");
});

test("unknown locations and ambiguous cities stay off the map", () => {
  for (const value of ["", "Paris", "Vancouver", "Unknown XYZ", "35.6,139.7", "Tokyo, France"]) {
    assert.equal(lookup(value), undefined, value);
  }
});
