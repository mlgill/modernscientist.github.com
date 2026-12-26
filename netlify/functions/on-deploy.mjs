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
  console.warn('Live revision differs. Skipping remaining shares.');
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
    if (response.status >= 400 && response.status < 500) {
      return { status: 'rejected', httpStatus: response.status };
    }
    if (response.ok) {
      const { data, errors } = await response.json();
      const result = data?.createPost;
      if (!errors?.length && result?.__typename === 'PostActionSuccess' && result.post?.id) {
        return { status: 'accepted', postId: result.post.id, bufferStatus: result.post.status };
      }
      if (!errors?.length && result?.message) return { status: 'rejected' };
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
      !deploy.publishedAt || !deploy.id || !deploy.commitRef || !deploy.buildId || deploy.manual) {
    console.info('Skipping event outside a published production build of main.');
    return;
  }

  const sections = live ? env.BUFFER_SECTIONS?.split(',').map(value => value.trim()) : ['posts', 'notes'];
  const channels = {
    X: env.BUFFER_X_ID, Mastodon: env.BUFFER_MASTODON_ID, LinkedIn: env.BUFFER_LINKEDIN_ID,
  };
  const ids = Object.values(channels);
  if (live && (!env.BUFFER_API_KEY || ids.some(id => !id?.trim()) || new Set(ids).size !== ids.length ||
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
  for (const { source, path, sharing } of manifest.articles) {
    const section = path.split('/')[1];
    const key = section + ':' + source;
    if (!seen.has(path) && !seen.has(key) && sections.includes(section) &&
        sharing?.path === path) fresh.push({ path, sharing });
    seen.add(path);
    seen.add(key);
  }
  const saved = await store.setJSON('history', {
    created, commit: deploy.commitRef, seen: [...seen],
  }, history ? { onlyIfMatch: history.etag } : { onlyIfNew: true });
  if (!saved.modified) return;
  if (!history) {
    console.info('Recorded publication baseline', manifest.articles.length);
    return;
  }
  if (manifest.previous !== history.data.commit || deploy.commitRef === history.data.commit) {
    if (fresh.length) console.warn('Build history gap or rebuild. Skipping shares.');
    return;
  }

  for (const { path, sharing } of fresh) {
    const url = origin + path;
    for (const [network, channelId] of Object.entries(channels)) {
      if (network === 'LinkedIn' && !path.startsWith('/posts/')) continue;
      const message = sharing[network];
      if (typeof message !== 'string' || !message.trim()) continue;
      const text = message + '\n' + url;
      if (!live) {
        console.info('Buffer dry run', network, text);
        continue;
      }
      const key = createHash('sha256').update(JSON.stringify([url, channelId])).digest('hex');
      const record = { url, channelId, deploy: deploy.id };
      try {
        if (!await liveManifest(deploy, request)) return;
        const claim = await store.setJSON(key, { ...record, status: 'claimed' }, { onlyIfNew: true });
        if (!claim.modified) continue;
        const result = await submit(request, env.BUFFER_API_KEY, channelId, text);
        await store.setJSON(key, { ...record, ...result });
        if (result.status !== 'accepted') console.warn('Check Buffer delivery', path, network, result.status);
      } catch {
        console.warn('Delivery check failed. Check Buffer before retrying.', path, network);
      }
    }
  }
}

export default {
  deploySucceeded(event) {
    return publish(event, process.env, fetch, getStore);
  },
};
