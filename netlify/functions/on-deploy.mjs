import { createHash } from 'node:crypto';
import { getStore } from '@netlify/blobs';

const origin = 'https://modernscientist.com';

async function liveManifest(deploy, request) {
  const response = await request(origin + '/publications.json', {
    cache: 'no-store', redirect: 'error',
  });
  if (!response.ok) throw Error('Cannot check live publications');
  const manifest = await response.json();
  if (manifest.deploy === deploy.id && manifest.commit === deploy.commitRef) return manifest;
}

async function submit(request, token, channelId, text) {
  try {
    const response = await request('https://api.buffer.com', {
      method: 'POST',
      redirect: 'error',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: `mutation Share($input: CreatePostInput!) {
          createPost(input: $input) {
            __typename
            ... on PostActionSuccess { post { id status } }
            ... on MutationError { message }
          }
        }`,
        variables: { input: { channelId, text, mode: 'shareNow', schedulingType: 'automatic' } },
      }),
    });
    if (response.ok) {
      const { data, errors } = await response.json();
      const result = data?.createPost;
      if (!errors && result?.__typename === 'PostActionSuccess' && result.post?.id) {
        return { status: 'accepted', postId: result.post.id, bufferStatus: result.post.status };
      }
      if (!errors && result?.message) return { status: 'rejected' };
    }
  } catch {
    // A lost response may still mean Buffer accepted the post.
  }
  return { status: 'unknown' };
}

export async function publish({ deploy, site }, env, request, openStore) {
  const live = env.BUFFER_MODE === 'live';
  if (!live && env.BUFFER_MODE !== 'dry-run') return;
  if (site.url !== origin || !site.id || site.id !== deploy.siteId ||
      deploy.context !== 'production' || deploy.branch !== 'main' || deploy.state !== 'ready' ||
      !deploy.publishedAt || !deploy.id || !deploy.commitRef || deploy.manual !== false) return;

  const sections = live ? env.BUFFER_SECTIONS?.split(',') : ['posts', 'notes'];
  const channels = [env.BUFFER_X_ID, env.BUFFER_MASTODON_ID, env.BUFFER_LINKEDIN_ID];
  if (live && (!env.BUFFER_API_KEY || channels.some(id => !id) || new Set(channels).size !== 3 ||
      !sections?.every(section => ['posts', 'notes'].includes(section)))) {
    throw Error('Incomplete Buffer settings');
  }

  const manifest = await liveManifest(deploy, request);
  if (!manifest) return;
  const store = openStore({ name: 'publications-' + env.BUFFER_MODE, consistency: 'strong' });
  const history = await store.getWithMetadata('history', { type: 'json' });
  const created = Date.parse(deploy.createdAt);
  if (!Number.isFinite(created) || (history && created <= history.data.created)) return;

  // Remember removed, excluded and renamed articles too. Advance before any external writes.
  const seen = new Set(history ? history.data.seen : []);
  const fresh = [];
  for (const { source, path, title } of manifest.articles) {
    const section = path.split('/')[1];
    const key = section + ':' + source;
    if (!seen.has(path) && !seen.has(key) && sections.includes(section)) fresh.push({ path, title });
    seen.add(path);
    seen.add(key);
  }
  const saved = await store.setJSON('history', {
    created, commit: deploy.commitRef, seen: [...seen],
  }, history ? { onlyIfMatch: history.etag } : { onlyIfNew: true });
  if (!saved.modified || !history) return;
  if (manifest.previous !== history.data.commit || deploy.commitRef === history.data.commit) {
    if (fresh.length) console.warn('Build history gap or rebuild. Skipping shares.');
    return;
  }

  for (const { path, title } of fresh) {
    const url = origin + path;
    const text = title + '\n' + url;
    if (!live) {
      console.info('Buffer dry run', text);
      continue;
    }
    for (const channelId of channels) {
      if (!await liveManifest(deploy, request)) return;
      const key = createHash('sha256').update(JSON.stringify([url, channelId])).digest('hex');
      const record = { url, channelId, deploy: deploy.id };
      const claim = await store.setJSON(key, { ...record, status: 'claimed' }, { onlyIfNew: true });
      if (!claim.modified) continue;
      const result = await submit(request, env.BUFFER_API_KEY, channelId, text);
      await store.setJSON(key, { ...record, ...result });
      if (result.status !== 'accepted') console.warn('Check Buffer delivery', path, result.status);
    }
  }
}

export default {
  deploySucceeded(event) {
    return publish(event, process.env, fetch, getStore);
  },
};
