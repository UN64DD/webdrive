import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";

/**
 * Asset-loading facade with per-URL caching. Ready for future models,
 * textures and audio without touching gameplay code.
 */
export class AssetLoader {
  private gltfLoader = new GLTFLoader();
  private textureLoader = new THREE.TextureLoader();
  private gltfCache = new Map<string, Promise<GLTF>>();
  private textureCache = new Map<string, Promise<THREE.Texture>>();

  loadGLTF(url: string): Promise<GLTF> {
    let pending = this.gltfCache.get(url);
    if (!pending) {
      pending = new Promise<GLTF>((resolve, reject) => {
        this.gltfLoader.load(url, resolve, undefined, reject);
      });
      this.gltfCache.set(url, pending);
    }
    return pending;
  }

  loadTexture(url: string): Promise<THREE.Texture> {
    let pending = this.textureCache.get(url);
    if (!pending) {
      pending = new Promise<THREE.Texture>((resolve, reject) => {
        this.textureLoader.load(url, resolve, undefined, reject);
      });
      this.textureCache.set(url, pending);
    }
    return pending;
  }

  async loadAudio(audioContext: AudioContext, url: string): Promise<AudioBuffer> {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Failed to fetch audio "${url}": ${response.status}`);
    return audioContext.decodeAudioData(await response.arrayBuffer());
  }
}
