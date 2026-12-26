import { getCollection, type CollectionEntry } from 'astro:content';

export type WritingEntry = CollectionEntry<'writing'>;
export type NoteEntry = CollectionEntry<'notes'>;

export async function getPublishedWriting(reviewFile?: string): Promise<WritingEntry[]> {
  const posts = await getCollection('writing', ({ data, filePath }) => !data.draft || (!!reviewFile && filePath === reviewFile));
  return posts.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

export async function getPublishedNotes(reviewFile?: string): Promise<NoteEntry[]> {
  const notes = await getCollection('notes', ({ data, filePath }) => !data.draft || (!!reviewFile && filePath === reviewFile));
  return notes.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

export function getDateParts(date: Date): { year: string; month: string; day: string; iso: string } {
  const year = String(date.getUTCFullYear());
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return { year, month, day, iso: `${year}-${month}-${day}` };
}

/**
 * Preserves the exact original Pelican URL structure:
 * /posts/YYYY/YYYY-MM-DD-slug/
 */
export function getPostRouteParams(post: WritingEntry): { year: string; slug: string } {
  const { year, iso } = getDateParts(post.data.date);
  return {
    year,
    slug: `${iso}-${post.data.slug}`,
  };
}

export function getPostUrl(post: WritingEntry): string {
  const { year, slug } = getPostRouteParams(post);
  return `/posts/${year}/${slug}/`;
}

export function getNoteUrl(note: NoteEntry): string {
  const slug = note.id.replace(/\.md$/, '');
  return `/notes/${slug}/`;
}

export function formatDate(date: Date, style: 'long' | 'short' | 'mono' = 'short'): string {
  const { year, month, day } = getDateParts(date);
  if (style === 'mono') return `${year}.${month}.${day}`;
  const monthsShort = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthsLong = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const mIdx = Number(month) - 1;
  const dNum = Number(day);
  return style === 'long' ? `${monthsLong[mIdx]} ${dNum}, ${year}` : `${monthsShort[mIdx]} ${dNum}, ${year}`;
}

export function estimateReadingTime(body: string | undefined): string {
  if (!body) return '2 min read';
  const cleaned = body
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/```[\s\S]*?```/g, ' code ')
    .replace(/\s+/g, ' ')
    .trim();
  const words = cleaned ? cleaned.split(' ').length : 0;
  const minutes = Math.max(1, Math.round(words / 220));
  return `${minutes} min read`;
}

export function slugifyTag(tag: string): string {
  return tag
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function getExcerpt(post: WritingEntry | NoteEntry, maxLen = 200): string {
  if (post.data.summary) return post.data.summary;
  const body = (post.body || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\[\^[^\]]+\]/g, '')
    .replace(/[#*_>`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (body.length <= maxLen) return body;
  return body.slice(0, maxLen - 1).replace(/\s+\S*$/, '') + '…';
}

export interface PublishedEntry {
  kind: 'writing' | 'note';
  title: string;
  date: Date;
  url: string;
  tags: string[];
  excerpt: string;
  readingTime: string;
  notebook?: string;
}

export async function getAllPublishedEntries(): Promise<PublishedEntry[]> {
  const [writing, notes] = await Promise.all([getPublishedWriting(), getPublishedNotes()]);

  const writingEntries: PublishedEntry[] = writing.map((post) => ({
    kind: 'writing',
    title: post.data.title,
    date: post.data.date,
    url: getPostUrl(post),
    tags: post.data.tags,
    excerpt: getExcerpt(post, 200),
    readingTime: estimateReadingTime(post.body),
    notebook: post.data.notebook,
  }));

  const noteEntries: PublishedEntry[] = notes.map((note) => ({
    kind: 'note',
    title: note.data.title,
    date: note.data.date,
    url: getNoteUrl(note),
    tags: note.data.tags,
    excerpt: getExcerpt(note, 200),
    readingTime: estimateReadingTime(note.body),
  }));

  return [...writingEntries, ...noteEntries].sort((a, b) => {
    const diff = b.date.getTime() - a.date.getTime();
    if (diff !== 0) return diff;
    return a.title.localeCompare(b.title);
  });
}

export interface TagGroup {
  slug: string;
  name: string;
  count: number;
  writingCount: number;
  noteCount: number;
  entries: PublishedEntry[];
}

export async function getTagGroups(): Promise<TagGroup[]> {
  const entries = await getAllPublishedEntries();
  const map = new Map<string, TagGroup>();

  for (const entry of entries) {
    const seenSlugs = new Set<string>();
    for (const rawTag of entry.tags) {
      const slug = slugifyTag(rawTag);
      if (!slug || seenSlugs.has(slug)) continue;
      seenSlugs.add(slug);

      let group = map.get(slug);
      if (!group) {
        group = {
          slug,
          name: rawTag,
          count: 0,
          writingCount: 0,
          noteCount: 0,
          entries: [],
        };
        map.set(slug, group);
      }

      group.count += 1;
      if (entry.kind === 'writing') group.writingCount += 1;
      else group.noteCount += 1;
      group.entries.push(entry);
    }
  }

  return [...map.values()].sort((a, b) => {
    if (b.count !== a.count) return b.count - a.count;
    return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
  });
}
