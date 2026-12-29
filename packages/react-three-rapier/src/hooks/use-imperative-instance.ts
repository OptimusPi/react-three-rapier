import { DependencyList, useEffect, useMemo, useRef } from "react";

/**
 * Initiate an instance and return a safe getter
 */
export const useImperativeInstance = <InstanceType>(
  createFn: () => InstanceType,
  destroyFn: (instance: InstanceType) => void,
  dependencyList: DependencyList
) => {
  const ref = useRef<{ instance?: InstanceType; token: object } | undefined>(
    undefined
  );

  // Create a fresh dependency token whenever dependencyList changes so that
  // getInstance() during the next commit's effects sees the invalidated ref
  // immediately instead of reading the stale instance before cleanup runs.
  const depToken = useMemo(() => ({}), dependencyList);

  const getInstance = useMemo(() => {
    return () => {
      if (!ref.current || ref.current.token !== depToken) {
        if (ref.current?.instance) {
          destroyFn(ref.current.instance);
        }
        ref.current = {
          instance: createFn(),
          token: depToken
        };
      }

      return ref.current.instance!;
    };
  }, [depToken]);

  useEffect(() => {
    const instance = getInstance();

    return () => {
      if (ref.current?.instance === instance) {
        destroyFn(instance);
        ref.current = undefined;
      }
    };
  }, [getInstance]);

  return getInstance;
};
