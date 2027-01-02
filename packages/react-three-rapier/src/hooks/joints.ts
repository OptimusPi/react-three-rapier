import {
  FixedImpulseJoint,
  ImpulseJoint,
  PrismaticImpulseJoint,
  RevoluteImpulseJoint,
  RopeImpulseJoint,
  SphericalImpulseJoint,
  SpringImpulseJoint
} from "@pinkaphant/rapier3d-simd-compat";
import { RefObject, useEffect, useRef } from "react";
import {
  FixedJointParams,
  ImpulseJointOptions,
  PrismaticJointParams,
  RapierRigidBody,
  RevoluteJointParams,
  RopeJointParams,
  SphericalJointParams,
  SpringJointParams,
  UseImpulseJoint,
  useRapier
} from "..";
import {
  vector3ToRapierVector,
  quaternionToRapierQuaternion
} from "../utils/utils";

import type Rapier from "@pinkaphant/rapier3d-simd-compat";
import { useImperativeInstance } from "./use-imperative-instance";

/**
 * @internal
 */
export const useImpulseJoint = <JointType extends ImpulseJoint>(
  body1: RefObject<RapierRigidBody>,
  body2: RefObject<RapierRigidBody>,
  params: Rapier.JointData,
  options?: ImpulseJointOptions
) => {
  const { world, jointEvents } = useRapier();
  const jointRef = useRef<JointType | undefined>(undefined);
  const onBreakRef = useRef(options?.onBreak);
  onBreakRef.current = options?.onBreak;

  const breakForce = options?.breakForce;
  const breakTorque = options?.breakTorque;
  const contactsEnabled = options?.contactsEnabled;

  useImperativeInstance(
    () => {
      if (body1.current && body2.current) {
        const newJoint = world.createImpulseJoint(
          params,
          body1.current,
          body2.current,
          true
        ) as JointType;

        if (contactsEnabled !== undefined) {
          newJoint.setContactsEnabled(contactsEnabled);
        }
        if (breakForce !== undefined) {
          newJoint.setBreakForce(breakForce);
        }
        if (breakTorque !== undefined) {
          newJoint.setBreakTorque(breakTorque);
        }
        jointEvents.set(newJoint.handle, (payload) => {
          onBreakRef.current?.(payload);
        });

        jointRef.current = newJoint;

        return newJoint;
      }
    },
    (joint) => {
      if (joint) {
        jointEvents.delete(joint.handle);
        jointRef.current = undefined;
        if (world.getImpulseJoint(joint.handle)) {
          world.removeImpulseJoint(joint, true);
        }
      }
    },
    []
  );

  useEffect(() => {
    const joint = jointRef.current;
    if (!joint) return;
    if (contactsEnabled !== undefined) {
      joint.setContactsEnabled(contactsEnabled);
    }
    if (breakForce !== undefined) {
      joint.setBreakForce(breakForce);
    }
    if (breakTorque !== undefined) {
      joint.setBreakTorque(breakTorque);
    }
  }, [contactsEnabled, breakForce, breakTorque]);

  return jointRef;
};

/**
 * A fixed joint ensures that two rigid-bodies don't move relative to each other.
 * Fixed joints are characterized by one local frame (represented by an isometry) on each rigid-body.
 * The fixed-joint makes these frames coincide in world-space.
 *
 * @category Hooks - Joints
 */
export const useFixedJoint: UseImpulseJoint<
  FixedJointParams,
  FixedImpulseJoint
> = (
  body1,
  body2,
  [body1Anchor, body1LocalFrame, body2Anchor, body2LocalFrame],
  options
) => {
  const { rapier } = useRapier();

  return useImpulseJoint<FixedImpulseJoint>(
    body1,
    body2,
    rapier.JointData.fixed(
      vector3ToRapierVector(body1Anchor),
      quaternionToRapierQuaternion(body1LocalFrame),
      vector3ToRapierVector(body2Anchor),
      quaternionToRapierQuaternion(body2LocalFrame)
    ),
    options
  );
};

