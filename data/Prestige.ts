import { CityName } from "@/data/Cities";
import { WULIN_BASE_TAX_RATE, WULIN_CITY } from "@/data/Wulin";
import { PlayerConfigPrestige } from "@/interfaces/player-config";
import { PrestigeConfig } from "@/interfaces/prestige";

export const FIXED_CITY_PRESTIGE: Partial<Record<CityName, number>> = {
  武林源: 0,
};

export const applyFixedCityPrestige = (prestige: PlayerConfigPrestige): PlayerConfigPrestige =>
  ({
    ...prestige,
    ...FIXED_CITY_PRESTIGE,
  }) as PlayerConfigPrestige;

export const PRESTIGES: PrestigeConfig[] = [
  {
    level: 0,
    generalTax: 0.1,
    specialTax: {
      七号自由港: 0.07,
      阿妮塔能源研究所: 0.07,
      // 武林源始终按独立的基础税率计算，不随声望等级变化。
      [WULIN_CITY]: WULIN_BASE_TAX_RATE,
    },
    extraBuy: 0,
  },
  {
    level: 1,
    generalTax: 0.1,
    specialTax: {
      七号自由港: 0.07,
      阿妮塔能源研究所: 0.07,
    },
    extraBuy: 0.1,
  },
  {
    level: 2,
    generalTax: 0.095,
    specialTax: {
      七号自由港: 0.065,
      阿妮塔能源研究所: 0.065,
    },
    extraBuy: 0.2,
  },
  {
    level: 3,
    generalTax: 0.095,
    specialTax: {
      七号自由港: 0.065,
      阿妮塔能源研究所: 0.065,
    },
    extraBuy: 0.3,
  },
  {
    level: 4,
    generalTax: 0.09,
    specialTax: {
      七号自由港: 0.06,
      阿妮塔能源研究所: 0.06,
    },
    extraBuy: 0.4,
  },
  {
    level: 5,
    generalTax: 0.09,
    specialTax: {
      七号自由港: 0.06,
      阿妮塔能源研究所: 0.06,
    },
    extraBuy: 0.5,
  },
  {
    level: 6,
    generalTax: 0.085,
    specialTax: {
      七号自由港: 0.055,
      阿妮塔能源研究所: 0.055,
    },
    extraBuy: 0.6,
  },
  {
    level: 7,
    generalTax: 0.085,
    specialTax: {
      七号自由港: 0.055,
      阿妮塔能源研究所: 0.055,
    },
    extraBuy: 0.7,
  },
  {
    level: 8,
    generalTax: 0.08,
    specialTax: {
      七号自由港: 0.05,
      阿妮塔能源研究所: 0.05,
    },
    extraBuy: 0.8,
  },
  {
    level: 9,
    generalTax: 0.08,
    specialTax: {
      七号自由港: 0.05,
      阿妮塔能源研究所: 0.05,
    },
    extraBuy: 0.9,
  },
  {
    level: 10,
    generalTax: 0.075,
    specialTax: {
      七号自由港: 0.045,
      阿妮塔能源研究所: 0.045,
    },
    extraBuy: 1,
  },
  {
    level: 11,
    generalTax: 0.075,
    specialTax: {
      七号自由港: 0.045,
      阿妮塔能源研究所: 0.045,
    },
    extraBuy: 1.1,
  },
  {
    level: 12,
    generalTax: 0.07,
    specialTax: {
      七号自由港: 0.04,
      阿妮塔能源研究所: 0.04,
    },
    extraBuy: 1.2,
  },
  {
    level: 13,
    generalTax: 0.07,
    specialTax: {
      七号自由港: 0.04,
      阿妮塔能源研究所: 0.04,
    },
    extraBuy: 1.3,
  },
  {
    level: 14,
    generalTax: 0.065,
    specialTax: {
      七号自由港: 0.035,
      阿妮塔能源研究所: 0.035,
    },
    extraBuy: 1.4,
  },
  {
    level: 15,
    generalTax: 0.065,
    specialTax: {
      七号自由港: 0.035,
      阿妮塔能源研究所: 0.035,
    },
    extraBuy: 1.5,
  },
  {
    level: 16,
    generalTax: 0.06,
    specialTax: {
      七号自由港: 0.03,
      阿妮塔能源研究所: 0.03,
    },
    extraBuy: 1.6,
  },
  {
    level: 17,
    generalTax: 0.06,
    specialTax: {
      七号自由港: 0.03,
      阿妮塔能源研究所: 0.03,
    },
    extraBuy: 1.7,
  },
  {
    level: 18,
    generalTax: 0.055,
    specialTax: {
      七号自由港: 0.025,
      阿妮塔能源研究所: 0.025,
    },
    extraBuy: 1.8,
  },
  {
    level: 19,
    generalTax: 0.055,
    specialTax: {
      七号自由港: 0.025,
      阿妮塔能源研究所: 0.025,
    },
    extraBuy: 1.9,
  },
  {
    level: 20,
    generalTax: 0.05,
    specialTax: {
      七号自由港: 0.02,
      阿妮塔能源研究所: 0.02,
    },
    extraBuy: 2,
  },
];
