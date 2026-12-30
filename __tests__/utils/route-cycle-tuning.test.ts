import { TuningGraphItem, TuningRoute, tuneRouteCycle } from "@/utils/route-cycle-tuning";
import { expect, test } from "vitest";

interface TestGraphItem extends TuningGraphItem {
  id: string;
}

const baseItem = (id: string, overrides: Partial<TestGraphItem>): TestGraphItem => ({
  id,
  restock: 0,
  bargainCount: 0,
  raiseCount: 0,
  profit: 100,
  totalFatigue: 10,
  ...overrides,
});

test("tuneRouteCycle only changes one route's success count when it improves the overall index", () => {
  const itemA = baseItem("A", { profit: 100, totalFatigue: 10 });
  const itemB = baseItem("B", { profit: 100, totalFatigue: 100 });
  const routes: TuningRoute<TestGraphItem>[] = [
    { fromCity: "修格里城", toCity: "曼德寨", graphItem: itemA },
    { fromCity: "曼德寨", toCity: "修格里城", graphItem: itemB },
  ];

  // Changing B's bargain success count improves overall index:
  // before: round(200 / 110) = 2; after: round(110 / 15) = 7.
  const betterB = baseItem("B-tuned", { bargainCount: 1, profit: 10, totalFatigue: 5 });
  // Changing restock must be ignored by this success-count-only tuning step.
  const restockChangedB = baseItem("B-restock", { restock: 1, bargainCount: 1, profit: 1000, totalFatigue: 1 });

  const result = tuneRouteCycle(routes, {
    修格里城: { 曼德寨: [itemA] },
    曼德寨: { 修格里城: [itemB, betterB, restockChangedB] },
  });

  expect(result[0].graphItem).toBe(itemA);
  expect(result[1].graphItem).toBe(betterB);
});

test("tuneRouteCycle rejects an option that changes the raise count", () => {
  const itemA = baseItem("A", { profit: 100, totalFatigue: 10 });
  const itemB = baseItem("B", { profit: 100, totalFatigue: 100 });
  const raiseOnlyB = baseItem("B-raise", {
    raiseCount: 1,
    profit: 1000,
    totalFatigue: 1,
  });
  const routes: TuningRoute<TestGraphItem>[] = [
    { fromCity: "修格里城", toCity: "曼德寨", graphItem: itemA },
    { fromCity: "曼德寨", toCity: "修格里城", graphItem: itemB },
  ];

  const result = tuneRouteCycle(routes, {
    修格里城: { 曼德寨: [itemA] },
    曼德寨: { 修格里城: [itemB, raiseOnlyB] },
  });

  expect(result[0].graphItem).toBe(itemA);
  expect(result[1].graphItem).toBe(itemB);
});
