export interface PlayerConfig {
  /** Normal movement speed in m/s. */
  walkSpeed: number;
  /** Sprint movement speed in m/s. */
  sprintSpeed: number;
  /** Vertical launch speed for a full jump in m/s. */
  jumpSpeed: number;
  /** Camera height above the feet position in meters. */
  eyeHeight: number;
  /** Character capsule radius in meters. */
  radius: number;
  /** Half-height of the capsule's cylindrical segment in meters. */
  halfHeight: number;
  /** Ground acceleration (higher = snappier). Exponential smoothing rate /s. */
  groundAccel: number;
  /** Air control acceleration rate /s. */
  airAccel: number;
}

/**
 * Tuning values + mutable state for the player entity.
 * The controller owns behaviour; this class is pure data.
 */
export class Player {
  readonly config: PlayerConfig = {
    walkSpeed: 4.5,
    sprintSpeed: 8,
    jumpSpeed: 7.4,
    eyeHeight: 1.7,
    radius: 0.35,
    halfHeight: 0.55,
    groundAccel: 14,
    airAccel: 3.5,
  };

  position = { x: 0, y: 1, z: 26 };
  velocity = { x: 0, y: 0, z: 0 };
  grounded = false;
  sprinting = false;

  get horizontalSpeed(): number {
    return Math.hypot(this.velocity.x, this.velocity.z);
  }
}
