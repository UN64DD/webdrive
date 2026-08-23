import RAPIER from "@dimforge/rapier3d-compat";

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/** World gravity in m/s². Slightly stronger than real gravity for snappier game feel. */
export const GRAVITY = -23.5;

/**
 * Thin abstraction over the Rapier physics world.
 * All Rapier-specific creation goes through this class so gameplay code
 * never touches the raw API directly.
 */
export class PhysicsWorld {
  private world: RAPIER.World | null = null;

  async init(): Promise<void> {
    await RAPIER.init();
    this.world = new RAPIER.World({ x: 0, y: GRAVITY, z: 0 });
    this.world.timestep = FIXED_TIMESTEP;
  }

  /** Raw world access for advanced use cases. Throws if physics was not initialized. */
  get raw(): RAPIER.World {
    if (!this.world) throw new Error("PhysicsWorld.init() must be awaited before use");
    return this.world;
  }

  step(): void {
    this.raw.step();
  }

  createStaticBox(
    center: Vec3,
    halfExtents: Vec3,
    options: { rotation?: RAPIER.Rotation; friction?: number } = {}
  ): RAPIER.RigidBody {
    const desc = RAPIER.ColliderDesc.cuboid(halfExtents.x, halfExtents.y, halfExtents.z)
      .setFriction(options.friction ?? 0.9);
    if (options.rotation) desc.setRotation(options.rotation);
    const body = this.raw.createRigidBody(
      RAPIER.RigidBodyDesc.fixed().setTranslation(center.x, center.y, center.z)
    );
    this.raw.createCollider(desc, body);
    return body;
  }

  createStaticCylinder(center: Vec3, halfHeight: number, radius: number): RAPIER.RigidBody {
    const body = this.raw.createRigidBody(
      RAPIER.RigidBodyDesc.fixed().setTranslation(center.x, center.y, center.z)
    );
    this.raw.createCollider(RAPIER.ColliderDesc.cylinder(halfHeight, radius).setFriction(0.9), body);
    return body;
  }

  createKinematicBody(center: Vec3): RAPIER.RigidBody {
    return this.raw.createRigidBody(
      RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(center.x, center.y, center.z)
    );
  }

  createCharacterBody(
    center: Vec3,
    halfHeight: number,
    radius: number
  ): { body: RAPIER.RigidBody; collider: RAPIER.Collider } {
    const body = this.createKinematicBody(center);
    const collider = this.raw.createCollider(
      RAPIER.ColliderDesc.capsule(halfHeight, radius).setFriction(0.2),
      body
    );
    return { body, collider };
  }

  createCharacterController(offset: number): RAPIER.KinematicCharacterController {
    return this.raw.createCharacterController(offset);
  }

  dispose(): void {
    this.world?.free();
    this.world = null;
  }
}

/** Fixed simulation timestep in seconds. */
export const FIXED_TIMESTEP = 1 / 60;
