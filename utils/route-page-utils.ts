import { CITIES, CITY_BELONGS_TO, CityName } from "@/data/Cities";
import { EVENTS } from "@/data/Event";
import { findFatigue } from "@/data/Fatigue";
import { applyFixedCityPrestige, PRESTIGES } from "@/data/Prestige";
import { PRODUCTS } from "@/data/Products";
import { ROLE_RESONANCE_SKILLS } from "@/data/RoleResonanceSkills";
import {
  WULIN_CITY,
  WULIN_PRODUCTION_LINE_DEFAULT_BASE_BUY_LOTS,
  WULIN_PRODUCTION_LINE_PRODUCTS,
  WULIN_PRODUCT_CATEGORY_MAP,
  WULIN_TAX_REDUCTION_PER_LEVEL,
  WulinProductionLineProduct,
} from "@/data/Wulin";
import { GetPricesProducts } from "@/interfaces/get-prices";
import {
  PlayerConfig,
  PlayerConfigBargain,
  PlayerConfigEvents,
  PlayerConfigPrestige,
  PlayerConfigProductBuyMorePercent,
  PlayerConfigProductUnlockStatus,
  PlayerConfigRoles,
  PlayerConfigWulinBonus,
} from "@/interfaces/player-config";
import { Product } from "@/interfaces/product";
import {
  Buy,
  CityGroupedExchanges,
  CityProductProfitAccumulatedExchange,
  Exchange,
  OnegraphBuyCombination as OnegraphBuy,
  OnegraphBuyCombinationStats,
  OnegraphBuyCombinations,
  OnegraphPriceData,
  OnegraphPriceDataItem,
} from "@/interfaces/route-page";
import { getBaseTaxRate, getEffectiveTaxRate } from "@/utils/tax-utils";
import { calculateCurrencyCashflows } from "@/utils/wulin-currency-utils";

export const GENERAL_PROFIT_INDEX_RESTOCK_FATIGUE_CONSTANT = 33;

export const calculateGeneralProfitIndex = (profit: number, fatigue: number, restock: number) => {
  const index = profit / (fatigue + restock * GENERAL_PROFIT_INDEX_RESTOCK_FATIGUE_CONSTANT);
  return Math.round(index);
};

export const calculateBuyLot = (baseBuyLot: number, totalBuyMorePercent: number) => {
  return Math.round((baseBuyLot * (100 + totalBuyMorePercent)) / 100);
};

export interface WulinBuyLotModifier {
  categoryBuyMorePercent: number;
  baseBuyLot: number | null;
  productionLineDisabled: boolean;
}

export const getWulinBuyLotModifier = (
  wulinBonus: PlayerConfigWulinBonus | undefined,
  productName: string,
  fromCity: CityName,
): WulinBuyLotModifier => {
  if (fromCity !== WULIN_CITY) {
    return { categoryBuyMorePercent: 0, baseBuyLot: null, productionLineDisabled: false };
  }

  const category = WULIN_PRODUCT_CATEGORY_MAP[productName];
  const categoryBuyMorePercent = category ? (wulinBonus?.categoryBuyMorePercent?.[category] ?? 0) : 0;

  const isProductionLineProduct = (WULIN_PRODUCTION_LINE_PRODUCTS as string[]).includes(productName);
  if (!isProductionLineProduct) {
    return { categoryBuyMorePercent, baseBuyLot: null, productionLineDisabled: false };
  }

  const productionLineProduct = productName as WulinProductionLineProduct;
  const productionLine = wulinBonus?.productionLines?.[productionLineProduct];
  const productionLineEnabled = productionLine?.enabled ?? true;
  if (!productionLineEnabled) {
    return { categoryBuyMorePercent, baseBuyLot: null, productionLineDisabled: true };
  }

  const baseBuyLot =
    productionLine?.baseBuyLot ?? WULIN_PRODUCTION_LINE_DEFAULT_BASE_BUY_LOTS[productionLineProduct];

  return { categoryBuyMorePercent, baseBuyLot, productionLineDisabled: false };
};

export const getWulinTaxReduction = (wulinBonus: PlayerConfigWulinBonus | undefined): number => {
  return (wulinBonus?.taxReductionTaskLevel ?? 0) * WULIN_TAX_REDUCTION_PER_LEVEL;
};

