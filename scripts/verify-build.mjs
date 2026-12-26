#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const contentDir = path.join(rootDir, 'src', 'content');

const LEGACY_POST_PERMALINKS = [
  '/posts/2012/2012-12-16-hello_part_deux/index.html',
  '/posts/2013/2013-03-16-to_my_friend/index.html',
  '/posts/2013/2013-04-07-for_some_this_is_a_busy_week/index.html',
  '/posts/2013/2013-05-26-please_update_your_rss_subscription/index.html',
  '/posts/2013/2013-05-29-binary_integer_programming_with_python/index.html',
  '/posts/2013/2013-06-02-my_octopelican_python_blog/index.html',
  '/posts/2013/2013-06-09-simulation_of_nmr_shaped_pulses/index.html',
  '/posts/2013/2013-06-14-visualization_of_nmr_shaped_pulses/index.html',
  '/posts/2013/2013-10-12-automated_notifications_of_experiment_progress/index.html',
  '/posts/2013/2013-10-19-automated_notifications_of_experiment_progress_part_2/index.html',
  '/posts/2013/2013-10-24-easy_syntax_highlighting_with_pygments/index.html',
  '/posts/2014/2014-02-06-torrential_file_synchronization/index.html',
  '/posts/2014/2014-02-21-encryption_of_bittorrent_sync_peers/index.html',
  '/posts/2015/2015-01-04-secure_password_use_in_scripts/index.html',
  '/posts/2015/2015-07-22-throwing_the_book_at_your_data/index.html',
  '/posts/2016/2016-07-17-pdLSR_pandas_aware_least_squares_regression/index.html',
  '/posts/2016/2016-07-24-git_commit_update_life/index.html',
  '/posts/2016/2016-09-28-prediction_of_zika_outbreaks/index.html',
  '/posts/2016/2016-10-02-blogging_oreillys_artificial_intelligence_conference/index.html',
  '/posts/2017/2017-06-11-weekend_hacks_my_very_deep_learning_box/index.html',
];

const CORE_FILES = [
  '/index.html',
  '/writing/index.html',
  '/notes/index.html',
  '/archive/index.html',
  '/tags/index.html',
  '/search/index.html',
  '/404.html',
  '/rss.xml',
  '/feeds/main_rss.xml',
  '/robots.txt',
  '/pagefind/pagefind.js',
  '/pagefind/pagefind-ui.js',
];

const SITE_ORIGIN_RE = /^https?:\/\/(?:www\.)?modernscientist\.com(\/.*)?$/i;

function walk(dir, results = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(fullPath, results);
    } else {
      results.push(fullPath);
    }
  }
  return results;
}

function isFile(filePath) {
  try {
    return fs.statSync(filePath).isFile();
  } catch {
    return false;
  }
}

function distTargetExists(urlPath) {
  const clean = urlPath.split('#')[0].split('?')[0] || '/';
  let decoded;
  try {
    decoded = decodeURIComponent(clean);
  } catch {
    return false;
  }
  const resolved = path.join(distDir, decoded);
  if (isFile(resolved)) return true;
  if (isFile(path.join(resolved, 'index.html'))) return true;
  return false;
}

function parseFrontmatter(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const fmMatch = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const fm = fmMatch ? fmMatch[1] : '';
  const isDraft = /^\s*draft\s*:\s*true\s*$/m.test(fm);
  const slugMatch = fm.match(/^\s*slug\s*:\s*["']?([^"'\r\n]+)["']?\s*$/m);
  return {
    isDraft,
    slug: slugMatch ? slugMatch[1].trim() : null,
    basename: path.basename(filePath, '.md'),
  };
}

function scanCollection(collectionName) {
  const dir = path.join(contentDir, collectionName);
  const draftTokens = new Set();
  let publishedCount = 0;

  if (!fs.existsSync(dir)) {
    return { publishedCount, draftTokens };
  }

  for (const file of walk(dir)) {
    if (!file.endsWith('.md')) continue;
    const { isDraft, slug, basename } = parseFrontmatter(file);
    if (isDraft) {
      if (slug) draftTokens.add(slug);
      draftTokens.add(basename);
    } else {
      publishedCount += 1;
    }
  }

  return { publishedCount, draftTokens };
}

