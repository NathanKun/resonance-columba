import { PRESTIGES } from "@/data/Prestige";
import { WULIN_CITY } from "@/data/Wulin";
import { getBaseTaxRate, getEffectiveTaxRate } from "@/utils/tax-utils";
import { expect, test } from "vitest";

const prestigeAt = (level: number) => PRESTIGES.find((config) => config.level === level)!;

test("武林源使用独立的 0 级基础税率 15%，不污染通用 0 级税率", () => {
  const level0 = prestigeAt(0);

  expect(level0.generalTax).toBeCloseTo(0.1);
  expect(getBaseTaxRate(level0, WULIN_CITY)).toBeCloseTo(0.15);
  expect(getBaseTaxRate(level0, "修格里城")).toBeCloseTo(0.1);
});

test("其他城市仍按各自声望等级取税率", () => {
  expect(getBaseTaxRate(prestigeAt(1), "修格里城")).toBeCloseTo(0.1);
  expect(getBaseTaxRate(prestigeAt(20), "七号自由港")).toBeCloseTo(0.02);
  expect(getBaseTaxRate(prestigeAt(20), "修格里城")).toBeCloseTo(0.05);
});

test("有效税率只应用一次所有调整并限制在 0 以上", () => {
  // 武林源 0 级 15%，蓝鹊儿共鸣 5 级减免 0.5 个百分点，只应减一次
  expect(getEffectiveTaxRate(getBaseTaxRate(prestigeAt(0), WULIN_CITY), { resonanceSkillTaxCutPercent: -0.005 })).toBeCloseTo(
    0.145,
  );

  // 满级减税任务：15% - 20 * 0.5% = 5%
  expect(getEffectiveTaxRate(0.15, { wulinTaxReduction: 0.1 })).toBeCloseTo(0.05);
  expect(getEffectiveTaxRate(0.15, { wulinTaxReduction: 0.1, resonanceSkillTaxCutPercent: -0.005 })).toBeCloseTo(
    0.045,
  );

  // 多种减免叠加也不会出现负税率
  expect(getEffectiveTaxRate(0.1, { eventTaxVariation: -0.05, resonanceSkillTaxCutPercent: -0.01, wulinTaxReduction: 0.1 })).toBe(
    0,
  );
});
