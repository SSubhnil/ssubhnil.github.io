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
    // Authors shown in the post header; defaults to the site owner.
    authors: z.array(z.string()).optional(),
    // Resource links shown with icons in the post header, e.g. code and data.
    links: z
      .array(
        z.object({
          label: z.string(),
          url: z.string(),
          kind: z.enum(['code', 'data', 'paper', 'post', 'demo', 'link']).optional(),
        }),
      )
      .default([]),
    // GitHub repository ("owner/name") whose issues host the post's discussion.
    // Omitted: the repository of the first GitHub link in `links`, else this site's
    // repository. Set false to hide the discussion links.
    discuss: z.union([z.string().regex(/^[\w.-]+\/[\w.-]+$/), z.literal(false)]).optional(),
    // Whether that repository has GitHub Discussions turned on. Omitted: true for a
    // post's own repository, SITE.repoDiscussions for this site's repository.
    discussions: z.boolean().optional(),
    // The contents navigator; set false for a very short post.
    toc: z.boolean().default(true),
    // Optional shorter navigator labels, keyed by heading id (the URL fragment).
    tocLabels: z.record(z.string(), z.string()).default({}),
    // Drafts are built only with `npm run drafts` and never appear on the live site.
    draft: z.boolean().default(false),
  }),
});

export const collections = { blog };
