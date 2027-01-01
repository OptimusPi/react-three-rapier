import {
  Collider,
  ColliderDesc,
  ActiveEvents,
  HalfSpace,
  RigidBody,
  World
} from "@pinkaphant/rapier3d-simd-compat";
import { useEffect, useMemo } from "react";
import { BufferGeometry, Euler, Mesh, Object3D, Vector3 } from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ColliderProps, RigidBodyProps } from "..";
import {
  ColliderState,
  ColliderStateMap,
  EventMap
} from "../components/Physics";
import {
  _matrix4,
  _position,
  _rotation,
  _scale,
  _vector3
} from "./shared-objects";
import { ColliderShape, RigidBodyAutoCollider } from "../types";
import { scaleVertices, vectorToTuple } from "./utils";

const toFloat32Array = (arr: ArrayLike<number>): Float32Array =>
  arr instanceof Float32Array ? arr : Float32Array.from(arr);

const toUint32Array = (arr: ArrayLike<number>): Uint32Array =>
  arr instanceof Uint32Array ? arr : Uint32Array.from(arr);

export const scaleColliderArgs = (
  shape: ColliderShape,
  args: (number | ArrayLike<number> | { x: number; y: number; z: number })[],
  scale: Vector3
) => {
  const newArgs = args.slice();

  // Heightfield uses a vector
  if (shape === "heightfield") {
    const s = newArgs[3] as { x: number; y: number; z: number };
    newArgs[3] = {
      x: s.x * scale.x,
      y: s.y * scale.y,
      z: s.z * scale.z
    };

    return newArgs;
  }

  // Trimesh, polyline, and convex shapes scale the vertices
  if (shape === "trimesh" || shape === "polyline" || shape === "convexMesh") {
    newArgs[0] = toFloat32Array(
      scaleVertices(newArgs[0] as ArrayLike<number>, scale)
    );
    if (newArgs[1] != null) {
      newArgs[1] = toUint32Array(newArgs[1] as ArrayLike<number>);
    }
    return newArgs;
  }

  if (shape === "convexHull") {
    newArgs[0] = toFloat32Array(
      scaleVertices(newArgs[0] as ArrayLike<number>, scale)
    );
    return newArgs;
  }

  if (shape === "roundConvexHull") {
    newArgs[0] = toFloat32Array(
      scaleVertices(newArgs[0] as ArrayLike<number>, scale)
    );
    newArgs[1] = (newArgs[1] as number) * scale.x;
    return newArgs;
  }

  if (shape === "roundConvexMesh") {
    newArgs[0] = toFloat32Array(
      scaleVertices(newArgs[0] as ArrayLike<number>, scale)
    );
    newArgs[1] = toUint32Array(newArgs[1] as ArrayLike<number>);
    newArgs[2] = (newArgs[2] as number) * scale.x;
    return newArgs;
  }

  if (shape === "scaledTaperedCylinder" || shape === "scaledTaperedCapsule") {
    return [
      ...newArgs.slice(0, 3),
      (newArgs[3] as number) * scale.x,
      (newArgs[4] as number) * scale.y,
      (newArgs[5] as number) * scale.z
    ];
  }

  if (shape === "roundTaperedCylinder") {
    const r = Math.abs(scale.x);
    if (
      Math.abs(r - Math.abs(scale.y)) > 1e-6 * r ||
      Math.abs(r - Math.abs(scale.z)) > 1e-6 * r
    ) {
      throw new RangeError("Rounded tapered cylinders require uniform scale");
    }
    if (scale.y < 0) [newArgs[1], newArgs[2]] = [newArgs[2], newArgs[1]];
    return newArgs.map((arg) => (arg as number) * r);
  }

  if (shape === "taperedCylinder" || shape === "taperedCapsule") {
    const rScale = 0.5 * (scale.x + scale.z);
    return [
      (newArgs[0] as number) * scale.y,
      (newArgs[1] as number) * rScale,
      (newArgs[2] as number) * rScale
    ];
  }

  if (shape === "segment") {
    const a = newArgs[0] as { x: number; y: number; z: number };
    const b = newArgs[1] as { x: number; y: number; z: number };
    return [
      { x: a.x * scale.x, y: a.y * scale.y, z: a.z * scale.z },
      { x: b.x * scale.x, y: b.y * scale.y, z: b.z * scale.z }
    ];
  }

  if (shape === "triangle" || shape === "roundTriangle") {
    const a = newArgs[0] as { x: number; y: number; z: number };
    const b = newArgs[1] as { x: number; y: number; z: number };
    const c = newArgs[2] as { x: number; y: number; z: number };
    const scaled: (number | { x: number; y: number; z: number })[] = [
      { x: a.x * scale.x, y: a.y * scale.y, z: a.z * scale.z },
      { x: b.x * scale.x, y: b.y * scale.y, z: b.z * scale.z },
      { x: c.x * scale.x, y: c.y * scale.y, z: c.z * scale.z }
    ];
    if (shape === "roundTriangle") {
      scaled.push((newArgs[3] as number) * scale.x);
    }
    return scaled;
  }

  if (shape === "voxels") {
    const centers =
      newArgs[0] instanceof Int32Array
        ? newArgs[0]
        : toFloat32Array(newArgs[0] as ArrayLike<number>);
    const vs = newArgs[1] as { x: number; y: number; z: number };
    return [
      centers,
      { x: vs.x * scale.x, y: vs.y * scale.y, z: vs.z * scale.z }
    ];
  }

  if (shape === "halfSpace") {
    const raw = (newArgs[0] as
      | { x: number; y: number; z: number }
      | undefined) ?? { x: 0, y: 1, z: 0 };
    const sx = Math.abs(scale.x) > 1e-8 ? scale.x : 1;
    const sy = Math.abs(scale.y) > 1e-8 ? scale.y : 1;
    const sz = Math.abs(scale.z) > 1e-8 ? scale.z : 1;
    const nx = raw.x / sx;
    const ny = raw.y / sy;
    const nz = raw.z / sz;
    const len = Math.hypot(nx, ny, nz);
    return [
      len > 1e-8
        ? { x: nx / len, y: ny / len, z: nz / len }
        : { x: 0, y: 1, z: 0 }
    ];
  }

  // Primitive numeric shapes
  const scaleArray = [scale.x, scale.y, scale.z, scale.x, scale.x];
  return newArgs.map((arg, index) => scaleArray[index] * (arg as number));
};

