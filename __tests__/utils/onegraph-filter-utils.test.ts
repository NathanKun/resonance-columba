import { CityName } from "@/data/Cities";
import { getOnegraphTableCities, isRouteMatchingCityFilter } from "@/utils/onegraph-filter-utils";
import { expect, test } from "vitest";

const fromCity: CityName = "武林源";
const toCity: CityName = "岚心城";
const otherCity: CityName = "修格里城";

test("onegraph city filter shows all routes when nothing is selected", () => {
  expect(isRouteMatchingCityFilter(fromCity, toCity, [])).toBe(true);
});

test("onegraph city filter keeps routes containing any selected city", () => {
  expect(isRouteMatchingCityFilter(fromCity, toCity, [fromCity])).toBe(true);
  expect(isRouteMatchingCityFilter(fromCity, toCity, [toCity])).toBe(true);
  expect(isRouteMatchingCityFilter(fromCity, toCity, [otherCity])).toBe(false);
  expect(isRouteMatchingCityFilter(fromCity, toCity, [fromCity, otherCity])).toBe(true);
});

test("onegraph table only narrows its city axes when at least two cities are selected", () => {
  const availableCities = [fromCity, toCity, otherCity];
  expect(getOnegraphTableCities(availableCities, [])).toEqual(availableCities);
  expect(getOnegraphTableCities(availableCities, [fromCity])).toEqual(availableCities);
  expect(getOnegraphTableCities(availableCities, [fromCity, toCity])).toEqual([fromCity, toCity]);
});