export const getWulinBuyLotPreview = (playerConfig: PlayerConfig, productName: string): number => {
  const product = PRODUCTS.find((p) => p.name === productName);
  if (!product) {
    return 0;
  }

  if (playerConfig.productUnlockStatus?.[productName] === false) {
    return 0;
  }

  if (playerConfig.excludedCities?.includes(WULIN_CITY)) {
    return 0;
  }

  const wulinModifier = getWulinBuyLotModifier(playerConfig.wulinBonus, productName, WULIN_CITY);
  if (wulinModifier.productionLineDisabled) {
    return 0;
  }

  const effectivePrestige = applyFixedCityPrestige(playerConfig.prestige);
  const fromCityMaster = CITY_BELONGS_TO[WULIN_CITY] ?? WULIN_CITY;
  const buyPrestige = PRESTIGES.find((p) => p.level === effectivePrestige[fromCityMaster]);
  const prestigeBuyMorePercent = buyPrestige ? buyPrestige.extraBuy * 100 : 0;

  const resonanceSkillBuyMorePercent = getResonanceSkillBuyMorePercent(playerConfig.roles, product, WULIN_CITY);
  const eventBuyMorePercent = getGameEventBuyMorePercent(product, WULIN_CITY, playerConfig.events);
  const allExchangesBuyMorePercent = playerConfig.allExchangesBuyMorePercent ?? 0;
  const productBuyMorePercent = playerConfig.productsBuyMorePercent?.[product.name] ?? 0;

  const totalBuyMorePercent =
    resonanceSkillBuyMorePercent +
    prestigeBuyMorePercent +
    eventBuyMorePercent +
    allExchangesBuyMorePercent +
    productBuyMorePercent +
    wulinModifier.categoryBuyMorePercent;

  const baseBuyLot = wulinModifier.baseBuyLot ?? product.buyLot?.[WULIN_CITY] ?? 0;

  return calculateBuyLot(baseBuyLot, totalBuyMorePercent);
};

const getProductsOfCity = (city: CityName) => PRODUCTS.filter((product) => product.buyPrices[city]);

