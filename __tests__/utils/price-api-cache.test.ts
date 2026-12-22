import { LbGetPricesProducts } from "@/interfaces/get-prices";
import { getPricesMaxAge } from "@/utils/price-api-cache";
import { expect, test } from "vitest";

const BATCH_TIME = 1_797_936_000; // seconds
const price = (ti: number) => ({ t: 1 as const, v: 100, ti, p: 1000 });
const data: LbGetPricesProducts = {
  1: { b: { 1: price(BATCH_TIME - 3000) }, s: { 2: price(BATCH_TIME) } },
  2: { s: { 3: price(BATCH_TIME - 600) } },
};
const minutesAfterBatch = (minutes: number) => (BATCH_TIME + minutes * 60) * 1000;

test("browsers reuse the prices until the next batch is expected", () => {
  expect(getPricesMaxAge(data, minutesAfterBatch(11))).toBe(10 * 60);
  expect(getPricesMaxAge(data, minutesAfterBatch(15))).toBe(6 * 60);
  expect(getPricesMaxAge(data, minutesAfterBatch(19))).toBe(2 * 60);
});

test("browsers ask again soon when the next batch is late or the data is unusable", () => {
  expect(getPricesMaxAge(data, minutesAfterBatch(21))).toBe(60);
  expect(getPricesMaxAge(data, minutesAfterBatch(600))).toBe(60);
  expect(getPricesMaxAge({}, minutesAfterBatch(0))).toBe(60);
});

test("a batch timestamp in the future does not extend the cache duration", () => {
  expect(getPricesMaxAge(data, minutesAfterBatch(-60))).toBe(10 * 60);
});
