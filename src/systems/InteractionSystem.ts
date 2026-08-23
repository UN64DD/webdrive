import * as THREE from "three";
import type { Interactable } from "../interactions/Interactable";

/**
 * Raycast-based interaction: each frame it casts from the center of the
 * camera and finds the closest interactable under the crosshair.
 */
export class InteractionSystem {
  private readonly raycaster = new THREE.Raycaster();
  private readonly screenCenter = new THREE.Vector2(0, 0);
  private items: Interactable[] = [];
  private active: Interactable | null = null;

  register(item: Interactable): void {
    this.items.push(item);
  }

  /** Casts from the camera center; returns the interactable being aimed at (or null). */
  update(camera: THREE.Camera): Interactable | null {
    this.active = null;
    this.raycaster.setFromCamera(this.screenCenter, camera);

    let bestDistance = Infinity;
    for (const item of this.items) {
      if (!item.canInteract()) continue;
      this.raycaster.far = item.range;
      const hits = this.raycaster.intersectObject(item.object, true);
      const hit = hits[0];
      if (hit && hit.distance < bestDistance) {
        bestDistance = hit.distance;
        this.active = item;
      }
    }
    return this.active;
  }

  /** Triggers the currently aimed-at interactable. Returns true if something was activated. */
  interactActive(): boolean {
    if (!this.active || !this.active.canInteract()) return false;
    this.active.interact();
    return true;
  }

  get activeItem(): Interactable | null {
    return this.active;
  }
}
