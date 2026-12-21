import { ROLE_RESONANCE_SKILLS } from "@/data/RoleResonanceSkills";
import { matchesRoleFilter } from "@/utils/role-filter-utils";
import { expect, test } from "vitest";

test("role fill filters treat resonance 0 and unset roles as unfilled", () => {
  const [filledRole, unfilledRole, unsetRole] = Object.keys(ROLE_RESONANCE_SKILLS);
  const roles = {
    [filledRole]: { resonance: 5 },
    [unfilledRole]: { resonance: 0 },
  };

  expect(matchesRoleFilter(roles, filledRole, "all")).toBe(true);
  expect(matchesRoleFilter(roles, filledRole, "filled")).toBe(true);
  expect(matchesRoleFilter(roles, filledRole, "unfilled")).toBe(false);

  expect(matchesRoleFilter(roles, unfilledRole, "filled")).toBe(false);
  expect(matchesRoleFilter(roles, unfilledRole, "unfilled")).toBe(true);

  expect(matchesRoleFilter(roles, unsetRole, "filled")).toBe(false);
  expect(matchesRoleFilter(roles, unsetRole, "unfilled")).toBe(true);
});

test("role skill filters find roles with buy-more, bargain, or tax-cut skills", () => {
  const entries = Object.entries(ROLE_RESONANCE_SKILLS);
  const hasSkill = (levels: (typeof entries)[number][1], type: "buyMore" | "bargain" | "taxCut") =>
    Object.values(levels).some((skill) => {
      const value = skill?.[type];
      return value && Object.keys(value).length > 0;
    });

  const buyMoreOnly = entries.find(
    ([, levels]) => hasSkill(levels, "buyMore") && !hasSkill(levels, "bargain"),
  )![0];
  const bargainOnly = entries.find(
    ([, levels]) => hasSkill(levels, "bargain") && !hasSkill(levels, "buyMore"),
  )![0];
  const taxCutRole = entries.find(([, levels]) => hasSkill(levels, "taxCut"))![0];
  const noTaxCutRole = entries.find(([, levels]) => !hasSkill(levels, "taxCut"))![0];

  expect(matchesRoleFilter({}, buyMoreOnly, "buyMore")).toBe(true);
  expect(matchesRoleFilter({}, buyMoreOnly, "bargain")).toBe(false);
  expect(matchesRoleFilter({}, bargainOnly, "bargain")).toBe(true);
  expect(matchesRoleFilter({}, bargainOnly, "buyMore")).toBe(false);
  expect(matchesRoleFilter({}, taxCutRole, "taxCut")).toBe(true);
  expect(matchesRoleFilter({}, noTaxCutRole, "taxCut")).toBe(false);
});
