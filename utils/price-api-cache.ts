import { LbGetPricesProducts } from "@/interfaces/get-prices";

// Prices are collected every 10 minutes, and each batch becomes available about 10 minutes after its timestamp.
const BATCH_INTERVAL = 10 * 60;
const BATCH_DELAY = 11 * 60; // including a small margin

const MIN_MAX_AGE = 60;
const MAX_MAX_AGE = BATCH_INTERVAL;

const getNewestTime = (data: LbGetPricesProducts): number => {
  let newest = 0;
  for (const product of Object.values(data)) {
    for (const cities of Object.values(product)) {
      for (const { ti } of Object.values(cities)) {
        if (ti > newest) {
          newest = ti;
        }
      }
    }
  }
  return newest;
};

/**
 * How many seconds a browser can reuse the prices without asking the CDN: until the next batch is expected.
 * If the next batch is late, or the collection has stopped, fall back to a short duration.
 */
export const getPricesMaxAge = (data: LbGetPricesProducts, now = Date.now()): number => {
  const nextBatchTime = getNewestTime(data) + BATCH_INTERVAL + BATCH_DELAY;
  const secondsLeft = Math.ceil(nextBatchTime - now / 1000);
  return Math.min(Math.max(secondsLeft, MIN_MAX_AGE), MAX_MAX_AGE);
};
