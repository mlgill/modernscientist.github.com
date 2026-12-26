import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const sharing = z.object({
  path: z.string(),
  X: z.string().trim().min(1).optional(),
  Mastodon: z.string().trim().min(1).optional(),
  LinkedIn: z.string().trim().min(1).optional(),
}).strict().optional();

const writing = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/writing' }),
  schema: z.object({
    title: z.string(),
    sharing,
    date: z.coerce.date(),
    slug: z.string(),
    summary: z.string().optional(),
    tags: z.array(z.string()).default([]),
    notebook: z.string().optional(),
    hasMath: z.boolean().default(false),
    featured: z.boolean().default(false),
    draft: z.boolean().default(false),
  }),
});

const notes = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/notes' }),
  schema: z.object({
    title: z.string(),
    sharing,
    date: z.coerce.date(),
    tags: z.array(z.string()).default([]),
    summary: z.string().optional(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { writing, notes };
