// bargain  / raise system
// 1. bargain / raise times
//    base times: 2
//    city prestige level 2, 5, 9 increase 1 bargain times
//    city prestige level 3, 6, 10 increase 1 raise times
//    role resonance skill bargain.bargainCount increase bargain times by it's value
//    role resonance skill bargain.raiseCount increase raise times by it's value
//    Wulin City has a fixed base of 5 bargain / raise attempts (prestige ignored) plus role resonance skill counts
// 2. bargain / raise success rate
//    base success rate: 67%
//    each city prestige level increase 0.5% success rate
//    success rate follows the game's lookup table indexed by prior successes: 67% -> 57% -> 47%, staying at 47% afterwards
//    role resonance skill bargain.firstTrySuccessRate applies only to the first attempt, even if that attempt fails
//    role resonance skill bargain.afterFailedSuccessRate can increase success rate by it's value, it is activated after any failed bargain, until next successful bargain
//    role resonance skill bargain.firstTrySuccessRate and bargain.afterFailedSuccessRate can both be active in the same calculation
//    the total success rate is clamped to at most 100%
// 3. bargain / raise raise rate
//    base bargain rate is 3%
//    base raise rate is 2%
//    each trade level increase 0.1% bargain / raise rate
//    role resonance skill bargain.bargainRate can increase bargain rate by it's value
//    role resonance skill bargain.raiseRate can increase raise rate by it's value
// 4. bargain / raise fatigue
//    base bargain / raise try consume 8 fatigue
//    role resonance skill bargain.afterFailedLessFatigue can decrease fatigue consume after failed bargain by it's value

import { CITY_BELONGS_TO, CityName } from "@/data/Cities";
import { applyFixedCityPrestige } from "@/data/Prestige";
import { ROLE_RESONANCE_SKILLS } from "@/data/RoleResonanceSkills";
import { WULIN_CITY } from "@/data/Wulin";
import { PlayerConfigPrestige, PlayerConfigRoles } from "@/interfaces/player-config";

type BargainType = "bargain" | "raise";

export interface BargainSummary {
  bargainRate: number;
  raiseRate: number;
  skillBargainCount: number;
  skillRaiseCount: number;
  skillBargainRate: number;
  skillRaiseRate: number;
  skillBargainSuccessRate: number;
  skillRaiseSuccessRate: number;
  skillAfterFailedLessFatigue: number;
  skillFirstTrySuccessRate: number;
  skillAfterFailedSuccessRate: number;
}

export interface BargainAttemptRateParams {
  prestigeLevel: number;
  skillSuccessRate: number;
  firstTrySuccessRate: number;
  afterFailedSuccessRate: number;
}

/**
 * Success rate of a single bargain/raise attempt, mirroring the game logic
 * (UITradeController.ShowBargainOrRiseTips + UITradeDataModel.ConfirmBargain):
 * - the base rate comes from a lookup table indexed by prior successes: 67% -> 57% -> 47%, staying at 47% afterwards
 * - afterFailedSuccessRate activates on any failed attempt and is cleared by the next success
 * - firstTrySuccessRate applies only before the first attempt (b_num == 0)
 * - the total is clamped to at most 100%
 */
export const getBargainAttemptSuccessRate = (
  previousAttempts: boolean[],
  params: BargainAttemptRateParams
): number => {
  const successCount = previousAttempts.filter((success) => success).length;
  const lastSuccessIndex = previousAttempts.lastIndexOf(true);
  const lastFailureIndex = previousAttempts.lastIndexOf(false);
  const afterFailedActive = lastFailureIndex !== -1 && lastFailureIndex > lastSuccessIndex;

  let successRate = 67;
  successRate += params.prestigeLevel * 0.5;
  successRate += params.skillSuccessRate;
  if (previousAttempts.length === 0) {
    successRate += params.firstTrySuccessRate;
  }
  if (afterFailedActive) {
    successRate += params.afterFailedSuccessRate;
  }
  successRate -= Math.min(successCount, 2) * 10;

  return Math.min(100, Math.max(0, successRate));
};