export const createColliderFromOptions = (
  options: ColliderProps,
  world: World,
  scale: Vector3,
  getRigidBody?: () => RigidBody
) => {
  const scaledArgs = scaleColliderArgs(
    options.shape!,
    options.args ?? [],
    scale
  );
  if (options.shape === "halfSpace") {
    const normal = scaledArgs[0] as { x: number; y: number; z: number };
    return world.createCollider(
      new ColliderDesc(new HalfSpace(normal)),
      getRigidBody?.()
    );
  }
  // @ts-ignore
  const desc = ColliderDesc[options.shape!](...scaledArgs);

  return world.createCollider(desc!, getRigidBody?.());
};

type ImmutableColliderOptions = (keyof ColliderProps)[];

export const immutableColliderOptions: ImmutableColliderOptions = [
  "shape",
  "args"
];

type MutableColliderOptions = {
  [key in keyof ColliderProps]: (
    collider: Collider,
    value: Exclude<ColliderProps[key], undefined>,
    options: ColliderProps
  ) => void;
};

const massPropertiesConflictError =
  "Please pick ONLY ONE of the `density`, `mass` and `massProperties` options.";

type MassPropertiesType = "mass" | "massProperties" | "density";
const setColliderMassOptions = (
  collider: Collider,
  options: Pick<ColliderProps, MassPropertiesType>
) => {
  if (options.density !== undefined) {
    if (options.mass !== undefined || options.massProperties !== undefined) {
      throw new Error(massPropertiesConflictError);
    }
    collider.setDensity(options.density);

    return;
  }

  if (options.mass !== undefined) {
    if (options.massProperties !== undefined) {
      throw new Error(massPropertiesConflictError);
    }

    collider.setMass(options.mass);
    return;
  }

  if (options.massProperties !== undefined) {
    collider.setMassProperties(
      options.massProperties.mass,
      options.massProperties.centerOfMass,
      options.massProperties.principalAngularInertia,
      options.massProperties.angularInertiaLocalFrame
    );
  }
};

const mutableColliderOptions: MutableColliderOptions = {
  sensor: (collider, value: boolean) => {
    collider.setSensor(value);
  },
  collisionGroups: (collider, value: number) => {
    collider.setCollisionGroups(value);
  },
  solverGroups: (collider, value: number) => {
    collider.setSolverGroups(value);
  },
  staticFriction: (collider, value: number) => {
    collider.setStaticFriction(value);
  },
  friction: (collider, value: number) => {
    collider.setFriction(value);
  },
  frictionCombineRule: (collider, value) => {
    collider.setFrictionCombineRule(value);
  },
  restitution: (collider, value: number) => {
    collider.setRestitution(value);
  },
  restitutionCombineRule: (collider, value) => {
    collider.setRestitutionCombineRule(value);
  },
  activeCollisionTypes: (collider, value: number) => {
    collider.setActiveCollisionTypes(value);
  },
  contactSkin: (collider, value: number) => {
    collider.setContactSkin(value);
  },
  // To make sure the options all mutable options are listed
  quaternion: () => {},
  position: () => {},
  rotation: () => {},
  scale: () => {}
};