export const calculateExchanges = (
  playerConfig: PlayerConfig,
  fromCities: CityName[],
  toCities: CityName[],
  prices: GetPricesProducts,
) => {
  const exchanges: Exchange[] = [];

  // skip if Server side rendering
  if (typeof window === "undefined") {
    return exchanges;
  }

  // skip if no price data
  if (!prices || Object.keys(prices).length === 0) {
    return exchanges;
  }

  const excludedCities = playerConfig.excludedCities ?? [];
  const prestige = applyFixedCityPrestige(playerConfig.prestige);
  const wulinTaxReduction = getWulinTaxReduction(playerConfig.wulinBonus);

  for (const fromCity of fromCities) {
    if (excludedCities.includes(fromCity)) {
      continue;
    }

    const availableProducts = getProductsOfCity(fromCity).filter(
      (product) => playerConfig.productUnlockStatus?.[product.name] ?? true,
    );
    const fromCityMaster = CITY_BELONGS_TO[fromCity] ?? fromCity;
    const buyPrestige = PRESTIGES.find((p) => p.level === prestige[fromCityMaster]);
    if (!buyPrestige) {
      console.warn(`Prestige configurtation not found for ${fromCityMaster} level ${prestige[fromCityMaster]}`);
      continue;
    }

    // get resonance skill tax cut percent of the buying city
    const buyResonanceSkillTaxCutPercent = getResonanceSkillTaxCutPercent(playerConfig.roles, fromCity);
    const allExchangesBuyMorePercent = playerConfig.allExchangesBuyMorePercent ?? 0;

    const buys: Buy[] = availableProducts
      // group routes by fromCity and toCity
      .flatMap<Buy>((product) => {
        // not support craft products
        if (product.type === "Craft") {
          return [];
        }

        const wulinModifier = getWulinBuyLotModifier(playerConfig.wulinBonus, product.name, fromCity);
        if (wulinModifier.productionLineDisabled) {
          return [];
        }

        // skip if no buy lot data
        let buyLot = product.buyLot?.[fromCity] ?? 0;
        if (wulinModifier.baseBuyLot !== null) {
          buyLot = wulinModifier.baseBuyLot;
        }
        if (buyLot === 0) {
          console.warn(`Buy lot not found for ${product.name} in ${fromCity}`);
          return [];
        }

        // get role resonance skill buy more percent
        const resonanceSkillBuyMorePercent = getResonanceSkillBuyMorePercent(playerConfig.roles, product, fromCity);

        // get prestige buy more percent
        const prestigeBuyMorePercent = buyPrestige.extraBuy * 100;

        // get game event buy more percent
        const eventBuyMorePercent = getGameEventBuyMorePercent(product, fromCity, playerConfig.events);

        // get product investment buy more percent
        const productBuyMorePercent = playerConfig.productsBuyMorePercent?.[product.name] ?? 0;

        // sum all buy more percent
        const totalBuyMorePercent =
          resonanceSkillBuyMorePercent +
          prestigeBuyMorePercent +
          eventBuyMorePercent +
          allExchangesBuyMorePercent +
          productBuyMorePercent +
          wulinModifier.categoryBuyMorePercent;

        // apply buy more percent to buy lot
        buyLot = calculateBuyLot(buyLot, totalBuyMorePercent);

        // calculate current buy price
        // skip any product that has missing data
        const currentPriceObject = prices[product.name]?.["buy"]?.[fromCity];
        if (!currentPriceObject) {
          console.warn(`Buy price data not found for ${product.name} in ${fromCity}`, prices);
          return [];
        }

        let buyPrice = 0;

        // if has price property use it directly
        if (currentPriceObject.price) {
          buyPrice = currentPriceObject.price;
        }
        // else, calculate the price with variation and base price
        else {
          const currentVariation = currentPriceObject.variation ?? 0;
          const basePrice = product.buyPrices[fromCity] ?? 0;
          buyPrice = (basePrice * currentVariation) / 100;
        }

        // skip if buy price is 0
        if (buyPrice === 0) {
          console.warn(`Buy price is 0 for ${product.name} in ${fromCity}`);
          return [];
        }

        // apply bargain to buy price
        const bargain = playerConfig.bargain.bargainPercent ?? 0;
        buyPrice = buyPrice * (1 - bargain / 100);
        buyPrice = Math.round(buyPrice);

        // get game event tax variation
        const eventTaxVariation = getGameEventTaxVariation(product, fromCity, playerConfig.events);

        // 统一计算有效买入税率，所有减免只应用一次
        const tax = getEffectiveTaxRate(getBaseTaxRate(buyPrestige, fromCityMaster), {
          eventTaxVariation,
          resonanceSkillTaxCutPercent: buyResonanceSkillTaxCutPercent,
          wulinTaxReduction: fromCityMaster === WULIN_CITY ? wulinTaxReduction : 0,
        });

        // don't apply tax to buy price yet, tax should be deducted from profit later

        return [
          {
            product: product.name,
            buyPrice,
            buyLot,
            fromCity,
            buyTaxRate: tax,
          } as Buy,
        ];
      });

    for (const toCity of toCities) {
      if (fromCity === toCity) {
        continue;
      }

      if (excludedCities.includes(toCity)) {
        continue;
      }

      const toCityMaster = CITY_BELONGS_TO[toCity] ?? toCity;
      const sellPrestige = PRESTIGES.find((p) => p.level === prestige[toCityMaster]);
      if (!sellPrestige) {
        console.warn(`Prestige configurtation not found for ${toCityMaster} level ${prestige[toCityMaster]}`);
        continue;
      }
      const sellResonanceSkillTaxCutPercent = getResonanceSkillTaxCutPercent(playerConfig.roles, toCity);

      const oneRouteExchanges: Exchange[] = buys.flatMap((buy) => {
        const currentPriceObject = prices[buy.product]?.["sell"]?.[toCity];
        // skip if this product is buyable in this toCity
        if (PRODUCTS.find((product) => product.name === buy.product)?.buyPrices[toCity]) {
          return [];
        }

        if (!currentPriceObject) {
          console.warn(`Sell price data not found for ${buy.product} in ${toCity}`, prices);
          return [];
        }

        let sellPrice = 0;

        if (currentPriceObject.price) {
          sellPrice = currentPriceObject.price;
        } else {
          const currentVariation = currentPriceObject.variation ?? 0;
          const basePrice = PRODUCTS.find((product) => product.name === buy.product)?.sellPrices[toCity] ?? 0;
          sellPrice = (basePrice * currentVariation) / 100;
        }

        if (sellPrice === 0) {
          console.warn(`Sell price is 0 for ${buy.product} in ${toCity}`);
          return [];
        }

        // apply raise to sell price
        const raise = playerConfig.bargain.raisePercent ?? 0;
        sellPrice = Math.round(sellPrice * (1 + raise / 100));

        // calculate profit
        let singleProfit = sellPrice - buy.buyPrice;

        // 统一计算有效卖出税率
        const sellTaxRate = getEffectiveTaxRate(getBaseTaxRate(sellPrestige, toCityMaster), {
          resonanceSkillTaxCutPercent: sellResonanceSkillTaxCutPercent,
          wulinTaxReduction: toCityMaster === WULIN_CITY ? wulinTaxReduction : 0,
        });

        // deduct sell tax, it applies to (sell price - buy price before buy tax)
        singleProfit -= singleProfit * sellTaxRate;

        // deduct buy tax from profit
        singleProfit -= buy.buyPrice * buy.buyTaxRate;

        // lot profit
        const lotProfit = Math.round(singleProfit * buy.buyLot);

        // round after all calculation
        singleProfit = Math.round(singleProfit);

        return [
          {
            ...buy,
            sellPrice,
            singleProfit,
            lotProfit,
            toCity,
          },
        ];
      });

      exchanges.push(...oneRouteExchanges);
    }
  }

  return exchanges;
};

