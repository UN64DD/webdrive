import * as THREE from "three";
import type { Interactable } from "./Interactable";

/**
 * A wall-mounted switch that toggles a lamp: swaps the emissive head
 * material and enables/disables the point light.
 */
export class LampSwitch implements Interactable {
  readonly object: THREE.Mesh;
  readonly range = 3.5;

  private readonly light: THREE.PointLight;
  private readonly lampHeadMaterial: THREE.MeshStandardMaterial;
  private on = true;

  constructor(
    position: THREE.Vector3,
    light: THREE.PointLight,
    lampHeadMaterial: THREE.MeshStandardMaterial
  ) {
    this.light = light;
    this.lampHeadMaterial = lampHeadMaterial;

    const geometry = new THREE.BoxGeometry(0.35, 0.45, 0.18);
    const material = new THREE.MeshStandardMaterial({
      color: 0x2e6f9e,
      emissive: 0x1d4d70,
      emissiveIntensity: 0.7,
      roughness: 0.5,
    });
    this.object = new THREE.Mesh(geometry, material);
    this.object.position.copy(position);
    this.object.castShadow = true;
  }

  get prompt(): string {
    return this.on ? "Turn Off Lamp" : "Turn On Lamp";
  }

  canInteract(): boolean {
    return true;
  }

  interact(): void {
    this.on = !this.on;
    this.light.visible = this.on;
    this.lampHeadMaterial.emissiveIntensity = this.on ? 1 : 0.02;
  }
}
