import { roundToOneDecimal } from "@/utils/number-utils";
import { expect, test } from "vitest";

test("roundToOneDecimal hides floating point tails common in summed fatigue values", () => {
  expect(roundToOneDecimal(15.4 + 16.4)).toBe(31.8);
  expect(roundToOneDecimal(8)).toBe(8);
  expect(roundToOneDecimal(0.1 + 0.2)).toBe(0.3);
});
