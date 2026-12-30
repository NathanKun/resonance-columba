"use client";

import usePlayerConfig from "@/hooks/usePlayerConfig";
import useRouteCalculation from "@/hooks/useRouteCalculation";
import RefreshIcon from "@mui/icons-material/Refresh";
import { Alert, Box, Button, Typography } from "@mui/material";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import { sendGTMEvent } from "@next/third-parties/google";
import { useContext, useState } from "react";
import DetailedSimulationTab from "../components/route-page/tabs/detailed-simulation-tab";
import OnegraphTab from "../components/route-page/tabs/onegraph-tab";
import PlayerConfigTab from "../components/route-page/tabs/player-config-tab";
import RouteCycleTab, { RouteCycleInputs } from "../components/route-page/tabs/route-cycle-tab";
import RouteSelectionTab from "../components/route-page/tabs/route-selection-tab";
import { PriceContext } from "../price-provider";

export default function RoutePage() {
  const { prices } = useContext(PriceContext);

  /* tabs */
  const [tabIndex, setTabIndex] = useState(0);
  const [onegraphRecalculationCount, setOnegraphRecalculationCount] = useState(0);
  const [routeCycleRecalculationCount, setRouteCycleRecalculationCount] = useState(0);
  const [routeCycleInputs, setRouteCycleInputs] = useState<RouteCycleInputs>({
    maxBargainCount: 5,
    maxRaiseCount: 5,
    maxRestockCount: 5,
    bargainMode: "successes",
  });
  const tabNames = ["一图流", "个性化设置", "线路优选", "硬核模拟", "环路推荐", "计算说明"];
  const onTabChange = (newIndex: number) => {
    setTabIndex(newIndex);
    trackTabChange(newIndex);
  };

  /* player config */
  const {
    playerConfig,
    isPlayerConfigLoaded,
    setPlayerConfig,
    setRoleResonance,
    setProductUnlock,
    setGameEvent,
    downloadPlayerConfig,
    uploadPlayerConfig,
  } = usePlayerConfig();

  const onPlayerConfigChange = (field: string, value: any) => {
    setPlayerConfig((prev) => ({ ...prev, [field]: value }));
  };

  const onGoBargainChange = (field: string, value: number) => {
    if (!isNaN(value)) {
      onPlayerConfigChange("bargain", { ...playerConfig.bargain, [field]: value });
    }
  };

  const isRouteCalculationTab = tabIndex === 2 || tabIndex === 3;

  /* route calculation for "route selection" tab & "detailed simulation" tab */
  const {
    selectedCities,
    setSourceCities,
    setTargetCities,
    switchSourceAndTargetCities,
    cityGroupedExchangesAllTargetCities,
    cityGroupedExchangesSelectedTargetCities,
    calculationConfigSnapshot,
    isDirty,
    recalculate,
  } = useRouteCalculation({ active: isPlayerConfigLoaded && isRouteCalculationTab, playerConfig, prices });

  const showRecalculateButton = tabIndex === 0 || isRouteCalculationTab || tabIndex === 4;

  const onRecalculateClick = () => {
    // Do not calculate until the stored personalization config has been read.
    if (!isPlayerConfigLoaded) {
      return;
    }

    // NumberInput may still hold an uncommitted draft (e.g. inside the
    // auto-commit delay); blur first so recalculation uses the latest value.
    if (document.activeElement instanceof HTMLElement && document.activeElement !== document.body) {
      document.activeElement.blur();
    }

    // 只触发当前可见标签页对应的计算，避免把其它标签页标记为需要重算
    if (tabIndex === 0) {
      setOnegraphRecalculationCount((count) => count + 1);
    } else if (isRouteCalculationTab) {
      recalculate();
    } else if (tabIndex === 4) {
      setRouteCycleRecalculationCount((count) => count + 1);
    }
  };

  /* tracking */
  const trackTabChange = (index: number) => {
    sendGTMEvent({ event: "route_page_tab_change", label: tabNames[index] });
  };

  return (
    <Box>
      <Box
        sx={{ borderBottom: 1, borderColor: "divider" }}
        className="flex items-center justify-between gap-2 flex-wrap"
      >
        <Tabs
          value={tabIndex}
          onChange={(_e: React.SyntheticEvent, newIndex: number) => onTabChange(newIndex)}
          variant="scrollable"
          scrollButtons="auto"
          allowScrollButtonsMobile
        >
          {tabNames.map((tabName, index) => (
            <Tab label={tabName} key={`tab-${index}`} />
          ))}
        </Tabs>
        {showRecalculateButton && (
          <Box className="flex items-center gap-2 pr-2 py-1">
            <Button
              size="small"
              variant={isRouteCalculationTab && isDirty ? "contained" : "outlined"}
              color={isRouteCalculationTab && isDirty ? "warning" : "primary"}
              startIcon={<RefreshIcon />}
              disabled={!isPlayerConfigLoaded}
              onClick={onRecalculateClick}
            >
              重新计算
            </Button>
          </Box>
        )}
      </Box>
      {isRouteCalculationTab && isDirty && (
        <Alert severity="warning" className="my-2">
          个性化设置或行情数据已更新，当前显示的是上一次计算的结果，请点击「重新计算」更新。
        </Alert>
      )}

      {/* 一图流 */}
      <div role="tabpanel" hidden={tabIndex !== 0}>
        <OnegraphTab
          active={isPlayerConfigLoaded && tabIndex === 0}
          recalculationCount={onegraphRecalculationCount}
          playerConfig={playerConfig}
          onPlayerConfigChange={onPlayerConfigChange}
          onGoBargainChange={onGoBargainChange}
        />
      </div>

      {/* 个性化设置 */}
      <div role="tabpanel" hidden={tabIndex !== 1}>
        <PlayerConfigTab
          playerConfig={playerConfig}
          onPlayerConfigChange={onPlayerConfigChange}
          setPlayerConfig={setPlayerConfig}
          setRoleResonance={setRoleResonance}
          setProductUnlock={setProductUnlock}
          uploadPlayerConfig={uploadPlayerConfig}
          downloadPlayerConfig={downloadPlayerConfig}
          onGoBargainChange={onGoBargainChange}
          setGameEvent={setGameEvent}
        />
      </div>

      {/* 线路优选 */}
      <div role="tabpanel" hidden={tabIndex !== 2}>
        <RouteSelectionTab
          active={isPlayerConfigLoaded && tabIndex === 2}
          calculationPlayerConfig={calculationConfigSnapshot}
          cityGroupedExchangesAllTargetCities={cityGroupedExchangesAllTargetCities}
        />
      </div>

      {/* 详细模拟 */}
      <div role="tabpanel" hidden={tabIndex !== 3}>
        <DetailedSimulationTab
          selectedCities={selectedCities}
          setSourceCities={setSourceCities}
          setTargetCities={setTargetCities}
          switchSourceAndTargetCities={switchSourceAndTargetCities}
          cityGroupedExchangesSelectedTargetCities={cityGroupedExchangesSelectedTargetCities}
          excludedCities={calculationConfigSnapshot.excludedCities}
        />
      </div>

      {/* 环路推荐 */}
      <div role="tabpanel" hidden={tabIndex !== 4}>
        <RouteCycleTab
          active={isPlayerConfigLoaded && tabIndex === 4}
          recalculationCount={routeCycleRecalculationCount}
          playerConfig={playerConfig}
          prices={prices}
          routeCycleInputs={routeCycleInputs}
          setRouteCycleInputs={setRouteCycleInputs}
        />
      </div>

      {/* 计算说明 */}
      <div role="tabpanel" hidden={tabIndex !== 5}>
        <div className="bg-white dark:bg-gray-800 p-6 shadow-xl ring-1 ring-gray-900/5 rounded-lg backdrop-blur-lg max-w-2xl mx-auto my-4 w-full box-border">
          <div className="flex flex-col">
            <Typography className="py-1">买价为砍价后税前价格。</Typography>
            <Typography className="py-1">卖价为抬价后税前价格。</Typography>
            <Typography className="py-1">利润为税后利润。</Typography>
            <Typography className="py-1">
              利润排序使用的是单位舱位利润，暂不支持单位疲劳利润或单位进货卡利润。
            </Typography>
            <Typography className="py-1">
              交易所结算页面所展示的利润是不含买入税与卖出时的利润税的，而算法计算的利润是税后的，所以模拟的利润会稍低于交易所显示的利润。
            </Typography>
            <Typography className="py-1">综合参考利润算法为：总利润 / (总疲劳消耗 + 总票数 * 33)</Typography>
            <Typography className="py-1">
              包含武林源的路线：交子/铁盟币利润分别统计武林源与普通城市交易的净收支；以交子计按 1 交子 = 20
              铁盟币折算显示并四舍五入取整，不影响原净收支计算；综合效率 = 利润 / (疲劳 + 进货次数 × 33)。
            </Typography>
          </div>
        </div>
      </div>
    </Box>
  );
}
