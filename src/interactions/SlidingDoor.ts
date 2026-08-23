import * as THREE from "three";
import RAPIER from "@dimforge/rapier3d-compat";
import type { PhysicsWorld, Vec3 } from "../core/Physics";
import type { Interactable } from "./Interactable";

const DOOR_THICKNESS = 0.3;
/** Door travel speed in m/s along its slide axis. */
const DOOR_SPEED = 3.2;

interface SlidingDoorOptions {
  size: { width: number; height: number };
  /** Center position of the door while closed. */
  closedCenter: Vec3;
  /** World-space offset applied when fully open (slide axis + distance). */
  openOffset: Vec3;
}

/**
 * A gate panel that slides open/closed between two pillars.
 * Visual mesh and physics collider move together via a kinematic body,
 * so the door physically blocks or frees the passage.
 */
export class SlidingDoor implements Interactable {
  readonly object: THREE.Mesh;
  readonly range = 4;

  private readonly body: RAPIER.RigidBody;
  private readonly closedCenter: Vec3;
  private readonly openCenter: Vec3;
  private progress = 0; // 0 = closed, 1 = open
  private direction = 0; // -1 closing, 0 idle, 1 opening

  constructor(physics: PhysicsWorld, options: SlidingDoorOptions) {
    this.closedCenter = options.closedCenter;
    this.openCenter = {
      x: options.closedCenter.x + options.openOffset.x,
      y: options.closedCenter.y + options.openOffset.y,
      z: options.closedCenter.z + options.openOffset.z,
    };

    const geometry = new THREE.BoxGeometry(options.size.width, options.size.height, DOOR_THICKNESS);
    const material = new THREE.MeshStandardMaterial({
      color: 0xc7a24a,
      metalness: 0.55,
      roughness: 0.45,
    });
    this.object = new THREE.Mesh(geometry, material);
    this.object.castShadow = true;
    this.object.receiveShadow = true;
    this.object.position.set(this.closedCenter.x, this.closedCenter.y, this.closedCenter.z);

    this.body = physics.createKinematicBody(this.closedCenter);
    physics.raw.createCollider(
      RAPIER.ColliderDesc.cuboid(
        options.size.width / 2,
        options.size.height / 2,
        DOOR_THICKNESS / 2
      ).setFriction(0.8),
      this.body
    );
  }

  get prompt(): string {
    return this.progress < 0.5 ? "Open Gate" : "Close Gate";
  }

  canInteract(): boolean {
    return true;
  }

  interact(): void {
    this.direction = this.progress < 0.5 ? 1 : -1;
  }

  update(dt: number): void {
    if (this.direction === 0) return;

    this.progress += this.direction * DOOR_SPEED * dt / this.slideLength();
    this.progress = THREE.MathUtils.clamp(this.progress, 0, 1);

    const x = THREE.MathUtils.lerp(this.closedCenter.x, this.openCenter.x, this.progress);
    const y = THREE.MathUtils.lerp(this.closedCenter.y, this.openCenter.y, this.progress);
    const z = THREE.MathUtils.lerp(this.closedCenter.z, this.openCenter.z, this.progress);

    this.object.position.set(x, y, z);
    this.body.setNextKinematicTranslation({ x, y, z });

    if (this.progress === 0 || this.progress === 1) this.direction = 0;
  }

  private slideLength(): number {
    return Math.hypot(
      this.openCenter.x - this.closedCenter.x,
      this.openCenter.y - this.closedCenter.y,
      this.openCenter.z - this.closedCenter.z
    );
  }
}
