import { CityName } from "@/data/Cities";
import {
  calculateCurrencyCashflows,
  convertToJiaoziDisplayValue,
  DEFAULT_JIAOZI_TO_IRON_RATE,
  isWulinRoute,
} from "@/utils/wulin-currency-utils";
import { expect, test } from "vitest";

const normalCity: CityName = "修格里城";
const otherNormalCity: CityName = "七号自由港";
const wulinCity: CityName = "武林源";

const baseParams = {
  buyPrice: 100,
  sellPrice: 200,
  buyTaxRate: 0.1,
  sellTaxRate: 0.1,
};

test("same-currency routes add up to the existing profit formula", () => {
  const result = calculateCurrencyCashflows({
    ...baseParams,
    fromCity: normalCity,
    toCity: otherNormalCity,
  });

  expect(result.jiaoziProfit).toBe(0);
  expect(result.ironProfit).toBeCloseTo((200 - 100) * (1 - 0.1) - 100 * 0.1);
});

test("split native-currency net cashflows for routes crossing Wulin", () => {
  expect(DEFAULT_JIAOZI_TO_IRON_RATE).toBe(1);
  expect(isWulinRoute(wulinCity, normalCity)).toBe(true);
  expect(isWulinRoute(normalCity, otherNormalCity)).toBe(false);

  const wulinToNormal = calculateCurrencyCashflows({
    ...baseParams,
    buyPrice: 100,
    sellPrice: 2500,
    buyTaxRate: 0.15,
    fromCity: wulinCity,
    toCity: normalCity,
  });
  // Buy cost: 100 Jiaozi * 1.15 = -115 Jiaozi.
  // Sell tax margin: 2500 - 100 = 2400; sell net = 2500 - 240 = 2260 Iron.
  expect(wulinToNormal.jiaoziProfit).toBeCloseTo(-115);
  expect(wulinToNormal.ironProfit).toBeCloseTo(2260);

  const normalToWulin = calculateCurrencyCashflows({
    ...baseParams,
    buyPrice: 100,
    sellPrice: 300,
    buyTaxRate: 0.15,
    fromCity: normalCity,
    toCity: wulinCity,
  });
  // Buy cost: 100 Iron * 1.15 = -115 Iron.
  // Sell tax margin: 300 - 100 = 200; sell net = 300 - 20 = 280 Jiaozi.
  expect(normalToWulin.jiaoziProfit).toBeCloseTo(280);
  expect(normalToWulin.ironProfit).toBeCloseTo(-115);
});

test("converts Jiaozi amounts for display only using the 20 exchange rate", () => {
  expect(convertToJiaoziDisplayValue(-464)).toBe(-23);
  expect(convertToJiaoziDisplayValue(846)).toBe(42);
  expect(DEFAULT_JIAOZI_TO_IRON_RATE).toBe(1);
});
