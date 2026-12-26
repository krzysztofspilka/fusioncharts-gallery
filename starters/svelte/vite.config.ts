import { svelte } from "@sveltejs/vite-plugin-svelte";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [svelte()],
  // Vite must leave this package to the Svelte compiler.
  optimizeDeps: { exclude: ["svelte-fusioncharts"], include: ["fusioncharts"] },
});
