import type { APIContext } from 'astro';
import { createRssFeed } from '../../lib/rss';

export async function GET(context: APIContext) {
  return createRssFeed(context, 'writing');
}