const mutableColliderOptionKeys = Object.keys(
  mutableColliderOptions
) as (keyof ColliderProps)[];

export const setColliderOptions = (
  collider: Collider,
  options: ColliderProps,
  states: ColliderStateMap
) => {
  const state = states.get(collider.handle);

  if (state) {
    // Update collider position based on the object's position
    const parentWorldScale = state.object.parent!.getWorldScale(_vector3);
    const parentInvertedWorldMatrix = state.worldParent?.matrixWorld
      .clone()
      .invert();

    state.object.updateWorldMatrix(true, false);

    _matrix4.copy(state.object.matrixWorld);

    if (parentInvertedWorldMatrix) {
      _matrix4.premultiply(parentInvertedWorldMatrix);
    }

    _matrix4.decompose(_position, _rotation, _scale);

    if (collider.parent()) {
      collider.setTranslationWrtParent({
        x: _position.x * parentWorldScale.x,
        y: _position.y * parentWorldScale.y,
        z: _position.z * parentWorldScale.z
      });
      collider.setRotationWrtParent(_rotation);
    } else {
      collider.setTranslation({
        x: _position.x * parentWorldScale.x,
        y: _position.y * parentWorldScale.y,
        z: _position.z * parentWorldScale.z
      });
      collider.setRotation(_rotation);
    }

    mutableColliderOptionKeys.forEach((key) => {
      if (key in options) {
        const option = options[key];
        mutableColliderOptions[key]!(
          collider,
          // @ts-ignore Option does not want to fit into the function, but it will
          option,
          options
        );
      }
    });

    // handle mass separately, because the assignments
    // are exclusive.
    setColliderMassOptions(collider, options);
  }
};

export const useUpdateColliderOptions = (
  getCollider: () => Collider,
  props: ColliderProps,
  states: ColliderStateMap
) => {
  // TODO: Improve this, split each prop into its own effect
  const mutablePropsAsFlatArray = useMemo(
    () =>
      mutableColliderOptionKeys.flatMap((key) => {
        return vectorToTuple(props[key as keyof ColliderProps]);
      }),
    [props]
  );

  useEffect(() => {
    const collider = getCollider();
    setColliderOptions(collider, props, states);
  }, [
    ...mutablePropsAsFlatArray,
    props.density,
    props.mass,
    props.massProperties,
    getCollider
  ]);
};

const isChildOfMeshCollider = (child: Mesh) => {
  let flag = false;
  child.traverseAncestors((a) => {
    if (a.userData.r3RapierType === "MeshCollider") flag = true;
  });
  return flag;
};

export const createColliderState = (
  collider: Collider,
  object: Object3D,
  rigidBodyObject?: Object3D | null
): ColliderState => {
  return {
    collider,
    worldParent: rigidBodyObject || undefined,
    object
  };
};

const autoColliderMap: Record<string, string> = {
  cuboid: "cuboid",
  ball: "ball",
  hull: "convexHull",
  trimesh: "trimesh"
};

interface CreateColliderPropsFromChildren {
  (options: {
    object: Object3D;
    ignoreMeshColliders: boolean;
    options: RigidBodyProps;
  }): ColliderProps[];
}

export const createColliderPropsFromChildren: CreateColliderPropsFromChildren =
  ({ object, ignoreMeshColliders = true, options }): ColliderProps[] => {
    const childColliderProps: ColliderProps[] = [];

    object.updateWorldMatrix(true, false);
    const invertedParentMatrixWorld = object.matrixWorld.clone().invert();

    const colliderFromChild = (child: Object3D) => {
      if ("isMesh" in child) {
        if (ignoreMeshColliders && isChildOfMeshCollider(child as Mesh)) return;

        const worldScale = child.getWorldScale(_scale);
        const shape = autoColliderMap[
          options.colliders || "cuboid"
        ] as ColliderShape;

        child.updateWorldMatrix(true, false);
        _matrix4
          .copy(child.matrixWorld)
          .premultiply(invertedParentMatrixWorld)
          .decompose(_position, _rotation, _scale);

        const rotationEuler = new Euler().setFromQuaternion(_rotation, "XYZ");

        const { geometry } = child as Mesh;
        const { args, offset } = getColliderArgsFromGeometry(
          geometry,
          options.colliders || "cuboid"
        );

        const colliderProps: ColliderProps = {
          ...cleanRigidBodyPropsForCollider(options),
          args: args,
          shape: shape,
          rotation: [rotationEuler.x, rotationEuler.y, rotationEuler.z],
          position: [
            _position.x + offset.x * worldScale.x,
            _position.y + offset.y * worldScale.y,
            _position.z + offset.z * worldScale.z
          ],
          scale: [worldScale.x, worldScale.y, worldScale.z]
        };

        childColliderProps.push(colliderProps);
      }
    };

    if (options.includeInvisible) {
      object.traverse(colliderFromChild);
    } else {
      object.traverseVisible(colliderFromChild);
    }

    return childColliderProps;
  };

