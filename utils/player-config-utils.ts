import { CITIES, CITY_WITH_PRESTIGE } from "@/data/Cities";
import { EVENTS } from "@/data/Event";
import { PRODUCTS } from "@/data/Products";
import { ROLE_RESONANCE_SKILLS } from "@/data/RoleResonanceSkills";
import {
  WULIN_CATEGORY_BUY_MORE_MAX,
  WULIN_CATEGORY_BUY_MORE_STEP,
  WULIN_PRODUCTION_LINE_BASE_MAX,
  WULIN_PRODUCTION_LINE_BASE_MIN,
  WULIN_PRODUCTION_LINE_DEFAULT_BASE_BUY_LOTS,
  WULIN_PRODUCTION_LINE_PRODUCTS,
  WULIN_PRODUCT_CATEGORIES,
  WULIN_TAX_REDUCTION_TASK_LEVEL_MAX,
  WULIN_TAX_REDUCTION_TASK_LEVEL_MIN,
  WulinProductCategory,
} from "@/data/Wulin";
import { PlayerConfig } from "@/interfaces/player-config";

export const isValidPlayerConfig = (config: any) => {
  if (!config) {
    return false;
  }

  if (typeof config !== "object") {
    return false;
  }

  if (Object.keys(config).length === 0) {
    return false;
  }

  if (
    Object.keys(config).filter(
      (key) =>
        ![
          "maxLot",
          "tradeLevel",
          "bargain",
          "returnBargain",
          "prestige",
          "roles",
          "onegraph",
          "nanoid",
          "productUnlockStatus",
          "events",
          "excludedCities",
          "wulinBonus",
          "allExchangesBuyMorePercent",
          "productsBuyMorePercent",
        ].includes(key),
    ).length > 0
  ) {
    return false;
  }

  if (
    config.maxLot !== undefined &&
    (typeof config.maxLot === "string" || isNaN(config.maxLot) || config.maxLot < 0 || config.maxLot > 5000)
  ) {
    return false;
  }

  if (
    config.tradeLevel !== undefined &&
    (typeof config.tradeLevel === "string" ||
      isNaN(config.tradeLevel) ||
      config.tradeLevel < 1 ||
      config.tradeLevel > 99)
  ) {
    return false;
  }

  if (config.bargain) {
    const bargain = config.bargain;
    if (!isBargainConfig(bargain)) {
      return false;
    }
  }

  if (config.returnBargain) {
    const returnBargain = config.returnBargain;
    if (!isBargainConfig(returnBargain)) {
      return false;
    }
  }

  if (config.prestige) {
    const prestige = config.prestige;
    if (Object.keys(prestige).filter((key) => !CITY_WITH_PRESTIGE.includes(key)).length > 0) {
      return false;
    }

    if (Object.keys(prestige).find((key) => isNaN(prestige[key]) || prestige[key] < 0 || prestige[key] > 20)) {
      return false;
    }
  }

  if (config.roles) {
    const roles = config.roles;
    const allRoleNames = Object.keys(ROLE_RESONANCE_SKILLS);
    if (Object.keys(roles).filter((key) => !allRoleNames.includes(key)).length > 0) {
      return false;
    }

    for (const roleName of Object.keys(roles)) {
      const role = roles[roleName];
      if (Object.keys(role).filter((key) => !["resonance"].includes(key)).length > 0) {
        return false;
      }

      if (isNaN(role.resonance) || role.resonance < 0 || role.resonance > 5) {
        return false;
      }
    }
  }

  if (config.onegraph) {
    const onegraph = config.onegraph;
    if (
      Object.keys(onegraph).filter(
        (key) =>
          ![
            "maxRestock",
            "goAndReturn",
            "showFatigue",
            "showProfitPerRestock",
            "showGeneralProfitIndex",
            "enableMultiConfig",
            "displayMode",
          ].includes(key),
      ).length > 0
    ) {
      return false;
    }

    if (
      onegraph.maxRestock !== undefined &&
      (typeof onegraph.maxRestock === "string" ||
        isNaN(onegraph.maxRestock) ||
        onegraph.maxRestock < 0 ||
        onegraph.maxRestock > 100)
    ) {
      return false;
    }

    if (onegraph.goAndReturn !== undefined && typeof onegraph.goAndReturn !== "boolean") {
      return false;
    }

    if (onegraph.showFatigue !== undefined && typeof onegraph.showFatigue !== "boolean") {
      return false;
    }

    if (onegraph.showProfitPerRestock !== undefined && typeof onegraph.showProfitPerRestock !== "boolean") {
      return false;
    }

    if (onegraph.showGeneralProfitIndex !== undefined && typeof onegraph.showGeneralProfitIndex !== "boolean") {
      return false;
    }

    if (onegraph.enableMultiConfig !== undefined && typeof onegraph.enableMultiConfig !== "boolean") {
      return false;
    }

    if (onegraph.displayMode !== undefined && onegraph.displayMode !== "table" && onegraph.displayMode !== "list") {
      return false;
    }
  }

  if (config.nanoid) {
    if (typeof config.nanoid !== "string") {
      return false;
    }

    if (config.nanoid.length !== 21) {
      return false;
    }
  }

  if (config.productUnlockStatus) {
    if (
      Object.keys(config.productUnlockStatus).filter((key) => typeof config.productUnlockStatus[key] !== "boolean")
        .length > 0
    ) {
      return false;
    }

    const pdtNames = PRODUCTS.map((pdt) => pdt.name);
    if (Object.keys(config.productUnlockStatus).filter((key) => !pdtNames.includes(key)).length > 0) {
      return false;
    }
  }

  if (config.events !== undefined) {
    if (
      config.events === null ||
      typeof config.events !== "object" ||
      Array.isArray(config.events) ||
      !isEventConfig(config.events)
    ) {
      return false;
    }
  }

  if (config.excludedCities !== undefined) {
    if (!Array.isArray(config.excludedCities)) {
      return false;
    }

    if (config.excludedCities.filter((city: any) => !CITIES.includes(city)).length > 0) {
      return false;
    }

    if (new Set(config.excludedCities).size !== config.excludedCities.length) {
      return false;
    }
  }

  if (
    config.allExchangesBuyMorePercent !== undefined &&
    (typeof config.allExchangesBuyMorePercent !== "number" ||
      !Number.isInteger(config.allExchangesBuyMorePercent) ||
      config.allExchangesBuyMorePercent < 0 ||
      config.allExchangesBuyMorePercent > 60)
  ) {
    return false;
  }

  if (config.productsBuyMorePercent !== undefined) {
    if (
      config.productsBuyMorePercent === null ||
      typeof config.productsBuyMorePercent !== "object" ||
      Array.isArray(config.productsBuyMorePercent)
    ) {
      return false;
    }

    const pdtNames = PRODUCTS.map((pdt) => pdt.name);
    for (const [pdtName, percent] of Object.entries(config.productsBuyMorePercent)) {
      if (!pdtNames.includes(pdtName)) {
        return false;
      }

      if (
        typeof percent !== "number" ||
        !Number.isInteger(percent) ||
        percent < 0 ||
        percent > 100 ||
        percent % 5 !== 0
      ) {
        return false;
      }
    }
  }

  if (config.wulinBonus !== undefined) {
    if (!isWulinBonusConfig(config.wulinBonus)) {
      return false;
    }
  }

  return true;
};

