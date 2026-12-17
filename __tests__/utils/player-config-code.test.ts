import { decodePlayerConfigCode, encodePlayerConfigCode } from "@/utils/player-config-code";
import { INITIAL_PLAYER_CONFIG } from "@/utils/player-config-utils";
import { expect, test } from "vitest";

test("encodes and decodes the personalized config as a compressed code", async () => {
  const config = {
    ...INITIAL_PLAYER_CONFIG,
    maxLot: 888,
    roles: { 蓝鹊儿: { resonance: 5 } },
  };
  const code = await encodePlayerConfigCode(config);

  expect(code.startsWith("COLUMBA1:")).toBe(true);
  expect(code).not.toMatch(/[{}"]/);
  await expect(decodePlayerConfigCode(`  ${code}\n`)).resolves.toEqual(config);
});

test("rejects invalid config codes", async () => {
  await expect(decodePlayerConfigCode("")).rejects.toThrow();
  await expect(decodePlayerConfigCode("not-a-code")).rejects.toThrow();
  await expect(decodePlayerConfigCode("COLUMBA1:!!!")).rejects.toThrow();
});
