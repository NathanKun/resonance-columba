import { DependencyList, useEffect, useRef, useState } from "react";

const areDepsEqual = (a: DependencyList | null, b: DependencyList): boolean => {
  return a !== null && a.length === b.length && a.every((dep, index) => Object.is(dep, b[index]));
};

export default function useDebouncedMemo<T>(
  factory: () => T,
  deps: DependencyList,
  delay: number,
  enabled: boolean = true,
  initialValue?: T,
): T {
  const [value, setValue] = useState<T>(() => (enabled ? factory() : (initialValue as T)));
  const lastCalculatedDepsRef = useRef<DependencyList | null>(enabled ? deps : null);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    if (areDepsEqual(lastCalculatedDepsRef.current, deps)) {
      return;
    }

    const timeoutId = setTimeout(() => {
      lastCalculatedDepsRef.current = deps;
      setValue(factory());
    }, delay);

    return () => clearTimeout(timeoutId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, ...deps, delay]);

  return value;
}
