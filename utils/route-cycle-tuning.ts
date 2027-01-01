import { CityName } from "@/data/Cities";
import { GENERAL_PROFIT_INDEX_RESTOCK_FATIGUE_CONSTANT } from "@/utils/route-page-utils";

export interface TuningGraphItem {
  restock: number;
  bargainCount: number;
  raiseCount: number;
  profit: number;
  totalFatigue: number;
}

export interface TuningRoute<GraphItemType extends TuningGraphItem> {
  fromCity: CityName;
  toCity: CityName;
  graphItem: GraphItemType;
}

/**
 * Optimize the chosen route cycle by reusing all previously computed
 * per-edge options (restock / bargain count / raise count combinations) and
 * finding the combination with the highest overall general profit index.
 *
 * The objective is a ratio sum(profit) / sum(fatigue + 33 * restock). Instead
 * of materializing every Cartesian combination, Dinkelbach's fractional
 * programming scans each edge's precomputed options per iteration and finds
 * the exact optimum.
 */
export const tuneRouteCycle = <GraphItemType extends TuningGraphItem>(
  routes: TuningRoute<GraphItemType>[],
  edgeOptions: Record<string, Record<string, GraphItemType[]>>,
): TuningRoute<GraphItemType>[] => {
  if (routes.length === 0) {
    return routes;
  }

  const getCost = (item: TuningGraphItem) =>
    item.totalFatigue + item.restock * GENERAL_PROFIT_INDEX_RESTOCK_FATIGUE_CONSTANT;
  const getRatio = (profit: number, cost: number) => {
    if (cost > 0) {
      return profit / cost;
    }
    return profit > 0 ? Number.MAX_SAFE_INTEGER : 0;
  };
  const getOptions = (route: TuningRoute<GraphItemType>): GraphItemType[] => {
    const options = edgeOptions[route.fromCity]?.[route.toCity];
    return options && options.length > 0 ? options : [route.graphItem];
  };

  let selectedRoutes = routes.map((route) => ({ ...route }));
  const initialProfit = selectedRoutes.reduce((sum, route) => sum + route.graphItem.profit, 0);
  const initialCost = selectedRoutes.reduce((sum, route) => sum + getCost(route.graphItem), 0);
  let currentRatio = getRatio(initialProfit, initialCost);

  // Dinkelbach iteration: for the current ratio λ, pick per edge the option
  // maximizing profit - λ * cost, then update λ to the selected set's ratio.
  // This reaches the exact global optimum over all option combinations.
  for (let iteration = 0; iteration < 1000; iteration++) {
    const nextRoutes = selectedRoutes.map((route) => {
      const options = getOptions(route);
      let bestOption = options[0];
      let bestExcess = -Infinity;
      for (const option of options) {
        const excess = option.profit - currentRatio * getCost(option);
        if (excess > bestExcess) {
          bestExcess = excess;
          bestOption = option;
        }
      }
      return { ...route, graphItem: bestOption };
    });

    const nextProfit = nextRoutes.reduce((sum, route) => sum + route.graphItem.profit, 0);
    const nextCost = nextRoutes.reduce((sum, route) => sum + getCost(route.graphItem), 0);
    const nextRatio = getRatio(nextProfit, nextCost);

    if (nextRatio <= currentRatio + 1e-12) {
      break;
    }
    selectedRoutes = nextRoutes;
    currentRatio = nextRatio;
  }

  return selectedRoutes;
};
