import * as THREE from "three";
import type RAPIER from "@dimforge/rapier3d-compat";
import type { PhysicsWorld, Vec3 } from "../core/Physics";

export interface StaticBoxOptions {
  rotation?: THREE.Quaternion;
  friction?: number;
}

/**
 * Registry of static level collision. Visual meshes are created by the
 * Environment; this class mirrors their colliders into the physics world.
 */
export class CollisionWorld {
  private readonly bodies: object[] = [];

  constructor(private physics: PhysicsWorld) {}

  addStaticBox(center: Vec3, size: Vec3, options: StaticBoxOptions = {}): void {
    const colliderOptions: { rotation?: RAPIER.Rotation; friction?: number } = {};
    if (options.rotation) {
      colliderOptions.rotation = {
        x: options.rotation.x,
        y: options.rotation.y,
        z: options.rotation.z,
        w: options.rotation.w,
      };
    }
    if (options.friction !== undefined) colliderOptions.friction = options.friction;

    this.bodies.push(
      this.physics.createStaticBox(
        center,
        { x: size.x / 2, y: size.y / 2, z: size.z / 2 },
        colliderOptions
      )
    );
  }

  addStaticCylinder(center: Vec3, height: number, radius: number): void {
    this.bodies.push(this.physics.createStaticCylinder(center, height / 2, radius));
  }

  /** Number of registered static bodies (useful for debugging). */
  get count(): number {
    return this.bodies.length;
  }
}
