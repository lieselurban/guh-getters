import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // `npm run dev:ui` gives hot reload; run `npx wrangler dev` alongside it for the API.
  server: { proxy: { "/api": "http://localhost:8787" } },
});
