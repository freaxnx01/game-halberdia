// @ts-expect-error the types of node are not installed, and only this file needs any
import { existsSync, readdirSync, readFileSync } from 'node:fs';
// @ts-expect-error the same
import { createHash } from 'node:crypto';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/** What is seen while the game loads, see app/loading.js. */
const PICTURES = (readdirSync(new URL('./app', import.meta.url)) as string[]).filter((file) => /^load-.*\.webp$/.test(file));
const APP = ['app.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
/** What a phone needs to put the game on its home screen. The names stay the same, as the manifest refers to them. */
const installable: Plugin = {
  name: 'installable',
  apply: 'build',
  generateBundle() {
    for (const file of [...APP, ...PICTURES]) this.emitFile({ type: 'asset', fileName: `assets/${file}`, source: readFileSync(new URL(`./app/${file}`, import.meta.url)) });
  },
  transformIndexHtml: () => [
    { tag: 'link', attrs: { rel: 'manifest', href: './assets/app.webmanifest' }, injectTo: 'head' },
    { tag: 'link', attrs: { rel: 'apple-touch-icon', href: './assets/icon-180.png' }, injectTo: 'head' },
  ],
};

const loading: Plugin = {
  name: 'loading',
  transformIndexHtml: (html, { server }) => ({
    html: server ? html : html.replace('data-pictures="./app/"', 'data-pictures="./assets/"'),
    tags: [{ tag: 'script', children: readFileSync(new URL('./app/loading.js', import.meta.url), 'utf8'), injectTo: 'body' }],
  }),
};

/** The public page also works without internet: see app/offline.js. Textures and figures of our own look are not part of the build, but lie beside it. */
const offline: Plugin = {
  name: 'offline',
  apply: 'build',
  enforce: 'post',
  generateBundle(_, bundle) {
    const here = (path: string) => new URL(path, import.meta.url);
    const own: string[] = existsSync(here('./public/own')) ? readdirSync(here('./public/own')) : [];
    // the other pieces of music are kept once they have been heard, the pictures once they have been seen
    const later = (file: string) => /\/(load-|music-(?!titel|aufbau|schlacht))/.test(file);
    const files = [...Object.keys(bundle).filter((file) => file.startsWith('assets/') && !later(file)), ...own.map((file) => `own/${file}`)].sort();
    const source: string = readFileSync(here('./app/offline.js'), 'utf8');
    const hash = createHash('sha256').update(source).update(files.join()).update(readFileSync(here('./index.html')));
    for (const file of APP) hash.update(readFileSync(here(`./app/${file}`)));
    for (const file of own) hash.update(readFileSync(here(`./public/own/${file}`)));
    this.emitFile({ type: 'asset', fileName: 'offline.js', source: source.replace('__VERSION__', hash.digest('hex').slice(0, 12)).replace('__FILES__', JSON.stringify(files)) });
  },
};

export default defineConfig({
  base: './',
  define: { __BUILT__: JSON.stringify(new Date().toISOString()) },
  plugins: [installable, loading, offline],
  build: { chunkSizeWarningLimit: 1500 },
  // whole games are played in some tests, on machines that have other work too
  test: { testTimeout: 120_000 },
});
