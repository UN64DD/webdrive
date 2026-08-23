import * as THREE from "three";
import type { Player } from "./Player";

const PITCH_LIMIT = THREE.MathUtils.degToRad(87);
/** Radians of rotation per pixel of mouse movement. */
const MOUSE_SENSITIVITY = 0.0022;

const BASE_FOV = 75;
const SPRINT_FOV = 82;
const FOV_LERP_RATE = 9;

/**
 * First-person camera controller. Owns yaw/pitch and camera framing only —
 * it never touches player physics.
 */
export class CameraController {
  private camera: THREE.PerspectiveCamera;
  private yaw = 0;
  private pitch = 0;
  private targetFov = BASE_FOV;

  constructor(camera: THREE.PerspectiveCamera) {
    this.camera = camera;
    this.camera.rotation.order = "YXZ";
    this.camera.fov = BASE_FOV;
    this.camera.updateProjectionMatrix();
  }

  /** Applies accumulated mouse deltas to the view angles. */
  applyMouseDelta(dx: number, dy: number): void {
    this.yaw -= dx * MOUSE_SENSITIVITY;
    this.pitch -= dy * MOUSE_SENSITIVITY;
    this.pitch = THREE.MathUtils.clamp(this.pitch, -PITCH_LIMIT, PITCH_LIMIT);
    if (this.yaw > Math.PI) this.yaw -= Math.PI * 2;
    else if (this.yaw < -Math.PI) this.yaw += Math.PI * 2;
  }

  /** Places the camera at the player's eye point and applies rotation. */
  syncToPlayer(player: Player, dt: number): void {
    this.camera.position.set(player.position.x, player.position.y + player.config.eyeHeight, player.position.z);
    this.camera.rotation.set(this.pitch, this.yaw, 0);

    const sprinting = player.sprinting && player.horizontalSpeed > 1;
    this.targetFov = sprinting ? SPRINT_FOV : BASE_FOV;
    const t = 1 - Math.exp(-FOV_LERP_RATE * dt);
    const fov = THREE.MathUtils.lerp(this.camera.fov, this.targetFov, t);
    if (Math.abs(fov - this.camera.fov) > 0.01) {
      this.camera.fov = fov;
      this.camera.updateProjectionMatrix();
    }
  }

  handleResize(width: number, height: number): void {
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  get heading(): number {
    return this.yaw;
  }
}
