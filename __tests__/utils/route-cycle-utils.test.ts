import { CityName } from "@/data/Cities";
import { PRODUCTS } from "@/data/Products";
import { getBargainSummary } from "@/utils/bargain-utils";
import { calculateRouteCycle } from "@/utils/route-cycle-utils";
import { calculateRouteCycleV2 } from "@/utils/route-cycle-utils-v2";
import { INITIAL_PLAYER_CONFIG } from "@/utils/player-config-utils";
import { afterEach, expect, test, vi } from "vitest";

const fromCity: CityName = "武林源";
const toCity: CityName = "修格里城";
const product = PRODUCTS.find((pdt) => pdt.name === "明前龙井")!;

afterEach(() => {
  vi.restoreAllMocks();
});

test("环路推荐 v1 先按单次进货量取整，再乘以进货次数", () => {
  vi.spyOn(console, "debug").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
  const prices: any = {
    [product.name]: {
      buy: { [fromCity]: { price: 100 } },
      sell: { [toCity]: { price: 44561 } },
    },
  };
  const wulinBonus = {
    ...INITIAL_PLAYER_CONFIG.wulinBonus,
    categoryBuyMorePercent: {
      ...INITIAL_PLAYER_CONFIG.wulinBonus.categoryBuyMorePercent,
      嗜好品: 10,
    },
  };
  const maxLot = 7;

  const result = calculateRouteCycle(
    prices,
    maxLot,
    INITIAL_PLAYER_CONFIG.roles,
    INITIAL_PLAYER_CONFIG.prestige,
    INITIAL_PLAYER_CONFIG.allExchangesBuyMorePercent,
    INITIAL_PLAYER_CONFIG.productsBuyMorePercent,
    INITIAL_PLAYER_CONFIG.events,
    wulinBonus,
  );

  const edge = result.cycle.find((route) => route.fromCity === fromCity && route.toCity === toCity);
  expect(edge).toBeDefined();
  // 基础 3 件，加成 10% 后单次进货量为 round(3 * 1.1) = 3，补货 1 次共 6 件；
  // 错误地先乘进货次数会得到 round(3 * 2 * 1.1) = 7。
  expect(edge!.restock).toBe(1);
  expect(edge!.buys.find((buy) => buy.product === product.name)?.lot).toBe(6);
});

test("环路推荐 v2 的卖出税使用目的城市的共鸣减税", () => {
  vi.spyOn(console, "debug").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
  const prices: any = {
    [product.name]: {
      buy: { [fromCity]: { price: 100 } },
      sell: { [toCity]: { price: 300 } },
    },
  };
  const run = (roles: typeof INITIAL_PLAYER_CONFIG.roles) =>
    calculateRouteCycleV2(
      prices,
      100,
      roles,
      INITIAL_PLAYER_CONFIG.prestige,
      {},
      0,
      {},
      {},
      getBargainSummary(roles, INITIAL_PLAYER_CONFIG.tradeLevel),
      { maxBargainCount: 0, maxRaiseCount: 0, maxRestockCount: 0 },
      [],
      INITIAL_PLAYER_CONFIG.wulinBonus,
    );
  const findEdge = (routes: ReturnType<typeof run>) =>
    routes.find((route) => route.fromCity === fromCity && route.toCity === toCity)!;

  const baseEdge = findEdge(run({}));
  const sellCutEdge = findEdge(run({ 隼: { resonance: 5 } }));

  // 买入 3 件，武林源买入税 15%；卖出税 10% -> 9%
  // 基础：(300 - 100) * 90% - 100 * 15% = 165，165 * 3 = 495
  // 隼 5 级：(300 - 100) * 91% - 100 * 15% = 167，167 * 3 = 501
  expect(baseEdge.graphItem.profit).toBe(495);
  expect(sellCutEdge.graphItem.profit).toBe(501);
});
