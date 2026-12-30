import type { OnegraphMultiConfig } from "@/hooks/useOnegraphMultiConfig";
import {
  applyImportedOnegraphMultiConfig,
  applyImportedPlayerConfig,
  decodePlayerConfigCode,
  decodePlayerConfigCodePayload,
  encodePlayerConfigCode,
} from "@/utils/player-config-code";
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

test("config codes omit the sync id and imports preserve the receiver binding", async () => {
  const senderId = "A".repeat(21);
  const receiverId = "B".repeat(21);
  const code = await encodePlayerConfigCode({ ...INITIAL_PLAYER_CONFIG, nanoid: senderId });
  const imported = await decodePlayerConfigCode(code);

  expect(imported.nanoid).toBeUndefined();
  expect(applyImportedPlayerConfig(imported, { ...INITIAL_PLAYER_CONFIG, nanoid: receiverId }).nanoid).toBe(
    receiverId,
  );
  expect(applyImportedPlayerConfig(imported, INITIAL_PLAYER_CONFIG).nanoid).toBeUndefined();

  // Even if a code carries an id, the receiver's binding decision wins.
  const importedWithId = { ...INITIAL_PLAYER_CONFIG, nanoid: senderId };
  expect(applyImportedPlayerConfig(importedWithId, { ...INITIAL_PLAYER_CONFIG, nanoid: receiverId }).nanoid).toBe(
    receiverId,
  );
  expect(applyImportedPlayerConfig(importedWithId, INITIAL_PLAYER_CONFIG).nanoid).toBeUndefined();
});

test("rejects valid config codes with invalid nested config content", async () => {
  const invalidCode = await encodePlayerConfigCode({ events: null } as any);

  await expect(decodePlayerConfigCode(invalidCode)).rejects.toThrow("invalid player config");
});

test("ignores roles removed from the current data package", async () => {
  const config = {
    ...INITIAL_PLAYER_CONFIG,
    roles: {
      叶珏: { resonance: 5 },
      已移除角色: { resonance: 4 },
    },
  };
  const code = await encodePlayerConfigCode(config);
  const decoded = await decodePlayerConfigCode(code);

  expect(decoded.roles).toEqual({ 叶珏: { resonance: 5 } });
});

test("rejects invalid config codes", async () => {
  await expect(decodePlayerConfigCode("")).rejects.toThrow();
  await expect(decodePlayerConfigCode("not-a-code")).rejects.toThrow();
  await expect(decodePlayerConfigCode("COLUMBA1:!!!")).rejects.toThrow();
});

test("rejects truncated config codes with a friendly error", async () => {
  const code = await encodePlayerConfigCode({ ...INITIAL_PLAYER_CONFIG, maxLot: 888 });
  const truncated = code.slice(0, Math.floor(code.length * 0.8));

  // A truncated base64 payload still decodes to bytes, so the failure must
  // surface as one friendly error instead of a raw zlib "unexpected end of file".
  await expect(decodePlayerConfigCode(truncated)).rejects.toThrow("config code is corrupted or truncated");
  await expect(decodePlayerConfigCode(code.slice(0, code.length - 1))).rejects.toThrow(
    "config code is corrupted or truncated",
  );
});

test("config codes can include onegraph multi configs while remaining backward compatible", async () => {
  const multiConfig: OnegraphMultiConfig = [
    {
      id: "config-1",
      name: "配置 1",
      data: {
        bargain: { ...INITIAL_PLAYER_CONFIG.bargain, bargainPercent: 10 },
        returnBargain: { ...INITIAL_PLAYER_CONFIG.returnBargain, raisePercent: 5 },
        onegraph: { ...INITIAL_PLAYER_CONFIG.onegraph, goAndReturn: true, maxRestock: 7 },
      },
    },
  ];
  const config = { ...INITIAL_PLAYER_CONFIG, maxLot: 999 };

  const codeWithMultiConfig = await encodePlayerConfigCode(config, multiConfig);
  const decodedWithMultiConfig = await decodePlayerConfigCodePayload(codeWithMultiConfig);
  expect(decodedWithMultiConfig.playerConfig.maxLot).toBe(999);
  expect(decodedWithMultiConfig.onegraphMultiConfig).toEqual(multiConfig);

  // Old config codes (no multi-config envelope) still decode as config-only.
  const legacyCode = await encodePlayerConfigCode(config);
  const decodedLegacy = await decodePlayerConfigCodePayload(legacyCode);
  expect(decodedLegacy.playerConfig.maxLot).toBe(999);
  expect(decodedLegacy.onegraphMultiConfig).toBeUndefined();
});

test("rejects invalid onegraph multi config content", async () => {
  const code = await encodePlayerConfigCode(INITIAL_PLAYER_CONFIG, [
    { id: 1, name: "坏配置", data: {} },
  ] as unknown as OnegraphMultiConfig);

  await expect(decodePlayerConfigCodePayload(code)).rejects.toThrow("invalid onegraph multi config");
});

test("importing an empty onegraph multi config keeps the current local configs", () => {
  const current: OnegraphMultiConfig = [
    {
      id: "local-1",
      name: "配置 1",
      data: {
        bargain: INITIAL_PLAYER_CONFIG.bargain,
        returnBargain: INITIAL_PLAYER_CONFIG.returnBargain,
        onegraph: INITIAL_PLAYER_CONFIG.onegraph,
      },
    },
  ];
  const incoming: OnegraphMultiConfig = [
    {
      id: "remote-1",
      name: "远程配置",
      data: {
        bargain: { ...INITIAL_PLAYER_CONFIG.bargain, bargainPercent: 5 },
        returnBargain: INITIAL_PLAYER_CONFIG.returnBargain,
        onegraph: INITIAL_PLAYER_CONFIG.onegraph,
      },
    },
  ];
  expect(applyImportedOnegraphMultiConfig(undefined, current)).toBe(current);
  expect(applyImportedOnegraphMultiConfig([], current)).toBe(current);
  expect(applyImportedOnegraphMultiConfig(incoming, current)).toBe(incoming);
});
