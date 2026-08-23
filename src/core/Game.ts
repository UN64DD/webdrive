import * as THREE from "three";
import { CameraController } from "../player/CameraController";
import { Player } from "../player/Player";
import { PlayerController } from "../player/PlayerController";
import { InputManager } from "../systems/InputManager";
import { InteractionSystem } from "../systems/InteractionSystem";
import { HUD } from "../ui/HUD";
import { Menu } from "../ui/Menu";
import { World } from "../world/World";
import { PhysicsWorld, FIXED_TIMESTEP } from "./Physics";
import { Renderer } from "./Renderer";
import { setupScene } from "./Scene";

export type GameState = "booting" | "menu" | "playing" | "paused";

const SPAWN = { x: 0, y: 1, z: 26 };
/** Never simulate more than this many fixed steps in one frame. */
const MAX_STEPS_PER_FRAME = 5;

/**
 * Top-level orchestrator: owns all subsystems, the state machine
 * (menu / playing / paused) and the delta-time driven game loop.
 */
export class Game {
  private readonly container: HTMLElement;

  private physics = new PhysicsWorld();
  private renderer!: Renderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private cameraController!: CameraController;
  private input = new InputManager();
  private interaction = new InteractionSystem();
  private player = new Player();
  private playerController!: PlayerController;
  private world!: World;
  private hud!: HUD;
  private menu!: Menu;

  private state: GameState = "booting";
  private accumulator = 0;
  private lastFrameTime = 0;
  private rafId = 0;
  private disposed = false;

  constructor(container: HTMLElement) {
    this.container = container;
  }

  async init(): Promise<void> {
    await this.physics.init();

    this.renderer = new Renderer(this.container);
    this.scene = setupScene();
    this.camera = new THREE.PerspectiveCamera(
      75,
      window.innerWidth / window.innerHeight,
      0.1,
      500
    );
    this.cameraController = new CameraController(this.camera);
    this.renderer.onResize(this.cameraController.handleResize.bind(this.cameraController));

    this.input.attach(this.renderer.domElement);

    this.world = new World(this.scene, this.physics);
    this.world.registerInteractables(this.interaction);

    this.playerController = new PlayerController(this.physics, SPAWN, this.player);

    this.hud = new HUD(this.container);
    this.hud.setVisible(false);
    this.menu = new Menu(this.container);
    this.menu.setEngineReady(true);
    this.menu.onStart = () => void this.requestPointerLock();
    this.menu.onResume = () => void this.requestPointerLock();
    this.menu.showStart();

    this.input.onPointerLockChange(this.onPointerLockChange);
    this.input.onKeyPress("KeyE", this.onInteractPressed);
    this.renderer.domElement.addEventListener("click", this.onCanvasClick);

    window.addEventListener("keydown", this.onWindowKeyDown);
    this.state = "menu";

    if (new URLSearchParams(window.location.search).has("debug")) {
      this.exposeDebugHandle();
    }
    this.lastFrameTime = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    window.removeEventListener("keydown", this.onWindowKeyDown);
    this.input.detach();
    this.physics.dispose();
    this.hud.dispose();
    this.menu.dispose();
    this.renderer?.dispose();
  }

  /** Opt-in handle for debugging/automated tests: append `?debug` to the URL. */
  private exposeDebugHandle(): void {
    const handle = {
      player: this.player,
      getState: (): GameState => this.state,
    };
    (window as unknown as { __WEBDRIVE_DEBUG__?: typeof handle }).__WEBDRIVE_DEBUG__ = handle;
  }

  // ------------------------------------------------------------- game states

  /** Start button / resume click: ask the browser for pointer lock; the
   *  pointerlockchange event drives the actual state transition. */
  private async requestPointerLock(): Promise<void> {
    const request = this.renderer.domElement.requestPointerLock() as unknown;
    if (request instanceof Promise) {
      try {
        await request;
      } catch {
        /* Browser refused (e.g. too soon after Esc). The user can click again. */
      }
    }
  }

  private onPointerLockChange = (locked: boolean): void => {
    if (locked) {
      if (this.state === "paused" || this.state === "menu") {
        this.enterPlaying();
      }
    } else if (this.state === "playing") {
      this.enterPaused();
    }
  };

  private enterPlaying(): void {
    this.state = "playing";
    this.menu.hideStart();
    this.menu.hidePause();
    this.hud.setVisible(true);
    this.lastFrameTime = performance.now();
    this.accumulator = 0;
  }

  private enterPaused(): void {
    this.state = "paused";
    this.hud.setPrompt(null, false);
    this.menu.showPause();
  }

  private onCanvasClick = (): void => {
    if (this.state === "paused") void this.requestPointerLock();
  };

  private onInteractPressed = (): void => {
    if (this.state === "playing") this.interaction.interactActive();
  };

  private onWindowKeyDown = (event: KeyboardEvent): void => {
    if (event.code === "Escape" && this.state === "paused") {
      // Already unlocked by the browser; Escape on the overlay returns to menu.
      this.returnToMenu();
    }
  };

  private returnToMenu(): void {
    this.state = "menu";
    this.menu.hidePause();
    this.hud.setVisible(false);
    this.playerController.respawn();
    this.menu.showStart();
  }

  // -------------------------------------------------------------- game loop

  private loop = (timeMs: number): void => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.loop);

    const rawDelta = (timeMs - this.lastFrameTime) / 1000;
    this.lastFrameTime = timeMs;
    const frameTime = Math.min(rawDelta, 0.1);

    if (this.state === "playing") {
      this.update(frameTime);
    } else {
      // Keep mouse deltas from leaking between sessions.
      this.input.consumeMouseDelta();
    }

    this.cameraController.syncToPlayer(this.player, Math.max(frameTime, 1e-4));
    this.renderer.render(this.scene, this.camera);
  };

  private update(frameTime: number): void {
    const look = this.input.consumeMouseDelta();
    this.cameraController.applyMouseDelta(look.dx, look.dy);

    this.accumulator += frameTime;
    let steps = 0;
    while (this.accumulator >= FIXED_TIMESTEP && steps < MAX_STEPS_PER_FRAME) {
      this.playerController.update(FIXED_TIMESTEP, this.input, this.cameraController.heading);
      this.world.update(FIXED_TIMESTEP);
      this.physics.step();
      this.accumulator -= FIXED_TIMESTEP;
      steps++;
    }
    if (steps === MAX_STEPS_PER_FRAME) this.accumulator = 0;

    const active = this.interaction.update(this.camera);
    this.hud.setPrompt(active ? active.prompt : null, active !== null);
  }
}
