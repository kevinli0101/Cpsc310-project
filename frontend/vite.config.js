import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vite.dev/config/
export default defineConfig({
	plugins: [react()],
	server: {
		proxy: {
			"/1.0": {
				target: "http://localhost:4321",
				changeOrigin: true,
			},
		},
	},
});
