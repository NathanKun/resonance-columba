import { GetPricesProducts } from "@/interfaces/get-prices";
import { PlayerConfig } from "@/interfaces/player-config";
import { getBargainSummary } from "@/utils/bargain-utils";
import { calculateRouteCycleV2 } from "@/utils/route-cycle-utils-v2";
import { calculateGeneralProfitIndex } from "@/utils/route-page-utils";
import { convertToJiaoziDisplayValue, isWulinRoute } from "@/utils/wulin-currency-utils";
import RouteOutlinedIcon from "@mui/icons-material/RouteOutlined";
import { Box, Typography } from "@mui/material";
import Paper from "@mui/material/Paper";
import React, { useMemo } from "react";
import useDebouncedMemo from "@/hooks/useDebouncedMemo";
import NumberInput from "../number-input";

export interface RouteCycleInputs {
  maxBargainCount: number;
  maxRaiseCount: number;
  maxRestockCount: number;
}

interface RouteCycleTabProps {
  active: boolean;
  recalculationCount: number;
  playerConfig: PlayerConfig;
  prices: GetPricesProducts;
  routeCycleInputs: RouteCycleInputs;
  setRouteCycleInputs: React.Dispatch<React.SetStateAction<RouteCycleInputs>>;
}

export default function RouteCycleTab(props: RouteCycleTabProps) {
  const { active, recalculationCount, playerConfig, prices, routeCycleInputs, setRouteCycleInputs } = props;

  /* calculation */
  const bargainSummery = useMemo(
    () => getBargainSummary(playerConfig.roles, playerConfig.tradeLevel),
    [playerConfig.roles, playerConfig.tradeLevel],
  );

  const routeCycleV2 = useDebouncedMemo<ReturnType<typeof calculateRouteCycleV2> | null>(
    () => {
      try {
        return calculateRouteCycleV2(
          prices,
          playerConfig.maxLot,
          playerConfig.roles,
          playerConfig.prestige,
          playerConfig.productUnlockStatus,
          playerConfig.allExchangesBuyMorePercent,
          playerConfig.productsBuyMorePercent,
          playerConfig.events,
          bargainSummery,
          routeCycleInputs,
          playerConfig.excludedCities,
          playerConfig.wulinBonus,
        );
      } catch (e) {
        console.error(e);
        return null;
      }
    },
    [
      recalculationCount,
      prices,
      playerConfig.maxLot,
      playerConfig.roles,
      playerConfig.prestige,
      playerConfig.productUnlockStatus,
      playerConfig.allExchangesBuyMorePercent,
      playerConfig.productsBuyMorePercent,
      playerConfig.events,
      playerConfig.excludedCities,
      playerConfig.wulinBonus,
      bargainSummery,
      routeCycleInputs.maxBargainCount,
      routeCycleInputs.maxRaiseCount,
      routeCycleInputs.maxRestockCount,
    ],
    200,
    active,
    null,
  );

  const v2Stats = useMemo(() => {
    if (!routeCycleV2 || !routeCycleV2.length) {
      return null;
    }

    const cities = routeCycleV2.map((route) => route.fromCity);

    const totalProfit = routeCycleV2.reduce((acc, route) => acc + route.graphItem.profit, 0);
    const totalFatigue = routeCycleV2.reduce((acc, route) => acc + route.graphItem.totalFatigue, 0);
    const totalRestock = routeCycleV2.reduce((acc, route) => acc + route.graphItem.restock, 0);
    const totalBargain = routeCycleV2.reduce((acc, route) => acc + route.graphItem.bargainCount, 0);
    const totalRaise = routeCycleV2.reduce((acc, route) => acc + route.graphItem.raiseCount, 0);
    const profitPerFatigue = Math.round(totalProfit / totalFatigue);
    const generalProfitIndex = calculateGeneralProfitIndex(totalProfit, totalFatigue, totalRestock);
    const totalJiaoziProfit = routeCycleV2.reduce((acc, route) => acc + route.graphItem.jiaoziProfit, 0);
    const totalIronProfit = routeCycleV2.reduce((acc, route) => acc + route.graphItem.ironProfit, 0);
    const jiaoziEfficiency = calculateGeneralProfitIndex(totalJiaoziProfit, totalFatigue, totalRestock);
    const ironEfficiency = calculateGeneralProfitIndex(totalIronProfit, totalFatigue, totalRestock);
    const hasWulin = routeCycleV2.some((route) => isWulinRoute(route.fromCity, route.toCity));

    return {
      cities,
      totalProfit,
      totalFatigue,
      totalRestock,
      totalBargain,
      totalRaise,
      profitPerFatigue,
      generalProfitIndex,
      totalJiaoziProfit,
      totalIronProfit,
      jiaoziEfficiency,
      ironEfficiency,
      hasWulin,
    };
  }, [routeCycleV2]);

  const nb = (number: number) => Number(number.toFixed(2));

  return (
    <>
      <div className="bg-white dark:bg-gray-800 p-6 shadow-xl ring-1 ring-gray-900/5 rounded-lg backdrop-blur-lg max-w-2xl mx-auto my-4 w-full box-border">
        <div className="flex flex-col">
          <Typography className="py-1">多站点循环线路推荐。</Typography>
          <Typography className="py-1">开发中。</Typography>
          <Typography className="py-1">个性化设置中的议价生活技能参与计算。</Typography>
          <Typography className="py-1">由于抬砍成功与否为随机事件，计算得出的利润与疲劳皆为期望值。</Typography>
          <Typography className="py-1">
            计算得出抬砍次数是能达到最高期望利润的次数，实际操作时请按实际情况判断是否继续议价。
          </Typography>
        </div>
      </div>

      <Paper
        className="p-6 max-sm:px-0 max-w-4xl mx-auto my-4 w-full box-border"
        sx={{
          "& .MuiFormControl-root": {
            width: "10rem",
            margin: "0.5rem",
          },
        }}
      >
        <NumberInput
          className=""
          label="单程砍价次数上限"
          min={0}
          max={5}
          step={1}
          defaultValue={0}
          type="integer"
          value={routeCycleInputs.maxBargainCount}
          setValue={(newValue) =>
            setRouteCycleInputs((prev) =>
              prev.maxBargainCount === newValue ? prev : { ...prev, maxBargainCount: newValue },
            )
          }
        />
        <NumberInput
          className=""
          label="单程抬价次数上限"
          min={0}
          max={5}
          step={1}
          defaultValue={0}
          type="integer"
          value={routeCycleInputs.maxRaiseCount}
          setValue={(newValue) =>
            setRouteCycleInputs((prev) =>
              prev.maxRaiseCount === newValue ? prev : { ...prev, maxRaiseCount: newValue },
            )
          }
        />
        <NumberInput
          className=""
          label="单程进货次数上限"
          min={0}
          max={5}
          step={1}
          defaultValue={0}
          type="integer"
          value={routeCycleInputs.maxRestockCount}
          setValue={(newValue) =>
            setRouteCycleInputs((prev) =>
              prev.maxRestockCount === newValue ? prev : { ...prev, maxRestockCount: newValue },
            )
          }
        />

        {routeCycleV2 && routeCycleV2.length > 1 && v2Stats && (
          <Box>
            <Typography>
              线路：
              {v2Stats.cities.map((c) => {
                return (
                  <React.Fragment key={`route-city-name${c}`}>
                    {c} <RouteOutlinedIcon className="mx-2" />
                  </React.Fragment>
                );
              })}
              {v2Stats.cities[0]}
            </Typography>
            <Typography>期望总利润：{v2Stats.totalProfit}</Typography>
            <Typography>期望总疲劳：{nb(v2Stats.totalFatigue)}</Typography>
            <Typography>单位疲劳利润：{v2Stats.profitPerFatigue}</Typography>
            <Typography>综合参考利润：{v2Stats.generalProfitIndex}</Typography>
            {v2Stats.hasWulin && (
              <>
                <Typography sx={{ whiteSpace: "pre-wrap" }}>
                  {`交子利润（以铁盟币计）：${v2Stats.totalJiaoziProfit}\t（以交子计）：${convertToJiaoziDisplayValue(
                    v2Stats.totalJiaoziProfit,
                  )}`}
                </Typography>
                <Typography sx={{ whiteSpace: "pre-wrap" }}>
                  {`交子综合效率（以铁盟币计）：${v2Stats.jiaoziEfficiency}\t（以交子计）：${convertToJiaoziDisplayValue(
                    v2Stats.jiaoziEfficiency,
                  )}`}
                </Typography>
                <Typography>铁盟币利润：{v2Stats.totalIronProfit}</Typography>
                <Typography>铁盟币综合效率：{v2Stats.ironEfficiency}</Typography>
                <Typography variant="caption" color="text.secondary">
                  以交子计按 1 交子 = 20 铁盟币折算并四舍五入取整，不影响原净收支计算。
                </Typography>
              </>
            )}
            <Typography>总进货书需求：{v2Stats.totalRestock}</Typography>
            {/* <Typography>总砍价次数：{v2Stats.totalBargain}</Typography>
            <Typography>总抬价次数：{v2Stats.totalRaise}</Typography> */}
            {routeCycleV2.map((route) => {
              const { fromCity, toCity, graphItem } = route;
              const {
                bargainCount,
                bargainTotalFagigue,
                buys,
                generalProfitIndex,
                profit,
                profitPerFatigue,
                raiseCount,
                raiseTotalFatigue,
                restock,
                routeFatigue,
                totalFatigue,
                bargainExpectedRate,
                raiseExpectedRate,
                jiaoziProfit,
                ironProfit,
                jiaoziEfficiency,
                ironEfficiency,
              } = graphItem;

              return (
                <Box key={`route-cycle-${fromCity}-${toCity}`} className="my-4">
                  <Typography>
                    {fromCity} <RouteOutlinedIcon className="mx-2" /> {toCity}
                  </Typography>
                  <Typography>利润：{profit}</Typography>
                  <Typography>
                    疲劳：{nb(totalFatigue)} (线路 {routeFatigue} + 砍价 {nb(bargainTotalFagigue)} + 抬价{" "}
                    {nb(raiseTotalFatigue)})
                  </Typography>
                  <Typography>单位疲劳利润：{profitPerFatigue}</Typography>
                  <Typography>综合参考利润：{generalProfitIndex}</Typography>
                  {isWulinRoute(fromCity, toCity) && (
                    <>
                      <Typography sx={{ whiteSpace: "pre-wrap" }}>
                        {`交子利润（以铁盟币计）：${jiaoziProfit}\t（以交子计）：${convertToJiaoziDisplayValue(
                          jiaoziProfit,
                        )}`}
                      </Typography>
                      <Typography sx={{ whiteSpace: "pre-wrap" }}>
                        {`交子综合效率（以铁盟币计）：${jiaoziEfficiency}\t（以交子计）：${convertToJiaoziDisplayValue(
                          jiaoziEfficiency,
                        )}`}
                      </Typography>
                      <Typography>铁盟币利润：{ironProfit}</Typography>
                      <Typography>铁盟币综合效率：{ironEfficiency}</Typography>
                    </>
                  )}
                  <Typography>进货次数：{restock}</Typography>
                  <Typography>
                    砍价次数：{bargainCount} (疲劳：{nb(bargainTotalFagigue)}) (期望: {nb(bargainExpectedRate * 100)}%)
                  </Typography>
                  <Typography>
                    抬价次数：{raiseCount} (疲劳：{nb(raiseTotalFatigue)}) (期望: {nb(raiseExpectedRate * 100)}%)
                  </Typography>
                  <Typography>
                    购买: &nbsp;
                    {buys
                      .map((buy) => {
                        return buy.pdtName + " (" + buy.lot + ")";
                      })
                      .join(", ")}
                  </Typography>
                </Box>
              );
            })}
          </Box>
        )}
      </Paper>

      {/* display bargain summery */}
      <Paper className="p-6 max-sm:px-0 max-w-4xl mx-auto my-4 w-full box-border">
        <Typography>个性化设置议价总结</Typography>
        <Typography>砍价率：{bargainSummery?.bargainRate}</Typography>
        <Typography>抬价率：{bargainSummery?.raiseRate}</Typography>
        <Typography>生活技能提供：</Typography>
        <Typography>砍价次数：{bargainSummery?.skillBargainCount}</Typography>
        <Typography>抬价次数：{bargainSummery?.skillRaiseCount}</Typography>
        <Typography>砍价率：{bargainSummery?.skillBargainRate}</Typography>
        <Typography>抬价率：{bargainSummery?.skillRaiseRate}</Typography>
        <Typography>砍价成功率：{bargainSummery?.skillBargainSuccessRate}</Typography>
        <Typography>抬价成功率：{bargainSummery?.skillRaiseSuccessRate}</Typography>
        <Typography>首次成功率：{bargainSummery?.skillFirstTrySuccessRate}</Typography>
        <Typography>失败后成功率：{bargainSummery?.skillAfterFailedSuccessRate}</Typography>
        <Typography>失败后疲劳减少：{bargainSummery?.skillAfterFailedLessFatigue}</Typography>
      </Paper>
    </>
  );
}
