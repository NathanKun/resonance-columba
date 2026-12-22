import { ROLE_RESONANCE_SKILLS } from "@/data/RoleResonanceSkills";
import spriteMeta from "@/data/role-head-sprite.json";
import { getRoleHeadsHash } from "@/scripts/role-head-sprite";
import { getRoleHeadStyle } from "@/utils/role-image-utils";
import { expect, test } from "vitest";

test("the sprite is up to date with public/roles/head, otherwise run `pnpm build-role-sprite`", async () => {
  expect(spriteMeta.sourceHash).toBe(await getRoleHeadsHash());
});

test("each role points to its own cell of the sprite", () => {
  const { columns, rows, roles } = spriteMeta;
  const cells = roles.map((role) => {
    const [x, y] = String(getRoleHeadStyle(role)?.backgroundPosition)
      .split(" ")
      .map(parseFloat);
    return Math.round((y / 100) * (rows - 1)) * columns + Math.round((x / 100) * (columns - 1));
  });

  expect(cells).toEqual(roles.map((_, index) => index));
});

test("roles without image have no style, so that the avatar falls back to the first letter", () => {
  expect(getRoleHeadStyle("not a role")).toBeNull();
  expect(Object.keys(ROLE_RESONANCE_SKILLS).some((role) => getRoleHeadStyle(role))).toBe(true);
});
