import { CITIES, CityName } from "@/data/Cities";
import { PRODUCTS } from "@/data/Products";
import { INITIAL_PLAYER_CONFIG } from "@/utils/player-config-utils";
import {
  calculateBuyLot,
  calculateExchanges,
  calculateGeneralProfitIndex,
  calculateOneGraphBuyCombinations,
  getWulinBuyLotPreview,
} from "@/utils/route-page-utils";
import { expect, test, vi } from "vitest";

test("calculateBuyLot applies the total buy-more percent and rounds to nearest integer", () => {
  expect(calculateBuyLot(100, 0)).toBe(100);
  expect(calculateBuyLot(100, 60)).toBe(160);
  expect(calculateBuyLot(10, 25)).toBe(13); // 12.5 rounds up
  expect(calculateBuyLot(10, 24)).toBe(12);
  expect(calculateBuyLot(10, 26)).toBe(13);
});

test("calculateExchanges includes global and product investment buy-more percents", () => {
  const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
  const product = PRODUCTS.find(
    (pdt) =>
      pdt.type !== "Craft" &&
      Object.entries(pdt.buyLot ?? {}).some(([city, lot]) => (lot ?? 0) > 0 && (pdt.buyPrices[city] ?? 0) > 0)
  )!;
  const fromCity = Object.entries(product.buyLot!).find(([, lot]) => (lot ?? 0) > 0)![0] as CityName;
  const toCity = CITIES.find((city) => city !== fromCity)!;
  const baseLot = product.buyLot![fromCity]!;
  const prices: any = {
    [product.name]: {
      buy: { [fromCity]: { price: 100 } },
      sell: { [toCity]: { price: 200 } },
    },
  };

  const baseConfig = {
    ...INITIAL_PLAYER_CONFIG,
    allExchangesBuyMorePercent: 0,
    productsBuyMorePercent: {},
  };
  const boostedConfig = {
    ...baseConfig,
    allExchangesBuyMorePercent: 60,
    productsBuyMorePercent: { [product.name]: 100 },
  };

  const findBuyLot = (config: typeof baseConfig) => {
    const exchange = calculateExchanges(config, [fromCity], [toCity], prices).find(
      (item) => item.product === product.name && item.fromCity === fromCity && item.toCity === toCity
    );
    expect(exchange).toBeDefined();
    return exchange!.buyLot;
  };

  // INITIAL_PLAYER_CONFIG uses prestige level 1, which adds 10%.
  expect(findBuyLot(baseConfig)).toBe(calculateBuyLot(baseLot, 10));
  expect(findBuyLot(boostedConfig)).toBe(calculateBuyLot(baseLot, 10 + 60 + 100));

  warnSpy.mockRestore();
});

test("calculateExchanges excludes configured cities", () => {
  const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
  const product = PRODUCTS.find(
    (pdt) =>
      pdt.type !== "Craft" &&
      Object.entries(pdt.buyLot ?? {}).some(([city, lot]) => (lot ?? 0) > 0 && (pdt.buyPrices[city] ?? 0) > 0)
  )!;
  const fromCity = Object.entries(product.buyLot!).find(([, lot]) => (lot ?? 0) > 0)![0] as CityName;
  const toCity = CITIES.find((city) => city !== fromCity)!;
  const prices: any = {
    [product.name]: {
      buy: { [fromCity]: { price: 100 } },
      sell: { [toCity]: { price: 200 } },
    },
  };

  const baseConfig = { ...INITIAL_PLAYER_CONFIG, excludedCities: [] };

  expect(calculateExchanges(baseConfig, [fromCity], [toCity], prices)).toHaveLength(1);
  expect(calculateExchanges({ ...baseConfig, excludedCities: [fromCity] }, [fromCity], [toCity], prices)).toHaveLength(
    0
  );
  expect(calculateExchanges({ ...baseConfig, excludedCities: [toCity] }, [fromCity], [toCity], prices)).toHaveLength(0);

  warnSpy.mockRestore();
});

