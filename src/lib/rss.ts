import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getAllPublishedEntries } from './posts';

export async function createRssFeed(context: APIContext) {
  const entries = await getAllPublishedEntries();

  return rss({
    title: 'modernscientist',
    description:
      'Personal notebook of Python tinkering, scientific computing, macOS automation, and weekend builds by Michelle Lynn Gill.',
    site: context.site ?? new URL('https://modernscientist.com'),
    items: entries.map((entry) => ({
      title: entry.title,
      pubDate: entry.date,
      description: entry.excerpt,
      link: entry.url,
      categories: entry.tags,
    })),
    customData: '<language>en-us</language>',
  });
}
