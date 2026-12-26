import { dev } from 'astro';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, relative } from 'node:path';

const file = relative(process.cwd(), resolve(process.argv[2] || '.'));
if (!/^src\/content\/(writing|notes)\/.+\.md$/.test(file)) {
  throw Error('Run npm run review -- src/content/writing/example.md or use a note in src/content/notes/');
}
process.env.REVIEW_FILE = file;
let source = readFileSync(file, 'utf8');

await dev({
  devToolbar: { enabled: false },
  server: { host: '127.0.0.1', port: 8767 },
  vite: { plugins: [{
    name: 'local-sharing-review',
    configureServer(server) {
      server.middlewares.use('/__sharing', async (req, res) => {
        const fail = (status, message) => { res.writeHead(status); res.end(message); };
        if (req.method !== 'POST' || req.headers.origin !== 'http://127.0.0.1:' + req.socket.localPort ||
            req.headers['content-type'] !== 'application/json') return fail(403, 'Local review only.');
        try {
          let body = '';
          req.setEncoding('utf8');
          for await (const chunk of req) body += chunk;
          const { target, sharing } = JSON.parse(body);
          if (target !== file || readFileSync(file, 'utf8') !== source) {
            return fail(409, 'The file changed. Restart the review before saving.');
          }
          const header = source.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
          if (!header) return fail(400, 'Missing Markdown frontmatter.');
          const fields = header[1];
          const line = 'sharing: ' + JSON.stringify(sharing);
          const updated = /^sharing:/m.test(fields)
            ? fields.replace(/^sharing: \{.*\}$/m, () => line)
            : fields + (source.startsWith('---\r') ? '\r\n' : '\n') + line;
          if (!updated.split(/\r?\n/).includes(line)) return fail(400, 'Check the existing sharing field.');
          const next = source.replace(header[0], () => header[0].replace(fields, () => updated));
          if (next !== source) writeFileSync(file, next);
          source = next;
          res.end('Saved');
        } catch {
          fail(500, 'Could not save sharing choices. Check the Markdown file.');
        }
      });
    },
  }] },
});
