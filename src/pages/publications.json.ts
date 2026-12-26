import { getPublishedWriting, getPublishedNotes, getPostUrl, getNoteUrl } from '../lib/posts';

export async function GET() {
  const writing = await getPublishedWriting();
  const notes = await getPublishedNotes();
  return Response.json({
    deploy: process.env.DEPLOY_ID,
    commit: process.env.COMMIT_REF,
    previous: process.env.CACHED_COMMIT_REF,
    articles: [
      ...writing.map(post => ({ source: post.id, path: getPostUrl(post), title: post.data.title, sharing: post.data.sharing })),
      ...notes.map(note => ({ source: note.id, path: getNoteUrl(note), title: note.data.title, sharing: note.data.sharing })),
    ],
  });
}
