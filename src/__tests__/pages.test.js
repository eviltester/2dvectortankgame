import { build } from 'vite-plus';
import { expect, it } from 'vitest';

it('loads the built game and favicon from the GitHub Pages project directory', async () => {
  const { output } = await build({ logLevel: 'silent', build: { write: false } });
  const html = output.find((file) => file.fileName === 'index.html').source;
  const entry = output.find((file) => file.type === 'chunk' && file.isEntry);
  const site = new URL('https://eviltester.github.io/2dvectortankgame/');
  const script = html.match(/<script[^>]+src="([^"]+)"/)[1];
  const icon = html.match(/<link[^>]+rel="icon"[^>]+href="([^"]+)"/)[1];

  expect(new URL(script, site).href).toBe(site.href + entry.fileName);
  expect(new URL(icon, site).href).toBe(site.href + 'favicon.svg');
});