const simulateBargainInternal = (
  prestige: PlayerConfigPrestige,
  bargainSummary: BargainSummary,
  city: CityName,
  type: BargainType,
  maxTriesParam: number,
  targetSuccessesParam?: number,
  useFixedAttemptLimit = false
): {
  expectedRate: number;
  expectedFatigue: number;
} => {
  if (maxTriesParam <= 0) {
    return {
      expectedRate: 0,
      expectedFatigue: 0,
    };
  }

  const {
    bargainRate,
    raiseRate,
    skillBargainCount,
    skillRaiseCount,
    skillBargainSuccessRate,
    skillRaiseSuccessRate,
    skillFirstTrySuccessRate: firstTrySuccessRate,
    skillAfterFailedLessFatigue: fatigueReduceOnFailed,
    skillAfterFailedSuccessRate: afterFailedSuccessRate,
  } = bargainSummary;

  const effectivePrestige = applyFixedCityPrestige(prestige);

  const maxTimes = useFixedAttemptLimit
    ? Math.min(maxTriesParam, 10)
    : Math.min(getBargainMaxTimes(skillBargainCount, skillRaiseCount, effectivePrestige, city, type), maxTriesParam, 10); // force max 10 tries, otherwise it will be too slow

  const bargainRatePerTry = type === "bargain" ? bargainRate : raiseRate;

  const successFatigue = 8;
  const failedFatigue = successFatigue - fatigueReduceOnFailed;

  const prestigeLevel = effectivePrestige[CITY_BELONGS_TO[city] ?? city] ?? 0;

  // make bargain stop when the success rate is more than 20%
  const maxSuccessTimes = Math.ceil(20 / bargainRatePerTry);
  const successLimit =
    targetSuccessesParam === undefined ? maxSuccessTimes : Math.min(targetSuccessesParam, maxSuccessTimes);
  if (successLimit <= 0) {
    return {
      expectedRate: 0,
      expectedFatigue: 0,
    };
  }

  // all possible bargain success & failed combinations
  const generateCombinations = (
    n: number,
    current: boolean[] = [],
    combinations: boolean[][] = [],
    successCount: number = 0
  ): boolean[][] => {
    if (current.length === n || successCount === successLimit) {
      combinations.push(current);
    } else {
      generateCombinations(n, [...current, true], combinations, successCount + 1); // success
      generateCombinations(n, [...current, false], combinations, successCount); // failure
    }
    return combinations;
  };

  let bargainResults: boolean[][] = generateCombinations(maxTimes, [], []);
  for (let i = 0; i < bargainResults.length; i++) {
    const combination = bargainResults[i];
    let successTimes = 0;
    let index = 0;
    for (const success of combination) {
      if (success) {
        successTimes++;
        if (successTimes === successLimit) {
          bargainResults[i] = combination.slice(0, index + 1);
          break;
        }
      }
      index++;
    }
  }

  // remove duplicated combinations
  const seenCombinations = new Set<string>();
  bargainResults = bargainResults.filter((combination) => {
    const combinationStr = combination.join("");
    if (seenCombinations.has(combinationStr)) {
      return false;
    }
    seenCombinations.add(combinationStr);
    return true;
  });

  // calculate probability, bargain rate and fatigue for each combination
  const combinations: {
    bargainResult: boolean[];
    rate: number;
    fatigue: number;
    probability: number;
  }[] = bargainResults.map((bargainResult) => {
    let combinationProbability = 1;
    for (let i = 0; i < bargainResult.length; i++) {
      const successRate = getBargainAttemptSuccessRate(bargainResult.slice(0, i), {
        prestigeLevel,
        skillSuccessRate: type === "bargain" ? skillBargainSuccessRate : skillRaiseSuccessRate,
        firstTrySuccessRate,
        afterFailedSuccessRate,
      });

      const success = bargainResult[i];

      if (success) {
        combinationProbability *= successRate / 100;
      } else {
        combinationProbability *= (100 - successRate) / 100;
      }
    }

    const rate = Math.min(20, bargainResult.filter((success) => success).length * bargainRatePerTry);

    const fatigue =
      bargainResult.filter((success) => !success).length * failedFatigue +
      bargainResult.filter((success) => success).length * successFatigue;

    return {
      bargainResult,
      rate,
      fatigue,
      probability: combinationProbability,
    };
  });

  // const totalProbability = combinations.reduce((sum, combination) => sum + combination.probability, 0);
  // console.info("totalProbability", totalProbability); // should be 1

  const expectedRate =
    combinations.reduce((sum, combination) => sum + combination.rate * combination.probability, 0) / 100;
  const expectedFatigue = combinations.reduce(
    (sum, combination) => sum + combination.fatigue * combination.probability,
    0
  );

  return {
    expectedRate,
    expectedFatigue,
  };
};

export const simulateBargain = (
  prestige: PlayerConfigPrestige,
  bargainSummary: BargainSummary,
  city: CityName,
  type: BargainType,
  maxTriesParam: number
): {
  expectedRate: number;
  expectedFatigue: number;
} => simulateBargainInternal(prestige, bargainSummary, city, type, maxTriesParam);

/**
 * Expected value when bargaining continues until `targetSuccesses` successful
 * attempts are reached, or until the attempt cap is reached first.
 */
export const simulateBargainUntilSuccesses = (
  prestige: PlayerConfigPrestige,
  bargainSummary: BargainSummary,
  city: CityName,
  type: BargainType,
  targetSuccessesParam: number,
  maxTriesParam: number,
  useFixedAttemptLimit = false
): {
  expectedRate: number;
  expectedFatigue: number;
} =>
  simulateBargainInternal(prestige, bargainSummary, city, type, maxTriesParam, targetSuccessesParam, useFixedAttemptLimit);

