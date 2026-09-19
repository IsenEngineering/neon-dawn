import { defineConfig } from 'vite';
import solid from '@solidjs/vite-plugin';
import tailwindcss from '@tailwindcss/vite'
import { optimizeDeps } from 'vite';

export default defineConfig({
	// Turnkey client mode: no index.html and no mount file — the plugin
	// generates the entries around src/App.tsx, wrapped in src/Document.tsx
	// (or a built-in shell). `vite build` prerenders the shell into
	// dist/client/index.html and emits a purely static dist/client.
	plugins: [
		solid({
			start: {
			app: "src/root.tsx"
			}, ssr: false, diagnostics: false
		}),
		tailwindcss()
	],
	server: {
		host: '0.0.0.0'
	},
	build: {
		target: 'esnext',
	    // Keep images as asset files instead of inlining them into the JS bundle.
		assetsInlineLimit: 0,
	},
	resolve: {
		tsconfigPaths: true,
	},
	optimizeDeps: {
		exclude: ["@solidjs/router"]
	}
});
