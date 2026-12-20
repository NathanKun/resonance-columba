import { CityName } from "@/data/Cities";
import { WULIN_CITY } from "@/data/Wulin";

// All prices are currently denominated in Iron Alliance coins, so no 20x conversion is applied.
export const DEFAULT_JIAOZI_TO_IRON_RATE = 1;
export const JIAOZI_DISPLAY_EXCHANGE_RATE = 20;

export interface CurrencyProfitBreakdown {
  jiaoziProfit: number;
  ironProfit: number;
}

interface CurrencyCashflowParams {
  fromCity: CityName;
  toCity: CityName;
  buyPrice: number;
  sellPrice: number;
  buyTaxRate: number;
  sellTaxRate: number;
  jiaoziToIronRate?: number;
}

const toIronFactor = (city: CityName, rate: number) => (city === WULIN_CITY ? rate : 1);

export const isWulinRoute = (fromCity: CityName, toCity: CityName): boolean =>
  fromCity === WULIN_CITY || toCity === WULIN_CITY;

export const calculateCurrencyCashflows = (params: CurrencyCashflowParams): CurrencyProfitBreakdown => {
  const {
    fromCity,
    toCity,
    buyPrice,
    sellPrice,
    buyTaxRate,
    sellTaxRate,
    jiaoziToIronRate = DEFAULT_JIAOZI_TO_IRON_RATE,
  } = params;

  const buyFactor = toIronFactor(fromCity, jiaoziToIronRate);
  const sellFactor = toIronFactor(toCity, jiaoziToIronRate);
  const buyPriceInSellCurrency = (buyPrice * buyFactor) / sellFactor;

  // Preserve the existing sell-tax formula by converting the buy cost into the sell city's currency.
  const sellNet = sellPrice - (sellPrice - buyPriceInSellCurrency) * sellTaxRate;
  const buyNet = -buyPrice * (1 + buyTaxRate);

  let jiaoziProfit = 0;
  let ironProfit = 0;
  if (fromCity === WULIN_CITY) {
    jiaoziProfit += buyNet;
  } else {
    ironProfit += buyNet;
  }
  if (toCity === WULIN_CITY) {
    jiaoziProfit += sellNet;
  } else {
    ironProfit += sellNet;
  }

  return { jiaoziProfit, ironProfit };
};

export const convertToJiaoziDisplayValue = (value: number): number => {
  return Math.round(value / JIAOZI_DISPLAY_EXCHANGE_RATE);
};
