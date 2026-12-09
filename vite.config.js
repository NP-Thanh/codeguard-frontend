import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const BACKEND = "http://codeguard-dev-alb-2001220090.ap-southeast-2.elb.amazonaws.com";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/health": {
        target: BACKEND,
        changeOrigin: true,
      },
      "/api": {
        target: BACKEND,
        changeOrigin: true,
      },
    },
  },
});