const writingCollection = scanCollection('writing');
const notesCollection = scanCollection('notes');
const expectedWritingCount = writingCollection.publishedCount;
const expectedNotesCount = notesCollection.publishedCount;
const expectedTotalCount = expectedWritingCount + expectedNotesCount;
const discoveredDraftTokens = [
  ...new Set([
    'imbibing_in_NLP_an_analysis_of_wine_reviews',
    ...writingCollection.draftTokens,
    ...notesCollection.draftTokens,
  ]),
];

const failures = [];
let checksPassed = 0;

function check(label, fn) {
  const errors = fn();
  if (errors.length === 0) {
    checksPassed += 1;
    console.log(`PASS  ${label}`);
  } else {
    console.error(`FAIL  ${label} (${errors.length} issue${errors.length === 1 ? '' : 's'})`);
    for (const err of errors.slice(0, 20)) {
      console.error(`      - ${err}`);
    }
    if (errors.length > 20) {
      console.error(`      ... and ${errors.length - 20} more`);
    }
    failures.push({ label, errors });
  }
}

if (!fs.existsSync(distDir)) {
  console.error('FAIL  dist/ directory not found. Run `npm run build` first.');
  process.exit(1);
}

const allDistFiles = walk(distDir);
const htmlFiles = allDistFiles.filter((f) => f.endsWith('.html')).sort();

// 1. All 20 legacy post permalinks exist
check(`Legacy post permalinks (${LEGACY_POST_PERMALINKS.length} posts)`, () => {
  const errors = [];
  for (const route of LEGACY_POST_PERMALINKS) {
    if (!isFile(path.join(distDir, route))) {
      errors.push(`Missing legacy post: ${route}`);
    }
  }
  return errors;
});

// 2. Core pages, feeds, and Pagefind assets exist
check(`Core pages, feeds, and Pagefind assets (${CORE_FILES.length} files)`, () => {
  const errors = [];
  for (const route of CORE_FILES) {
    if (!isFile(path.join(distDir, route))) {
      errors.push(`Missing core asset: ${route}`);
    }
  }
  return errors;
});

// 3. Zero broken internal links, images, media sources, scripts, or stylesheets
check(`Internal links and local assets across ${htmlFiles.length} HTML files`, () => {
  const errors = [];
  const attrRe = /<(a|img|source|video|audio|script|link)\b[^>]*?\b(href|src|poster)=["']([^"']+)["']/gi;

  for (const file of htmlFiles) {
    const html = fs.readFileSync(file, 'utf8');
    const relFile = path.relative(distDir, file);
    let match;
    while ((match = attrRe.exec(html)) !== null) {
      const [, tag, attr, rawUrl] = match;
      let localPath = null;

      if (rawUrl.startsWith('/') && !rawUrl.startsWith('//')) {
        localPath = rawUrl;
      } else {
        const originMatch = rawUrl.match(SITE_ORIGIN_RE);
        if (originMatch) {
          localPath = originMatch[1] || '/';
        }
      }

      if (localPath !== null && !distTargetExists(localPath)) {
        errors.push(`${relFile}: broken <${tag} ${attr}="${rawUrl}">`);
      }
    }
  }
  return errors;
});

// 4. Zero KaTeX parse errors and verify math pages rendered KaTeX
check(`KaTeX math rendering across ${htmlFiles.length} HTML files`, () => {
  const errors = [];
  let katexPages = 0;

  for (const file of htmlFiles) {
    const html = fs.readFileSync(file, 'utf8');
    const relFile = path.relative(distDir, file);
    const errorMatches = html.match(/katex-error/g);
    if (errorMatches) {
      errors.push(`${relFile}: found ${errorMatches.length} .katex-error occurrence(s)`);
    }
    if (html.includes('class="katex"')) {
      katexPages += 1;
    }
  }

  if (katexPages < 3) {
    errors.push(`Expected at least 3 pages with rendered KaTeX math, found ${katexPages}`);
  }
  return errors;
});

