import { CITY_WITH_PRESTIGE } from "@/data/Cities";
import { GetPricesProducts } from "@/interfaces/get-prices";
import { PlayerConfig, PlayerConfigPrestige } from "@/interfaces/player-config";
import {
  getBargainMaxSuccessCount,
  getBargainSummary,
  simulateBargainUntilSuccesses,
} from "@/utils/bargain-utils";
import { calculateRouteCycleV2 } from "@/utils/route-cycle-utils-v2";
import { calculateGeneralProfitIndex } from "@/utils/route-page-utils";
import { convertToJiaoziDisplayValue, isWulinRoute } from "@/utils/wulin-currency-utils";
import RouteOutlinedIcon from "@mui/icons-material/RouteOutlined";
import {
  Box,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import Paper from "@mui/material/Paper";
import React, { useMemo } from "react";
import useDebouncedMemo from "@/hooks/useDebouncedMemo";
import NumberInput from "../number-input";

export interface RouteCycleInputs {
  maxBargainCount: number;
  maxRaiseCount: number;
  maxRestockCount: number;
  bargainMode: "attempts" | "successes";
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
  const isSuccessMode = routeCycleInputs.bargainMode === "successes";

  /* calculation */
  const bargainSummery = useMemo(
    () => getBargainSummary(playerConfig.roles, playerConfig.tradeLevel),
    [playerConfig.roles, playerConfig.tradeLevel],
  );

  const buildBargainExpectationRows = (type: "bargain" | "raise") => {
    const city = CITY_WITH_PRESTIGE[0];
    const fixedAttemptLimit = 7;
    const getRowsForPrestige = (level: number) => {
      const prestige = { [city]: level } as PlayerConfigPrestige;
      const maxSuccessCount = getBargainMaxSuccessCount(
        prestige,
        bargainSummery,
        city,
        type,
        fixedAttemptLimit,
        true,
      );
      return Array.from({ length: maxSuccessCount + 1 }, (_, successCount) =>
        simulateBargainUntilSuccesses(
          prestige,
          bargainSummery,
          city,
          type,
          successCount,
          fixedAttemptLimit,
          true,
        ),
      );
    };
    const prestige0 = getRowsForPrestige(0);
    const prestige20 = getRowsForPrestige(20);
    const maxSuccessCount = Math.max(prestige0.length, prestige20.length) - 1;
    return Array.from({ length: maxSuccessCount + 1 }, (_, successCount) => ({
      successCount,
      prestige0: prestige0[successCount],
      prestige20: prestige20[successCount],
    }));
  };

  const bargainExpectationRows = useMemo(
    () => buildBargainExpectationRows("bargain"),
    [bargainSummery],
  );
  const raiseExpectationRows = useMemo(() => buildBargainExpectationRows("raise"), [bargainSummery]);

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
      routeCycleInputs.bargainMode,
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
          <Typography className="py-1">
            固定尝试次数按最多尝试 N 次计算议价期望；固定成功次数比较砍价 / 抬价直到成功 n
            次的期望，选出最优成功次数，达到尝试次数上限或 20% 议价上限时停止。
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
        <Box className="flex flex-wrap items-center gap-2 px-2 py-2">
          <Typography>议价计算模式</Typography>
          <ToggleButtonGroup
            size="small"
            exclusive
            value={routeCycleInputs.bargainMode}
            aria-label="议价计算模式"
            sx={{
              "& .MuiToggleButton-root.Mui-selected": {
                backgroundColor: "primary.main",
                color: "primary.contrastText",
                "&:hover": {
                  backgroundColor: "primary.dark",
                },
              },
            }}
            onChange={(_event, value: RouteCycleInputs["bargainMode"] | null) => {
              if (value !== null) {
                setRouteCycleInputs((prev) => (prev.bargainMode === value ? prev : { ...prev, bargainMode: value }));
              }
            }}
          >
            <ToggleButton value="attempts">固定尝试次数</ToggleButton>
            <ToggleButton value="successes">固定成功次数</ToggleButton>
          </ToggleButtonGroup>
        </Box>
        <NumberInput
          className=""
          label="单程砍价次数上限"
          min={0}
          max={7}
          step={1}
          defaultValue={5}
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
          max={7}
          step={1}
          defaultValue={5}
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
          defaultValue={5}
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
                  <Typography>进货次数：{restock}</Typography>
                  <Typography>
                    {isSuccessMode ? "砍价成功次数" : "砍价次数"}：{bargainCount} (疲劳：
                    {nb(bargainTotalFagigue)}) (期望: {nb(bargainExpectedRate * 100)}%)
                  </Typography>
                  <Typography>
                    {isSuccessMode ? "抬价成功次数" : "抬价次数"}：{raiseCount} (疲劳：
                    {nb(raiseTotalFatigue)}) (期望: {nb(raiseExpectedRate * 100)}%)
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

        <Typography variant="h6" className="pt-4">
          不同成功次数的议价期望（参考）
        </Typography>
        <Typography variant="body2" color="text.secondary" className="pb-2">
          基于当前个性化设置的生活技能与贸易等级，按固定成功次数模拟；0 / 20
          声望均按固定 7 次尝试上限计算，并受 20% 议价上限限制。
        </Typography>
        {[
          { title: "砍价", rows: bargainExpectationRows },
          { title: "抬价", rows: raiseExpectationRows },
        ].map(({ title, rows }) => (
          <Box key={`bargain-expectation-${title}`} className="pt-3">
            <Typography className="pb-1">{title}</Typography>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>成功次数</TableCell>
                    <TableCell align="right">0 声望期望议价结果</TableCell>
                    <TableCell align="right">0 声望期望疲劳</TableCell>
                    <TableCell align="right">20 声望期望议价结果</TableCell>
                    <TableCell align="right">20 声望期望疲劳</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {rows.map((row) => (
                    <TableRow key={`${title}-success-${row.successCount}`}>
                      <TableCell>{row.successCount}</TableCell>
                      <TableCell align="right">
                        {row.prestige0 ? `${nb(row.prestige0.expectedRate * 100)}%` : "—"}
                      </TableCell>
                      <TableCell align="right">
                        {row.prestige0 ? nb(row.prestige0.expectedFatigue) : "—"}
                      </TableCell>
                      <TableCell align="right">
                        {row.prestige20 ? `${nb(row.prestige20.expectedRate * 100)}%` : "—"}
                      </TableCell>
                      <TableCell align="right">
                        {row.prestige20 ? nb(row.prestige20.expectedFatigue) : "—"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
        ))}
      </Paper>
    </>
  );
}
