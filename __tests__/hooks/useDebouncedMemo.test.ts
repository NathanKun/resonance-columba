import useDebouncedMemo from "@/hooks/useDebouncedMemo";
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

test("useDebouncedMemo debounces updates, keeps cached value while inactive and only recalculates when needed", () => {
  const factory = vi.fn((dep: number) => dep * 10);
  const { result, rerender } = renderHook(
    ({ dep, active }) =>
      useDebouncedMemo(
        () => {
          return factory(dep);
        },
        [dep],
        200,
        active,
      ),
    { initialProps: { dep: 1, active: true } },
  );

  // enabled 时首次渲染同步计算一次
  expect(result.current).toBe(10);
  expect(factory).toHaveBeenCalledTimes(1);

  // 防抖期间保留旧值，到期后才更新
  rerender({ dep: 2, active: true });
  expect(result.current).toBe(10);
  act(() => {
    vi.advanceTimersByTime(199);
  });
  expect(result.current).toBe(10);
  expect(factory).toHaveBeenCalledTimes(1);
  act(() => {
    vi.advanceTimersByTime(1);
  });
  expect(result.current).toBe(20);
  expect(factory).toHaveBeenCalledTimes(2);

  // 非激活时不计算，也不丢失已缓存的结果
  rerender({ dep: 3, active: false });
  act(() => {
    vi.advanceTimersByTime(500);
  });
  expect(result.current).toBe(20);
  expect(factory).toHaveBeenCalledTimes(2);

  // 重新激活且输入变化时才重算，重算前仍可看到旧缓存
  rerender({ dep: 3, active: true });
  expect(result.current).toBe(20);
  act(() => {
    vi.advanceTimersByTime(200);
  });
  expect(result.current).toBe(30);
  expect(factory).toHaveBeenCalledTimes(3);

  // 输入未变化，切走再切回不重算
  rerender({ dep: 3, active: false });
  rerender({ dep: 3, active: true });
  act(() => {
    vi.advanceTimersByTime(500);
  });
  expect(result.current).toBe(30);
  expect(factory).toHaveBeenCalledTimes(3);

  // 防抖期间输入再次变化会取消旧任务，只计算最终输入
  rerender({ dep: 4, active: true });
  act(() => {
    vi.advanceTimersByTime(100);
  });
  rerender({ dep: 5, active: true });
  act(() => {
    vi.advanceTimersByTime(199);
  });
  expect(result.current).toBe(30);
  expect(factory).toHaveBeenCalledTimes(3);
  act(() => {
    vi.advanceTimersByTime(1);
  });
  expect(result.current).toBe(50);
  expect(factory).toHaveBeenCalledTimes(4);
});