export const groupeExchangesByCity = (exchanges: Exchange[]): CityGroupedExchanges => {
  return exchanges.reduce<CityGroupedExchanges>((acc: CityGroupedExchanges, exchange: Exchange) => {
    if (!acc[exchange.fromCity]) {
      acc[exchange.fromCity] = {};
    }

    if (!acc[exchange.fromCity][exchange.toCity]) {
      acc[exchange.fromCity][exchange.toCity] = [];
    }

    acc[exchange.fromCity][exchange.toCity].push({
      ...exchange,
      accumulatedProfit: 0,
      loss: false,
      accumulatedLot: 0,
      restockCount: 0,
      restockAccumulatedProfit: 0,
      restockAccumulatedLot: 0,
    });
    return acc;
  }, {});
};

export const calculateAccumulatedValues = (playerConfig: PlayerConfig, cityGroupedExchanges: CityGroupedExchanges) => {
  // sort each toCity exchanges by single profit, then calculate accumulatedProfit
  for (const fromCity in cityGroupedExchanges) {
    for (const toCity in cityGroupedExchanges[fromCity]) {
      cityGroupedExchanges[fromCity][toCity] = cityGroupedExchanges[fromCity][toCity].sort(
        (a, b) => b.singleProfit - a.singleProfit, // reverse sort
      );

      let accProfit = 0;
      let accLot = 0;
      for (let i = 0; i < cityGroupedExchanges[fromCity][toCity].length; i++) {
        const exchange = cityGroupedExchanges[fromCity][toCity][i];

        // not restock calculation
        accProfit += exchange.lotProfit;
        accLot += exchange.buyLot;

        exchange.accumulatedProfit = accProfit;
        exchange.loss = exchange.lotProfit <= 0;
        exchange.accumulatedLot = accLot;

        // restock calculation
        const restockCount = Math.max(0, Math.floor(playerConfig.maxLot / exchange.accumulatedLot) - 1);
        exchange.restockCount = restockCount;
        exchange.restockAccumulatedProfit = (restockCount + 1) * exchange.accumulatedProfit;
        exchange.restockAccumulatedLot = (restockCount + 1) * exchange.accumulatedLot;

        // fatigue calculation
        const fatigue = findFatigue(fromCity, toCity, playerConfig.roles);
        if (fatigue) {
          const bargainFatigue = playerConfig.bargain.bargainFatigue ?? 0;
          const raiseFatigue = playerConfig.bargain.raiseFatigue ?? 0;
          const totalFatigue = fatigue + bargainFatigue + raiseFatigue;
          exchange.fatigue = totalFatigue;
          exchange.profitPerFatigue = Math.round(exchange.restockAccumulatedProfit / totalFatigue);
        }
      }
    }
  }
};

