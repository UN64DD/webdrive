import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  build: {
    target: "es2022",
    // Rapier's WASM is embedded in the JS bundle by rapier3d-compat,
    // so a single large chunk is expected (~900 kB gzipped).
    chunkSizeWarningLimit: 3000,
  },
});
