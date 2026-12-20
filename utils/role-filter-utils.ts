import { ROLE_RESONANCE_SKILLS } from "@/data/RoleResonanceSkills";
import { PlayerConfigRoles } from "@/interfaces/player-config";

export type RoleFilter = "all" | "filled" | "unfilled" | "buyMore" | "bargain" | "taxCut";

const hasNonZeroValue = (value: unknown): boolean => {
  if (typeof value === "number") {
    return value !== 0;
  }
  if (!value || typeof value !== "object") {
    return false;
  }
  return Object.values(value).some(hasNonZeroValue);
};

const hasRoleSkill = (role: string, skillType: "buyMore" | "bargain" | "taxCut"): boolean => {
  return Object.values(ROLE_RESONANCE_SKILLS[role] ?? {}).some((skill) => hasNonZeroValue(skill?.[skillType]));
};

export const matchesRoleFilter = (roles: PlayerConfigRoles, role: string, filter: RoleFilter): boolean => {
  if (filter === "all") {
    return true;
  }

  if (filter === "buyMore" || filter === "bargain" || filter === "taxCut") {
    return hasRoleSkill(role, filter);
  }

  const isFilled = (roles?.[role]?.resonance ?? 0) > 0;
  return filter === "filled" ? isFilled : !isFilled;
};