// 5. Embedded HTML / JSAnimation integrity
check('Embedded JSAnimation & HTML code block integrity', () => {
  const errors = [];
  const vizPath = path.join(
    distDir,
    'posts/2013/2013-06-14-visualization_of_nmr_shaped_pulses/index.html',
  );
  const posterRoute = '/images/notebooks/nmr-pulse-poster.webp';
  const posterPath = path.join(distDir, 'images/notebooks/nmr-pulse-poster.webp');
  const framesPath = path.join(distDir, 'data/nmr-pulse-frames.json');

  if (!isFile(vizPath)) {
    errors.push('Missing visualization_of_nmr_shaped_pulses/index.html');
  } else {
    const htmlSize = fs.statSync(vizPath).size;
    if (htmlSize >= 150 * 1024) {
      errors.push(
        `visualization_of_nmr_shaped_pulses/index.html is too large (${htmlSize} bytes; expected < 153600 bytes)`,
      );
    }

    const html = fs.readFileSync(vizPath, 'utf8');
    const animStart = html.indexOf('<div class="nb-animation"');
    if (animStart === -1) {
      errors.push('visualization_of_nmr_shaped_pulses: missing .nb-animation container');
    } else {
      const animEnd = html.indexOf('<p>Note that the arrows', animStart);
      const animHtml = animEnd === -1 ? html.slice(animStart) : html.slice(animStart, animEnd);
      if (animHtml.length >= 25 * 1024) {
        errors.push(
          `visualization_of_nmr_shaped_pulses: .nb-animation block is too large (${animHtml.length} bytes; expected < 25600 bytes)`,
        );
      }

      const scripts = [...animHtml.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);

      if (scripts.length < 1) {
        errors.push(`visualization_of_nmr_shaped_pulses: expected >= 1 <script> block in .nb-animation, found ${scripts.length}`);
      }
      scripts.forEach((code, idx) => {
        try {
          new Function(code);
        } catch (err) {
          errors.push(`visualization_of_nmr_shaped_pulses: JS syntax error in animation script #${idx + 1}: ${err.message}`);
        }
      });

      const nonScript = animHtml.replace(/<script[\s\S]*?<\/script>/gi, '');
      if (nonScript.includes('Animation.prototype')) {
        errors.push('visualization_of_nmr_shaped_pulses: JSAnimation code leaked outside <script> tag');
      }

      if (!nonScript.includes(`src="${posterRoute}"`)) {
        errors.push(`visualization_of_nmr_shaped_pulses: missing poster image reference ${posterRoute}`);
      }

      const buttonCount = (animHtml.match(/<button\b[^>]*onclick="animBPSIWHUYGHJWNNVL\./g) || []).length;
      if (buttonCount < 9) {
        errors.push(`visualization_of_nmr_shaped_pulses: expected 9 animation control buttons, found ${buttonCount}`);
      }
    }
  }

  if (!isFile(posterPath)) {
    errors.push(`Missing animation poster image: ${posterRoute}`);
  }

  if (!isFile(framesPath)) {
    errors.push('Missing animation frames JSON bundle: /data/nmr-pulse-frames.json');
  } else {
    try {
      const parsed = JSON.parse(fs.readFileSync(framesPath, 'utf8'));
      if (!Array.isArray(parsed)) {
        errors.push('data/nmr-pulse-frames.json: expected a JSON array of frame data URIs');
      } else {
        const webpFrames = parsed.filter(
          (item) => typeof item === 'string' && item.startsWith('data:image/webp;base64,'),
        );
        if (webpFrames.length < 200 || webpFrames.length !== parsed.length) {
          errors.push(
            `data/nmr-pulse-frames.json: expected >= 200 valid data:image/webp;base64, frames, found ${webpFrames.length}/${parsed.length}`,
          );
        }
      }
    } catch (err) {
      errors.push(`data/nmr-pulse-frames.json: invalid JSON (${err.message})`);
    }
  }

  for (const file of htmlFiles) {
    const html = fs.readFileSync(file, 'utf8');
    const relFile = path.relative(distDir, file);
    const preBlocks = html.match(/<pre[\s\S]*?<\/pre>/gi) || [];
    if (preBlocks.some((block) => /<p[\s>]/i.test(block))) {
      errors.push(`${relFile}: malformed <pre> block contains <p> elements`);
    }
  }

  return errors;
});

// 6. Zero draft post leaks in dist/ or RSS/sitemaps
check('Zero draft post leaks in dist/, RSS feeds, and sitemaps', () => {
  const errors = [];

  for (const file of allDistFiles) {
    const relFile = path.relative(distDir, file);
    for (const token of discoveredDraftTokens) {
      if (relFile.toLowerCase().includes(token.toLowerCase())) {
        errors.push(`Draft file emitted in dist/: ${relFile}`);
      }
    }

    if (file.endsWith('.html') || file.endsWith('.xml') || file.endsWith('.json')) {
      const text = fs.readFileSync(file, 'utf8');
      for (const token of discoveredDraftTokens) {
        if (text.includes(token)) {
          errors.push(`Draft token "${token}" leaked in ${relFile}`);
        }
      }
    }
  }
  return errors;
});

// 7. Valid RSS XML containing all published Writing + Lab Notes entries
check(
  `Valid RSS XML feeds with ${expectedTotalCount} published entries (${expectedWritingCount} Writing + ${expectedNotesCount} Lab Notes)`,
  () => {
    const errors = [];
    const feedFiles = ['/rss.xml', '/feeds/main_rss.xml', '/writing/rss.xml'];

    if (expectedWritingCount < LEGACY_POST_PERMALINKS.length) {
      errors.push(
        `Expected at least ${LEGACY_POST_PERMALINKS.length} published Writing posts in src/content/writing/, found ${expectedWritingCount}`,
      );
    }

    for (const feedRoute of feedFiles) {
      const expectedNotes = feedRoute === '/writing/rss.xml' ? 0 : expectedNotesCount;
      const expectedItems = expectedWritingCount + expectedNotes;
      const feedPath = path.join(distDir, feedRoute);
      if (!isFile(feedPath)) {
        errors.push(`Missing RSS feed: ${feedRoute}`);
        continue;
      }

      const xml = fs.readFileSync(feedPath, 'utf8').trim();
      if (!xml.startsWith('<?xml')) {
        errors.push(`${feedRoute}: missing <?xml declaration`);
      }
      if (!/<rss\b[^>]*>[\s\S]*<channel>[\s\S]*<\/channel>\s*<\/rss>$/.test(xml)) {
        errors.push(`${feedRoute}: malformed <rss><channel>...</channel></rss> structure`);
      }

      const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)];
      if (items.length !== expectedItems) {
        errors.push(
          `${feedRoute}: expected ${expectedItems} <item> entries, found ${items.length}`,
        );
      }

      let writingCount = 0;
      let notesCount = 0;

      for (const [idx, match] of items.entries()) {
        const body = match[1];
        const title = (body.match(/<title>([\s\S]*?)<\/title>/) || [])[1]?.trim();
        const link = (body.match(/<link>([\s\S]*?)<\/link>/) || [])[1]?.trim();
        const pubDate = (body.match(/<pubDate>([\s\S]*?)<\/pubDate>/) || [])[1]?.trim();
        const description = (body.match(/<description>([\s\S]*?)<\/description>/) || [])[1]?.trim();

        if (!title || !link || !pubDate || !description) {
          errors.push(`${feedRoute}: item #${idx + 1} is missing required RSS fields`);
          continue;
        }

        const originMatch = link.match(SITE_ORIGIN_RE);
        if (!originMatch) {
          errors.push(`${feedRoute}: item #${idx + 1} has unexpected link origin: ${link}`);
          continue;
        }

        const linkPath = originMatch[1] || '/';
        if (!distTargetExists(linkPath)) {
          errors.push(`${feedRoute}: item #${idx + 1} links to missing page: ${link}`);
        }

        if (linkPath.startsWith('/posts/')) writingCount += 1;
        else if (linkPath.startsWith('/notes/')) notesCount += 1;
      }

      if (writingCount !== expectedWritingCount || notesCount !== expectedNotes) {
        errors.push(
          `${feedRoute}: expected ${expectedWritingCount} Writing + ${expectedNotes} Lab Notes entries, found ${writingCount} Writing + ${notesCount} Lab Notes`,
        );
      }
    }

    return errors;
  },
);

console.log('');
if (failures.length > 0) {
  console.error(`Build verification failed: ${failures.length} check(s) failed, ${checksPassed} passed.`);
  process.exit(1);
}

console.log(`All ${checksPassed} build verification checks passed.`);
