import { DependencyList, useEffect, useRef, useState } from "react";

export default function useDebouncedMemo<T>(factory: () => T, deps: DependencyList, delay: number): T {
  const [value, setValue] = useState<T>(factory);
  const lastDepsRef = useRef<DependencyList>(deps);

  useEffect(() => {
    const depsUnchanged =
      deps.length === lastDepsRef.current.length &&
      deps.every((dep, index) => Object.is(dep, lastDepsRef.current[index]));

    if (depsUnchanged) {
      return;
    }

    const timeoutId = setTimeout(() => {
      lastDepsRef.current = deps;
      setValue(factory());
    }, delay);

    return () => clearTimeout(timeoutId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, delay]);

  return value;
}
