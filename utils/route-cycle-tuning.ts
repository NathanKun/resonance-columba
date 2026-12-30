import { CityName } from "@/data/Cities";
import { calculateGeneralProfitIndex } from "@/utils/route-page-utils";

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
 * Fine-tune the chosen route cycle: in each step change only one route's
 * bargain success count (keeping restock and raise count fixed) and
 * accept it when the overall general profit index improves.
 */
export const tuneRouteCycle = <GraphItemType extends TuningGraphItem>(
  routes: TuningRoute<GraphItemType>[],
  edgeOptions: Record<string, Record<string, GraphItemType[]>>,
): TuningRoute<GraphItemType>[] => {
  if (routes.length === 0) {
    return routes;
  }

  const tunedRoutes = routes.map((route) => ({ ...route }));
  let totalProfit = tunedRoutes.reduce((sum, route) => sum + route.graphItem.profit, 0);
  let totalFatigue = tunedRoutes.reduce((sum, route) => sum + route.graphItem.totalFatigue, 0);
  const totalRestock = tunedRoutes.reduce((sum, route) => sum + route.graphItem.restock, 0);
  let currentIndex = calculateGeneralProfitIndex(totalProfit, totalFatigue, totalRestock);

  let improved = true;
  while (improved) {
    improved = false;
    let bestCandidate: { routeIndex: number; graphItem: GraphItemType; index: number } | null = null;

    for (let routeIndex = 0; routeIndex < tunedRoutes.length; routeIndex++) {
      const route = tunedRoutes[routeIndex];
      const current = route.graphItem;
      const options = edgeOptions[route.fromCity]?.[route.toCity] ?? [];

      for (const next of options) {
        if (
          next.restock !== current.restock ||
          next.raiseCount !== current.raiseCount ||
          next.bargainCount === current.bargainCount
        ) {
          continue;
        }

        const nextProfit = totalProfit - current.profit + next.profit;
        const nextFatigue = totalFatigue - current.totalFatigue + next.totalFatigue;
        const nextIndex = calculateGeneralProfitIndex(nextProfit, nextFatigue, totalRestock);
        if (nextIndex > currentIndex && (!bestCandidate || nextIndex > bestCandidate.index)) {
          bestCandidate = { routeIndex, graphItem: next, index: nextIndex };
        }
      }
    }

    if (bestCandidate) {
      const route = tunedRoutes[bestCandidate.routeIndex];
      const oldItem = route.graphItem;
      totalProfit = totalProfit - oldItem.profit + bestCandidate.graphItem.profit;
      totalFatigue = totalFatigue - oldItem.totalFatigue + bestCandidate.graphItem.totalFatigue;
      tunedRoutes[bestCandidate.routeIndex] = { ...route, graphItem: bestCandidate.graphItem };
      currentIndex = bestCandidate.index;
      improved = true;
    }
  }

  return tunedRoutes;
};
