import * as THREE from "three";

export type ResizeHandler = (width: number, height: number) => void;

const MAX_PIXEL_RATIO = 2;

/**
 * Owns the WebGLRenderer and canvas lifecycle.
 * Handles responsive sizing (capped pixel ratio) and notifies listeners
 * (e.g. the camera) when dimensions change.
 */
export class Renderer {
  readonly domElement: HTMLCanvasElement;

  private webgl: THREE.WebGLRenderer;
  private resizeHandlers = new Set<ResizeHandler>();

  constructor(container: HTMLElement) {
    this.webgl = new THREE.WebGLRenderer({ antialias: true });
    this.webgl.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));
    this.webgl.setSize(window.innerWidth, window.innerHeight);
    this.webgl.shadowMap.enabled = true;
    this.webgl.shadowMap.type = THREE.PCFSoftShadowMap;
    this.webgl.toneMapping = THREE.ACESFilmicToneMapping;
    this.webgl.toneMappingExposure = 1.05;

    this.domElement = this.webgl.domElement;
    this.domElement.style.display = "block";
    container.appendChild(this.domElement);

    window.addEventListener("resize", this.onWindowResize);
  }

  render(scene: THREE.Scene, camera: THREE.Camera): void {
    this.webgl.render(scene, camera);
  }

  onResize(handler: ResizeHandler): void {
    this.resizeHandlers.add(handler);
  }

  dispose(): void {
    window.removeEventListener("resize", this.onWindowResize);
    this.resizeHandlers.clear();
    this.webgl.dispose();
    this.domElement.remove();
  }

  private onWindowResize = (): void => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.webgl.setSize(width, height);
    for (const handler of this.resizeHandlers) handler(width, height);
  };
}