export const getColliderArgsFromGeometry = (
  geometry: BufferGeometry,
  colliders: RigidBodyAutoCollider
): { args: unknown[]; offset: Vector3 } => {
  switch (colliders) {
    case "cuboid":
      {
        geometry.computeBoundingBox();
        const { boundingBox } = geometry;

        const size = boundingBox!.getSize(new Vector3());

        return {
          args: [size.x / 2, size.y / 2, size.z / 2],
          offset: boundingBox!.getCenter(new Vector3())
        };
      }
      break;

    case "ball":
      {
        geometry.computeBoundingSphere();
        const { boundingSphere } = geometry;

        const radius = boundingSphere!.radius;

        return {
          args: [radius],
          offset: boundingSphere!.center
        };
      }
      break;

    case "trimesh":
      {
        const clonedGeometry = geometry.index
          ? geometry.clone()
          : mergeVertices(geometry);

        return {
          args: [
            clonedGeometry.attributes.position.array as Float32Array,
            clonedGeometry.index?.array as Uint32Array
          ],
          offset: new Vector3()
        };
      }
      break;

    case "hull":
      {
        const g = geometry.clone();

        return {
          args: [g.attributes.position.array as Float32Array],
          offset: new Vector3()
        };
      }
      break;
  }

  return { args: [], offset: new Vector3() };
};

export const getActiveCollisionEventsFromProps = (props?: ColliderProps) => {
  return {
    collision: !!(
      props?.onCollisionEnter ||
      props?.onCollisionExit ||
      props?.onIntersectionEnter ||
      props?.onIntersectionExit
    ),
    contactForce: !!props?.onContactForce
  };
};

export const useColliderEvents = (
  getCollider: () => Collider,
  props: ColliderProps,
  events: EventMap,
  /**
   * The RigidBody can pass down active events to the collider without attaching the event listners
   */
  activeEvents: {
    collision?: boolean;
    contactForce?: boolean;
  } = {}
) => {
  const {
    onCollisionEnter,
    onCollisionExit,
    onIntersectionEnter,
    onIntersectionExit,
    onContactForce
  } = props;

  useEffect(() => {
    const collider = getCollider();

    if (collider) {
      const {
        collision: collisionEventsActive,
        contactForce: contactForceEventsActive
      } = getActiveCollisionEventsFromProps(props);

      const hasCollisionEvent = collisionEventsActive || activeEvents.collision;
      const hasContactForceEvent =
        contactForceEventsActive || activeEvents.contactForce;

      if (hasCollisionEvent && hasContactForceEvent) {
        collider.setActiveEvents(
          ActiveEvents.COLLISION_EVENTS | ActiveEvents.CONTACT_FORCE_EVENTS
        );
      } else if (hasCollisionEvent) {
        collider.setActiveEvents(ActiveEvents.COLLISION_EVENTS);
      } else if (hasContactForceEvent) {
        collider.setActiveEvents(ActiveEvents.CONTACT_FORCE_EVENTS);
      }

      events.set(collider.handle, {
        onCollisionEnter,
        onCollisionExit,
        onIntersectionEnter,
        onIntersectionExit,
        onContactForce
      });
    }

    return () => {
      if (collider) {
        events.delete(collider.handle);
      }
    };
  }, [
    onCollisionEnter,
    onCollisionExit,
    onIntersectionEnter,
    onIntersectionExit,
    onContactForce,
    activeEvents
  ]);
};

export const cleanRigidBodyPropsForCollider = (props: RigidBodyProps = {}) => {
  const {
    mass,
    linearDamping,
    angularDamping,
    type,
    onCollisionEnter,
    onCollisionExit,
    onIntersectionEnter,
    onIntersectionExit,
    onContactForce,
    children,
    canSleep,
    ccd,
    gravityScale,
    softCcdPrediction,
    ref,
    ...rest
  } = props;

  return rest;
};
