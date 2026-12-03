import adapter from '@sveltejs/adapter-node';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
export default {
	preprocess: vitePreprocess(),
	kit: {
		// precompress: ship gzip + brotli copies of JS/CSS so they're served without compressing per request.
		adapter: adapter({ precompress: true })
	}
};
