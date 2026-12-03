import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";

export default defineConfig({
  plugins: [vue()],
  publicDir: false,
  build: {
    lib: {
      entry: "package/index.ts",
      name: "text-clamp",
      formats: ["es", "umd", "cjs"],
      fileName: format => format === "es" ? "text-clamp.esm.js" : format === "cjs" ? "text-clamp.cjs" : "text-clamp.js",
    },
    outDir: "lib",
    emptyOutDir: true,
    rollupOptions: {
      external: ["vue", "resize-detector"],
      output: { exports: "named", globals: { vue: "Vue", "resize-detector": "resizeDetector" } },
    },
  },
});
