import * as THREE from "three";
import type { PhysicsWorld } from "../core/Physics";
import type { Interactable } from "../interactions/Interactable";
import { SlidingDoor } from "../interactions/SlidingDoor";
import { LampSwitch } from "../interactions/LampSwitch";
import type { CollisionWorld } from "./CollisionWorld";

/** Half-extent of the playable square map. */
export const MAP_HALF_SIZE = 105;

interface BoxSpec {
  size: [number, number, number];
  position: [number, number, number];
  material: THREE.Material;
  rotation?: THREE.Euler;
  collide?: boolean;
  castShadow?: boolean;
}

/**
 * Builds every visible object in the test level (ground, roads, buildings,
 * obstacles, decorations) and mirrors solid geometry into collision.
 * Pure construction — per-frame updates live in `World`.
 */
export class Environment {
  readonly interactables: Interactable[] = [];

  private readonly scene: THREE.Scene;
  private readonly collision: CollisionWorld;
  private readonly physics: PhysicsWorld;

  /** Shared unit geometries — meshes scale them per instance. */
  private readonly boxGeo = new THREE.BoxGeometry(1, 1, 1);
  private readonly cylinderGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);
  private readonly coneGeo = new THREE.ConeGeometry(0.5, 1, 10);

  private readonly mats = {
    grass: this.std(0x77935d, 1),
    asphalt: this.std(0x45464b, 0.95),
    line: this.std(0xd9d9d2, 0.9),
    brick: this.std(0xa05a4c, 0.85),
    concrete: this.std(0x9aa0a6, 0.9),
    slate: this.std(0x5f6b73, 0.85),
    tan: this.std(0xc4ab84, 0.85),
    cream: this.std(0xddd6c4, 0.9),
    wood: this.std(0x8a6b42, 0.85),
    barrier: this.std(0xb8b8b0, 0.95),
    metal: this.std(0x33383d, 0.55, 0.6),
    trunk: this.std(0x6b4a33, 0.9),
    foliage: this.std(0x567d46, 0.95),
  };

  constructor(scene: THREE.Scene, physics: PhysicsWorld, collision: CollisionWorld) {
    this.scene = scene;
    this.collision = collision;
    this.physics = physics;

    this.buildGround();
    this.buildRoads();
    this.buildBuildings();
    this.buildGate();
    this.buildJumpPark();
    this.buildObstacles();
    this.buildTrees();
    this.buildLamps();
    this.buildBoundaries();
  }

  // ---------------------------------------------------------------- sections

  private buildGround(): void {
    this.addBox({
      size: [MAP_HALF_SIZE * 2, 0.5, MAP_HALF_SIZE * 2],
      position: [0, -0.25, 0],
      material: this.mats.grass,
      receiveOnly: true,
    });
  }

  private buildRoads(): void {
    const roadWidth = 8;
    const roadLength = 150;
    this.addDecal([roadLength, 0.04, roadWidth], [0, 0.02, 0], this.mats.asphalt);
    this.addDecal([roadWidth, 0.04, roadLength], [0, 0.021, 0], this.mats.asphalt);

    // Dashed centre lines.
    for (let i = -70; i <= 70; i += 6) {
      if (Math.abs(i) < 5) continue;
      this.addDecal([2.2, 0.01, 0.25], [i, 0.045, 0], this.mats.line);
      this.addDecal([0.25, 0.01, 2.2], [0, 0.045, i], this.mats.line);
    }
  }

  private buildBuildings(): void {
    this.addBuilding([-20, -16, 0], [12, 8, 10], this.mats.brick);
    this.addBuilding([18, -22, Math.PI / 2], [12, 6, 10], this.mats.concrete);
    this.addBuilding([26, 8, 0], [8, 5.5, 9], this.mats.slate);
    this.addBuilding([-24, 14, Math.PI / 2], [10, 6.5, 13], this.mats.tan);
  }

  /** Building body plus a slightly larger rooftop trim for silhouette variety. */
  private addBuilding(
    position: [number, number, number],
    size: [number, number, number],
    material: THREE.Material
  ): void {
    const [x, z, yaw] = position;
    const [w, h, d] = size;
    const rotation = new THREE.Euler(0, yaw, 0);

    this.addBox({ size, position: [x, h / 2, z], material, rotation });
    this.addBox({
      size: [w + 0.4, 0.35, d + 0.4],
      position: [x, h + 0.175, z],
      material: this.mats.slate,
      rotation,
      castShadow: false,
    });
  }

  /**
   * Gate spanning the north road: two pillars, a lintel and an
   * interactive sliding panel that physically blocks the passage.
   */
  private buildGate(): void {
    const pillarMat = this.mats.concrete;
    for (const x of [-4.5, 4.5]) {
      this.addBox({ size: [1.2, 5, 1.2], position: [x, 2.5, -40], material: pillarMat });
    }
    this.addBox({ size: [10.2, 0.8, 1.2], position: [0, 5.4, -40], material: pillarMat });

    const door = new SlidingDoor(this.physics, {
      size: { width: 7.8, height: 3.6 },
      closedCenter: { x: 0, y: 1.8, z: -40 },
      openOffset: { x: 8.1, y: 0, z: 0 },
    });
    this.scene.add(door.object);
    this.interactables.push(door);
  }

  /** Platform + ramp used to verify jumping, slopes and step handling. */
  private buildJumpPark(): void {
    this.addBox({ size: [6, 2, 6], position: [32, 1, 28], material: this.mats.cream });

    const rise = 2;
    const run = 5;
    const angle = Math.atan2(rise, run);
    const length = Math.hypot(rise, run) + 0.6;
    this.addBox({
      size: [length, 0.3, 3.5],
      position: [(24 + 29) / 2, rise / 2, 28],
      material: this.mats.cream,
      rotation: new THREE.Euler(0, 0, angle),
    });
  }

  private buildObstacles(): void {
    // Crate cluster near the plaza.
    const crateSpots: Array<[number, number, number]> = [
      [-3.5, 0.6, 10],
      [-2.1, 0.6, 11],
      [-3.0, 0.6, 12.2],
      [-2.7, 1.8, 11],
      [5, 0.6, -6],
      [6.3, 0.6, -5.4],
    ];
    crateSpots.forEach(([x, y, z], i) => {
      const s = 1.2;
      this.addBox({
        size: [s, s, s],
        position: [x, y, z],
        material: this.mats.wood,
        rotation: new THREE.Euler(0, i * 0.7, 0),
      });
    });

    // Jersey-style barriers along the main road.
    for (const z of [16, 24, -18, -26]) {
      this.addBox({ size: [2.6, 0.9, 0.55], position: [-5.4, 0.45, z], material: this.mats.barrier });
      this.addBox({ size: [2.6, 0.9, 0.55], position: [5.4, 0.45, -z], material: this.mats.barrier });
    }
  }

  private buildTrees(): void {
    const spots: Array<[number, number]> = [
      [-34, -30], [38, -34], [-42, 4], [44, 22], [-36, 36],
      [14, 42], [-12, -52], [30, -54], [-52, -12], [52, -6],
      [8, 56], [-46, 50],
    ];
    for (const [x, z] of spots) {
      this.addTree(x, z, 0.9 + Math.random() * 0.5);
    }
  }

  private addTree(x: number, z: number, scale: number): void {
    const trunkHeight = 2.2 * scale;
    const trunk = new THREE.Mesh(this.cylinderGeo, this.mats.trunk);
    trunk.scale.set(0.5 * scale, trunkHeight, 0.5 * scale);
    trunk.position.set(x, trunkHeight / 2, z);
    trunk.castShadow = true;
    this.scene.add(trunk);
    this.collision.addStaticCylinder({ x, y: trunkHeight / 2, z }, trunkHeight, 0.25 * scale);

    const lower = new THREE.Mesh(this.coneGeo, this.mats.foliage);
    lower.scale.set(3 * scale, 3.4 * scale, 3 * scale);
    lower.position.set(x, trunkHeight + 1.5 * scale, z);
    lower.castShadow = true;

    const upper = new THREE.Mesh(this.coneGeo, this.mats.foliage);
    upper.scale.set(2.1 * scale, 2.4 * scale, 2.1 * scale);
    upper.position.set(x, trunkHeight + 3 * scale, z);
    upper.castShadow = true;

    this.scene.add(lower, upper);
  }

  private buildLamps(): void {
    this.addLamp(new THREE.Vector3(6, 0, 14), true);
    this.addLamp(new THREE.Vector3(-6, 0, -14), false);
    this.addLamp(new THREE.Vector3(-6, 0, 30), false);
    this.addLamp(new THREE.Vector3(6, 0, -30), false);
  }

  private addLamp(basePosition: THREE.Vector3, interactive: boolean): void {
    const postHeight = 4.4;
    const group = new THREE.Group();
    group.position.copy(basePosition);

    const post = new THREE.Mesh(this.cylinderGeo, this.mats.metal);
    post.scale.set(0.16, postHeight, 0.16);
    post.position.y = postHeight / 2;
    post.castShadow = true;
    group.add(post);
    this.collision.addStaticCylinder(
      { x: basePosition.x, y: postHeight / 2, z: basePosition.z },
      postHeight,
      0.09
    );

    const headMaterial = new THREE.MeshStandardMaterial({
      color: 0xfff2cf,
      emissive: 0xffd9a0,
      emissiveIntensity: 1,
      roughness: 0.4,
    });
    const head = new THREE.Mesh(this.boxGeo, headMaterial);
    head.scale.set(0.55, 0.25, 0.55);
    head.position.y = postHeight + 0.12;
    group.add(head);

    const light = new THREE.PointLight(0xffd9a0, 26, 17, 2);
    light.position.y = postHeight - 0.05;
    light.visible = interactive;
    if (!interactive) headMaterial.emissiveIntensity = 0.02;
    group.add(light);

    this.scene.add(group);

    if (interactive) {
      const switchMesh = new LampSwitch(
        new THREE.Vector3(basePosition.x + 0.28, 1.45, basePosition.z),
        light,
        headMaterial
      );
      this.scene.add(switchMesh.object);
      this.interactables.push(switchMesh);
    }
  }

  /** Solid invisible walls keeping the player inside the map. */
  private buildBoundaries(): void {
    const half = MAP_HALF_SIZE;
    const t = 1;
    const h = 8;
    this.collision.addStaticBox({ x: 0, y: h / 2, z: half + t / 2 }, { x: half * 2 + t * 2, y: h, z: t });
    this.collision.addStaticBox({ x: 0, y: h / 2, z: -half - t / 2 }, { x: half * 2 + t * 2, y: h, z: t });
    this.collision.addStaticBox({ x: half + t / 2, y: h / 2, z: 0 }, { x: t, y: h, z: half * 2 + t * 2 });
    this.collision.addStaticBox({ x: -half - t / 2, y: h / 2, z: 0 }, { x: t, y: h, z: half * 2 + t * 2 });
  }

  // ----------------------------------------------------------------- helpers

  private addBox(spec: BoxSpec & { receiveOnly?: boolean }): void {
    const mesh = new THREE.Mesh(this.boxGeo, spec.material);
    mesh.scale.set(...spec.size);
    mesh.position.set(...spec.position);
    if (spec.rotation) mesh.rotation.copy(spec.rotation);
    mesh.castShadow = spec.castShadow ?? spec.receiveOnly !== true;
    mesh.receiveShadow = true;
    this.scene.add(mesh);

    if (spec.collide === false) return;
    if (spec.rotation) {
      this.collision.addStaticBox(
        { x: spec.position[0], y: spec.position[1], z: spec.position[2] },
        { x: spec.size[0], y: spec.size[1], z: spec.size[2] },
        { rotation: new THREE.Quaternion().setFromEuler(spec.rotation) }
      );
    } else {
      this.collision.addStaticBox(
        { x: spec.position[0], y: spec.position[1], z: spec.position[2] },
        { x: spec.size[0], y: spec.size[1], z: spec.size[2] }
      );
    }
  }

  /** Thin surface layer (roads, markings): visual only, no collider. */
  private addDecal(size: [number, number, number], position: [number, number, number], material: THREE.Material): void {
    this.addBox({ size, position, material, collide: false, receiveOnly: true });
  }

  private std(color: number, roughness: number, metalness = 0): THREE.MeshStandardMaterial {
    return new THREE.MeshStandardMaterial({ color, roughness, metalness });
  }
}
