import { CityName } from "@/data/Cities";
import { PrestigeConfig } from "@/interfaces/prestige";

export interface TaxAdjustments {
  /** 常驻活动带来的税率变化（小数，例如 -0.05 表示降低 5 个百分点） */
  eventTaxVariation?: number;
  /** 乘员共振带来的税率变化（小数，例如 -0.005 表示降低 0.5 个百分点） */
  resonanceSkillTaxCutPercent?: number;
  /** 武林源减税任务带来的减免（小数），只应在武林源交易时传入 */
  wulinTaxReduction?: number;
}

/** 取城市对应声望等级的税率，特殊城市使用自己的税率。 */
export const getBaseTaxRate = (prestigeConfig: PrestigeConfig, cityMaster: CityName): number => {
  return prestigeConfig.specialTax[cityMaster] ?? prestigeConfig.generalTax;
};

/**
 * 汇总所有税率变化，并保证最终有效税率不低于 0。
 * 所有引擎都应通过这里得到唯一一次应用调整后的税率，避免重复叠加减免。
 */
export const getEffectiveTaxRate = (baseTaxRate: number, adjustments: TaxAdjustments = {}): number => {
  const { eventTaxVariation = 0, resonanceSkillTaxCutPercent = 0, wulinTaxReduction = 0 } = adjustments;
  return Math.max(0, baseTaxRate + eventTaxVariation + resonanceSkillTaxCutPercent - wulinTaxReduction);
};
