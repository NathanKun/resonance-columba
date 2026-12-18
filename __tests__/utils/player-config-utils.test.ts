import { INITIAL_PLAYER_CONFIG, isValidPlayerConfig, mergePlayerConfigs } from "@/utils/player-config-utils";
import { nanoid } from "nanoid";
import { expect, test } from "vitest";

test("isValidPlayerConfig", () => {
  expect(isValidPlayerConfig(null)).toBe(false);
  expect(isValidPlayerConfig(undefined)).toBe(false);
  expect(isValidPlayerConfig({})).toBe(false);
  expect(isValidPlayerConfig({ hello: "world" })).toBe(false);

  expect(isValidPlayerConfig(INITIAL_PLAYER_CONFIG)).toBe(true);
  expect(isValidPlayerConfig(validConfig1)).toBe(true);

  for (const config of invalidConfigs) {
    expect(isValidPlayerConfig(config)).toBe(false);
  }
});

test("isValidPlayerConfig rejects explicit null events", () => {
  expect(isValidPlayerConfig({ ...INITIAL_PLAYER_CONFIG, events: null })).toBe(false);
  expect(isValidPlayerConfig({ ...INITIAL_PLAYER_CONFIG, events: { 红茶战争: null } })).toBe(false);
});

test("mergePlayerConfigs", () => {
  expect(mergePlayerConfigs(null)).toEqual(INITIAL_PLAYER_CONFIG);
  expect(mergePlayerConfigs(undefined)).toEqual(INITIAL_PLAYER_CONFIG);
  expect(mergePlayerConfigs({})).toEqual(INITIAL_PLAYER_CONFIG);
  expect(mergePlayerConfigs(INITIAL_PLAYER_CONFIG)).toEqual(INITIAL_PLAYER_CONFIG);

  expect(mergePlayerConfigs(validConfig1)).toEqual(validConfig1);

  // test valid after merge
  for (const key of Object.keys(validConfig1)) {
    const copy: any = { ...validConfig1 };
    delete copy[key];
    const merged: any = mergePlayerConfigs(copy);
    expect(isValidPlayerConfig(merged)).toBe(true);

    if (typeof merged[key] === "object") {
      for (const subKey of Object.keys(merged[key])) {
        const copy2: any = { ...validConfig1 };
        copy2[key] = { ...copy2[key] };
        delete copy2[key][subKey];
        const merged2: any = mergePlayerConfigs(copy2);
        expect(isValidPlayerConfig(merged2)).toBe(true);
      }
    }
  }

  // test data merged correctly
  let merged = mergePlayerConfigs({ roles: { 叶珏: { resonance: 6 } } });
  expect(merged.roles.叶珏.resonance).toBe(6);

  merged = mergePlayerConfigs({ maxLot: 1000 });
  expect(merged.maxLot).toBe(1000);

  merged = mergePlayerConfigs({ bargain: { raisePercent: 20 } });
  expect(merged.bargain.raisePercent).toBe(20);

  merged = mergePlayerConfigs({ nanoid: "--2O4IjyEqACb9ZA3LFYS" });
  expect(merged.nanoid).toBe("--2O4IjyEqACb9ZA3LFYS");

  merged = mergePlayerConfigs({ allExchangesBuyMorePercent: 40 });
  expect(merged.allExchangesBuyMorePercent).toBe(40);

  merged = mergePlayerConfigs({ productsBuyMorePercent: { 琥珀: 25 } });
  expect(merged.productsBuyMorePercent.琥珀).toBe(25);

  merged = mergePlayerConfigs({ excludedCities: ["修格里城"] });
  expect(merged.excludedCities).toEqual(["修格里城"]);

  merged = mergePlayerConfigs({ prestige: { 武林源: 5 } });
  expect(merged.prestige.武林源).toBe(5);

  merged = mergePlayerConfigs({ wulinBonus: { categoryBuyMorePercent: { 嗜好品: 50 } } });
  expect(merged.wulinBonus.categoryBuyMorePercent.嗜好品).toBe(50);
  expect(merged.wulinBonus.categoryBuyMorePercent.布料).toBe(0);

  merged = mergePlayerConfigs({ wulinBonus: { productionLines: { 明前龙井: { enabled: false, baseBuyLot: 20 } } } });
  expect(merged.wulinBonus.productionLines.明前龙井.enabled).toBe(false);
  expect(merged.wulinBonus.productionLines.明前龙井.baseBuyLot).toBe(20);
  expect(merged.wulinBonus.productionLines.龙井茶).toEqual({ enabled: true, baseBuyLot: 10 });

  merged = mergePlayerConfigs({ wulinBonus: { taxReductionTaskLevel: 10 } });
  expect(merged.wulinBonus.taxReductionTaskLevel).toBe(10);
});

