import { CITY_BELONGS_TO, CityName } from "@/data/Cities";
import { PRODUCTS } from "@/data/Products";
import useRouteCalculation from "@/hooks/useRouteCalculation";
import { INITIAL_PLAYER_CONFIG, mergePlayerConfigs } from "@/utils/player-config-utils";
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

const fromCity: CityName = "武林源";
const product = PRODUCTS.find((pdt) => pdt.name === "明前龙井")!;
const toCity = Object.keys(product.sellPrices).find(
  (city) => city !== fromCity && (CITY_BELONGS_TO[city as CityName] ?? city) !== fromCity,
) as CityName;

const prices: any = {
  [product.name]: {
    buy: { [fromCity]: { price: 100 } },
    sell: { [toCity]: { price: 300 } },
  },
};

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

test("useRouteCalculation tracks stale inputs, keeps snapshots consistent and defers manual refresh while inactive", () => {
  const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
  const { result, rerender } = renderHook(
    ({ active, config, currentPrices }) =>
      useRouteCalculation({ active, playerConfig: config, prices: currentPrices }),
    { initialProps: { active: true, config: INITIAL_PLAYER_CONFIG, currentPrices: prices } },
  );

  act(() => {
    vi.advanceTimersByTime(200);
  });
  expect(result.current.isDirty).toBe(false);
  expect(result.current.calculationConfigSnapshot).toBe(INITIAL_PLAYER_CONFIG);
  expect(Object.keys(result.current.cityGroupedExchangesAllTargetCities)).toContain(fromCity);

  // 重新下载/合并当前配置会重建子对象，但内容未变时不应标记为过期
  const mergedSameConfig = mergePlayerConfigs(INITIAL_PLAYER_CONFIG);
  expect(mergedSameConfig.bargain).not.toBe(INITIAL_PLAYER_CONFIG.bargain);
  rerender({ active: true, config: mergedSameConfig, currentPrices: prices });
  expect(result.current.isDirty).toBe(false);

  // 嵌套配置的实际值变化仍应标记为过期
  const nestedChangedConfig = {
    ...INITIAL_PLAYER_CONFIG,
    bargain: { ...INITIAL_PLAYER_CONFIG.bargain, bargainPercent: 5 },
  };
  rerender({ active: true, config: nestedChangedConfig, currentPrices: prices });
  expect(result.current.isDirty).toBe(true);
  rerender({ active: true, config: mergedSameConfig, currentPrices: prices });
  expect(result.current.isDirty).toBe(false);

  // 修改与线路优选/硬核模拟无关的配置不应标记为过期
  const onlyOnegraphChanged = {
    ...INITIAL_PLAYER_CONFIG,
    onegraph: { ...INITIAL_PLAYER_CONFIG.onegraph, showFatigue: !INITIAL_PLAYER_CONFIG.onegraph.showFatigue },
  };
  rerender({ active: true, config: onlyOnegraphChanged, currentPrices: prices });
  expect(result.current.isDirty).toBe(false);

  // 修改相关配置后结果标记为过期，不会自动重算，也不会悄悄替换结果快照
  const maxLotChanged = { ...INITIAL_PLAYER_CONFIG, maxLot: 400 };
  rerender({ active: true, config: maxLotChanged, currentPrices: prices });
  act(() => {
    vi.advanceTimersByTime(1000);
  });
  expect(result.current.isDirty).toBe(true);
  expect(result.current.calculationConfigSnapshot.maxLot).toBe(INITIAL_PLAYER_CONFIG.maxLot);

  // 手动重算后清除过期标记并更新快照
  act(() => {
    result.current.recalculate();
  });
  act(() => {
    vi.advanceTimersByTime(200);
  });
  expect(result.current.isDirty).toBe(false);
  expect(result.current.calculationConfigSnapshot.maxLot).toBe(400);

  // 行情对象更新同样使缓存过期
  const nextPrices = { ...prices };
  rerender({ active: true, config: maxLotChanged, currentPrices: nextPrices });
  expect(result.current.isDirty).toBe(true);

  // 非激活标签页中请求的手动重算会保留到重新激活时执行，期间不计算
  const pendingConfig = { ...INITIAL_PLAYER_CONFIG, maxLot: 300 };
  rerender({ active: false, config: pendingConfig, currentPrices: nextPrices });
  act(() => {
    result.current.recalculate();
  });
  act(() => {
    vi.advanceTimersByTime(1000);
  });
  expect(result.current.calculationConfigSnapshot.maxLot).toBe(400);

  rerender({ active: true, config: pendingConfig, currentPrices: nextPrices });
  act(() => {
    vi.advanceTimersByTime(200);
  });
  expect(result.current.isDirty).toBe(false);
  expect(result.current.calculationConfigSnapshot.maxLot).toBe(300);
  expect(result.current.calculationConfigSnapshot.maxLot).not.toBe(INITIAL_PLAYER_CONFIG.maxLot);
  expect(warnSpy).toHaveBeenCalled();
});

