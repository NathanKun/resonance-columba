import {
  BargainSummary,
  getBargainAttemptSuccessRate,
  getBargainMaxSuccessCount,
  simulateBargain,
  simulateBargainUntilSuccesses,
} from "@/utils/bargain-utils";
import { expect, test } from "vitest";

test("afterFailedSuccessRate activates on failure and is cleared by the next success", () => {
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

  // Game semantics (ConfirmBargain): the bonus is set on a failure and cleared on a success,
  // so it is active exactly when the previous attempt failed.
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

test("success decline follows the game lookup table and stays at 47%", () => {
  const params = { prestigeLevel: 0, skillSuccessRate: 0, firstTrySuccessRate: 0, afterFailedSuccessRate: 0 };
  expect(getBargainAttemptSuccessRate([], params)).toBe(67);
  expect(getBargainAttemptSuccessRate([true], params)).toBe(57);
  expect(getBargainAttemptSuccessRate([true, true], params)).toBe(47);
  expect(getBargainAttemptSuccessRate([true, true, true], params)).toBe(47);
  expect(getBargainAttemptSuccessRate([true, true, true, true], params)).toBe(47);
});

test("afterFailedSuccessRate persists across failures and is cleared by a success", () => {
  const params = { prestigeLevel: 0, skillSuccessRate: 0, firstTrySuccessRate: 0, afterFailedSuccessRate: 20 };
  expect(getBargainAttemptSuccessRate([false], params)).toBe(87);
  expect(getBargainAttemptSuccessRate([false, false], params)).toBe(87);
  // a success clears the bonus; the decline table applies for the prior success
  expect(getBargainAttemptSuccessRate([false, true], params)).toBe(57);
  // the bonus comes back after the next failure
  expect(getBargainAttemptSuccessRate([false, true, false], params)).toBe(77);
});

test("total success rate is clamped to 100%", () => {
  const params = { prestigeLevel: 10, skillSuccessRate: 50, firstTrySuccessRate: 0, afterFailedSuccessRate: 0 };
  expect(getBargainAttemptSuccessRate([], params)).toBe(100);
  expect(getBargainAttemptSuccessRate([true, true, true], params)).toBe(100);
});

test("success decline follows the game table instead of an unbounded linear decrease", () => {
  const summary: BargainSummary = {
    bargainRate: 5,
    raiseRate: 5,
    skillBargainCount: 2,
    skillRaiseCount: 0,
    skillBargainRate: 0,
    skillRaiseRate: 0,
    skillBargainSuccessRate: 0,
    skillRaiseSuccessRate: 0,
    skillAfterFailedLessFatigue: 0,
    skillFirstTrySuccessRate: 0,
    skillAfterFailedSuccessRate: 0,
  };

  const result = simulateBargain({}, summary, "修格里城", "bargain", 4);

  // 4 attempts, per-attempt rates by prior successes: 67 / 57 / 47 / 47.
  // Success-count distribution after 4 attempts:
  // P(0)=0.01185921, P(1)=0.14960296, P(2)=0.42749886, P(3)=0.32667726, P(4)=0.08436171.
  // expected rate = (5*P1 + 10*P2 + 15*P3 + 20*P4) / 100 = 0.11610397.
  // The old linear decline (67/57/47/37) would give 0.11520650.
  expect(result.expectedRate).toBeCloseTo(0.11610397, 5);
});

test("clamps the total success rate at 100% when skills and prestige overflow", () => {
  const summary: BargainSummary = {
    bargainRate: 3,
    raiseRate: 3,
    skillBargainCount: 0,
    skillRaiseCount: 0,
    skillBargainRate: 0,
    skillRaiseRate: 0,
    skillBargainSuccessRate: 50,
    skillRaiseSuccessRate: 0,
    skillAfterFailedLessFatigue: 0,
    skillFirstTrySuccessRate: 0,
    skillAfterFailedSuccessRate: 0,
  };

  const result = simulateBargain({ 修格里城: 10 }, summary, "修格里城", "bargain", 5);

  // 67 + 5 (prestige 10) + 50 = 122 -> clamped to 100; with the capped decline the
  // rate stays at 100 for every attempt, so all 5 attempts succeed.
  expect(result.expectedRate).toBe(0.15); // min(20, 5 * 3) = 15
  expect(result.expectedFatigue).toBe(40); // 5 attempts * 8 fatigue
});

const noSkillSummary: BargainSummary = {
  bargainRate: 5,
  raiseRate: 4,
  skillBargainCount: 0,
  skillRaiseCount: 0,
  skillBargainRate: 0,
  skillRaiseRate: 0,
  skillBargainSuccessRate: 0,
  skillRaiseSuccessRate: 0,
  skillAfterFailedLessFatigue: 0,
  skillFirstTrySuccessRate: 0,
  skillAfterFailedSuccessRate: 0,
};

test("simulateBargainUntilSuccesses stops when the target success count is reached", () => {
  const target0 = simulateBargainUntilSuccesses({}, noSkillSummary, "修格里城", "bargain", 0, 2);
  expect(target0).toEqual({ expectedRate: 0, expectedFatigue: 0 });

  // Target 1 with at most 2 attempts:
  // T: 0.67 (1 success), FT: 0.33 * 0.67 = 0.2211 (1 success), FF: 0.33 * 0.33 = 0.1089
  // expectedRate = (0.67 + 0.2211) * 5 / 100 = 0.044555
  // expectedFatigue = 0.67 * 8 + (0.2211 + 0.1089) * 16 = 10.64
  const target1 = simulateBargainUntilSuccesses({}, noSkillSummary, "修格里城", "bargain", 1, 2);
  expect(target1.expectedRate).toBeCloseTo(0.044555, 6);
  expect(target1.expectedFatigue).toBeCloseTo(10.64, 6);

  // Target 2 means always using both attempts unless success cap is reached first
  const target2 = simulateBargainUntilSuccesses({}, noSkillSummary, "修格里城", "bargain", 2, 2);
  expect(target2.expectedRate).toBeCloseTo(0.06365, 6);
  expect(target2.expectedFatigue).toBeCloseTo(16, 6);
});

test("getBargainMaxSuccessCount is bounded by attempt cap and the 20% total rate cap", () => {
  const highPrestige = { 修格里城: 10 };
  // 修格里城声望 10 时，砍价 / 抬价基础可尝试次数均为 2 + 3 = 5
  expect(getBargainMaxSuccessCount(highPrestige, noSkillSummary, "修格里城", "bargain", 3)).toBe(3);
  // 砍价每成功一次 +5%，20% 上限 -> 4 次
  expect(getBargainMaxSuccessCount(highPrestige, noSkillSummary, "修格里城", "bargain", 8)).toBe(4);
  // 抬价每成功一次 +4%，20% 上限 -> 5 次
  expect(getBargainMaxSuccessCount(highPrestige, noSkillSummary, "修格里城", "raise", 8)).toBe(5);
});

test("Wulin City has 5 base attempts plus role skill counts and the reference table forces 7 attempts", () => {
  const twoSkillSummary: BargainSummary = {
    ...noSkillSummary,
    raiseRate: 2,
    skillRaiseCount: 2,
  };
  const manySkillSummary: BargainSummary = {
    ...noSkillSummary,
    raiseRate: 2,
    skillRaiseCount: 10,
  };
  // 武林源基础 5 次，不受声望影响，再叠加乘员技能次数；抬价率 2% -> 20% 上限需 10 次成功
  expect(getBargainMaxSuccessCount({ 武林源: 10 }, noSkillSummary, "武林源", "raise", 10)).toBe(5);
  expect(getBargainMaxSuccessCount({ 武林源: 10 }, twoSkillSummary, "武林源", "raise", 10)).toBe(7);
  // 模拟器硬上限 10 次
  expect(getBargainMaxSuccessCount({ 武林源: 10 }, manySkillSummary, "武林源", "raise", 10)).toBe(10);

  // 0 声望普通城市游戏上限为 2 次；固定尝试上限模式可强制允许枚举到 7 次尝试（受 20% 上限为 4 次成功）
  expect(getBargainMaxSuccessCount({}, noSkillSummary, "修格里城", "bargain", 7)).toBe(2);
  expect(getBargainMaxSuccessCount({}, noSkillSummary, "修格里城", "bargain", 7, true)).toBe(4);
});