const validConfig1 = {
  maxLot: 600,
  tradeLevel: 50,
  bargain: {
    bargainPercent: 10,
    raisePercent: 10,
    bargainFatigue: 1,
    raiseFatigue: 3,
    disabled: false,
  },
  prestige: {
    修格里城: 13,
    曼德矿场: 13,
    澄明数据中心: 11,
    七号自由港: 14,
    阿妮塔发射中心: 16,
    海角城: 6,
    铁山城: 6,
    贡露城: 5,
    岚心城: 4,
    塔图站: 1,
    雪金城: 2,
    武林源: 1,
  },
  roles: {
    叶珏: {
      resonance: 5,
    },
    艾略特: {
      resonance: 4,
    },
    甘雅: {
      resonance: 4,
    },
    朱利安: {
      resonance: 4,
    },
  },
  onegraph: {
    maxRestock: 0,
    goAndReturn: true,
    showFatigue: true,
    showProfitPerRestock: true,
    showGeneralProfitIndex: true,
    enableMultiConfig: true,
    displayMode: "table",
  },
  returnBargain: {
    bargainPercent: 20,
    raisePercent: 20,
    bargainFatigue: 97,
    raiseFatigue: 95,
    disabled: true,
  },
  productUnlockStatus: {
    琥珀: true,
    防弹背心: false,
  },
  events: {
    红茶战争: {
      activated: true,
    },
  },
  allExchangesBuyMorePercent: 20,
  productsBuyMorePercent: {
    琥珀: 15,
    防弹背心: 10,
  },
  excludedCities: [],
  wulinBonus: {
    categoryBuyMorePercent: {
      嗜好品: 20,
      布料: 10,
      食品: 30,
      工艺品: 40,
    },
    productionLines: {
      明前龙井: { enabled: false, baseBuyLot: 10 },
      龙井茶: { enabled: true, baseBuyLot: 20 },
    },
    taxReductionTaskLevel: 5,
  },
};

