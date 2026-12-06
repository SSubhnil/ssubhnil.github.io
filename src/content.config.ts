import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const blog = defineCollection({
  loader: glob({ base: './src/content/blog', pattern: '**/*.{md,mdx}' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    tags: z.array(z.string()).default([]),
    // Preview image for link cards (LinkedIn, social sites): a path under public/, 1200x627 PNG.
    image: z.string().optional(),
    // Drafts are built only with `npm run drafts` and never appear on the live site.
    draft: z.boolean().default(false),
  }),
});

export const collections = { blog };