test("calculateExchanges always uses prestige level 0 for 武林源", () => {
  const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
  const fromCity: CityName = "武林源";
  const product = PRODUCTS.find(
    (pdt) =>
      pdt.type !== "Craft" &&
      (pdt.buyLot?.[fromCity] ?? 0) > 0 &&
      (pdt.buyPrices[fromCity] ?? 0) > 0 &&
      CITIES.some((city) => city !== fromCity && !pdt.buyPrices[city])
  )!;
  const toCity = CITIES.find((city) => city !== fromCity && !product.buyPrices[city])!;
  const prices: any = {
    [product.name]: {
      buy: { [fromCity]: { price: 100 } },
      sell: { [toCity]: { price: 300 } },
    },
  };

  const withPrestige = (prestigeLevel: number) => ({
    ...INITIAL_PLAYER_CONFIG,
    prestige: { ...INITIAL_PLAYER_CONFIG.prestige, [fromCity]: prestigeLevel },
  });

  const low = calculateExchanges(withPrestige(0), [fromCity], [toCity], prices);
  const high = calculateExchanges(withPrestige(20), [fromCity], [toCity], prices);

  expect(low).toHaveLength(1);
  expect(high).toEqual(low);

  warnSpy.mockRestore();
});

test("wulin category buy more and production line affect buy lot", () => {
  const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
  const fromCity: CityName = "武林源";
  const product = PRODUCTS.find((pdt) => pdt.name === "明前龙井")!;
  const toCity = CITIES.find((city) => city !== fromCity && !product.buyPrices[city])!;
  const prices: any = {
    [product.name]: {
      buy: { [fromCity]: { price: 100 } },
      sell: { [toCity]: { price: 300 } },
    },
  };

  const baseConfig = { ...INITIAL_PLAYER_CONFIG };
  const defaultBaseBuyLot = baseConfig.wulinBonus.productionLines.明前龙井.baseBuyLot;

  const findBuyLot = (config: typeof baseConfig) => {
    const exchange = calculateExchanges(config, [fromCity], [toCity], prices).find(
      (item) => item.product === product.name,
    );
    return exchange?.buyLot;
  };

  expect(defaultBaseBuyLot).toBe(3);

  // production line enabled by default: directly sets base buy lot before percentages
  expect(findBuyLot(baseConfig)).toBe(calculateBuyLot(defaultBaseBuyLot, 0));
  expect(getWulinBuyLotPreview(baseConfig, product.name)).toBe(calculateBuyLot(defaultBaseBuyLot, 0));

  // category buy more percent
  const categoryConfig = {
    ...baseConfig,
    wulinBonus: {
      ...baseConfig.wulinBonus,
      categoryBuyMorePercent: { ...baseConfig.wulinBonus.categoryBuyMorePercent, 嗜好品: 100 },
    },
  };
  expect(findBuyLot(categoryConfig)).toBe(calculateBuyLot(defaultBaseBuyLot, 100));
  expect(getWulinBuyLotPreview(categoryConfig, product.name)).toBe(calculateBuyLot(defaultBaseBuyLot, 100));

  // base buy lot is overridden before percentage calculation
  const baseBuyLotConfig = {
    ...categoryConfig,
    wulinBonus: {
      ...categoryConfig.wulinBonus,
      productionLines: {
        ...categoryConfig.wulinBonus.productionLines,
        明前龙井: { ...categoryConfig.wulinBonus.productionLines.明前龙井, baseBuyLot: 8 },
      },
    },
  };
  expect(findBuyLot(baseBuyLotConfig)).toBe(calculateBuyLot(8, 100));
  expect(getWulinBuyLotPreview(baseBuyLotConfig, product.name)).toBe(calculateBuyLot(8, 100));

  // production line disabled => not purchasable
  const disabledConfig = {
    ...baseConfig,
    wulinBonus: {
      ...baseConfig.wulinBonus,
      productionLines: {
        ...baseConfig.wulinBonus.productionLines,
        明前龙井: { ...baseConfig.wulinBonus.productionLines.明前龙井, enabled: false },
      },
    },
  };
  expect(findBuyLot(disabledConfig)).toBeUndefined();
  expect(getWulinBuyLotPreview(disabledConfig, product.name)).toBe(0);

  // locked product => preview 0
  const lockedConfig = { ...baseConfig, productUnlockStatus: { [product.name]: false } };
  expect(getWulinBuyLotPreview(lockedConfig, product.name)).toBe(0);

  // excluded city => preview 0
  const excludedConfig = { ...baseConfig, excludedCities: [fromCity] };
  expect(getWulinBuyLotPreview(excludedConfig, product.name)).toBe(0);

  warnSpy.mockRestore();
});