const isWulinBonusConfig = (wulinBonus: any) => {
  if (wulinBonus === null || typeof wulinBonus !== "object" || Array.isArray(wulinBonus)) {
    return false;
  }

  if (
    Object.keys(wulinBonus).filter(
      (key) => !["categoryBuyMorePercent", "productionLines", "taxReductionTaskLevel"].includes(key),
    ).length > 0
  ) {
    return false;
  }

  if (wulinBonus.categoryBuyMorePercent !== undefined) {
    const categoryBuyMorePercent = wulinBonus.categoryBuyMorePercent;
    if (
      categoryBuyMorePercent === null ||
      typeof categoryBuyMorePercent !== "object" ||
      Array.isArray(categoryBuyMorePercent)
    ) {
      return false;
    }

    for (const [category, percent] of Object.entries(categoryBuyMorePercent)) {
      if (!WULIN_PRODUCT_CATEGORIES.includes(category as WulinProductCategory)) {
        return false;
      }

      if (
        typeof percent !== "number" ||
        !Number.isInteger(percent) ||
        percent < 0 ||
        percent > WULIN_CATEGORY_BUY_MORE_MAX ||
        percent % WULIN_CATEGORY_BUY_MORE_STEP !== 0
      ) {
        return false;
      }
    }
  }

  if (wulinBonus.productionLines !== undefined) {
    const productionLines = wulinBonus.productionLines;
    if (productionLines === null || typeof productionLines !== "object" || Array.isArray(productionLines)) {
      return false;
    }

    for (const [productName, productionLine] of Object.entries(productionLines)) {
      if (!WULIN_PRODUCTION_LINE_PRODUCTS.includes(productName as (typeof WULIN_PRODUCTION_LINE_PRODUCTS)[number])) {
        return false;
      }

      if (productionLine === null || typeof productionLine !== "object" || Array.isArray(productionLine)) {
        return false;
      }

      if (
        Object.keys(productionLine).filter((key) => !["enabled", "baseBuyLot"].includes(key)).length > 0
      ) {
        return false;
      }

      const line = productionLine as any;
      if (line.enabled !== undefined && typeof line.enabled !== "boolean") {
        return false;
      }

      if (line.baseBuyLot !== undefined) {
        if (
          typeof line.baseBuyLot !== "number" ||
          !Number.isInteger(line.baseBuyLot) ||
          line.baseBuyLot < WULIN_PRODUCTION_LINE_BASE_MIN ||
          line.baseBuyLot > WULIN_PRODUCTION_LINE_BASE_MAX
        ) {
          return false;
        }
      }
    }
  }

  if (wulinBonus.taxReductionTaskLevel !== undefined) {
    const level = wulinBonus.taxReductionTaskLevel;
    if (
      typeof level !== "number" ||
      !Number.isInteger(level) ||
      level < WULIN_TAX_REDUCTION_TASK_LEVEL_MIN ||
      level > WULIN_TAX_REDUCTION_TASK_LEVEL_MAX
    ) {
      return false;
    }
  }

  return true;
};

