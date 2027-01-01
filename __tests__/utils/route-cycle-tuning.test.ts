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

test("tuneRouteCycle finds the globally optimal combination across all precomputed edge options", () => {
  const itemA0 = baseItem("A0", { profit: 100, totalFatigue: 100 });
  const itemA1 = baseItem("A1", { bargainCount: 1, profit: 200, totalFatigue: 10 });
  const itemB0 = baseItem("B0", { profit: 100, totalFatigue: 100 });
  const itemB1 = baseItem("B1", { raiseCount: 1, profit: 50, totalFatigue: 5 });
  const itemB2 = baseItem("B2", {
    restock: 1,
    bargainCount: 1,
    raiseCount: 1,
    profit: 1000,
    totalFatigue: 1,
  });
  const routes: TuningRoute<TestGraphItem>[] = [
    { fromCity: "修格里城", toCity: "曼德寨", graphItem: itemA0 },
    { fromCity: "曼德寨", toCity: "修格里城", graphItem: itemB0 },
  ];

  const result = tuneRouteCycle(routes, {
    修格里城: { 曼德寨: [itemA0, itemA1] },
    曼德寨: { 修格里城: [itemB0, itemB1, itemB2] },
  });

  // A1 + B2: profit 1200, cost 10 + (1 + 33 * 1) = 44 -> index 27.27,
  // better than the combination changing only one edge.
  expect(result[0].graphItem).toBe(itemA1);
  expect(result[1].graphItem).toBe(itemB2);
});

test("tuneRouteCycle keeps the current selection when no precomputed combination improves it", () => {
  const itemA0 = baseItem("A0", { profit: 100, totalFatigue: 10 });
  const itemA1 = baseItem("A1", { bargainCount: 1, profit: 50, totalFatigue: 10 });
  const itemB0 = baseItem("B0", { profit: 100, totalFatigue: 10 });
  const itemB1 = baseItem("B1", { raiseCount: 1, restock: 1, profit: 80, totalFatigue: 5 });
  const routes: TuningRoute<TestGraphItem>[] = [
    { fromCity: "修格里城", toCity: "曼德寨", graphItem: itemA0 },
    { fromCity: "曼德寨", toCity: "修格里城", graphItem: itemB0 },
  ];

  const result = tuneRouteCycle(routes, {
    修格里城: { 曼德寨: [itemA0, itemA1] },
    曼德寨: { 修格里城: [itemB0, itemB1] },
  });

  expect(result[0].graphItem).toBe(itemA0);
  expect(result[1].graphItem).toBe(itemB0);
});
