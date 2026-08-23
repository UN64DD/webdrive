import * as THREE from "three";

const SKY_HORIZON = 0xcfe0ea;
const SKY_ZENITH = 0x4a7fc1;
const FOG_NEAR = 60;
const FOG_FAR = 260;

/** Directional "sun" light parameters tuned for the playable area. */
const SUN_POSITION = new THREE.Vector3(55, 70, 30);
const SUN_SHADOW_EXTENT = 75;

/**
 * Builds the scene: background sky dome, fog and global lights.
 * World geometry lives in `world/Environment`, not here.
 */
export function setupScene(): THREE.Scene {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(SKY_HORIZON);
  scene.fog = new THREE.Fog(SKY_HORIZON, FOG_NEAR, FOG_FAR);

  scene.add(createSkyDome());
  scene.add(createLights());

  return scene;
}

function createLights(): THREE.Group {
  const lights = new THREE.Group();

  const hemi = new THREE.HemisphereLight(0xbdd3e8, 0x5c5647, 0.85);
  lights.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff1dc, 2.8);
  sun.position.copy(SUN_POSITION);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 10;
  sun.shadow.camera.far = 220;
  sun.shadow.camera.left = -SUN_SHADOW_EXTENT;
  sun.shadow.camera.right = SUN_SHADOW_EXTENT;
  sun.shadow.camera.top = SUN_SHADOW_EXTENT;
  sun.shadow.camera.bottom = -SUN_SHADOW_EXTENT;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.04;
  lights.add(sun);

  return lights;
}

/** Large inverted sphere with a simple vertical gradient shader. */
function createSkyDome(): THREE.Mesh {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      topColor: { value: new THREE.Color(SKY_ZENITH) },
      bottomColor: { value: new THREE.Color(SKY_HORIZON) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPosition;
      void main() {
        vWorldPosition = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 topColor;
      uniform vec3 bottomColor;
      varying vec3 vWorldPosition;
      void main() {
        float h = normalize(vWorldPosition).y;
        float t = clamp(pow(max(h, 0.0), 0.65), 0.0, 1.0);
        gl_FragColor = vec4(mix(bottomColor, topColor, t), 1.0);
      }
    `,
  });

  const dome = new THREE.Mesh(new THREE.SphereGeometry(400, 24, 16), material);
  dome.frustumCulled = false;
  return dome;
}
