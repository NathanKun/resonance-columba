import { CityName } from "@/data/Cities";

export const WULIN_CITY: CityName = "武林源";

export const WULIN_PRODUCT_CATEGORIES = ["嗜好品", "布料", "食品", "工艺品"] as const;
export type WulinProductCategory = (typeof WULIN_PRODUCT_CATEGORIES)[number];

export const WULIN_CATEGORY_PRODUCTS: Record<WulinProductCategory, string[]> = {
  嗜好品: ["明前龙井", "龙井茶", "临安山核桃", "西湖藕粉", "杭白菊"],
  布料: ["武林丝绸"],
  食品: ["西湖醋鱼", "叫化童鸡", "笋干"],
  工艺品: ["羽纸扇"],
};

export type WulinProductionLineProduct = "明前龙井" | "龙井茶";

export const WULIN_PRODUCTION_LINE_PRODUCTS: WulinProductionLineProduct[] = ["明前龙井", "龙井茶"];

export const WULIN_PRODUCTION_LINE_DEFAULT_BASE_BUY_LOTS: Record<WulinProductionLineProduct, number> = {
  明前龙井: 3,
  龙井茶: 10,
};

export const WULIN_PRODUCT_CATEGORY_MAP: Record<string, WulinProductCategory> = (() => {
  const map: Record<string, WulinProductCategory> = {};
  for (const category of WULIN_PRODUCT_CATEGORIES) {
    for (const productName of WULIN_CATEGORY_PRODUCTS[category]) {
      map[productName] = category;
    }
  }
  return map;
})();

export const WULIN_CATEGORY_BUY_MORE_MAX = 200;
export const WULIN_CATEGORY_BUY_MORE_STEP = 10;
export const WULIN_PRODUCTION_LINE_BASE_MIN = 0;
export const WULIN_PRODUCTION_LINE_BASE_MAX = 100;
export const WULIN_TAX_REDUCTION_PER_LEVEL = 0.005;
export const WULIN_TAX_REDUCTION_TASK_LEVEL_MIN = 0;
export const WULIN_TAX_REDUCTION_TASK_LEVEL_MAX = 20;
