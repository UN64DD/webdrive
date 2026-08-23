import type * as THREE from "three";

/**
 * Anything the player can aim at and trigger with the interact key.
 * Implementations own their visuals, physics and behaviour.
 */
export interface Interactable {
  /** Root object used as the raycast target. */
  readonly object: THREE.Object3D;
  /** Text shown in the interaction prompt while aiming at this object. */
  readonly prompt: string;
  /** Maximum distance (meters) at which this can be triggered. */
  readonly range: number;
  canInteract(): boolean;
  interact(): void;
  /** Optional per-frame tick for animated interactions. */
  update?(dt: number): void;
}