/** Maximum success count worth evaluating under the 20% price range cap and attempt cap. */
export const getBargainMaxSuccessCount = (
  prestige: PlayerConfigPrestige,
  bargainSummary: BargainSummary,
  city: CityName,
  type: BargainType,
  maxTriesParam: number,
  useFixedAttemptLimit = false
): number => {
  if (maxTriesParam <= 0) {
    return 0;
  }

  const effectivePrestige = applyFixedCityPrestige(prestige);
  const maxTimes = useFixedAttemptLimit
    ? Math.min(maxTriesParam, 10)
    : Math.min(
        getBargainMaxTimes(
          bargainSummary.skillBargainCount,
          bargainSummary.skillRaiseCount,
          effectivePrestige,
          city,
          type
        ),
        maxTriesParam,
        10
      );
  if (maxTimes <= 0) {
    return 0;
  }

  const bargainRatePerTry = type === "bargain" ? bargainSummary.bargainRate : bargainSummary.raiseRate;
  const maxSuccessTimes = Math.ceil(20 / bargainRatePerTry);
  return Math.min(maxTimes, maxSuccessTimes);
};

export const getBargainSummary = (roles: PlayerConfigRoles, tradeLevel: number): BargainSummary => {
  const skillBargainCount = sumRolesBargainSkillValue(roles, "bargainCount");
  const skillRaiseCount = sumRolesBargainSkillValue(roles, "raiseCount");
  const skillBargainRate = sumRolesBargainSkillValue(roles, "bargainRate");
  const skillRaiseRate = sumRolesBargainSkillValue(roles, "raiseRate");
  const skillBargainSuccessRate = sumRolesBargainSkillValue(roles, "bargainSuccessRate");
  const skillRaiseSuccessRate = sumRolesBargainSkillValue(roles, "raiseSuccessRate");
  const skillAfterFailedLessFatigue = sumRolesBargainSkillValue(roles, "afterFailedLessFatigue");
  const skillFirstTrySuccessRate = sumRolesBargainSkillValue(roles, "firstTrySuccessRate");
  const skillAfterFailedSuccessRate = sumRolesBargainSkillValue(roles, "afterFailedSuccessRate");

  const bargainRate = getBargainRate(skillBargainRate, skillRaiseRate, tradeLevel, "bargain");
  const raiseRate = getBargainRate(skillBargainRate, skillRaiseRate, tradeLevel, "raise");

  return {
    bargainRate,
    raiseRate,
    skillBargainCount,
    skillRaiseCount,
    skillBargainRate,
    skillRaiseRate,
    skillBargainSuccessRate,
    skillRaiseSuccessRate,
    skillAfterFailedLessFatigue,
    skillFirstTrySuccessRate,
    skillAfterFailedSuccessRate,
  };
};

const getBargainMaxTimes = (
  skillBargainCount: number,
  skillRaiseCount: number,
  prestige: PlayerConfigPrestige,
  city: CityName,
  type: BargainType
) => {
  // base times
  let times = 2;

  // prestige level
  const masterCity = CITY_BELONGS_TO[city] ?? city;
  if (masterCity === WULIN_CITY) {
    return 5 + (type === "bargain" ? skillBargainCount : skillRaiseCount);
  }
  const prestigeLevel = prestige[masterCity] ?? 0;

  if (type === "bargain") {
    const levels = [2, 5, 9];
    times += levels.filter((level) => prestigeLevel >= level).length;
  } else {
    const levels = [3, 6, 10];
    times += levels.filter((level) => prestigeLevel >= level).length;
  }

  // role resonance skill
  times += type === "bargain" ? skillBargainCount : skillRaiseCount;

  return times;
};

const getBargainRate = (skillBargainRate: number, skillRaiseRate: number, tradeLevel: number, type: BargainType) => {
  // base rate
  let rate = type === "bargain" ? 3 : 2;

  // trade level
  rate += tradeLevel * 0.1;

  // role resonance skill
  rate += type === "bargain" ? skillBargainRate : skillRaiseRate;

  return rate;
};

const sumRolesBargainSkillValue = (roles: PlayerConfigRoles, skillName: string) => {
  let value = 0;
  for (const roleName in roles) {
    // player's role's resonance level
    const roleResonanceLevel = roles[roleName].resonance;
    if (roleResonanceLevel === 0) {
      continue;
    }

    // get the role's resonance skill definition
    const roleDef = ROLE_RESONANCE_SKILLS[roleName];
    const resonanceDef = roleDef[roleResonanceLevel];
    const bargainDef = resonanceDef.bargain;
    if (!bargainDef) {
      continue;
    }

    // check if this role has the skill
    value += bargainDef[skillName as keyof typeof bargainDef] ?? 0;
  }
  return value;
};