const isBargainConfig = (bargain: any) => {
  const numKeys = ["bargainPercent", "raisePercent", "bargainFatigue", "raiseFatigue"];
  if (Object.keys(bargain).filter((key) => ![...numKeys, "disabled"].includes(key)).length > 0) {
    return false;
  }

  if (
    Object.keys(bargain)
      .filter((key) => numKeys.includes(key))
      .filter((key) => isNaN(bargain[key]) || bargain[key] < 0 || bargain[key] > 100).length > 0
  ) {
    return false;
  }

  if (typeof bargain.disabled !== "boolean") {
    return false;
  }

  return true;
};

const isEventConfig = (events: any) => {
  const configEventNames = Object.keys(events);
  const allEventNames = EVENTS.map((event) => event.name);
  if (configEventNames.filter((name) => !allEventNames.includes(name)).length > 0) {
    return false;
  }

  for (const eventName of configEventNames) {
    const event = events[eventName];
    if (!event || typeof event !== "object" || Array.isArray(event)) {
      return false;
    }

    if (Object.keys(event).filter((key) => !["activated"].includes(key)).length > 0) {
      return false;
    }

    if (typeof event.activated !== "boolean") {
      return false;
    }
  }

  return true;
};

export const mergePlayerConfigs = (newConfig: any): PlayerConfig => {
  if (!newConfig) {
    return INITIAL_PLAYER_CONFIG;
  }

  return {
    ...INITIAL_PLAYER_CONFIG,
    ...newConfig,
    bargain: { ...INITIAL_PLAYER_CONFIG.bargain, ...newConfig.bargain },
    returnBargain: { ...INITIAL_PLAYER_CONFIG.returnBargain, ...newConfig.returnBargain },
    prestige: { ...INITIAL_PLAYER_CONFIG.prestige, ...newConfig.prestige },
    roles: { ...INITIAL_PLAYER_CONFIG.roles, ...newConfig.roles },
    onegraph: { ...INITIAL_PLAYER_CONFIG.onegraph, ...newConfig.onegraph },
    productsBuyMorePercent: {
      ...INITIAL_PLAYER_CONFIG.productsBuyMorePercent,
      ...newConfig.productsBuyMorePercent,
    },
    wulinBonus: {
      categoryBuyMorePercent: {
        ...INITIAL_PLAYER_CONFIG.wulinBonus.categoryBuyMorePercent,
        ...newConfig.wulinBonus?.categoryBuyMorePercent,
      },
      productionLines: {
        明前龙井: {
          ...INITIAL_PLAYER_CONFIG.wulinBonus.productionLines.明前龙井,
          ...newConfig.wulinBonus?.productionLines?.明前龙井,
        },
        龙井茶: {
          ...INITIAL_PLAYER_CONFIG.wulinBonus.productionLines.龙井茶,
          ...newConfig.wulinBonus?.productionLines?.龙井茶,
        },
      },
      taxReductionTaskLevel:
        newConfig.wulinBonus?.taxReductionTaskLevel ?? INITIAL_PLAYER_CONFIG.wulinBonus.taxReductionTaskLevel,
    },
  };
};

export const INITIAL_PLAYER_CONFIG: PlayerConfig = {
  maxLot: 500,
  tradeLevel: 20,
  bargain: {
    bargainPercent: 0,
    raisePercent: 0,
    bargainFatigue: 0,
    raiseFatigue: 0,
    disabled: false,
  },
  returnBargain: {
    bargainPercent: 0,
    raisePercent: 0,
    bargainFatigue: 0,
    raiseFatigue: 0,
    disabled: false,
  },
  prestige: {
    修格里城: 1,
    曼德矿场: 1,
    澄明数据中心: 1,
    七号自由港: 1,
    阿妮塔发射中心: 1,
    海角城: 1,
    铁山城: 1,
    贡露城: 1,
    岚心城: 1,
    塔图站: 1,
    雪金城: 1,
    武林源: 1,
  },
  roles: {},
  onegraph: {
    maxRestock: 5,
    goAndReturn: false,
    showFatigue: false,
    showProfitPerRestock: false,
    showGeneralProfitIndex: false,
    enableMultiConfig: false,
    displayMode: "table",
  },
  productUnlockStatus: {},
  events: {},
  excludedCities: [],
  wulinBonus: {
    categoryBuyMorePercent: {
      嗜好品: 0,
      布料: 0,
      食品: 0,
      工艺品: 0,
    },
    productionLines: {
      明前龙井: {
        enabled: true,
        baseBuyLot: WULIN_PRODUCTION_LINE_DEFAULT_BASE_BUY_LOTS.明前龙井,
      },
      龙井茶: {
        enabled: true,
        baseBuyLot: WULIN_PRODUCTION_LINE_DEFAULT_BASE_BUY_LOTS.龙井茶,
      },
    },
    taxReductionTaskLevel: 0,
  },
  allExchangesBuyMorePercent: 0,
  productsBuyMorePercent: {},
};