export const getBestRoutesByNumberOfBuyingProductTypes = (
  fromCity: CityName,
  nbOfType: number, // number of different kind of product to buy from the same city
  cityGroupedExchanges: CityGroupedExchanges,
  playerConfig: PlayerConfig,
) => {
  const fromCities = fromCity === "any" ? CITIES : [fromCity];

  const combinations = [];
  for (const fromCity of fromCities) {
    for (const toCity in cityGroupedExchanges[fromCity]) {
      const exchanges = cityGroupedExchanges[fromCity][toCity];

      if (exchanges.length < nbOfType) {
        continue;
      }

      // take the first nbOfType exchanges
      const choosenExchanges = exchanges.slice(0, nbOfType);

      // skip if start losing
      const loss = choosenExchanges.some((exchange) => exchange.loss);
      if (loss) {
        continue;
      }

      let profitOfCombination = choosenExchanges.at(-1)!.restockAccumulatedProfit;
      const restockCount = choosenExchanges.at(-1)!.restockCount;

      // fill the remaining cargo with the next best exchanges
      // first, find the remaining cargo size
      const usedLot = choosenExchanges.at(-1)!.restockAccumulatedLot;
      const remainingLot = playerConfig.maxLot - usedLot;

      // check if there is a next profitable exchange
      if (exchanges.length > nbOfType) {
        const nextExchange = exchanges[nbOfType];
        // next exchange is losing, no more profitable exchanges, break
        if (nextExchange.loss) {
          break;
        }

        const availableProducts = nextExchange.buyLot * (restockCount + 1);
        const addedLot = Math.min(remainingLot, availableProducts);
        const addedProfit = addedLot * nextExchange.singleProfit;

        const newAccExchange: CityProductProfitAccumulatedExchange = {
          ...nextExchange,
          accumulatedProfit: addedProfit,
          accumulatedLot: addedLot,
          restockCount: -1,
          restockAccumulatedProfit: -1,
          restockAccumulatedLot: -1,
          isForFillCargo: true,
        };

        choosenExchanges.push(newAccExchange);
        profitOfCombination += addedProfit;
      }

      combinations.push({
        fromCity,
        toCity,
        choosenExchanges,
        profitOfCombination,
        restockCount,
      });
    }
  }
  return combinations.sort((a, b) => b.profitOfCombination - a.profitOfCombination);
};

