import { CITIES } from "@/data/Cities";
import { GetPricesProducts } from "@/interfaces/get-prices";
import { PlayerConfig } from "@/interfaces/player-config";
import { SelectedCities } from "@/interfaces/prices-table";
import { CityGroupedExchanges } from "@/interfaces/route-page";
import { calculateAccumulatedValues, calculateExchanges, groupeExchangesByCity } from "@/utils/route-page-utils";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import useSelectedCities from "./useSelectedCities";

const ROUTE_CALCULATION_DEBOUNCE_MS = 200;

interface UseRouteCalculationProps {
  active: boolean;
  autoRecalculateOnChange?: boolean;
  playerConfig: PlayerConfig;
  prices: GetPricesProducts;
}

interface UseRouteCalculationResult {
  selectedCities: SelectedCities;
  setSourceCities: (cities: string[]) => void;
  setTargetCities: (cities: string[]) => void;
  switchSourceAndTargetCities: () => void;
  cityGroupedExchangesAllTargetCities: CityGroupedExchanges;
  cityGroupedExchangesSelectedTargetCities: CityGroupedExchanges;
  calculationConfigSnapshot: PlayerConfig;
  isDirty: boolean;
  recalculationCount: number;
  recalculate: () => void;
}

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isDeepEqual = (a: unknown, b: unknown): boolean => {
  if (Object.is(a, b)) {
    return true;
  }

  if (Array.isArray(a) || Array.isArray(b)) {
    return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((item, i) => isDeepEqual(item, b[i]));
  }

  if (!isPlainObject(a) || !isPlainObject(b)) {
    return false;
  }

  const aKeys = Object.keys(a);
  const bKeys = Object.keys(b);
  if (aKeys.length !== bKeys.length) {
    return false;
  }

  return aKeys.every(
    (key) => Object.prototype.hasOwnProperty.call(b, key) && isDeepEqual(a[key], b[key]),
  );
};

const hasCalculationConfigChanged = (snapshot: PlayerConfig, current: PlayerConfig): boolean => {
  return (
    snapshot.maxLot !== current.maxLot ||
    snapshot.allExchangesBuyMorePercent !== current.allExchangesBuyMorePercent ||
    !isDeepEqual(snapshot.bargain, current.bargain) ||
    !isDeepEqual(snapshot.prestige, current.prestige) ||
    !isDeepEqual(snapshot.roles, current.roles) ||
    !isDeepEqual(snapshot.productUnlockStatus, current.productUnlockStatus) ||
    !isDeepEqual(snapshot.events, current.events) ||
    !isDeepEqual(snapshot.excludedCities, current.excludedCities) ||
    !isDeepEqual(snapshot.wulinBonus, current.wulinBonus) ||
    !isDeepEqual(snapshot.productsBuyMorePercent, current.productsBuyMorePercent)
  );
};

export default function useRouteCalculation(props: UseRouteCalculationProps): UseRouteCalculationResult {
  const { active, autoRecalculateOnChange = false, playerConfig, prices } = props;

  /* city selects */
  const { selectedCities, setSourceCities, setTargetCities, switchSourceAndTargetCities } = useSelectedCities({
    localStorageKey: "routeSelectedCities",
  });

  /* calculation */
  const [cityGroupedExchangesAllTargetCities, setCityGroupedExchangesAllTargetCities] = useState<CityGroupedExchanges>(
    {},
  );
  const [calculationConfigSnapshot, setCalculationConfigSnapshot] = useState<PlayerConfig>(playerConfig);
  const [calculationPricesSnapshot, setCalculationPricesSnapshot] = useState<GetPricesProducts | null>(null);
  const [recalculationCount, setRecalculationCount] = useState(0);
  const hasCalculatedOnceRef = useRef(false);
  const manualRecalculationRef = useRef(false);
  const prevHasPriceDataRef = useRef(false);

  const recalculate = useCallback(() => {
    manualRecalculationRef.current = true;
    setRecalculationCount((count) => count + 1);
  }, []);

  useEffect(() => {
    const hasPriceData = !!prices && Object.keys(prices).length > 0;
    if (!hasPriceData || !prevHasPriceDataRef.current) {
      // no price data yet, or price data just became available: treat as initial calculation
      hasCalculatedOnceRef.current = false;
    }
    prevHasPriceDataRef.current = hasPriceData;

    if (!active) {
      // consuming tabs are not visible: defer calculation until they become active
      return;
    }

    const configChanged =
      calculationPricesSnapshot !== null && hasCalculationConfigChanged(calculationConfigSnapshot, playerConfig);
    const pricesChanged = calculationPricesSnapshot !== null && prices !== calculationPricesSnapshot;
    const shouldAutoRecalculate = autoRecalculateOnChange && (configChanged || pricesChanged);
    const shouldCalculate =
      manualRecalculationRef.current || !hasCalculatedOnceRef.current || shouldAutoRecalculate;
    if (!shouldCalculate) {
      // inputs changed after the last calculation: wait for user to recalculate
      return;
    }

    let cancelled = false;

    const timeoutId = setTimeout(() => {
      if (cancelled) {
        return;
      }

      manualRecalculationRef.current = false;

      try {
        // all possible single product exchange routes
        const singleProductExchangesAllTargetCities = calculateExchanges(playerConfig, CITIES, CITIES, prices);

        // group by fromCity then toCity
        const results = groupeExchangesByCity(singleProductExchangesAllTargetCities);
        calculateAccumulatedValues(playerConfig, results);

        if (!cancelled) {
          setCityGroupedExchangesAllTargetCities(results);
          setCalculationConfigSnapshot(playerConfig);
          setCalculationPricesSnapshot(prices);
          hasCalculatedOnceRef.current = true;
        }
      } catch (e) {
        console.error(e);
        if (!cancelled) {
          hasCalculatedOnceRef.current = true;
        }
      }
    }, ROUTE_CALCULATION_DEBOUNCE_MS);

    return () => {
      cancelled = true;
      clearTimeout(timeoutId);
    };
  }, [active, autoRecalculateOnChange, playerConfig, prices, recalculationCount]);

  // filter out exchanges that are not in selected source / target cities, for displaying in detailed simulation
  const cityGroupedExchangesSelectedTargetCities: CityGroupedExchanges = useMemo(() => {
    const results: any = {};
    for (const fromCity in cityGroupedExchangesAllTargetCities) {
      if (!selectedCities.sourceCities.includes(fromCity)) continue;

      results[fromCity] = {};
      for (const toCity in cityGroupedExchangesAllTargetCities[fromCity]) {
        if (!selectedCities.targetCities.includes(toCity)) continue;
        results[fromCity][toCity] = cityGroupedExchangesAllTargetCities[fromCity][toCity];
      }
    }

    return results as CityGroupedExchanges;
  }, [cityGroupedExchangesAllTargetCities, selectedCities.sourceCities, selectedCities.targetCities]);

  const isDirty =
    calculationPricesSnapshot !== null &&
    (prices !== calculationPricesSnapshot || hasCalculationConfigChanged(calculationConfigSnapshot, playerConfig));

  return {
    selectedCities,
    setSourceCities,
    setTargetCities,
    switchSourceAndTargetCities,
    cityGroupedExchangesAllTargetCities,
    cityGroupedExchangesSelectedTargetCities,
    calculationConfigSnapshot,
    isDirty,
    recalculationCount,
    recalculate,
  };
}
