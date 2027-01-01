import React from "react";
import { expect, it } from "vitest";
import ReactThreeTestRenderer from "@react-three/test-renderer";
import { Physics, type RapierContext } from "../src";
import { UseRapierMounter } from "./test-utils";

it("exposes fixed-mass scaling for KHR3 through useRapier", async () => {
  let ready!: (value: RapierContext) => void;
  const context = new Promise<RapierContext>((resolve) => {
    ready = resolve;
  });
  const renderer = await ReactThreeTestRenderer.create(
    <Physics paused>
      <UseRapierMounter ready={ready} />
    </Physics>
  );
  try {
    const { rapier } = await context;
    // A unit cube of mass 6 has unit moments. Double its X dimension.
    const result = rapier.scaleMassProperties(
      {
        mass: 6,
        centerOfMass: { x: 1, y: 0, z: 0 },
        principalAngularInertia: { x: 1, y: 1, z: 1 },
        angularInertiaLocalFrame: { x: 0, y: 0, z: 0, w: 1 }
      },
      { x: 2, y: 1, z: 1 }
    );
    expect(result.mass).toBe(6);
    expect(result.centerOfMass.x).toBeCloseTo(2);
    const { x, y, z } = result.principalAngularInertia;
    const moments = [x, y, z].sort((a, b) => a - b);
    expect(moments[0]).toBeCloseTo(1);
    expect(moments[1]).toBeCloseTo(2.5);
    expect(moments[2]).toBeCloseTo(2.5);
  } finally {
    await renderer.unmount();
  }
});