test("useRouteCalculation auto refreshes changed inputs when autoRecalculateOnChange is enabled", () => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
  const { result, rerender } = renderHook(
    ({ active, config, currentPrices, auto }) =>
      useRouteCalculation({
        active,
        autoRecalculateOnChange: auto,
        playerConfig: config,
        prices: currentPrices,
      }),
    { initialProps: { active: true, config: INITIAL_PLAYER_CONFIG, currentPrices: prices, auto: false } },
  );

  act(() => {
    vi.advanceTimersByTime(200);
  });
  expect(result.current.isDirty).toBe(false);
  expect(result.current.calculationConfigSnapshot.maxLot).toBe(INITIAL_PLAYER_CONFIG.maxLot);

  // Auto mode disabled: config changes wait for manual recalculation.
  const config400 = { ...INITIAL_PLAYER_CONFIG, maxLot: 400 };
  rerender({ active: true, config: config400, currentPrices: prices, auto: false });
  act(() => {
    vi.advanceTimersByTime(1000);
  });
  expect(result.current.isDirty).toBe(true);
  expect(result.current.calculationConfigSnapshot.maxLot).toBe(INITIAL_PLAYER_CONFIG.maxLot);

  // Enabling auto mode while active recalculates stale config.
  rerender({ active: true, config: config400, currentPrices: prices, auto: true });
  act(() => {
    vi.advanceTimersByTime(200);
  });
  expect(result.current.isDirty).toBe(false);
  expect(result.current.calculationConfigSnapshot.maxLot).toBe(400);

  // Config changes while active recalculate after the debounce delay.
  const config300 = { ...config400, maxLot: 300 };
  rerender({ active: true, config: config300, currentPrices: prices, auto: true });
  act(() => {
    vi.advanceTimersByTime(100);
  });
  expect(result.current.isDirty).toBe(true);
  expect(result.current.calculationConfigSnapshot.maxLot).toBe(400);
  act(() => {
    vi.advanceTimersByTime(100);
  });
  expect(result.current.isDirty).toBe(false);
  expect(result.current.calculationConfigSnapshot.maxLot).toBe(300);

  // Prices changes also auto recalculate in auto mode.
  const nextPrices = { ...prices };
  rerender({ active: true, config: config300, currentPrices: nextPrices, auto: true });
  act(() => {
    vi.advanceTimersByTime(200);
  });
  expect(result.current.isDirty).toBe(false);

  // Inactive tab defers recalculation until the consuming tab becomes active again.
  const config200 = { ...config300, maxLot: 200 };
  rerender({ active: false, config: config200, currentPrices: nextPrices, auto: true });
  act(() => {
    vi.advanceTimersByTime(1000);
  });
  expect(result.current.calculationConfigSnapshot.maxLot).toBe(300);
  expect(result.current.isDirty).toBe(true);

  rerender({ active: true, config: config200, currentPrices: nextPrices, auto: true });
  act(() => {
    vi.advanceTimersByTime(200);
  });
  expect(result.current.isDirty).toBe(false);
  expect(result.current.calculationConfigSnapshot.maxLot).toBe(200);
});
