import { GetPricesProductPrice } from "@/interfaces/get-prices";
import { findBestSellPrice } from "@/utils/formula-utils";
import { expect, test } from "vitest";

const sell: GetPricesProductPrice = {
  修格里城: { trend: "up", variation: 100, time: 0, price: 100 },
  曼德寨: { trend: "down", variation: 120, time: 0, price: 150 },
};

test("findBestSellPrice picks the highest price city", () => {
  const best = findBestSellPrice(sell, []);
  expect(best?.city).toBe("曼德寨");
  expect(best?.price).toBe(150);
  expect(best?.variation).toBe(120);
});

test("findBestSellPrice skips excluded cities", () => {
  const best = findBestSellPrice(sell, ["曼德寨"]);
  expect(best?.city).toBe("修格里城");
  expect(best?.price).toBe(100);
});

test("findBestSellPrice returns null when every city is excluded", () => {
  expect(findBestSellPrice(sell, ["修格里城", "曼德寨"])).toBeNull();
});

test("findBestSellPrice returns null without sell data", () => {
  expect(findBestSellPrice(undefined, [])).toBeNull();
});
