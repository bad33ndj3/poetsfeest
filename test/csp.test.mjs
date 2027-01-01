import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

// GitHub Pages stuurt onze server-headers niet mee, dus elke pagina met modellen draagt de regel zelf.
for (const page of ['index.html', 'test.html']) {
  test(`${page} heeft dezelfde CSP als de server`, () => {
    const server = read('../server.mjs').match(/'Content-Security-Policy': "(.*)",/)[1];
    assert.ok(read(`../public/${page}`).includes(`content="${server}"`));
  });
}
