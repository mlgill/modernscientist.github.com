import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getAllPublishedEntries } from './posts';

export async function createRssFeed(context: APIContext, section?: 'writing') {
  const all = await getAllPublishedEntries();
  const entries = section ? all.filter((entry) => entry.kind === section) : all;

  return rss({
    title: section ? 'modernscientist · Writing' : 'modernscientist',
    description:
      'Personal notebook of Python tinkering, scientific computing, macOS automation, and weekend builds.',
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
