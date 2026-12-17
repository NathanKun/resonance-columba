"use client";

import {
  WULIN_CATEGORY_BUY_MORE_MAX,
  WULIN_CATEGORY_BUY_MORE_STEP,
  WULIN_CATEGORY_PRODUCTS,
  WULIN_PRODUCTION_LINE_BASE_MAX,
  WULIN_PRODUCTION_LINE_BASE_MIN,
  WULIN_PRODUCTION_LINE_DEFAULT_BASE_BUY_LOTS,
  WULIN_PRODUCTION_LINE_PRODUCTS,
  WULIN_PRODUCT_CATEGORIES,
  WULIN_TAX_REDUCTION_PER_LEVEL,
  WULIN_TAX_REDUCTION_TASK_LEVEL_MAX,
  WULIN_TAX_REDUCTION_TASK_LEVEL_MIN,
  WulinProductCategory,
} from "@/data/Wulin";
import { PlayerConfig } from "@/interfaces/player-config";
import { getWulinBuyLotPreview } from "@/utils/route-page-utils";
import { Box, FormControlLabel, InputAdornment, Switch, Typography } from "@mui/material";
import NumberInput from "./number-input";

interface WulinBonusConfigProps {
  playerConfig: PlayerConfig;
  onPlayerConfigChange: (field: string, value: any) => void;
}

