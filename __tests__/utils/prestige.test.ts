import { applyFixedCityPrestige } from "@/data/Prestige";
import { expect, test } from "vitest";

test("applyFixedCityPrestige forces 武林源 to 0 and keeps other cities", () => {
  const result = applyFixedCityPrestige({ 武林源: 20, 修格里城: 5 });

  expect(result.武林源).toBe(0);
  expect(result.修格里城).toBe(5);
});
