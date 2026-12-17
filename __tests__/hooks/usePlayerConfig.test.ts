import usePlayerConfig from "@/hooks/usePlayerConfig";
import { INITIAL_PLAYER_CONFIG } from "@/utils/player-config-utils";
import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

const createMemoryStorage = (): Storage => {
  let entries: Record<string, string> = {};
  return {
    get length() {
      return Object.keys(entries).length;
    },
    clear: () => {
      entries = {};
    },
    getItem: (key) => entries[key] ?? null,
    key: (index) => Object.keys(entries)[index] ?? null,
    removeItem: (key) => {
      delete entries[key];
    },
    setItem: (key, value) => {
      entries[key] = String(value);
    },
  };
};

beforeEach(() => {
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    value: createMemoryStorage(),
  });
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

test("usePlayerConfig reports when the stored personalized config has been read", () => {
  const storedConfig = {
    ...INITIAL_PLAYER_CONFIG,
    maxLot: 888,
    bargain: { ...INITIAL_PLAYER_CONFIG.bargain, bargainPercent: 12 },
  };
  window.localStorage.setItem("playerConfig", JSON.stringify(storedConfig));

  const renders: { loaded: boolean; maxLot: number; bargainPercent: number }[] = [];
  const { result } = renderHook(() => {
    const config = usePlayerConfig();
    renders.push({
      loaded: config.isPlayerConfigLoaded,
      maxLot: config.playerConfig.maxLot,
      bargainPercent: config.playerConfig.bargain.bargainPercent,
    });
    return config;
  });

  // First render uses defaults; the stored config is read in an effect.
  expect(renders[0]).toEqual({
    loaded: false,
    maxLot: INITIAL_PLAYER_CONFIG.maxLot,
    bargainPercent: INITIAL_PLAYER_CONFIG.bargain.bargainPercent,
  });
  expect(result.current.isPlayerConfigLoaded).toBe(true);
  expect(result.current.playerConfig.maxLot).toBe(888);
  expect(result.current.playerConfig.bargain.bargainPercent).toBe(12);
  expect(renders.at(-1)?.loaded).toBe(true);
});