export default function WulinBonusConfig(props: WulinBonusConfigProps) {
  const { playerConfig, onPlayerConfigChange } = props;
  const wulinBonus = playerConfig.wulinBonus;

  const updateWulinBonus = (field: string, value: any) => {
    onPlayerConfigChange("wulinBonus", { ...wulinBonus, [field]: value });
  };

  const onCategoryBuyMorePercentChange = (category: WulinProductCategory, value: number) => {
    const step = WULIN_CATEGORY_BUY_MORE_STEP;
    const clamped = Math.max(0, Math.min(WULIN_CATEGORY_BUY_MORE_MAX, Math.round(value / step) * step));
    if ((wulinBonus.categoryBuyMorePercent?.[category] ?? 0) === clamped) {
      return;
    }
    updateWulinBonus("categoryBuyMorePercent", {
      ...wulinBonus.categoryBuyMorePercent,
      [category]: clamped,
    });
  };

  const onProductionLineChange = (
    productName: (typeof WULIN_PRODUCTION_LINE_PRODUCTS)[number],
    field: "enabled" | "baseBuyLot",
    value: boolean | number,
  ) => {
    const line = wulinBonus.productionLines?.[productName];
    const enabled = line?.enabled ?? true;
    const baseBuyLot = line?.baseBuyLot ?? WULIN_PRODUCTION_LINE_DEFAULT_BASE_BUY_LOTS[productName];
    const nextLine = {
      enabled: field === "enabled" ? (value as boolean) : enabled,
      baseBuyLot: field === "baseBuyLot" ? (value as number) : baseBuyLot,
    };

    if (line?.enabled === nextLine.enabled && line?.baseBuyLot === nextLine.baseBuyLot) {
      return;
    }

    updateWulinBonus("productionLines", {
      ...wulinBonus.productionLines,
      [productName]: nextLine,
    });
  };

  const taxReductionTaskLevel = wulinBonus.taxReductionTaskLevel ?? 0;

  return (
    <Box className="flex flex-col px-4 py-2">
      <Box className="py-1">
        <Typography variant="body2">
          减税任务（每级使武林源税率降低 {WULIN_TAX_REDUCTION_PER_LEVEL * 100} 个百分点，最高{
            WULIN_TAX_REDUCTION_TASK_LEVEL_MAX
          }
          级）
        </Typography>
        <Box className="flex items-center flex-wrap m-1">
          <NumberInput
            label="减税任务等级"
            min={WULIN_TAX_REDUCTION_TASK_LEVEL_MIN}
            max={WULIN_TAX_REDUCTION_TASK_LEVEL_MAX}
            defaultValue={0}
            type="integer"
            value={taxReductionTaskLevel}
            setValue={(newValue) => {
              const clamped = Math.max(
                WULIN_TAX_REDUCTION_TASK_LEVEL_MIN,
                Math.min(WULIN_TAX_REDUCTION_TASK_LEVEL_MAX, newValue),
              );
              if (taxReductionTaskLevel === clamped) {
                return;
              }
              updateWulinBonus("taxReductionTaskLevel", clamped);
            }}
          />
          <Typography variant="caption" color="text.secondary" className="ml-2">
            当前减税：{taxReductionTaskLevel * WULIN_TAX_REDUCTION_PER_LEVEL * 100} 个百分点
          </Typography>
        </Box>
      </Box>

      <Typography variant="body2" className="py-1">
        类别进货量加成（仅限武林源，上限 {WULIN_CATEGORY_BUY_MORE_MAX}%，单位 {WULIN_CATEGORY_BUY_MORE_STEP}%）
      </Typography>
      <Box className="flex flex-wrap">
        {WULIN_PRODUCT_CATEGORIES.map((category) => (
          <Box key={`wulin-category-${category}`} className="m-1 flex flex-col">
            <NumberInput
              label={category}
              InputProps={{ endAdornment: <InputAdornment position="end">%</InputAdornment> }}
              min={0}
              max={WULIN_CATEGORY_BUY_MORE_MAX}
              step={WULIN_CATEGORY_BUY_MORE_STEP}
              defaultValue={0}
              type="integer"
              value={wulinBonus.categoryBuyMorePercent?.[category] ?? 0}
              setValue={(newValue) => onCategoryBuyMorePercentChange(category, newValue)}
            />
            <Typography variant="caption" color="text.secondary" className="max-w-44 whitespace-normal">
              {WULIN_CATEGORY_PRODUCTS[category].join("、")}
            </Typography>
          </Box>
        ))}
      </Box>

      <Box className="mt-3 border-t border-gray-300 dark:border-gray-600 pt-2">
        <Typography variant="body2" className="py-1">
          武林源产线加成（直接设置基础进货量，在百分比加成之前计算；关闭产线后进货量为 0（不可购买））
        </Typography>
        {WULIN_PRODUCTION_LINE_PRODUCTS.map((productName) => {
          const line = wulinBonus.productionLines?.[productName];
          const enabled = line?.enabled ?? true;
          const baseBuyLot = line?.baseBuyLot ?? WULIN_PRODUCTION_LINE_DEFAULT_BASE_BUY_LOTS[productName];
          const previewBuyLot = getWulinBuyLotPreview(playerConfig, productName);

          return (
            <Box key={`wulin-production-line-${productName}`} className="flex items-center flex-wrap m-1">
              <Typography className="mr-2 min-w-20">{productName}</Typography>
              <FormControlLabel
                control={
                  <Switch
                    checked={enabled}
                    onChange={(e) => onProductionLineChange(productName, "enabled", e.target.checked)}
                  />
                }
                label={<Typography>开启产线</Typography>}
              />
              <NumberInput
                label="基础进货量"
                min={WULIN_PRODUCTION_LINE_BASE_MIN}
                max={WULIN_PRODUCTION_LINE_BASE_MAX}
                defaultValue={WULIN_PRODUCTION_LINE_DEFAULT_BASE_BUY_LOTS[productName]}
                type="integer"
                value={baseBuyLot}
                setValue={(newValue) => {
                  const clamped = Math.max(
                    WULIN_PRODUCTION_LINE_BASE_MIN,
                    Math.min(WULIN_PRODUCTION_LINE_BASE_MAX, newValue),
                  );
                  onProductionLineChange(productName, "baseBuyLot", clamped);
                }}
              />
              <Typography className="ml-2">实际进货量：{previewBuyLot}</Typography>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}
