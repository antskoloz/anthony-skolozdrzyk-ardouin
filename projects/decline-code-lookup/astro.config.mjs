// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { readdirSync, readFileSync } from 'node:fs';

// Pages that carry a noindex tag (category lists, thin codes) stay out of the sitemap.
const codesDir = new URL('./src/content/codes/', import.meta.url);
const noindexCodes = readdirSync(codesDir)
  .map((f) => readFileSync(new URL(f, codesDir), 'utf8'))
  .filter((s) => /^noindex:\s*true\s*$/m.test(s))
  .map((s) => s.match(/^slug:\s*["']?([^"'\s]+)/m)?.[1]);

// https://astro.build/config
export default defineConfig({
  site: 'https://anthonysko.com',
  base: '/projects/decline-code-lookup',
  integrations: [
    sitemap({
      filter: (page) => !page.includes('/category/') && !noindexCodes.some((slug) => page.endsWith(`/codes/${slug}/`)),
    }),
  ],
});
