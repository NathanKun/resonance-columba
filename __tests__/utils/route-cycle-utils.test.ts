import { CityName } from "@/data/Cities";
import { PRODUCTS } from "@/data/Products";
import { getBargainSummary } from "@/utils/bargain-utils";
import { calculateGeneralProfitIndex } from "@/utils/route-page-utils";
import { calculateRouteCycleV2 } from "@/utils/route-cycle-utils-v2";
import { INITIAL_PLAYER_CONFIG } from "@/utils/player-config-utils";
import { afterEach, expect, test, vi } from "vitest";

const fromCity: CityName = "武林源";
const toCity: CityName = "修格里城";
const product = PRODUCTS.find((pdt) => pdt.name === "明前龙井")!;

afterEach(() => {
  vi.restoreAllMocks();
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
  // 交子净收支：-100 * (1 + 15%) * 3 = -345。
  // 铁盟币净收入：基础 280 * 3 = 840；隼5减税后 282 * 3 = 846。
  expect(baseEdge.graphItem.jiaoziProfit).toBe(-345);
  expect(baseEdge.graphItem.ironProfit).toBe(840);
  expect(sellCutEdge.graphItem.jiaoziProfit).toBe(-345);
  expect(sellCutEdge.graphItem.ironProfit).toBe(846);
  expect(baseEdge.graphItem.jiaoziEfficiency).toBe(
    calculateGeneralProfitIndex(baseEdge.graphItem.jiaoziProfit, baseEdge.graphItem.totalFatigue, baseEdge.graphItem.restock),
  );
  expect(baseEdge.graphItem.ironEfficiency).toBe(
    calculateGeneralProfitIndex(baseEdge.graphItem.ironProfit, baseEdge.graphItem.totalFatigue, baseEdge.graphItem.restock),
  );
});
