import { Collider } from "@pinkaphant/rapier3d-simd-compat";
import React, { useRef, useEffect, ReactNode } from "react";
import {
  CuboidColliderProps,
  CuboidCollider,
  Physics,
  RapierRigidBody,
  RigidBodyProps,
  RigidBody,
  RapierContext,
  useRapier
} from "../src";
import ReactThreeTestRenderer from "@react-three/test-renderer";

export const pause = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms));

export const UseRapierMounter = ({
  ready
}: {
  ready: (context: RapierContext) => void;
}) => {
  const result = useRapier();

  useEffect(() => {
    ready(result);
  }, []);

  return null;
};

export const TestCollider = ({
  ready,
  ...rest
}: { ready: (collider: Collider) => void } & Pick<CuboidColliderProps, "args"> &
  Partial<CuboidColliderProps>) => {
  const ref = useRef<Collider>(null!);

  useEffect(() => {
    ready(ref.current);
  }, []);

  return <CuboidCollider ref={ref} {...rest} />;
};

export const createCollider = async (props: CuboidColliderProps) => {
  let resolveReady!: (collider: Collider) => void;
  const readyPromise = new Promise<Collider>((resolve) => {
    resolveReady = resolve;
  });
  await ReactThreeTestRenderer.create(
    <Physics>
      <TestCollider {...props} ready={resolveReady} />
    </Physics>
  );
  const collider = await readyPromise;
  await ReactThreeTestRenderer.act(async () => {});
  return collider;
};

export const TestRigidBody = ({
  ready,
  ...rest
}: { ready?: (rigidBody: RapierRigidBody) => void } & RigidBodyProps) => {
  const ref = useRef<RapierRigidBody>(null);

  useEffect(() => {
    if (ref.current) ready?.(ref.current);
  }, []);

  return (
    <RigidBody ref={ref} {...rest}>
      <CuboidCollider args={[1, 1, 1]} />
    </RigidBody>
  );
};

export const createRigidBody = async (props: RigidBodyProps) => {
  let resolveReady!: (rigidBody: RapierRigidBody) => void;
  const readyPromise = new Promise<RapierRigidBody>((resolve) => {
    resolveReady = resolve;
  });
  await ReactThreeTestRenderer.create(
    <Physics>
      <TestRigidBody {...props} ready={resolveReady} />
    </Physics>
  );
  const rb = await readyPromise;
  await ReactThreeTestRenderer.act(async () => {});
  return rb;
};

const Mounter = ({
  ready
}: {
  ready: (step: (num: number) => void) => void;
}) => {
  const { step } = useRapier();

  useEffect(() => {
    ready(step);
  }, []);

  return null;
};

export const awaitReady = async (children: ReactNode) => {
  let resolveReady!: (step: (num: number) => void) => void;
  const readyPromise = new Promise<(num: number) => void>((resolve) => {
    resolveReady = resolve;
  });

  await ReactThreeTestRenderer.create(
    <Physics paused>
      {children}
      <Mounter ready={resolveReady} />
    </Physics>
  );

  const step = await readyPromise;
  await ReactThreeTestRenderer.act(async () => {});

  return step;
};

export const RapierContextCatcher = ({
  callback
}: {
  callback: (obj: ReturnType<typeof useRapier>) => void;
}) => {
  const rapierContext = useRapier();

  useEffect(() => {
    callback(rapierContext);
  }, []);

  return null;
};

export const getScenePositions = (
  renderer: Awaited<ReturnType<typeof ReactThreeTestRenderer.create>>
) => renderer.scene.children.map((c: any) => c.instance.position);

import { renderHook } from "@testing-library/react"; // v14.0.0
import { Mock, vitest } from "vitest";

// This suppresses console.error from cluttering the test output.
export const supressConsoleError = () => {
  vitest.spyOn(console, "error").mockImplementation(() => {});
};

export const restoreConsoleError = () => {
  if ((console.error as Mock).mockRestore !== undefined) {
    (console.error as Mock).mockRestore();
  }
};

export const renderHookWithErrors = (hook: () => void) => {
  supressConsoleError();
  try {
    renderHook(hook);
  } finally {
    restoreConsoleError();
  }
};
