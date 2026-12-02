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
  const installed = require('vue3-text-clamp').default;
  assert.equal(typeof installed.install, 'function');
  assert.equal(require('vue3-text-clamp/lib/text-clamp.js').default, installed);
  assert.equal(require('vue3-text-clamp/lib/text-clamp.esm.js').default, installed);
  const Child = { name: 'Child', render: () => null };
  const app = createSSRApp({});
  app.use(withInstall(Child, 'Custom', ['Alias']));
  assert.equal(app.component('Custom'), Child);
  assert.equal(app.component('Alias'), Child);
});

test('server renders escaped text and both historical and PascalCase tags', async () => {
  const app = createSSRApp({
    render: () => h('main', ['text-clamp', 'TextClamp'].map(name => h(resolveComponent(name), { text: '<safe>& visible', maxLines: 2 }))),
  }).use(TextClamp);
  const html = await renderToString(app);
  assert.equal((html.match(/class="text-clamp"/g) ?? []).length, 2);
  assert.match(html, />&lt;safe&gt;&amp; visible<\/span>/);
});

test('SSR tolerates null/omitted async text and renders an empty span', async () => {
  for(const value of [undefined, null]) {
    const app=createSSRApp({ render: () => h(TextClamp, {text:value,maxLines:2}) });
    app.config.warnHandler=()=>{}; // Vue's public string prop validation still applies.
    const html=await renderToString(app);
    assert.match(html.replace(/<!--.*?-->/g, ""), /<span><span><\/span><\/span>/);
    assert.doesNotMatch(html, /aria-label=/);
  }
});
