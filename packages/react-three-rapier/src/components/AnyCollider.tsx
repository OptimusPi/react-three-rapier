import { Collider } from "@pinkaphant/rapier3d-simd-compat";
import React, {
  ForwardedRef,
  memo,
  ReactNode,
  Ref,
  useEffect,
  useMemo,
  useRef
} from "react";
import { Object3D } from "three";
import { useRapier } from "../hooks/hooks";
import { useForwardedRef } from "../hooks/use-forwarded-ref";
import { useImperativeInstance } from "../hooks/use-imperative-instance";
import {
  BallArgs,
  CapsuleArgs,
  ColliderOptions,
  ConeArgs,
  ConvexHullArgs,
  ConvexMeshArgs,
  CuboidArgs,
  CylinderArgs,
  HalfSpaceArgs,
  HeightfieldArgs,
  PolylineArgs,
  RoundConeArgs,
  RoundConvexHullArgs,
  RoundConvexMeshArgs,
  RoundCuboidArgs,
  RoundCylinderArgs,
  RoundTriangleArgs,
  SegmentArgs,
  TaperedCapsuleArgs,
  TaperedCylinderArgs,
  RoundTaperedCylinderArgs,
  ScaledTaperedCapsuleArgs,
  ScaledTaperedCylinderArgs,
  EllipsoidArgs,
  TriangleArgs,
  TrimeshArgs,
  VoxelsArgs
} from "../types";
import { vec3 } from "../utils/three-object-helpers";
import {
  cleanRigidBodyPropsForCollider,
  createColliderFromOptions,
  createColliderState,
  getActiveCollisionEventsFromProps,
  immutableColliderOptions,
  useColliderEvents,
  useUpdateColliderOptions
} from "../utils/utils-collider";
import { useRigidBodyContext } from "./RigidBody";

export interface ColliderProps extends ColliderOptions<any> {
  children?: ReactNode;
  ref?: Ref<Collider>;
}

/**
 * A collider is a shape that can be attached to a rigid body to define its physical properties.
 * @internal
 */
export const AnyCollider = memo((props: ColliderProps) => {
  const { children, position, rotation, quaternion, scale, name } = props;
  const { world, colliderEvents, colliderStates } = useRapier();
  const rigidBodyContext = useRigidBodyContext();
  const colliderRef = useForwardedRef(props.ref);
  const objectRef = useRef<Object3D>(null);

  // We spread the props out here to make sure that the ref is updated when the props change.
  const immutablePropArray = immutableColliderOptions.flatMap((key) =>
    // Array.isArray(props[key]) ? [...props[key]] : props[key]
    Array.isArray(props[key]) ? props[key] : [props[key]]
  );

  const getInstance = useImperativeInstance(
    () => {
      const worldScale = objectRef.current!.getWorldScale(vec3());

      const collider = createColliderFromOptions(
        props,
        world,
        worldScale,
        rigidBodyContext?.getRigidBody
      );

      if (typeof props.ref == "function") {
        props.ref(collider);
      }
      colliderRef.current = collider;

      return collider;
    },
    (collider) => {
      if (world.getCollider(collider.handle)) {
        world.removeCollider(collider, true);
      }
    },
    [...immutablePropArray, rigidBodyContext]
  );

  useEffect(() => {
    const collider = getInstance();

    colliderStates.set(
      collider.handle,
      createColliderState(
        collider,
        objectRef.current!,
        rigidBodyContext?.ref.current
      )
    );

    return () => {
      colliderStates.delete(collider.handle);
    };
  }, [getInstance]);

  const mergedProps = useMemo(() => {
    return {
      ...cleanRigidBodyPropsForCollider(rigidBodyContext?.options),
      ...props
    };
  }, [props, rigidBodyContext?.options]);

  useUpdateColliderOptions(getInstance, mergedProps, colliderStates);
  useColliderEvents(
    getInstance,
    mergedProps,
    colliderEvents,
    getActiveCollisionEventsFromProps(rigidBodyContext?.options)
  );

  return (
    <object3D
      position={position}
      rotation={rotation}
      quaternion={quaternion}
      scale={scale}
      ref={objectRef}
      name={name}
    >
      {children}
    </object3D>
  );
});

export type ColliderOptionsRequiredArgs<T extends unknown[]> = Omit<
  ColliderOptions<T>,
  "args"
> & {
  args: T;
  children?: ReactNode;
};

export type CuboidColliderProps = ColliderOptionsRequiredArgs<CuboidArgs>;

/**
 * A cuboid collider shape
 * @category Colliders
 */
export const CuboidCollider = (
  props: CuboidColliderProps & { ref?: Ref<Collider> }
) => {
  return <AnyCollider {...props} shape="cuboid" />;
};
CuboidCollider.displayName = "CuboidCollider";

export type RoundCuboidColliderProps =
  ColliderOptionsRequiredArgs<RoundCuboidArgs>;

/**
 * A round cuboid collider shape
 * @category Colliders
 */