export const calculateOneGraphBuyCombinations = (
  prices: GetPricesProducts,
  maxLot: number,
  bargain: PlayerConfigBargain,
  prestige: PlayerConfigPrestige,
  roles: PlayerConfigRoles,
  productUnlockStatus: PlayerConfigProductUnlockStatus,
  allExchangesBuyMorePercent: number,
  productsBuyMorePercent: PlayerConfigProductBuyMorePercent,
  playerConfigEvents: PlayerConfigEvents,
  excludedCities: CityName[] = [],
  wulinBonus?: PlayerConfigWulinBonus,
  maxRestock: number = 50,
): OnegraphBuyCombinations => {
  // skip if Server side rendering
  if (typeof window === "undefined") {
    return {};
  }

  // skip if no price data
  if (!prices || Object.keys(prices).length === 0) {
    return {};
  }

  const start = performance.now();

  const effectivePrestige = applyFixedCityPrestige(prestige);
  const wulinTaxReduction = getWulinTaxReduction(wulinBonus);

  const { bargainPercent, raisePercent, bargainFatigue, raiseFatigue, disabled: barginDisabled } = bargain;

  const pricesData: OnegraphPriceData = {};
  const availableCities = CITIES.filter((city) => !excludedCities.includes(city));
  for (const fromCity of availableCities) {
    const fromCityMaster = CITY_BELONGS_TO[fromCity] ?? fromCity;
    const buyPrestige = PRESTIGES.find((p) => p.level === effectivePrestige[fromCityMaster]);
    if (!buyPrestige) {
      console.warn(`Prestige configurtation not found for ${fromCityMaster} level ${effectivePrestige[fromCityMaster]}`);
      continue;
    }

    const availableProducts = getProductsOfCity(fromCity)
      // exclude products that are not unlocked,
      // by default all products are unlocked, in productUnlockStatus the product should be set to false if the product is not unlocked
      .filter((product) => productUnlockStatus?.[product.name] ?? true);

    for (const toCity of availableCities) {
      if (fromCity === toCity) {
        continue;
      }

      // get resonance skill tax cut percent of the buying city
      const buyResonanceSkillTaxCutPercent = getResonanceSkillTaxCutPercent(roles, fromCity);

      // calculate buy price and buy lot
      let pdtPrices: OnegraphPriceDataItem[] = availableProducts.flatMap((product) => {
        if (product.type === "Craft") {
          return [];
        }

        const name = product.name;
        const priceData = prices[name];

        const wulinModifier = getWulinBuyLotModifier(wulinBonus, name, fromCity);
        if (wulinModifier.productionLineDisabled) {
          return [];
        }

        // guard
        let buyPrice = priceData?.["buy"]?.[fromCity]?.price ?? 0;

        if (buyPrice === 0) {
          console.warn(`No buy price data for ${name} in ${fromCity}`);
          return [];
        }

        let buyLot = product.buyLot?.[fromCity] ?? 0;
        if (wulinModifier.baseBuyLot !== null) {
          buyLot = wulinModifier.baseBuyLot;
        }
        if (buyLot === 0) {
          console.warn(`Buy lot not found for ${name} in ${fromCity}`);
          return [];
        }

        // apply bargain to buy price
        const bargain = barginDisabled ? 0 : (bargainPercent ?? 0);
        buyPrice = buyPrice * (1 - bargain / 100);
        buyPrice = Math.round(buyPrice);

        // get game event tax variation
        const eventTaxVariation = getGameEventTaxVariation(product, fromCity, playerConfigEvents);

        // 统一计算有效买入税率，所有减免只应用一次
        const tax = getEffectiveTaxRate(getBaseTaxRate(buyPrestige, fromCityMaster), {
          eventTaxVariation,
          resonanceSkillTaxCutPercent: buyResonanceSkillTaxCutPercent,
          wulinTaxReduction: fromCityMaster === WULIN_CITY ? wulinTaxReduction : 0,
        });

        // don't apply tax to buy price yet, tax should be deducted from profit later

        // get role resonance skill buy more percent
        const resonanceSkillBuyMorePercent = getResonanceSkillBuyMorePercent(roles, product, fromCity);

        // get prestige buy more percent
        const prestigeBuyMorePercent = buyPrestige.extraBuy * 100;

        // get game event buy more percent
        const eventBuyMorePercent = getGameEventBuyMorePercent(product, fromCity, playerConfigEvents);

        // get product investment buy more percent
        const productBuyMorePercent = productsBuyMorePercent?.[product.name] ?? 0;

        // sum all buy more percent
        const totalBuyMorePercent =
          resonanceSkillBuyMorePercent +
          prestigeBuyMorePercent +
          eventBuyMorePercent +
          allExchangesBuyMorePercent +
          productBuyMorePercent +
          wulinModifier.categoryBuyMorePercent;

        // apply buy more percent to buy lot
        buyLot = calculateBuyLot(buyLot, totalBuyMorePercent);

        return [
          {
            name,
            product,
            priceData,
            buyPrice,
            buyLot,
            sellPrice: -1,
            singleProfit: -1,
            buyTaxRate: tax,
            jiaoziProfit: 0,
            ironProfit: 0,
          },
        ];
      }, []);

      const toCityMaster = CITY_BELONGS_TO[toCity] ?? toCity;
      const sellPrestige = PRESTIGES.find((p) => p.level === effectivePrestige[toCityMaster]);
      if (!sellPrestige) {
        console.warn(`Prestige configurtation not found for ${toCityMaster} level ${effectivePrestige[toCityMaster]}`);
        continue;
      }
      const sellResonanceSkillTaxCutPercent = getResonanceSkillTaxCutPercent(roles, toCity);

      // calculate sell price and songle profit
      pdtPrices = pdtPrices
        .flatMap((it) => {
          const { priceData, buyPrice } = it;
          let sellPrice = priceData?.["sell"]?.[toCity]?.price ?? 0;

          if (sellPrice === 0) {
            console.warn(`No sell price data for ${it.name} in ${toCity}`);
            return [];
          }

          // apply raise to sell price
          const raise = barginDisabled ? 0 : (raisePercent ?? 0);
          sellPrice = Math.round(sellPrice * (1 + raise / 100));

          // calculate profit
          let singleProfit = sellPrice - buyPrice;

          // 统一计算有效卖出税率
          const sellTaxRate = getEffectiveTaxRate(getBaseTaxRate(sellPrestige, toCityMaster), {
            resonanceSkillTaxCutPercent: sellResonanceSkillTaxCutPercent,
            wulinTaxReduction: toCityMaster === WULIN_CITY ? wulinTaxReduction : 0,
          });

          // deduct sell tax, it applies to (sell price - buy price before buy tax)
          singleProfit -= singleProfit * sellTaxRate;

          // deduct buy tax from profit
          singleProfit -= buyPrice * it.buyTaxRate;

          // round
          singleProfit = Math.round(singleProfit);

          // skip if loss
          if (singleProfit <= 0) {
            return [];
          }

          const currencyCashflows = calculateCurrencyCashflows({
            fromCity,
            toCity,
            buyPrice,
            sellPrice,
            buyTaxRate: it.buyTaxRate,
            sellTaxRate,
          });

          return [
            {
              ...it,
              sellPrice,
              singleProfit,
              jiaoziProfit: Math.round(currencyCashflows.jiaoziProfit),
              ironProfit: Math.round(currencyCashflows.ironProfit),
            },
          ];
        }, [])
        // sort by single profit
        .sort((a, b) => b.singleProfit - a.singleProfit);

      pricesData[fromCity] = pricesData[fromCity] ?? {};
      pricesData[fromCity][toCity] = pdtPrices;
    }
  }

  // calculate all restock possibilities, go and return
  const buyCombinations: OnegraphBuyCombinations = {};
  const maxRestockCount = Math.min(50, Math.max(0, Math.floor(maxRestock)));
  for (const fromCity in pricesData) {
    for (const toCity in pricesData[fromCity]) {
      const priceData: OnegraphPriceDataItem[] = pricesData[fromCity][toCity]; // sorted

      for (let restock = 0; restock <= maxRestockCount; restock++) {
        // start buying from the most profitable product, until maxLot is reached
        let usedLot = 0;
        let productIndex = 0;
        const buyCombination: OnegraphBuy[] = [];
        while (usedLot < maxLot && productIndex < priceData.length) {
          const pdt = priceData[productIndex];
          const availableLot = pdt.buyLot * (restock + 1);
          const buyLot = Math.min(maxLot - usedLot, availableLot);
          usedLot += buyLot;
          buyCombination.push({
            buyLot,
            name: pdt.name,
            profit: pdt.singleProfit * buyLot,
            jiaoziProfit: pdt.jiaoziProfit * buyLot,
            ironProfit: pdt.ironProfit * buyLot,
            availableLot,
          });
          productIndex++;
        }

        buyCombinations[fromCity] = buyCombinations[fromCity] ?? {};
        buyCombinations[fromCity][toCity] = buyCombinations[fromCity][toCity] ?? {};

        const totalProfit = buyCombination.reduce((acc, it) => acc + it.profit, 0);
        const totalJiaoziProfit = buyCombination.reduce((acc, it) => acc + it.jiaoziProfit, 0);
        const totalIronProfit = buyCombination.reduce((acc, it) => acc + it.ironProfit, 0);
        let fatigue = findFatigue(fromCity, toCity, roles) ?? 0;
        if (!barginDisabled) {
          fatigue += bargainFatigue + raiseFatigue;
        }

        // if current profit equals the profit of the last restock, then it is wasting restock
        let lastNotWastingRestock = restock;
        const wastingRestock = restock > 0 && totalProfit === buyCombinations[fromCity][toCity][restock - 1]?.profit;
        if (wastingRestock) {
          // find the last not wasting restock
          const lastCombination = buyCombinations[fromCity][toCity][restock - 1];
          if (lastCombination.lastNotWastingRestock === restock - 1) {
            // this means the last restock is not wasting
            lastNotWastingRestock = restock - 1; // so for the current restock count, restock - 1 is the last not wasting restock
          } else {
            // if the last restock is wasting, then the last not wasting restock is the same as the last one
            lastNotWastingRestock = lastCombination.lastNotWastingRestock;
          }
        }

        const generalProfitIndex = calculateGeneralProfitIndex(totalProfit, fatigue, restock);
        const jiaoziEfficiency = calculateGeneralProfitIndex(totalJiaoziProfit, fatigue, restock);
        const ironEfficiency = calculateGeneralProfitIndex(totalIronProfit, fatigue, restock);

        buyCombinations[fromCity][toCity][restock] = {
          combinations: buyCombination,
          profit: totalProfit,
          restock,
          fatigue,
          profitPerFatigue: Math.round(totalProfit / fatigue),
          generalProfitIndex,
          jiaoziProfit: totalJiaoziProfit,
          ironProfit: totalIronProfit,
          jiaoziEfficiency,
          ironEfficiency,
          usedLot,
          lastNotWastingRestock,
        };
      }
    }
  }

  // console.debug("calculateOneGraphBuyCombinations", performance.now() - start);

  return buyCombinations;
};

