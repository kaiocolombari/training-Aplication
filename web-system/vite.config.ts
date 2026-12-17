import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

export default defineConfig({
  publicDir: "../public",
  plugins: [
    tailwindcss(),
    reactRouter(),
  ],
  base: "/training-Aplication/",
});