export const RoundCuboidCollider = (
  props: RoundCuboidColliderProps & { ref?: Ref<Collider> }
) => <AnyCollider {...props} shape="roundCuboid" />;
RoundCuboidCollider.displayName = "RoundCuboidCollider";

export type BallColliderProps = ColliderOptionsRequiredArgs<BallArgs>;
/**
 * A ball collider shape
 * @category Colliders
 */
export const BallCollider = (
  props: BallColliderProps & { ref?: Ref<Collider> }
) => <AnyCollider {...props} shape="ball" />;
BallCollider.displayName = "BallCollider";

export type CapsuleColliderProps = ColliderOptionsRequiredArgs<CapsuleArgs>;

/**
 * A capsule collider shape
 * @category Colliders
 */
export const CapsuleCollider = (
  props: CapsuleColliderProps & { ref?: Ref<Collider> }
) => <AnyCollider {...props} shape="capsule" />;
CapsuleCollider.displayName = "CapsuleCollider";

export type HeightfieldColliderProps =
  ColliderOptionsRequiredArgs<HeightfieldArgs>;

/**
 * A heightfield collider shape
 * @category Colliders
 */
export const HeightfieldCollider = (
  props: HeightfieldColliderProps & { ref?: Ref<Collider> }
) => <AnyCollider {...props} shape="heightfield" />;
HeightfieldCollider.displayName = "HeightfieldCollider";

export type TrimeshColliderProps = ColliderOptionsRequiredArgs<TrimeshArgs>;
/**
 * A trimesh collider shape
 * @category Colliders
 */
export const TrimeshCollider = (
  props: TrimeshColliderProps & { ref?: Ref<Collider> }
) => <AnyCollider {...props} shape="trimesh" />;
TrimeshCollider.displayName = "TrimeshCollider";

export type ConeColliderProps = ColliderOptionsRequiredArgs<ConeArgs>;

/**
 * A cone collider shape
 * @category Colliders
 */
export const ConeCollider = (
  props: ConeColliderProps & { ref?: Ref<Collider> }
) => <AnyCollider {...props} shape="cone" />;
ConeCollider.displayName = "ConeCollider";

export type RoundConeColliderProps = ColliderOptionsRequiredArgs<RoundConeArgs>;

/**
 * A round cone collider shape
 * @category Colliders
 */
export const RoundConeCollider = (
  props: RoundConeColliderProps & { ref?: Ref<Collider> }
) => <AnyCollider {...props} shape="roundCone" />;
RoundConeCollider.displayName = "RoundConeCollider";

export type CylinderColliderProps = ColliderOptionsRequiredArgs<CylinderArgs>;

/**
 * A cylinder collider shape
 * @category Colliders
 */
export const CylinderCollider = (
  props: CylinderColliderProps & { ref?: Ref<Collider> }
) => <AnyCollider {...props} shape="cylinder" />;
CylinderCollider.displayName = "CylinderCollider";

export type RoundCylinderColliderProps =
  ColliderOptionsRequiredArgs<RoundCylinderArgs>;

/**
 * A round cylinder collider shape
 * @category Colliders
 */
export const RoundCylinderCollider = (
  props: RoundCylinderColliderProps & { ref?: Ref<Collider> }
) => <AnyCollider {...props} shape="roundCylinder" />;
RoundCylinderCollider.displayName = "RoundCylinderCollider";

export type TaperedCylinderColliderProps =
  ColliderOptionsRequiredArgs<TaperedCylinderArgs>;

/**
 * A tapered cylinder (circular frustum) collider shape
 * @category Colliders
 */
export const TaperedCylinderCollider = (
  props: TaperedCylinderColliderProps & { ref?: Ref<Collider> }
) => <AnyCollider {...props} shape="taperedCylinder" />;
TaperedCylinderCollider.displayName = "TaperedCylinderCollider";

export type RoundTaperedCylinderColliderProps =
  ColliderOptionsRequiredArgs<RoundTaperedCylinderArgs>;
export const RoundTaperedCylinderCollider = (
  props: RoundTaperedCylinderColliderProps & { ref?: Ref<Collider> }
) => <AnyCollider {...props} shape="roundTaperedCylinder" />;
RoundTaperedCylinderCollider.displayName = "RoundTaperedCylinderCollider";

export type ScaledTaperedCapsuleColliderProps =
  ColliderOptionsRequiredArgs<ScaledTaperedCapsuleArgs>;
export const ScaledTaperedCapsuleCollider = (
  props: ScaledTaperedCapsuleColliderProps & { ref?: Ref<Collider> }
) => <AnyCollider {...props} shape="scaledTaperedCapsule" />;
ScaledTaperedCapsuleCollider.displayName = "ScaledTaperedCapsuleCollider";

export type ScaledTaperedCylinderColliderProps =
  ColliderOptionsRequiredArgs<ScaledTaperedCylinderArgs>;
export const ScaledTaperedCylinderCollider = (
  props: ScaledTaperedCylinderColliderProps & { ref?: Ref<Collider> }
) => <AnyCollider {...props} shape="scaledTaperedCylinder" />;
ScaledTaperedCylinderCollider.displayName = "ScaledTaperedCylinderCollider";

