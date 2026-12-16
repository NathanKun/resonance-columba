import { CITIES } from "@/data/Cities";
import { GetPricesProducts } from "@/interfaces/get-prices";
import { PlayerConfig } from "@/interfaces/player-config";
import { SelectedCities } from "@/interfaces/prices-table";
import { CityGroupedExchanges } from "@/interfaces/route-page";
import { calculateAccumulatedValues, calculateExchanges, groupeExchangesByCity } from "@/utils/route-page-utils";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import useSelectedCities from "./useSelectedCities";

interface UseRouteCalculationProps {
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
  recalculate: () => void;
}

export default function useRouteCalculation(props: UseRouteCalculationProps): UseRouteCalculationResult {
  const { playerConfig, prices } = props;

  /* city selects */
  const { selectedCities, setSourceCities, setTargetCities, switchSourceAndTargetCities } = useSelectedCities({
    localStorageKey: "routeSelectedCities",
  });

  /* calculation */
  const [cityGroupedExchangesAllTargetCities, setCityGroupedExchangesAllTargetCities] = useState<CityGroupedExchanges>(
    {},
  );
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

    const shouldCalculate = manualRecalculationRef.current || !hasCalculatedOnceRef.current;
    if (!shouldCalculate) {
      // inputs changed after the last calculation: wait for user to recalculate
      return;
    }

    manualRecalculationRef.current = false;
    let cancelled = false;

    const timeoutId = setTimeout(() => {
      if (cancelled) {
        return;
      }

      try {
        // all possible single product exchange routes
        const singleProductExchangesAllTargetCities = calculateExchanges(playerConfig, CITIES, CITIES, prices);

        // group by fromCity then toCity
        const results = groupeExchangesByCity(singleProductExchangesAllTargetCities);
        calculateAccumulatedValues(playerConfig, results);

        if (!cancelled) {
          setCityGroupedExchangesAllTargetCities(results);
          hasCalculatedOnceRef.current = true;
        }
      } catch (e) {
        console.error(e);
        if (!cancelled) {
          hasCalculatedOnceRef.current = true;
        }
      }
    }, 0);

    return () => {
      cancelled = true;
      clearTimeout(timeoutId);
    };
  }, [playerConfig, prices, recalculationCount]);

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

  return {
    selectedCities,
    setSourceCities,
    setTargetCities,
    switchSourceAndTargetCities,
    cityGroupedExchangesAllTargetCities,
    cityGroupedExchangesSelectedTargetCities,
    recalculate,
  };
}
