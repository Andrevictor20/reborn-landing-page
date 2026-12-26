import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://rebornslz.vercel.app",
  output: "static",
  trailingSlash: "ignore",
  build: {
    format: "directory",
    assets: "_astro",
  },
  vite: {
    build: {
      assetsInlineLimit: 0,
    },
  },
});