export type EllipsoidColliderProps = ColliderOptionsRequiredArgs<EllipsoidArgs>;
export const EllipsoidCollider = (
  props: EllipsoidColliderProps & { ref?: Ref<Collider> }
) => <AnyCollider {...props} shape="ellipsoid" />;
EllipsoidCollider.displayName = "EllipsoidCollider";

export type TaperedCapsuleColliderProps =
  ColliderOptionsRequiredArgs<TaperedCapsuleArgs>;

/**
 * A tapered capsule collider shape
 * @category Colliders
 */
export const TaperedCapsuleCollider = (
  props: TaperedCapsuleColliderProps & { ref?: Ref<Collider> }
) => <AnyCollider {...props} shape="taperedCapsule" />;
TaperedCapsuleCollider.displayName = "TaperedCapsuleCollider";

export type HalfSpaceColliderProps = Omit<
  ColliderOptions<HalfSpaceArgs>,
  "args"
> & {
  args?: HalfSpaceArgs;
  children?: ReactNode;
};

/**
 * An infinite half-space plane collider shape
 * @category Colliders
 */
export const HalfSpaceCollider = (
  props: HalfSpaceColliderProps & { ref?: Ref<Collider> }
) => <AnyCollider {...props} shape="halfSpace" />;
HalfSpaceCollider.displayName = "HalfSpaceCollider";

export type ConvexHullColliderProps =
  ColliderOptionsRequiredArgs<ConvexHullArgs>;

/**
 * A convex hull collider shape
 * @category Colliders
 */
export const ConvexHullCollider = (
  props: ConvexHullColliderProps & { ref?: Ref<Collider> }
) => <AnyCollider {...props} shape="convexHull" />;
ConvexHullCollider.displayName = "ConvexHullCollider";

export type ConvexMeshColliderProps =
  ColliderOptionsRequiredArgs<ConvexMeshArgs>;

/**
 * A convex mesh collider shape
 * @category Colliders
 */
export const ConvexMeshCollider = (
  props: ConvexMeshColliderProps & { ref?: Ref<Collider> }
) => <AnyCollider {...props} shape="convexMesh" />;
ConvexMeshCollider.displayName = "ConvexMeshCollider";

export type RoundConvexHullColliderProps =
  ColliderOptionsRequiredArgs<RoundConvexHullArgs>;

/**
 * A round convex hull collider shape
 * @category Colliders
 */
export const RoundConvexHullCollider = (
  props: RoundConvexHullColliderProps & { ref?: Ref<Collider> }
) => <AnyCollider {...props} shape="roundConvexHull" />;
RoundConvexHullCollider.displayName = "RoundConvexHullCollider";

export type RoundConvexMeshColliderProps =
  ColliderOptionsRequiredArgs<RoundConvexMeshArgs>;

/**
 * A round convex mesh collider shape
 * @category Colliders
 */
export const RoundConvexMeshCollider = (
  props: RoundConvexMeshColliderProps & { ref?: Ref<Collider> }
) => <AnyCollider {...props} shape="roundConvexMesh" />;
RoundConvexMeshCollider.displayName = "RoundConvexMeshCollider";

export type PolylineColliderProps = ColliderOptionsRequiredArgs<PolylineArgs>;

/**
 * A polyline collider shape
 * @category Colliders
 */
export const PolylineCollider = (
  props: PolylineColliderProps & { ref?: Ref<Collider> }
) => <AnyCollider {...props} shape="polyline" />;
PolylineCollider.displayName = "PolylineCollider";

export type SegmentColliderProps = ColliderOptionsRequiredArgs<SegmentArgs>;

/**
 * A line segment collider shape
 * @category Colliders
 */
export const SegmentCollider = (
  props: SegmentColliderProps & { ref?: Ref<Collider> }
) => <AnyCollider {...props} shape="segment" />;
SegmentCollider.displayName = "SegmentCollider";

export type TriangleColliderProps = ColliderOptionsRequiredArgs<TriangleArgs>;

/**
 * A triangle collider shape
 * @category Colliders
 */
export const TriangleCollider = (
  props: TriangleColliderProps & { ref?: Ref<Collider> }
) => <AnyCollider {...props} shape="triangle" />;
TriangleCollider.displayName = "TriangleCollider";

export type RoundTriangleColliderProps =
  ColliderOptionsRequiredArgs<RoundTriangleArgs>;

/**
 * A round triangle collider shape
 * @category Colliders
 */
export const RoundTriangleCollider = (
  props: RoundTriangleColliderProps & { ref?: Ref<Collider> }
) => <AnyCollider {...props} shape="roundTriangle" />;
RoundTriangleCollider.displayName = "RoundTriangleCollider";

export type VoxelsColliderProps = ColliderOptionsRequiredArgs<VoxelsArgs>;

/**
 * A voxels collider shape
 * @category Colliders
 */
export const VoxelsCollider = (
  props: VoxelsColliderProps & { ref?: Ref<Collider> }
) => <AnyCollider {...props} shape="voxels" />;
VoxelsCollider.displayName = "VoxelsCollider";
