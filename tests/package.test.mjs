import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { createSSRApp, h, resolveComponent } from 'vue';
import { renderToString } from 'vue/server-renderer';
import TextClamp, { withInstall } from 'vue3-text-clamp';

test('native exports preserve default component and withInstall', () => {
  const require = createRequire(import.meta.url);
  assert.equal(typeof withInstall, 'function');
  assert.equal(typeof TextClamp.install, 'function');
  assert.equal(typeof require('vue3-text-clamp').default.install, 'function');
});

test('server renders escaped text and both historical and PascalCase tags', async () => {
  const app = createSSRApp({
    render: () => h('main', ['text-clamp', 'TextClamp'].map(name => h(resolveComponent(name), { text: '<safe>& visible', maxLines: 2 }))),
  }).use(TextClamp);
  const html = await renderToString(app);
  assert.equal((html.match(/class="text-clamp"/g) ?? []).length, 2);
  assert.match(html, />&lt;safe&gt;&amp; visible<\/span>/);
});
