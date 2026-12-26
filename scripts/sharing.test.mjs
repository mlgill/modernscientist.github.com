import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { publish } from '../netlify/functions/on-deploy.mjs';

test('a publication reaches each selected channel once even when a response is lost', async () => {
  const articles = JSON.parse(await readFile('dist/publications.json')).articles;
  assert.ok(articles.length);
  const site = { id: 'site', url: 'https://modernscientist.com' };
  const env = {
    BUFFER_MODE: 'live', BUFFER_SECTIONS: 'posts,notes', BUFFER_API_KEY: 'fixture',
    BUFFER_X_ID: 'x', BUFFER_MASTODON_ID: 'm', BUFFER_LINKEDIN_ID: 'l',
  };
  const blobs = new Map();
  let version = 0;
  const store = {
    async getWithMetadata(key) { return blobs.get(key); },
    async setJSON(key, data, options) {
      if (options?.onlyIfNew && blobs.has(key)) return { modified: false };
      if (options?.onlyIfMatch && options.onlyIfMatch !== blobs.get(key)?.etag) return { modified: false };
      blobs.set(key, { data, etag: String(++version) });
      return { modified: true };
    },
  };
  const sent = [];
  function run(n, changes, settings) {
    const deploy = {
      id: String(n), commitRef: 'rev' + n, siteId: site.id, createdAt: '2026-01-0' + n,
      context: 'production', branch: 'main', state: 'ready', buildId: 'build', manual: false,
      publishedAt: '2026-01-0' + n, ...changes,
    };
    async function request(url, options) {
      if (url === site.url + '/publications.json') {
        return Response.json({ deploy: String(n), commit: 'rev' + n, previous: 'rev' + (n - 1), articles });
      }
      const { input } = JSON.parse(options.body).variables;
      sent.push(input);
      if (input.channelId === 'm' && input.text.startsWith('New\n')) throw Error('response lost');
      const createPost = input.channelId === 'x'
        ? { __typename: 'PostActionSuccess', post: { id: 'one', status: 'sent' } }
        : { __typename: 'InvalidInputError', message: 'rejected' };
      return Response.json({ data: { createPost } });
    }
    return publish({ site, deploy }, settings, request, () => store);
  }

  await assert.rejects(run(1, {}, { ...env, BUFFER_MASTODON_ID: '' }), /Incomplete Buffer settings/);
  await assert.rejects(run(1, {}, { ...env, BUFFER_MASTODON_ID: 'x' }), /Incomplete Buffer settings/);
  await run(1, {}, env);
  articles.push({ source: 'log', path: '/notes/log/', title: 'Log' });
  const post = { source: 'new', path: '/posts/new/', title: 'New' };
  post.sharing = { path: post.path, X: 'Short', Mastodon: 'New', LinkedIn: 'Longer message' };
  articles.push(post);
  articles.push({ source: 'stale', path: '/posts/stale/', sharing: post.sharing });
  for (const changes of [{ context: 'deploy-preview' }, { siteId: 'other' },
    { manual: true }, { publishedAt: null }, { id: 'stale' }, { commitRef: 'other' }]) {
    await run(2, changes, env);
  }
  await run(2, {}, {});
  assert.equal(sent.length, 0);
  await Promise.all([run(2, {}, env), run(2, {}, env)]);
  post.title = 'Edited';
  await run(3, {}, env);
  await run(1, {}, env);
  post.path = '/posts/renamed/';
  await run(4, {}, env);
  articles.push({ source: 'note', path: '/notes/note/',
    sharing: { path: '/notes/note/', Mastodon: 'Note', LinkedIn: 'Never' } });
  await run(5, {}, env);
  articles.push({ source: 'missed', path: '/posts/missed/', sharing: { path: '/posts/missed/', X: 'Missed' } });
  await run(7, {}, env);
  await run(8, {}, env);
  assert.deepEqual(sent, [
    ['x', 'Short', '/posts/new/'],
    ['m', 'New', '/posts/new/'],
    ['l', 'Longer message', '/posts/new/'],
    ['m', 'Note', '/notes/note/'],
  ].map(([channelId, message, path]) => ({
    channelId, text: message + '\n' + site.url + path,
    mode: 'shareNow', schedulingType: 'automatic',
  })));
  const records = [...blobs.values()].map(row => row.data).filter(row => row.channelId);
  assert.deepEqual(records.map(r => r.status), ['accepted', 'unknown', 'rejected', 'rejected']);
  assert.equal(records[0].postId, 'one');
});
