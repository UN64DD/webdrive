import * as THREE from "three";
import type { PhysicsWorld } from "../core/Physics";
import type { InteractionSystem } from "../systems/InteractionSystem";
import { CollisionWorld } from "./CollisionWorld";
import { Environment } from "./Environment";

/**
 * Owns everything that exists inside the level: visual environment,
 * static collision and interactive objects. Construction happens once;
 * `update` advances animated objects each frame.
 */
export class World {
  private readonly environment: Environment;
  private readonly collision: CollisionWorld;

  constructor(scene: THREE.Scene, physics: PhysicsWorld) {
    this.collision = new CollisionWorld(physics);
    this.environment = new Environment(scene, physics, this.collision);
  }

  /** Registers all level interactables with the interaction system. */
  registerInteractables(system: InteractionSystem): void {
    for (const item of this.environment.interactables) system.register(item);
  }

  update(dt: number): void {
    for (const item of this.environment.interactables) item.update?.(dt);
  }
}
