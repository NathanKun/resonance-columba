import { BargainSummary, simulateBargain } from "@/utils/bargain-utils";
import { expect, test } from "vitest";

test("afterFailedSuccessRate only applies after the immediately previous failed attempt", () => {
  const summary: BargainSummary = {
    bargainRate: 10,
    raiseRate: 10,
    skillBargainCount: 1,
    skillRaiseCount: 0,
    skillBargainRate: 0,
    skillRaiseRate: 0,
    skillBargainSuccessRate: 0,
    skillRaiseSuccessRate: 0,
    skillAfterFailedLessFatigue: 0,
    skillFirstTrySuccessRate: 0,
    skillAfterFailedSuccessRate: 20,
  };

  const result = simulateBargain({}, summary, "修格里城", "bargain", 3);

  // If the bonus incorrectly stays active after a successful retry, this becomes about 0.1819227.
  expect(result.expectedRate).toBeCloseTo(0.1761807, 5);
});

test("firstTrySuccessRate applies only to the first attempt and not to a retry after failure", () => {
  const summary: BargainSummary = {
    bargainRate: 10,
    raiseRate: 10,
    skillBargainCount: 0,
    skillRaiseCount: 0,
    skillBargainRate: 0,
    skillRaiseRate: 0,
    skillBargainSuccessRate: 0,
    skillRaiseSuccessRate: 0,
    skillAfterFailedLessFatigue: 0,
    skillFirstTrySuccessRate: 20,
    skillAfterFailedSuccessRate: 0,
  };

  const result = simulateBargain({}, summary, "修格里城", "bargain", 2);

  // First attempt: 67% + 20% = 87%. Second attempt after a failure must stay at 67%.
  // TT: 0.87 * 0.57, TF: 0.87 * 0.43, FT: 0.13 * 0.67, FF: 0.13 * 0.33.
  // Expected rate = (20 * 0.4959 + 10 * (0.3741 + 0.0871)) / 100 = 0.1453.
  expect(result.expectedRate).toBeCloseTo(0.1453, 5);
});