test("wulin tax reduction task reduces tax at 武林源", () => {
  const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
  const fromCity: CityName = "武林源";
  const product = PRODUCTS.find((pdt) => pdt.name === "明前龙井")!;
  const toCity = CITIES.find((city) => city !== fromCity && !product.buyPrices[city])!;
  const prices: any = {
    [product.name]: {
      buy: { [fromCity]: { price: 100 } },
      sell: { [toCity]: { price: 300 } },
    },
  };

  const baseConfig = { ...INITIAL_PLAYER_CONFIG };
  const withTaxReductionLevel = (level: number) => ({
    ...baseConfig,
    wulinBonus: { ...baseConfig.wulinBonus, taxReductionTaskLevel: level },
  });

  const findSingleProfit = (config: typeof baseConfig) =>
    calculateExchanges(config, [fromCity], [toCity], prices).find((item) => item.product === product.name)!
      .singleProfit;

  const baseProfit = findSingleProfit(baseConfig);
  const reducedProfit = findSingleProfit(withTaxReductionLevel(10));

  // 武林源 0 级基础税率为 15%，买入税 = 100 * 15% = 15
  // 卖出到 1 级城市税率 10%，(300 - 100) * 10% = 20
  // 利润 = (300 - 100) - 20 - 15 = 165
  expect(baseProfit).toBe(165);

  // level 10 => 10 * 0.5% = 5% less buy tax on buy price 100 => +5 profit
  expect(reducedProfit - baseProfit).toBe(5);
  expect(reducedProfit).toBe(170);

  warnSpy.mockRestore();
});

test("sells to 武林源 uses 15% sell tax and is reduced only by Wulin tax reduction", () => {
  const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
  const toCity: CityName = "武林源";
  const fromCity: CityName = "修格里城";
  const product = PRODUCTS.find(
    (pdt) =>
      pdt.type !== "Craft" &&
      (pdt.buyPrices[fromCity] ?? 0) > 0 &&
      !pdt.buyPrices[toCity] &&
      (pdt.buyLot?.[fromCity] ?? 0) > 0,
  )!;
  expect(product).toBeDefined();

  const prices: any = {
    [product.name]: {
      buy: { [fromCity]: { price: 100 } },
      sell: { [toCity]: { price: 300 } },
    },
  };
  const baseConfig = { ...INITIAL_PLAYER_CONFIG };
  const withTaxReductionLevel = (level: number) => ({
    ...baseConfig,
    wulinBonus: { ...baseConfig.wulinBonus, taxReductionTaskLevel: level },
  });
  const findSingleProfit = (config: typeof baseConfig) =>
    calculateExchanges(config, [fromCity], [toCity], prices).find((item) => item.product === product.name)!
      .singleProfit;

  // 起始城市 1 级普通税率 10%，武林源卖出税率 15%：
  // 200 - 200 * 15% - 100 * 10% = 160
  expect(findSingleProfit(baseConfig)).toBe(160);
  // 10 级减税使武林源卖出税率从 15% 降到 10%：200 - 20 - 10 = 170
  expect(findSingleProfit(withTaxReductionLevel(10))).toBe(170);

  warnSpy.mockRestore();
});

test("蓝鹊儿在武林源的税率减免只应用于买入税且有效税率不为负", () => {
  const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
  const fromCity: CityName = "武林源";
  const toCity: CityName = "修格里城";
  const product = PRODUCTS.find((pdt) => pdt.name === "明前龙井")!;
  const prices: any = {
    [product.name]: {
      buy: { [fromCity]: { price: 101 } },
      sell: { [toCity]: { price: 300 } },
    },
  };
  const config = {
    ...INITIAL_PLAYER_CONFIG,
    roles: { 蓝鹊儿: { resonance: 5 } },
  };

  const exchange = calculateExchanges(config, [fromCity], [toCity], prices).find(
    (item) => item.product === product.name,
  )!;

  // 买入税：15% - 0.5% = 14.5%（不能再额外减一次 0.5%）
  expect(exchange.buyTaxRate).toBeCloseTo(0.145);
  // 卖出税按目的城市修格里城计算，不能再减武林源的 0.5%：
  // 利润 = (300 - 101) * (1 - 10%) - 101 * 14.5% = 164.455 => 164
  expect(exchange.singleProfit).toBe(164);

  warnSpy.mockRestore();
});

test("卖出税使用目的城市的共鸣减税", () => {
  const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
  const fromCity: CityName = "武林源";
  const toCity: CityName = "修格里城";
  const product = PRODUCTS.find((pdt) => pdt.name === "明前龙井")!;
  const prices: any = {
    [product.name]: {
      buy: { [fromCity]: { price: 101 } },
      sell: { [toCity]: { price: 300 } },
    },
  };
  const findExchange = (config: typeof INITIAL_PLAYER_CONFIG) =>
    calculateExchanges(config, [fromCity], [toCity], prices).find((item) => item.product === product.name)!;

  const baseExchange = findExchange(INITIAL_PLAYER_CONFIG);
  const sellCutExchange = findExchange({
    ...INITIAL_PLAYER_CONFIG,
    roles: { 隼: { resonance: 5 } },
  });

  // 隼 5 级只降低修格里城的税率，不应影响武林源的买入税。
  expect(baseExchange.buyTaxRate).toBeCloseTo(0.15);
  expect(sellCutExchange.buyTaxRate).toBeCloseTo(0.15);
  // 卖出税：10% -> 9%；利润 = (300 - 101) * 91% - 101 * 15% = 165.94 => 166
  expect(baseExchange.singleProfit).toBe(164);
  expect(sellCutExchange.singleProfit).toBe(166);

  warnSpy.mockRestore();
});

