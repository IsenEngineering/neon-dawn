import { defineConfig } from "vite";
import solid from "@solidjs/vite-plugin";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
	plugins: [
		solid({
			start: {
				app: "src/root.tsx",
			},
			ssr: false,
			diagnostics: true,
			dev: false
		}),
		tailwindcss(),
	],
	server: {
		host: "0.0.0.0",
	},
	build: {
		outDir: "../dist",
		emptyOutDir: true,
		target: "esnext",
		assetsInlineLimit: 0,
	},
	resolve: {
		tsconfigPaths: true,
	},
	optimizeDeps: {
		exclude: ["@solidjs/router"],
	},
});
