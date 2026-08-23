import type RAPIER from "@dimforge/rapier3d-compat";
import { GRAVITY } from "../core/Physics";
import type { PhysicsWorld, Vec3 } from "../core/Physics";
import type { InputManager } from "../systems/InputManager";
import type { Player } from "./Player";

const degToRad = (degrees: number): number => (degrees * Math.PI) / 180;

/** Extra fall distance below the world before the player is respawned. */
const KILL_Y = -25;
const MAX_FALL_SPEED = 60;
/** Small downward velocity kept while grounded so the controller stays snapped to floors. */
const GROUND_STICK_VELOCITY = -0.6;

/**
 * First-person character controller built on Rapier's
 * KinematicCharacterController: input-driven horizontal movement with
 * smoothing, gravity/jumping and collision resolution against the world.
 */
export class PlayerController {
  private readonly body: RAPIER.RigidBody;
  private readonly collider: RAPIER.Collider;
  private readonly controller: RAPIER.KinematicCharacterController;
  private readonly spawn: Vec3;

  private horizontalVelocity = { x: 0, z: 0 };
  private verticalVelocity = 0;
  private jumpWasHeld = false;

  constructor(
    physics: PhysicsWorld,
    spawn: Vec3,
    private player: Player
  ) {
    this.spawn = { ...spawn };
    const created = physics.createCharacterBody(spawn, player.config.halfHeight, player.config.radius);
    this.body = created.body;
    this.collider = created.collider;

    this.controller = physics.createCharacterController(0.02);
    this.controller.setUp({ x: 0, y: 1, z: 0 });
    this.controller.enableAutostep(0.45, 0.15, false);
    this.controller.enableSnapToGround(0.35);
    this.controller.setMaxSlopeClimbAngle(degToRad(50));
    this.controller.setMinSlopeSlideAngle(degToRad(60));
    this.controller.setApplyImpulsesToDynamicBodies(false);
  }

  /** Advances the character by one fixed physics step. */
  update(dt: number, input: InputManager, yaw: number): void {
    const active = input.locked;
    const jumpHeld = active && input.isKeyDown("Space");
    const sprinting = active && (input.isKeyDown("ShiftLeft") || input.isKeyDown("ShiftRight"));
    const wish = active ? this.readMoveInput(input, yaw) : { x: 0, z: 0 };

    this.updateHorizontal(wish, sprinting, dt);
    this.updateVertical(jumpHeld, dt);

    const translation = { x: this.horizontalVelocity.x * dt, y: this.verticalVelocity * dt, z: this.horizontalVelocity.z * dt };
    this.controller.computeColliderMovement(this.collider, translation);

    const corrected = this.controller.computedMovement();
    this.player.grounded = this.controller.computedGrounded();

    // Cancel upward velocity when bumping a ceiling.
    if (this.verticalVelocity > 0 && corrected.y < translation.y - 1e-4) {
      this.verticalVelocity = 0;
    }
    // Reset downward velocity on landing.
    if (this.player.grounded && this.verticalVelocity < 0) {
      this.verticalVelocity = GROUND_STICK_VELOCITY;
    }

    const position = this.body.translation();
    this.body.setNextKinematicTranslation({
      x: position.x + corrected.x,
      y: position.y + corrected.y,
      z: position.z + corrected.z,
    });

    if (position.y + corrected.y < KILL_Y) {
      this.respawn();
      return;
    }

    this.player.position.x = position.x + corrected.x;
    this.player.position.y = position.y + corrected.y;
    this.player.position.z = position.z + corrected.z;
  }

  respawn(): void {
    this.body.setTranslation(this.spawn, true);
    this.horizontalVelocity.x = 0;
    this.horizontalVelocity.z = 0;
    this.verticalVelocity = 0;
    this.player.position.x = this.spawn.x;
    this.player.position.y = this.spawn.y;
    this.player.position.z = this.spawn.z;
    this.player.velocity.x = 0;
    this.player.velocity.y = 0;
    this.player.velocity.z = 0;
    this.player.grounded = true;
  }

  private readMoveInput(input: InputManager, yaw: number): { x: number; z: number } {
    let forward = 0;
    let strafe = 0;
    if (input.isKeyDown("KeyW")) forward += 1;
    if (input.isKeyDown("KeyS")) forward -= 1;
    if (input.isKeyDown("KeyD")) strafe += 1;
    if (input.isKeyDown("KeyA")) strafe -= 1;

    if (forward === 0 && strafe === 0) return { x: 0, z: 0 };

    // Camera-relative basis: yaw 0 faces -Z in three.js convention.
    const sin = Math.sin(yaw);
    const cos = Math.cos(yaw);
    const dirX = -sin * forward + cos * strafe;
    const dirZ = -cos * forward - sin * strafe;
    const length = Math.hypot(dirX, dirZ);
    return { x: dirX / length, z: dirZ / length };
  }

  private updateHorizontal(wish: { x: number; z: number }, sprinting: boolean, dt: number): void {
    const speed = sprinting ? this.player.config.sprintSpeed : this.player.config.walkSpeed;
    const targetX = wish.x * speed;
    const targetZ = wish.z * speed;

    const accel = this.player.grounded ? this.player.config.groundAccel : this.player.config.airAccel;
    const t = 1 - Math.exp(-accel * dt);
    this.horizontalVelocity.x += (targetX - this.horizontalVelocity.x) * t;
    this.horizontalVelocity.z += (targetZ - this.horizontalVelocity.z) * t;

    this.player.sprinting = sprinting && (wish.x !== 0 || wish.z !== 0);
    this.player.velocity.x = this.horizontalVelocity.x;
    this.player.velocity.z = this.horizontalVelocity.z;
  }

  private updateVertical(jumpHeld: boolean, dt: number): void {
    const jumpPressed = jumpHeld && !this.jumpWasHeld && this.player.grounded;
    this.jumpWasHeld = jumpHeld;

    if (jumpPressed) {
      this.verticalVelocity = this.player.config.jumpSpeed;
      this.player.grounded = false;
    } else {
      this.verticalVelocity = Math.max(
        this.verticalVelocity + GRAVITY * dt,
        -MAX_FALL_SPEED
      );
      if (this.player.grounded && this.verticalVelocity < GROUND_STICK_VELOCITY) {
        this.verticalVelocity = GROUND_STICK_VELOCITY;
      }
    }
    this.player.velocity.y = this.verticalVelocity;
  }
}