export const getOneGraphRecommendation = (
  restock: number,
  goAndReturn: boolean,
  fromCity: CityName,
  toCity: CityName,
  buyCombinationsGo: OnegraphBuyCombinations,
  buyCombinationsRt?: OnegraphBuyCombinations,
): OnegraphBuyCombinationStats[] => {
  // if simple go, the return the one with the request restock
  if (!goAndReturn) {
    const reco = buyCombinationsGo[fromCity]?.[toCity]?.[restock];
    if (!reco) {
      return [];
    }
    return [reco];
  }

  // if go and return, then find the best combination of go and return
  // given restock number is the total restock number for both go and return
  let results: OnegraphBuyCombinationStats[] = [];
  let maxProfit = 0;
  for (let goRestock = 0; goRestock <= restock; goRestock++) {
    const returnRestock = restock - goRestock;
    const goStats = buyCombinationsGo[fromCity]?.[toCity]?.[goRestock];
    if (!goStats) {
      continue;
    }
    const returnStats = buyCombinationsRt![toCity]?.[fromCity]?.[returnRestock];
    if (!returnStats) {
      continue;
    }
    const totalProfit = goStats?.profit + returnStats?.profit;

    if (totalProfit > maxProfit) {
      maxProfit = totalProfit;
      results = [
        { ...goStats, restock: goRestock },
        { ...returnStats, restock: returnRestock },
      ];
    }
  }

  return results;
};

