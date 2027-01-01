import {
  CoefficientCombineRule,
  Collider,
  ShapeType,
  Vector,
  World
} from "@pinkaphant/rapier3d-simd-compat";
import ReactThreeTestRenderer from "@react-three/test-renderer";
import React, { useEffect, useState } from "react";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  MockInstance,
  vi
} from "vitest";
import { Quaternion, Vector3 } from "three";
import {
  BallCollider,
  EllipsoidCollider,
  RoundTaperedCylinderCollider,
  ScaledTaperedCapsuleCollider,
  ScaledTaperedCylinderCollider,
  ConeCollider,
  CuboidCollider,
  HalfSpaceCollider,
  interactionGroups,
  Physics,
  PolylineCollider,
  RigidBody,
  RoundConeCollider,
  RoundConvexHullCollider,
  RoundCuboidCollider,
  RoundCylinderCollider,
  RoundTriangleCollider,
  SegmentCollider,
  TaperedCapsuleCollider,
  TaperedCylinderCollider,
  TriangleCollider,
  useRapier,
  VoxelsCollider
} from "../src";
import { createCollider } from "./test-utils";

describe("colliders", () => {
  describe("mutable collider options", () => {
    it(`should have sensor property correctly assigned`, async () => {
      for (let value of [true, false, undefined]) {
        const spy = vi.spyOn(Collider.prototype, "setSensor");

        try {
          const collider = await createCollider({
            args: [1, 2, 3],
            sensor: value
          });

          if (value === undefined) {
            expect(collider.isSensor()).to.equal(false);
          } else {
            expect(collider.isSensor()).to.equal(value);
          }

          expect(spy).toBeCalledTimes(1);
          expect(spy.mock.calls[0][0]).to.equal(value);
        } finally {
          spy.mockRestore();
        }
      }
    });

    describe("interaction groups", () => {
      const interactionGroupsValues = [
        interactionGroups([0], [0]),
        interactionGroups([0, 1], [0, 1, 2, 3]),
        interactionGroups([0, 1]),
        interactionGroups(1, [0, 1])
      ];

      it(`should have collisionGroups property correctly assigned`, async () => {
        for (let value of interactionGroupsValues) {
          const spy = vi.spyOn(Collider.prototype, "setCollisionGroups");
          try {
            const collider = await createCollider({
              args: [1, 2, 3],
              collisionGroups: value
            });

            expect(collider.collisionGroups()).to.equal(value);

            expect(spy).toBeCalledTimes(1);
            expect(spy.mock.calls[0][0]).to.equal(value);
          } finally {
            spy.mockRestore();
          }
        }
      });

      it(`should have solverGroups property correctly assigned`, async () => {
        for (let value of interactionGroupsValues) {
          const spy = vi.spyOn(Collider.prototype, "setSolverGroups");
          try {
            const collider = await createCollider({
              args: [1, 2, 3],
              solverGroups: value
            });

            expect(collider.solverGroups()).to.equal(value);

            expect(spy).toBeCalledTimes(1);
            expect(spy.mock.calls[0][0]).to.equal(value);
          } finally {
            spy.mockRestore();
          }
        }
      });
    });

    it(`should have friction property correctly assigned`, async () => {
      for (let value of [1, 2, 5]) {
        const spy = vi.spyOn(Collider.prototype, "setFriction");
        try {
          const collider = await createCollider({
            args: [1, 2, 3],
            friction: value
          });

          expect(collider.friction()).to.equal(value);

          expect(spy).toBeCalledTimes(1);
          expect(spy.mock.calls[0][0]).to.equal(value);
        } finally {
          spy.mockRestore();
        }
      }
    });
    it(`should have frictionCombineRule property correctly assigned`, async () => {
      for (let value of [
        CoefficientCombineRule.Max,
        CoefficientCombineRule.Min,
        CoefficientCombineRule.Multiply,
        CoefficientCombineRule.Average
      ]) {
        const spy = vi.spyOn(Collider.prototype, "setFrictionCombineRule");

        try {
          const collider = await createCollider({
            args: [1, 2, 3],
            frictionCombineRule: value
          });

          expect(collider.frictionCombineRule()).to.equal(value);

          expect(spy).toBeCalledTimes(1);
          expect(spy.mock.calls[0][0]).to.equal(value);
        } finally {
          spy.mockRestore();
        }
      }
    });
    it(`should have restitutionCombineRule property correctly assigned`, async () => {
      for (let value of [
        CoefficientCombineRule.Max,
        CoefficientCombineRule.Min,
        CoefficientCombineRule.Multiply,
        CoefficientCombineRule.Average
      ]) {
        const spy = vi.spyOn(Collider.prototype, "setRestitutionCombineRule");
        try {
          const collider = await createCollider({
            args: [1, 2, 3],
            restitutionCombineRule: value
          });

          expect(collider.restitutionCombineRule()).to.equal(value);

          expect(spy).toBeCalledTimes(1);
          expect(spy.mock.calls[0][0]).to.equal(value);
        } finally {
          spy.mockRestore();
        }
      }
    });
    it(`should have restitution property correctly assigned`, async () => {
      for (let value of [1, 2, 5]) {
        const spy = vi.spyOn(Collider.prototype, "setRestitution");
        try {
          const collider = await createCollider({
            args: [1, 2, 3],
            restitution: value
          });

          expect(collider.restitution()).to.equal(value);

          expect(spy).toBeCalledTimes(1);
          expect(spy.mock.calls[0][0]).to.equal(value);
        } finally {
          spy.mockRestore();
        }
      }
    });
  });

  describe("mass-related", () => {
    let setDensity: ReturnType<typeof vi.spyOn>;
    let setMass: ReturnType<typeof vi.spyOn>;
    let setMassProperties: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
      setDensity = vi.spyOn(Collider.prototype, "setDensity");
      setMass = vi.spyOn(Collider.prototype, "setMass");
      setMassProperties = vi.spyOn(Collider.prototype, "setMassProperties");
    });

    afterEach(() => {
      setDensity.mockRestore();
      setMass.mockRestore();
      setMassProperties.mockRestore();
    });

    describe("should have mass property correctly assigned", async () => {
      const densityAtMass1 = 0.02083333395421505;

      for (let value of [1, 2, 5, undefined]) {
        it(`should work with value ${value}`, async () => {
          const collider = await createCollider({
            args: [1, 2, 3],
            mass: value
          });

          // Calculated with 1 density if undefined.
          const expectedMassValue = value === undefined ? 48 : value;

          expect(collider.mass()).to.eq(expectedMassValue);
          expect(collider.density()).to.approximately(
            densityAtMass1 * expectedMassValue,
            0.000001
          );

          if (value === undefined) {
            expect(setDensity).not.toBeCalled();
            expect(setMass).not.toBeCalled();
            expect(setMassProperties).not.toBeCalled();
          } else {
            expect(setDensity).not.toBeCalled();
            expect(setMass).toBeCalledTimes(1);
            expect(setMass.mock.calls[0][0]).to.equal(expectedMassValue);
            expect(setMassProperties).not.toBeCalled();
          }
        });
      }
    });

    it("should have complex mass properties correctly assigned", async () => {
      const wantedMass = 4;
      const centerOfMass: Vector = { x: 4, y: 5, z: 6 };
      const principalAngularInertia = { x: 0.3, y: 0.2, z: 0.1 };
      const angularInertiaLocalFrame = { w: 1.0, x: 0.0, y: 0.0, z: 0.0 };

      const collider = await createCollider({
        args: [1, 2, 3],
        massProperties: {
          mass: wantedMass,
          centerOfMass: centerOfMass,
          principalAngularInertia: principalAngularInertia,
          angularInertiaLocalFrame: angularInertiaLocalFrame
        }
      });

      expect(collider.mass()).to.eq(wantedMass);
      expect(collider.density()).to.eq(0.0833333358168602);

      expect(setDensity).not.toBeCalled();

      expect(setMass).not.toBeCalled();

      expect(setMassProperties).toBeCalledTimes(1);
      expect(setMassProperties.mock.calls[0][0]).to.equal(wantedMass); // mass
      expect(setMassProperties.mock.calls[0][1]).to.deep.equal(centerOfMass);
      expect(setMassProperties.mock.calls[0][2]).to.deep.equal(
        principalAngularInertia
      );
      expect(setMassProperties.mock.calls[0][3]).to.deep.equal(
        angularInertiaLocalFrame
      );
    });

    it("should have density property correctly assigned", async () => {
      const collider = await createCollider({
        args: [1, 2, 3],
        density: 1
      });

      expect(collider.mass()).to.eq(48);
      expect(collider.density()).to.eq(1);

      expect(setDensity).toBeCalledTimes(1);
      expect(setMass).not.toBeCalled();
      expect(setMassProperties).not.toBeCalled();
    });
  });

  describe("refs", () => {
    it("should be able to get ref to collider", async () => {
      const collider = await createCollider({ args: [1, 2, 3] });
      expect(collider).toBeInstanceOf(Collider);
    });
  });

  describe("mounting and unmounting", () => {
    it("should mount and unmount a colliders and rigidbodies", async () => {
      type TestSceneResult = {
        world: World;
        step: (delta: number) => void;
        setShowCollider: (flag: boolean) => void;
        setShowRigidBody: (flag: boolean) => void;
      };

      const TestScene = ({
        onMount
      }: {
        onMount: (result: TestSceneResult) => void;
      }) => {
        const { world, step } = useRapier();
        const [showCollider, setShowCollider] = useState(false);
        const [showRigidBody, setShowRigidBody] = useState(false);

        useEffect(() => {
          onMount({
            step,
            world,
            setShowCollider,
            setShowRigidBody
          });
        }, []);

        return (
          <group>
            {showRigidBody && (
              <RigidBody>
                <CuboidCollider args={[1, 1, 1]} />
                <CuboidCollider args={[1, 1, 1]} position={[1, 1, 1]} />
              </RigidBody>
            )}
            {showCollider && <ConeCollider args={[1, 2]} />}
          </group>
        );
      };

      let resolveMount!: (res: TestSceneResult) => void;
      const mountPromise = new Promise<TestSceneResult>((resolve) => {
        resolveMount = resolve;
      });
      await ReactThreeTestRenderer.create(
        <Physics paused>
          <TestScene onMount={resolveMount} />
        </Physics>
      );
      const { world, step, setShowCollider, setShowRigidBody } =
        await mountPromise;
      await ReactThreeTestRenderer.act(async () => {});

      expect(world.colliders.len()).to.equal(0);

      await ReactThreeTestRenderer.act(async () => {
        step(1 / 60);
        setShowCollider(true);
      });

      expect(world.colliders.len()).to.equal(1);
      expect(world.bodies.len()).to.equal(0);

      await ReactThreeTestRenderer.act(async () => {
        step(1 / 60);
        setShowRigidBody(true);
      });

      expect(world.colliders.len()).to.equal(3);
      expect(world.bodies.len()).to.equal(1);

      await ReactThreeTestRenderer.act(async () => {
        step(1 / 60);
        setShowCollider(false);
      });

      expect(world.colliders.len()).to.equal(2);
      expect(world.bodies.len()).to.equal(1);

      await ReactThreeTestRenderer.act(async () => {
        step(1 / 60);
        setShowRigidBody(false);
      });

      expect(world.colliders.len()).to.equal(0);
      expect(world.bodies.len()).to.equal(0);
    });
  });

  describe("round collider mass properties (Rapier 0.21 + Parry 0.31 border radius)", () => {
    it("includes border radius in RoundCuboid, RoundCone, RoundCylinder, and RoundConvexHull mass", async () => {
      let bodies: {
        cuboid?: number;
        cone?: number;
        cyl?: number;
        hull?: number;
      } = {};
      const cubeVerts = new Float32Array([
        -1, -1, -1, 1, -1, -1, 1, 1, -1, -1, 1, -1, -1, -1, 1, 1, -1, 1, 1, 1,
        1, -1, 1, 1
      ]);

      const Probe = ({ onDone }: { onDone: () => void }) => {
        const { step } = useRapier();
        const rCuboid = React.useRef<any>(null);
        const rCone = React.useRef<any>(null);
        const rCyl = React.useRef<any>(null);
        const rHull = React.useRef<any>(null);

        useEffect(() => {
          step(1 / 60);
          bodies = {
            cuboid: rCuboid.current?.mass(),
            cone: rCone.current?.mass(),
            cyl: rCyl.current?.mass(),
            hull: rHull.current?.mass()
          };
          onDone();
        }, []);

        return (
          <group>
            <RigidBody ref={rCuboid} colliders={false}>
              <RoundCuboidCollider args={[1, 1, 1, 0.25]} density={1} />
            </RigidBody>
            <RigidBody ref={rCone} colliders={false}>
              <RoundConeCollider args={[0.5, 0.5, 0.2]} density={1} />
            </RigidBody>
            <RigidBody ref={rCyl} colliders={false}>
              <RoundCylinderCollider args={[0.5, 0.5, 0.2]} density={1} />
            </RigidBody>
            <RigidBody ref={rHull} colliders={false}>
              <RoundConvexHullCollider args={[cubeVerts, 0.25]} density={1} />
            </RigidBody>
          </group>
        );
      };

      let resolveDone!: () => void;
      const donePromise = new Promise<void>((resolve) => {
        resolveDone = resolve;
      });
      await ReactThreeTestRenderer.create(
        <Physics paused>
          <Probe onDone={resolveDone} />
        </Physics>
      );
      await donePromise;
      await ReactThreeTestRenderer.act(async () => {});

      // Unrounded 2x2x2 cube has volume 8; with borderRadius=0.25 volume = 8 + 6*(4*0.25) + 12*(pi*0.25^2/4*2) + 4/3*pi*0.25^3 = 14.8508...
      expect(bodies.cuboid).to.be.greaterThan(14.8);
      expect(bodies.hull).to.approximately(bodies.cuboid!, 1e-4);
      // Unrounded cone (h=1, r=0.5) has volume pi*0.25/3 = 0.2618; rounded must include 0.2 border
      expect(bodies.cone).to.be.greaterThan(0.8);
      // Unrounded cylinder (h=1, r=0.5) has volume pi*0.25 = 0.7854; rounded must include 0.2 border
      expect(bodies.cyl).to.be.greaterThan(1.7);
    });
  });

  describe("tapered colliders (TaperedCylinderCollider & TaperedCapsuleCollider)", () => {
    it("mounts TaperedCapsuleCollider and TaperedCylinderCollider with exact closed-form mass and center of mass", async () => {
      let result: {
        wobbyMass?: number;
        wobbyComY?: number;
        frustumMass?: number;
        frustumComY?: number;
      } = {};

      const Probe = ({ onDone }: { onDone: () => void }) => {
        const { step } = useRapier();
        const rWobby = React.useRef<any>(null);
        const rFrustum = React.useRef<any>(null);

        useEffect(() => {
          step(1 / 60);
          result = {
            wobbyMass: rWobby.current?.mass(),
            wobbyComY: rWobby.current?.localCom().y,
            frustumMass: rFrustum.current?.mass(),
            frustumComY: rFrustum.current?.localCom().y
          };
          onDone();
        }, []);

        return (
          <group>
            <RigidBody ref={rWobby} colliders={false}>
              <TaperedCapsuleCollider
                args={[0.5498 * 0.5, 0.389, 0.25]}
                density={1}
              />
            </RigidBody>
            <RigidBody ref={rFrustum} colliders={false}>
              <TaperedCylinderCollider args={[0.5, 0.25, 0.5]} density={1} />
            </RigidBody>
          </group>
        );
      };

      let resolveDone!: () => void;
      const donePromise = new Promise<void>((resolve) => {
        resolveDone = resolve;
      });
      await ReactThreeTestRenderer.create(
        <Physics paused>
          <Probe onDone={resolveDone} />
        </Physics>
      );
      await donePromise;
      await ReactThreeTestRenderer.act(async () => {});

      expect(result.wobbyMass).to.approximately(0.34655557, 1e-5);
      expect(result.wobbyComY).to.approximately(-0.1355377, 1e-5);
      const exactFrustumV =
        (Math.PI * 1.0 * (0.25 * 0.25 + 0.25 * 0.5 + 0.5 * 0.5)) / 3;
      expect(result.frustumMass).to.approximately(exactFrustumV, 1e-5);
      expect(result.frustumComY).to.approximately(3 / 28, 1e-5);
    });
  });

  it("preserves scaled and rounded geometry and independent static friction", async () => {
    const refs = Array.from({ length: 4 }, () => React.createRef<Collider>());
    const renderer = await ReactThreeTestRenderer.create(
      <Physics paused>
        <EllipsoidCollider ref={refs[0]} args={[0.5, 1, 1.5]} density={1} />
        <RoundTaperedCylinderCollider
          ref={refs[1]}
          args={[1, 0.5, 0.25, 0.125]}
          friction={0.1}
          staticFriction={0.9}
        />
        <ScaledTaperedCapsuleCollider
          ref={refs[2]}
          args={[1, 1, 0.5, 1, 2, 3]}
        />
        <ScaledTaperedCylinderCollider
          ref={refs[3]}
          args={[1, 1, 0.5, 1, 2, 3]}
        />
      </Physics>
    );
    try {
      await vi.waitFor(() => expect(refs[3].current).toBeTruthy());
      const [egg, rounded, capsule, cylinder] = refs.map((ref) => ref.current!);
      expect(egg.mass()).toBeCloseTo(Math.PI, 5);
      expect(rounded.shapeType()).toBe(ShapeType.RoundTaperedCylinder);
      expect(rounded.friction()).toBeCloseTo(0.1);
      expect(rounded.staticFriction()).toBeCloseTo(0.9);
      expect(capsule.shapeType()).toBe(ShapeType.ScaledTaperedCapsule);
      expect(cylinder.shapeType()).toBe(ShapeType.ScaledTaperedCylinder);
    } finally {
      await renderer.unmount();
    }
  });

  describe("infinite half-space collider (HalfSpaceCollider)", () => {
    it("mounts HalfSpaceCollider as ShapeType.HalfSpace, catches a falling ball, and respects negative-Y scale", async () => {
      let result: {
        shapeType?: ShapeType;
        ballY?: number;
        flippedNormalY?: number;
      } = {};

      const Probe = ({ onDone }: { onDone: () => void }) => {
        const { step } = useRapier();
        const rPlane = React.useRef<any>(null);
        const rFlipped = React.useRef<any>(null);
        const rBall = React.useRef<any>(null);

        useEffect(() => {
          for (let i = 0; i < 120; i++) step(1 / 60);
          const flippedNormal = rFlipped.current?.shape.normal;
          const flippedRot = rFlipped.current?.rotation();
          const worldFlippedY =
            flippedNormal && flippedRot
              ? new Vector3(
                  flippedNormal.x,
                  flippedNormal.y,
                  flippedNormal.z
                ).applyQuaternion(
                  new Quaternion(
                    flippedRot.x,
                    flippedRot.y,
                    flippedRot.z,
                    flippedRot.w
                  )
                ).y
              : undefined;
          result = {
            shapeType: rPlane.current?.shapeType(),
            ballY: rBall.current?.translation().y,
            flippedNormalY: worldFlippedY
          };
          onDone();
        }, []);

        return (
          <group>
            <RigidBody type="fixed" colliders={false}>
              <HalfSpaceCollider ref={rPlane} />
            </RigidBody>
            <RigidBody type="fixed" colliders={false} position={[0, 100, 0]}>
              <HalfSpaceCollider
                ref={rFlipped}
                args={[{ x: 0, y: 1, z: 0 }]}
                scale={[2, -1, 3]}
              />
            </RigidBody>
            <RigidBody ref={rBall} colliders={false} position={[10, 2, 10]}>
              <BallCollider args={[0.5]} />
            </RigidBody>
          </group>
        );
      };

      let resolveDone!: () => void;
      const donePromise = new Promise<void>((resolve) => {
        resolveDone = resolve;
      });
      await ReactThreeTestRenderer.create(
        <Physics paused gravity={[0, -9.81, 0]}>
          <Probe onDone={resolveDone} />
        </Physics>
      );
      await donePromise;
      await ReactThreeTestRenderer.act(async () => {});

      expect(result.shapeType).to.equal(ShapeType.HalfSpace);
      expect(result.ballY).to.approximately(0.5, 0.02);
      expect(result.flippedNormalY).to.approximately(-1, 1e-6);
    });
  });

  describe("remaining Rapier ShapeType colliders (Segment, Polyline, Triangle, RoundTriangle, Voxels)", () => {
    it("mounts all 5 colliders with matching ShapeTypes and real WASM physics contact", async () => {
      let result: {
        segType?: ShapeType;
        polyType?: ShapeType;
        triType?: ShapeType;
        rTriType?: ShapeType;
        voxType?: ShapeType;
        ballOnTriY?: number;
        ballOnVoxY?: number;
      } = {};

      const polyVerts = new Float32Array([0, 0, 0, 2, 0, 0, 2, 1, 0]);
      const polyIdx = new Uint32Array([0, 1, 1, 2]);
      const voxGrid = new Int32Array([0, 0, 0, 1, 0, 0]);

      const Probe = ({ onDone }: { onDone: () => void }) => {
        const { step } = useRapier();
        const rSeg = React.useRef<any>(null);
        const rPoly = React.useRef<any>(null);
        const rTri = React.useRef<any>(null);
        const rRTri = React.useRef<any>(null);
        const rVox = React.useRef<any>(null);
        const rBallTri = React.useRef<any>(null);
        const rBallVox = React.useRef<any>(null);

        useEffect(() => {
          for (let i = 0; i < 120; i++) step(1 / 60);
          result = {
            segType: rSeg.current?.shapeType(),
            polyType: rPoly.current?.shapeType(),
            triType: rTri.current?.shapeType(),
            rTriType: rRTri.current?.shapeType(),
            voxType: rVox.current?.shapeType(),
            ballOnTriY: rBallTri.current?.translation().y,
            ballOnVoxY: rBallVox.current?.translation().y
          };
          onDone();
        }, []);

        return (
          <group>
            <RigidBody type="fixed" colliders={false} position={[-20, 0, 0]}>
              <SegmentCollider
                ref={rSeg}
                args={[
                  { x: 0, y: 0, z: 0 },
                  { x: 2, y: 0, z: 0 }
                ]}
              />
            </RigidBody>
            <RigidBody type="fixed" colliders={false} position={[-10, 0, 0]}>
              <PolylineCollider ref={rPoly} args={[polyVerts, polyIdx]} />
            </RigidBody>
            <RigidBody type="fixed" colliders={false} position={[0, 0, 0]}>
              <TriangleCollider
                ref={rTri}
                args={[
                  { x: -3, y: 0, z: -3 },
                  { x: 3, y: 0, z: -3 },
                  { x: 0, y: 0, z: 3 }
                ]}
              />
            </RigidBody>
            <RigidBody ref={rBallTri} colliders={false} position={[0, 2, 0]}>
              <BallCollider args={[0.5]} />
            </RigidBody>
            <RigidBody type="fixed" colliders={false} position={[10, 0, 0]}>
              <RoundTriangleCollider
                ref={rRTri}
                args={[
                  { x: -1, y: 0, z: -1 },
                  { x: 1, y: 0, z: -1 },
                  { x: 0, y: 0, z: 1 },
                  0.1
                ]}
              />
            </RigidBody>
            <RigidBody type="fixed" colliders={false} position={[20, 0, 0]}>
              <VoxelsCollider
                ref={rVox}
                args={[voxGrid, { x: 1, y: 1, z: 1 }]}
                scale={[2, 1, 2]}
              />
            </RigidBody>
            <RigidBody ref={rBallVox} colliders={false} position={[21, 3, 1]}>
              <BallCollider args={[0.5]} />
            </RigidBody>
          </group>
        );
      };

      let resolveDone!: () => void;
      const donePromise = new Promise<void>((resolve) => {
        resolveDone = resolve;
      });
      await ReactThreeTestRenderer.create(
        <Physics paused gravity={[0, -9.81, 0]}>
          <Probe onDone={resolveDone} />
        </Physics>
      );
      await donePromise;
      await ReactThreeTestRenderer.act(async () => {});

      expect(result.segType).to.equal(ShapeType.Segment);
      expect(result.polyType).to.equal(ShapeType.Polyline);
      expect(result.triType).to.equal(ShapeType.Triangle);
      expect(result.rTriType).to.equal(ShapeType.RoundTriangle);
      expect(result.voxType).to.equal(ShapeType.Voxels);
      expect(result.ballOnTriY).to.approximately(0.5, 0.02);
      // Voxel cell (0,0,0) scaled by [2,1,2] spans y in [0, 1] -> ball radius 0.5 rests at y = 1.5
      expect(result.ballOnVoxY).to.approximately(1.5, 0.02);
    });
  });
});
