# WebDrive

A browser-based 3D walking and driving simulator built with Three.js.

WebDrive is a hybrid first-person exploration and driving game. This repository
currently contains the **walking simulator MVP**: a fully playable first-person
prototype with real physics collision, an interactive test level, HUD, menus
and pause handling. The driving side of the game is the next milestone and is
in active development (see below).

---

## In development

The following systems are designed and planned for the next release — **not
yet playable in the current build**:

- **Third-person driving** — chase camera, enter/exit vehicles on foot
- **Car spawning** — spawnable drivable cars placed in the world
- **New map** — redesigned level built around roads and driving

## Current features

- First-person controller (WASD, sprint, jump) built on Rapier's
  kinematic character controller
- Mouse-look via the Pointer Lock API with clamped pitch
- Gravity, ground detection, slope climbing and step handling
- Real collision: buildings, obstacles, props and map boundaries are solid
- Test level: roads, buildings, gate, ramp/jump park, crates, barriers,
  trees, lamp posts
- Raycast interaction system with two interactable objects:
  - A sliding gate that physically blocks/opens a passage
  - A lamp switch that toggles a point light
- Start screen, pause overlay, crosshair and interaction prompt
- Delta-time game loop with fixed-step physics
- Responsive canvas and correct resize handling
- Shadow-mapped directional sunlight, hemisphere fill light,
  gradient sky dome and distance fog

## Tech stack

| Layer     | Technology                          |
| --------- | ----------------------------------- |
| Language  | TypeScript (strict mode)            |
| Rendering | Three.js                            |
| Physics   | Rapier3D (`@dimforge/rapier3d-compat`) |
| Build     | Vite                                |
| UI        | Vanilla HTML/CSS                    |
| Linting   | ESLint (typescript-eslint)          |

## Controls

| Action   | Input   |
| -------- | ------- |
| Move     | `W A S D` |
| Sprint   | `Shift` |
| Jump     | `Space` |
| Interact | `E`     |
| Pause    | `Esc` (press again on the pause screen to return to the menu) |

## Project structure

```
src/
├── core/
│   ├── Game.ts               # Orchestrator, state machine, game loop
│   ├── Renderer.ts           # WebGLRenderer + responsive canvas
│   ├── Scene.ts              # Scene, sky dome, fog, global lights
│   └── Physics.ts            # Rapier abstraction (all physics creation)
├── player/
│   ├── Player.ts             # Player entity: tuning values + state
│   ├── PlayerController.ts   # Movement, gravity, jump, collision
│   └── CameraController.ts   # Mouse-look, FOV, camera framing
├── world/
│   ├── World.ts              # Level owner: environment + interactables
│   ├── Environment.ts        # All visible level geometry
│   └── CollisionWorld.ts     # Static collider registry
├── systems/
│   ├── InputManager.ts       # Keyboard/mouse/pointer-lock (only listener)
│   ├── InteractionSystem.ts  # Crosshair raycasting against interactables
│   └── AssetLoader.ts        # Cached GLTF/texture/audio loading
├── interactions/
│   ├── Interactable.ts       # Interaction interface
│   ├── SlidingDoor.ts        # Kinematic animated door + collider
│   └── LampSwitch.ts         # Light toggle
├── ui/
│   ├── HUD.ts                # Crosshair, prompt, hints
│   └── Menu.ts               # Start screen + pause overlay
├── main.ts                   # Bootstrap + fatal-error handling
└── style.css
```

### Architecture notes

- **Physics is abstracted.** Gameplay code never touches the Rapier API
  directly; everything goes through `core/Physics.ts`. Vehicle bodies,
  dynamic props or NPCs can be added through the same facade later.
- **Player is split** into entity (`Player`), behaviour (`PlayerController`)
  and view (`CameraController`). The camera never touches physics.
- **Interactables are plugins.** Anything implementing the small
  `Interactable` interface registers with the `InteractionSystem` and shows
  up under the crosshair automatically.
- **Assets have a home.** `AssetLoader` provides cached GLTF/texture/audio
  loading for when real models replace the primitive-based level.

## Development setup

Requires Node.js 20+.

```bash
npm install
```

## Running locally

```bash
npm run dev
```

Open the printed URL (default `http://localhost:5173`), click
**Start Simulation**, and grant pointer lock.

> Tip: append `?debug` to the URL to expose a `window.__WEBDRIVE_DEBUG__`
> handle (live player state + game-state getter) in the console.

## Build instructions

```bash
# Type-check and produce a production build in dist/
npm run build

# Serve the production build locally
npm run preview

# Lint
npm run lint
```

Note: the production JS bundle is large (~900 kB gzipped) because
`rapier3d-compat` embeds its WASM binary directly. This keeps the build
toolchain simple; it can be split out later if needed.

## Roadmap

1. **Phase 1 — Walking simulator foundation** ✅ *(shipped — this build)*
2. Phase 2 — Detailed environment (GLTF assets, interiors, props)
3. Phase 3 — Vehicle system (third-person driving, car spawning, new map) 🚧 *in development*
4. Phase 4 — Driving physics (vehicle controllers, suspension)
5. Phase 5 — Road network (lanes, intersections, signage)
6. Phase 6 — Traffic system (AI vehicles, pedestrians)
7. Phase 7 — Day/night system
8. Phase 8 — Weather system
9. Phase 9 — Audio (footsteps, ambience, engines)
10. Phase 10 — Larger open world (streaming, LOD)
11. Phase 11 — Optimization (instancing, culling, profiling)
12. Phase 12 — Deployment (CDN hosting, CI)

## License

Private portfolio project.
