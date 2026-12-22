import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  // heroImage is a path into public/blog/uploads/ (see public/admin/config.yml's
  // media_folder), not a co-located asset, so it's a plain string rather than
  // the astro:assets image() helper.
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    heroImage: z.string().optional(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
    // Page stays online but asks search engines not to index it, and drops out of
    // the sitemap, RSS, llms.txt and the main blog list.
    noindex: z.boolean().default(false),
  }),
});

export const collections = { blog };