export const getResonanceSkillBuyMorePercent = (roles: PlayerConfigRoles, product: Product, fromCity: CityName) => {
  // get role resonance skill buy more percent
  let resonanceSkillBuyMorePercent = 0;
  for (const roleName in roles) {
    // player's role's data
    const playerRole = roles[roleName];
    const level = playerRole.resonance;
    if (level === 0) {
      continue;
    }

    // get resonance skill for this role and level
    const rollResonances = ROLE_RESONANCE_SKILLS[roleName];
    const skill = rollResonances?.[level];
    if (!skill) {
      console.warn(`Resonance skill not found for ${roleName} level ${level}`);
      continue;
    }

    // get buy more percent for this product and city
    const buyMore = skill.buyMore;
    const currentProductBuyMorePercent = buyMore?.product?.[product.name] ?? 0;
    resonanceSkillBuyMorePercent += currentProductBuyMorePercent;

    const currentCityBuyMorePercent = product.type === "Special" ? (buyMore?.city?.[fromCity] ?? 0) : 0;
    resonanceSkillBuyMorePercent += currentCityBuyMorePercent;

    const allBuyMorePercent = buyMore?.all ?? 0;
    resonanceSkillBuyMorePercent += allBuyMorePercent;
  }

  return resonanceSkillBuyMorePercent;
};

export const getGameEventBuyMorePercent = (product: Product, fromCity: CityName, eventsConfig: PlayerConfigEvents) => {
  let eventBuyMorePercent = 0;
  for (const event of EVENTS) {
    // if event not player configuable, take it as activated
    // if event is player configuable, check player's config, if activated, then take it as activated
    if (!event.playConfigurable || eventsConfig[event.name]?.activated) {
      const currentProductBuyMorePercent = event.buyMore?.product?.[product.name] ?? 0;
      eventBuyMorePercent += currentProductBuyMorePercent;

      const currentCityBuyMorePercent = product.type === "Special" ? (event.buyMore?.city?.[fromCity] ?? 0) : 0;
      eventBuyMorePercent += currentCityBuyMorePercent;
    }
  }
  return eventBuyMorePercent;
};

export const getGameEventTaxVariation = (product: Product, fromCity: CityName, eventsConfig: PlayerConfigEvents) => {
  let eventTaxVariation = 0;
  for (const event of EVENTS) {
    if (!event.playConfigurable || eventsConfig[event.name]?.activated) {
      const currentProductTaxVariation = event.taxVariation?.product?.[product.name] ?? 0;
      eventTaxVariation += currentProductTaxVariation;

      const currentCityTaxVariation = product.type === "Special" ? (event.taxVariation?.city?.[fromCity] ?? 0) : 0;
      eventTaxVariation += currentCityTaxVariation;
    }
  }
  return eventTaxVariation;
};

export const getResonanceSkillTaxCutPercent = (roles: PlayerConfigRoles, fromCity: CityName) => {
  let resonanceSkillTaxCutPercent = 0;
  for (const roleName in roles) {
    // player's role's data
    const playerRole = roles[roleName];
    const level = playerRole.resonance;
    if (level === 0) {
      continue;
    }

    // get resonance skill for this role and level
    const rollResonances = ROLE_RESONANCE_SKILLS[roleName];
    const skill = rollResonances?.[level];
    if (!skill) {
      console.warn(`Resonance skill not found for ${roleName} level ${level}`);
      continue;
    }

    // get tax cut percent for this city
    const taxCut = skill.taxCut;
    const currentCityTaxCutPercent = taxCut?.city?.[fromCity] ?? 0;
    resonanceSkillTaxCutPercent += currentCityTaxCutPercent;
  }

  return resonanceSkillTaxCutPercent;
};