/**
 * The spherical joint ensures that two points on the local-spaces of two rigid-bodies always coincide (it prevents any relative
 * translational motion at this points). This is typically used to simulate ragdolls arms, pendulums, etc.
 * They are characterized by one local anchor on each rigid-body. Each anchor represents the location of the
 * points that need to coincide on the local-space of each rigid-body.
 *
 * @category Hooks - Joints
 */
export const useSphericalJoint: UseImpulseJoint<
  SphericalJointParams,
  SphericalImpulseJoint
> = (body1, body2, [body1Anchor, body2Anchor], options) => {
  const { rapier } = useRapier();

  return useImpulseJoint<SphericalImpulseJoint>(
    body1,
    body2,
    rapier.JointData.spherical(
      vector3ToRapierVector(body1Anchor),
      vector3ToRapierVector(body2Anchor)
    ),
    options
  );
};

/**
 * The revolute joint prevents any relative movement between two rigid-bodies, except for relative
 * rotations along one axis. This is typically used to simulate wheels, fans, etc.
 * They are characterized by one local anchor as well as one local axis on each rigid-body.
 *
 * @category Hooks - Joints
 */
export const useRevoluteJoint: UseImpulseJoint<
  RevoluteJointParams,
  RevoluteImpulseJoint
> = (body1, body2, [body1Anchor, body2Anchor, axis, limits], options) => {
  const { rapier } = useRapier();

  const params = rapier.JointData.revolute(
    vector3ToRapierVector(body1Anchor),
    vector3ToRapierVector(body2Anchor),
    vector3ToRapierVector(axis)
  );

  if (limits) {
    params.limitsEnabled = true;
    params.limits = limits;
  }

  return useImpulseJoint<RevoluteImpulseJoint>(body1, body2, params, options);
};

/**
 * The prismatic joint prevents any relative movement between two rigid-bodies, except for relative translations along one axis.
 * It is characterized by one local anchor as well as one local axis on each rigid-body. In 3D, an optional
 * local tangent axis can be specified for each rigid-body.
 *
 * @category Hooks - Joints
 */
export const usePrismaticJoint: UseImpulseJoint<
  PrismaticJointParams,
  PrismaticImpulseJoint
> = (body1, body2, [body1Anchor, body2Anchor, axis, limits], options) => {
  const { rapier } = useRapier();

  const params = rapier.JointData.prismatic(
    vector3ToRapierVector(body1Anchor),
    vector3ToRapierVector(body2Anchor),
    vector3ToRapierVector(axis)
  );

  if (limits) {
    params.limitsEnabled = true;
    params.limits = limits;
  }

  return useImpulseJoint<PrismaticImpulseJoint>(body1, body2, params, options);
};

/**
 * The rope joint limits the max distance between two bodies.
 * @category Hooks - Joints
 */
export const useRopeJoint: UseImpulseJoint<
  RopeJointParams,
  RopeImpulseJoint
> = (body1, body2, [body1Anchor, body2Anchor, length], options) => {
  const { rapier } = useRapier();

  const vBody1Anchor = vector3ToRapierVector(body1Anchor);
  const vBody2Anchor = vector3ToRapierVector(body2Anchor);

  const params = rapier.JointData.rope(length, vBody1Anchor, vBody2Anchor);

  return useImpulseJoint<RopeImpulseJoint>(body1, body2, params, options);
};

/**
 * The spring joint applies a force proportional to the distance between two objects.
 * @category Hooks - Joints
 */
export const useSpringJoint: UseImpulseJoint<
  SpringJointParams,
  SpringImpulseJoint
> = (
  body1,
  body2,
  [body1Anchor, body2Anchor, restLength, stiffness, damping],
  options
) => {
  const { rapier } = useRapier();

  const vBody1Anchor = vector3ToRapierVector(body1Anchor);
  const vBody2Anchor = vector3ToRapierVector(body2Anchor);

  const params = rapier.JointData.spring(
    restLength,
    stiffness,
    damping,
    vBody1Anchor,
    vBody2Anchor
  );

  return useImpulseJoint<SpringImpulseJoint>(body1, body2, params, options);
};
