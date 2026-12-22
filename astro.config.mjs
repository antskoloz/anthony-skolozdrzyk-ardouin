// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { readdirSync, readFileSync } from 'node:fs';
import { blogPillars, MIN_INDEXABLE_POSTS } from './src/data/blog-pillars.ts';

// Post URL -> last-modified date (updatedDate, else pubDate) from frontmatter,
// so the blog sitemap carries <lastmod> for search engines.
const blogDir = new URL('./src/content/blog/', import.meta.url);
const posts = readdirSync(blogDir)
  .filter((f) => f.endsWith('.md'))
  .map((f) => ({ id: f.replace(/\.md$/, ''), src: readFileSync(new URL(f, blogDir), 'utf8') }));
const hasFlag = (src, key) => new RegExp(`^${key}:\\s*true\\s*$`, 'm').test(src);

// Pages that carry a noindex tag must stay out of the sitemap.
const noindexPosts = new Set(posts.filter((p) => hasFlag(p.src, 'noindex')).map((p) => p.id));
const indexableIds = new Set(posts.filter((p) => !hasFlag(p.src, 'noindex') && !hasFlag(p.src, 'draft')).map((p) => p.id));
const thinTopics = new Set(
  blogPillars
    .filter((p) => p.postSlugs.filter((id) => indexableIds.has(id)).length < MIN_INDEXABLE_POSTS)
    .map((p) => p.slug),
);

// This post was public, then went back to draft, so its URL returned a 404.
// The redirect switches itself off when the post is published again.
const MOVED = 'why-platform-reported-conversions-overstate-impact';
const redirects = posts.some((p) => p.id === MOVED && hasFlag(p.src, 'draft'))
  ? { [`/blog/${MOVED}/`]: '/blog/attribution-vs-incrementality-vs-mmm/' }
  : {};

const postLastmod = Object.fromEntries(
  readdirSync(blogDir)
    .filter((f) => f.endsWith('.md'))
    .map((f) => {
      const src = readFileSync(new URL(f, blogDir), 'utf8');
      const field = (key) => src.match(new RegExp(`^${key}:\\s*["']?([^"'\\r\\n]+)`, "m"))?.[1];
      const d = new Date(field('updatedDate') ?? field('pubDate'));
      return [`https://anthonysko.com/blog/${f.replace(/\.md$/, '')}/`, d];
    })
    .filter(([, d]) => !isNaN(d.getTime())),
);

// https://astro.build/config
export default defineConfig({
  // GitHub Pages custom domain (anthonysko.com, ADR-007): the site is served
  // from the domain root, so no `base` path is needed.
  // See https://docs.astro.build/en/guides/deploy/github/
  site: 'https://anthonysko.com',
  trailingSlash: 'always',
  redirects,
  integrations: [
    sitemap({
      // The homepage (EN/FR/DE) is plain HTML served from public/ and already
      // has a hand-maintained sitemap.xml — this integration only needs to
      // cover the Astro-rendered blog routes, so it writes to its own file.
      filter: (page) => {
        const path = new URL(page).pathname;
        if (!path.startsWith('/blog/')) return false;
        const topic = path.match(/^\/blog\/topics\/([^/]+)\/$/)?.[1];
        if (topic) return !thinTopics.has(topic);
        const id = path.split('/')[2];
        return !noindexPosts.has(id) && !(`/blog/${id}/` in redirects);
      },
      serialize(item) {
        const d = postLastmod[item.url];
        if (d) item.lastmod = d.toISOString();
        return item;
      },
    }),
  ],
  build: {
    format: 'directory',
  },
});