const invalidConfigs = [
  {
    maxLot: "data",
  },
  {
    maxLot: -123,
  },
  {
    maxLot: 12345,
  },
  {
    tradeLevel: 0,
  },
  {
    tradeLevel: 100,
  },
  {
    tradeLevel: "20",
  },
  {
    bargain: {
      bargainPercent: 10,
      raisePercent: 10,
      bargainFatigue: 1,
      raiseFatigue: 3,
      data: "hello",
    },
  },
  {
    bargain: {
      bargainPercent: 10,
      raisePercent: 10,
      bargainFatigue: 1,
      raiseFatigue: {
        data: "hello",
      },
    },
  },
  {
    bargain: {
      bargainPercent: 10,
      raisePercent: 10,
      bargainFatigue: 1,
      raiseFatigue: {
        data: "hello",
      },
    },
  },
  {
    bargain: {
      bargainPercent: 101,
    },
  },
  {
    bargain: {
      bargainPercent: 10,
      disabled: 101,
    },
  },
  {
    bargain: {
      disabled: {
        data: "hello",
      },
    },
  },
  {
    returnBargain: {
      disabled: "123",
    },
  },
  {
    returnBargain: {
      bargainPercent: -10,
    },
  },
  {
    returnBargain: {
      raiseFatigue: -10,
    },
  },
  {
    prestige: {
      修格里城: 13,
      曼德矿场: 13,
      澄明数据中心: 11,
      七号自由港: 14,
      data: "hello",
    },
  },
  {
    prestige: {
      修格里城: 21,
    },
  },
  {
    prestige: {
      修格里城: -21,
    },
  },
  {
    prestige: {
      修格里城: 13,
      曼德矿场: 13,
      澄明数据中心: 11,
      七号自由港: "token",
    },
  },
  {
    roles: {
      叶珏: {
        resonance: 5,
        data: "hello",
      },
    },
  },
  {
    roles: {
      叶珏: {
        resonance: 6,
      },
    },
  },
  {
    roles: {
      叶珏: {
        resonance: -6,
      },
    },
  },
  {
    roles: {
      叶珏: {},
    },
  },
  {
    roles: {
      叶珏珏: {
        resonance: 5,
      },
    },
  },
  {
    roles: {
      叶珏: {
        resonance: "token",
      },
    },
  },
  {
    onegraph: {
      maxRestock: 0,
      goAndReturn: true,
      showFatigue: "token",
    },
  },
  {
    onegraph: {
      maxRestock: -1,
      goAndReturn: true,
      showFatigue: true,
    },
  },
  {
    onegraph: {
      maxRestock: 101,
      goAndReturn: true,
      showFatigue: true,
    },
  },
  {
    onegraph: {
      showFatigue: true,
      showProfitPerRestock: "true",
    },
  },
  {
    onegraph: {
      maxRestock: 10,
      showProfitPerRestock: {
        data: "hello",
      },
    },
  },
  {
    onegraph: {
      showFatigue: true,
      showGeneralProfitIndex: "true",
    },
  },
  {
    onegraph: {
      maxRestock: 0,
      goAndReturn: true,
      showFatigue: true,
      data: "hello",
    },
  },
  {
    onegraph: {
      maxRestock: 0,
      goAndReturn: true,
      showFatigue: true,
      showProfitPerRestock: true,
      displayMode: "hey",
    },
  },
  {
    onegraph: {
      maxRestock: 0,
      goAndReturn: true,
      showFatigue: true,
      showProfitPerRestock: true,
      displayMode: false,
    },
  },
  {
    onegraph: {
      showProfitPerRestock: true,
      displayMode: 123,
    },
  },
  {
    onegraph: {
      showProfitPerRestock: true,
      displayMode: {
        hello: "world",
      },
    },
  },
  {
    data: "hello",
  },
  {
    nanoid: nanoid() + "a",
  },
  {
    nanoid: nanoid().substring(0, 20),
  },
  {
    nanoid: 233,
  },
  {
    nanoid: {},
  },
  {
    productUnlockStatus: "123",
  },
  {
    productUnlockStatus: {
      琥珀: true,
      防弹背心心: false,
    },
  },
  {
    productUnlockStatus: {
      琥珀: true,
      防弹背心: "qsdqsd",
    },
  },
  {
    productUnlockStatus: {
      琥珀: 0,
    },
  },
  {
    events: {
      战战争争: {
        activated: true,
      },
    },
  },
  {
    events: {
      红茶战争: {
        activated: 1,
      },
    },
  },
  {
    events: {
      红茶战争: {
        hey: "you",
      },
    },
  },
  {
    allExchangesBuyMorePercent: -1,
  },
  {
    allExchangesBuyMorePercent: 61,
  },
  {
    allExchangesBuyMorePercent: 1.5,
  },
  {
    allExchangesBuyMorePercent: "10",
  },
  {
    productsBuyMorePercent: "10",
  },
  {
    productsBuyMorePercent: {
      不存在商品: 5,
    },
  },
  {
    productsBuyMorePercent: {
      琥珀: 3,
    },
  },
  {
    productsBuyMorePercent: {
      琥珀: 105,
    },
  },
  {
    productsBuyMorePercent: {
      琥珀: "5",
    },
  },
  {
    excludedCities: "修格里城",
  },
  {
    excludedCities: {
      修格里城: true,
    },
  },
  {
    excludedCities: ["不存在城市"],
  },
  {
    excludedCities: ["修格里城", "修格里城"],
  },
  {
    wulinBonus: "invalid",
  },
  {
    wulinBonus: null,
  },
  {
    wulinBonus: false,
  },
  {
    wulinBonus: 0,
  },
  {
    wulinBonus: "",
  },
  {
    wulinBonus: {
      unknown: true,
    },
  },
  {
    wulinBonus: {
      categoryBuyMorePercent: {
        嗜好品: 5,
      },
    },
  },
  {
    wulinBonus: {
      categoryBuyMorePercent: {
        嗜好品: 210,
      },
    },
  },
  {
    wulinBonus: {
      categoryBuyMorePercent: {
        不存在: 10,
      },
    },
  },
  {
    wulinBonus: {
      productionLines: "invalid",
    },
  },
  {
    wulinBonus: {
      productionLines: {
        不存在商品: { enabled: true, baseBuyLot: 5 },
      },
    },
  },
  {
    wulinBonus: {
      productionLines: {
        明前龙井: { enabled: "true" },
      },
    },
  },
  {
    wulinBonus: {
      productionLines: {
        明前龙井: { baseBuyLot: -1 },
      },
    },
  },
  {
    wulinBonus: {
      productionLines: {
        明前龙井: { baseBuyLot: 101 },
      },
    },
  },
  {
    wulinBonus: {
      productionLines: {
        明前龙井: { unknown: 1 },
      },
    },
  },
  {
    wulinBonus: {
      productionLineEnabled: true,
    },
  },
  {
    wulinBonus: {
      taxReductionTaskLevel: -1,
    },
  },
  {
    wulinBonus: {
      taxReductionTaskLevel: 21,
    },
  },
  {
    wulinBonus: {
      taxReductionTaskLevel: 1.5,
    },
  },
  {
    wulinBonus: {
      taxReductionTaskLevel: "3",
    },
  },
];
