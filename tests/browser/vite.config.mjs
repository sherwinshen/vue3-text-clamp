import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { defineConfig } from 'vite';
const require = createRequire(import.meta.url);
const release = process.env.CLAMP_RELEASE_ENTRY ?? resolve(import.meta.dirname, '../../lib/text-clamp.esm.js');
const stock = process.env.CLAMP_STOCK_ENTRY ?? release;
const vueEntry = process.env.VUE_COMPAT_ENTRY ?? require.resolve('vue/dist/vue.runtime.esm-bundler.js');
const resizeEntry = resolve(dirname(require.resolve('resize-detector/package.json')), 'esm/index.js');
export default defineConfig({
  resolve: { alias: { '@stock': stock, '@patched': release, vue: vueEntry, 'resize-detector': resizeEntry } },
  server: {fs:{allow:[resolve(import.meta.dirname,'../..'), dirname(release), dirname(stock), dirname(vueEntry)]}},
});
