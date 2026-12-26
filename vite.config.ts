import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

// The build is one index.html with the code, styles and fonts inside it.
export default defineConfig({
  base: "./",
  plugins: [viteSingleFile()],
});