test("一图流使用武林源专属税率并只应用一次共鸣减免，maxRestock 限制计算结果", () => {
  const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
  const fromCity: CityName = "武林源";
  const toCity: CityName = "修格里城";
  const product = PRODUCTS.find((pdt) => pdt.name === "明前龙井")!;
  const prices: any = {
    [product.name]: {
      buy: { [fromCity]: { price: 101 } },
      sell: { [toCity]: { price: 300 } },
    },
  };
  const config = INITIAL_PLAYER_CONFIG;
  const excludedCities = CITIES.filter((city) => city !== fromCity && city !== toCity);

  const combinations = calculateOneGraphBuyCombinations(
    prices,
    10,
    config.bargain,
    config.prestige,
    { 蓝鹊儿: { resonance: 5 } },
    config.productUnlockStatus,
    0,
    {},
    config.events,
    excludedCities,
    config.wulinBonus,
    2,
  );
  const route = combinations[fromCity][toCity];

  expect(Object.keys(route).map(Number)).toEqual([0, 1, 2]);
  // 蓝鹊儿 5 级同时使武林源嗜好品进货量 +30%：3 * 1.3 = 3.9 -> 4
  // 单件利润：(300 - 101) * (1 - 10%) - 101 * 14.5% = 164.455 => 164
  // 总利润：164 * 4 = 656
  expect(route[0].combinations[0].buyLot).toBe(4);
  expect(route[0].combinations[0].profit).toBe(656);
  // 3 次进货共有 12 件可买，受 maxLot 10 限制只买 10 件
  expect(route[2].combinations[0].buyLot).toBe(10);
  expect(route[2].profit).toBe(1640);
  // 武林源买入与修格里城卖出均按铁盟币口径，分别统计双方净收支。
  // 单件交子：-101 * 1.145 = -115.645 -> -116；4 件 = -464。
  // 单件铁盟币：300 - (300 - 101) * 10% = 280.1 -> 280；4 件 = 1120。
  expect(route[0].jiaoziProfit).toBe(-464);
  expect(route[0].ironProfit).toBe(1120);
  expect(route[0].jiaoziEfficiency).toBe(
    calculateGeneralProfitIndex(route[0].jiaoziProfit, route[0].fatigue, route[0].restock),
  );
  expect(route[0].ironEfficiency).toBe(
    calculateGeneralProfitIndex(route[0].ironProfit, route[0].fatigue, route[0].restock),
  );
  expect(route[2].jiaoziProfit).toBe(-1160);
  expect(route[2].ironProfit).toBe(2800);

  warnSpy.mockRestore();
});

test("一图流在砍价后先对买入价取整，再计算单件利润", () => {
  const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
  const fromCity: CityName = "武林源";
  const toCity: CityName = "修格里城";
  const product = PRODUCTS.find((pdt) => pdt.name === "明前龙井")!;
  const prices: any = {
    [product.name]: {
      buy: { [fromCity]: { price: 101 } },
      sell: { [toCity]: { price: 300 } },
    },
  };
  const config = INITIAL_PLAYER_CONFIG;
  const excludedCities = CITIES.filter((city) => city !== fromCity && city !== toCity);

  const combinations = calculateOneGraphBuyCombinations(
    prices,
    10,
    { ...config.bargain, bargainPercent: 10 },
    config.prestige,
    {},
    config.productUnlockStatus,
    0,
    {},
    config.events,
    excludedCities,
    config.wulinBonus,
    0,
  );
  const item = combinations[fromCity][toCity][0].combinations.find((c) => c.name === product.name)!;

  // 买入价：101 * (1 - 10%) = 90.9 -> 91
  // 单件利润：(300 - 91) * (1 - 10%) - 91 * 15% = 174.45 -> 174
  // 若不先取整买入价，则为 174.555 -> 175
  expect(item.profit / item.buyLot).toBe(174);

  warnSpy.mockRestore();
});
