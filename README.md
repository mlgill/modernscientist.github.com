# modernscientist.com

<img align="right" src="docs/assets/mascot.png" width="144" alt="A red panda in round glasses and a forest-green scarf tinkering at a desk with a laptop, lab notebook, and coffee mug">

[![Astro 5](https://img.shields.io/badge/Astro-5-BC52EE?logo=astro&logoColor=white)](https://astro.build/)
[![Node.js 22+](https://img.shields.io/badge/Node.js-22%2B-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind%20CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Pagefind search](https://img.shields.io/badge/search-Pagefind-0A66C2)](https://pagefind.app/)
[![Netlify Free](https://img.shields.io/badge/deploy-Netlify%20Free-00C7B7?logo=netlify&logoColor=white)](#deploying-on-netlify)

Source repository for [modernscientist.com](https://modernscientist.com), a personal scientific computing and tinkering site built with [Astro 5](https://astro.build/), [Tailwind CSS v4](https://tailwindcss.com/), and [Pagefind](https://pagefind.app/) in the **Warm Lab Notebook** theme.

- **Writing & Lab Notes:** Two typed Astro content collections (`src/content/writing/` for full posts and notebook essays; `src/content/notes/` for short tinkering logs and snippets), with a shared chronological archive, tag pages, and unified RSS (`/rss.xml` and `/feeds/main_rss.xml`).
- **Warm Lab Notebook reading experience:** Self-hosted variable typography (*Plus Jakarta Sans*, *Inter*, *JetBrains Mono*), light/dark theme toggle, Shiki syntax highlighting with click-to-copy, KaTeX math rendering, sticky table of contents, and zero-jQuery footnote popovers.
- **Preserved archive & static search:** Every 2012–2017 post stays at its original `/posts/YYYY/YYYY-MM-DD-slug/` permalink alongside downloadable `.ipynb` notebooks in `public/notebooks/`, explicit 301 redirects in `netlify.toml`, and client-side Pagefind `⌘K` search.

**Companion sites & repos:** **[michellelynngill.com](https://michellelynngill.com)** ([`mlgill/mlgill.github.io`](https://github.com/mlgill/mlgill.github.io)) hosts CV, publications, and talks, and **[modernscientist.pelican.config](https://github.com/mlgill/modernscientist.pelican.config)** holds the original 2012–2019 Pelican source archive.

## Why "modernscientist"

`modernscientist.com` started in 2012 as a personal hobby and scientific-tinkering notebook—a place for NMR pulse simulations, Python scripts, hardware builds, and workflow experiments separate from the formal CV site. After nearly a decade frozen as compiled 2013 Pelican/Octopress HTML, the site is rebooted here into a single-repo Astro workflow where Markdown files and notebooks live alongside the site source without separate build repos or client-side bloat.

## How it builds and deploys

```mermaid
flowchart TD
    S["Markdown & static assets (src/content/{writing,notes}/*.md + public/{images,notebooks}/)"] --> A["astro build (Shiki + KaTeX + RSS + sitemap)"]
    A --> P["npx pagefind --site dist"]
    P --> T["npm test"]
    T --> N["Netlify"]
    N -->|"Pull requests"| PR["PR Deploy Previews"]
    N -->|"Push to main"| PROD["Production deploy to modernscientist.com"]
```

GitHub Actions ([`.github/workflows/ci.yml`](./.github/workflows/ci.yml)) also runs `npm ci`, `npm run build`, and `npm test` on pull requests and pushes to `main`.

## Requirements

| Tool | Version | Used for |
| --- | --- | --- |
| Node.js | 22+ | Running Astro 5, Pagefind indexing, and build scripts locally (matching Netlify and GitHub CI). |
| npm | Bundled with Node.js | Installing dependencies (`package-lock.json`) and running build/preview scripts. |
| Git | Any recent release | Version control and triggering Netlify / GitHub Actions builds. |
| [Netlify](https://www.netlify.com/) | Starter (Free) tier | Static hosting, automatic HTTPS, PR Deploy Previews, and [`netlify.toml`](./netlify.toml) headers/301 redirects. |

## Local development

```bash
# Install dependencies
npm install

# Start the local Astro dev server (http://localhost:4321)
npm run dev

# Build the production site and generate the Pagefind search index in dist/
npm run build

# Verify built routes, feeds, search index, and asset references (scripts/verify-build.mjs)
npm test

# Preview the production build locally (including Pagefind search)
npm run preview
```

> [!NOTE]
> Pagefind indexes the compiled HTML in `dist/` during `npm run build`, so run `npm run build` before `npm run preview` whenever you want to test site search locally.

## Publishing content

Content schemas are defined in [`src/content.config.ts`](./src/content.config.ts). Place images in `public/images/` (referenced in Markdown as `/images/...`) and downloadable Jupyter notebooks in `public/notebooks/`.

### Writing posts (`src/content/writing/`)

Full essays, tutorials, and notebook write-ups live in `src/content/writing/` (for example, `src/content/writing/2026-12-15-my-post-title.md`). Each post publishes to `/posts/YYYY/YYYY-MM-DD-slug/` using its `date` and `slug` fields.

```markdown
---
title: "My Post Title"
date: 2026-12-15
slug: "my-post-title"
summary: "A brief overview for listings and RSS feeds."
tags: ["python", "science"]
notebook: "OptionalNotebook.ipynb" # Optional: filename in public/notebooks/
hasMath: false                     # Optional: set true for KaTeX math rendering
featured: false                    # Optional: highlight as a featured post
draft: false                       # Optional: set true to omit from production builds
---

Post content in Markdown...
```

### Lab Notes (`src/content/notes/`)

Shorter tinkering logs, snippets, and discoveries live in `src/content/notes/` (for example, `src/content/notes/2026-12-15-quick-discovery.md`) and publish to `/notes/<filename-without-ext>/`.

```markdown
---
title: "A Quick Discovery"
date: 2026-12-15
tags: ["meta", "astro"]
summary: "Optional short summary of the note."
draft: false
---

Note content in Markdown...
```

## Deploying on Netlify

[`modernscientist.com`](https://modernscientist.com) is hosted on Netlify's **Starter (Free) tier** with automatic HTTPS and continuous deployment configured in [`netlify.toml`](./netlify.toml):

- **Automatic production deploys & PR previews:** Pushes to `main` deploy directly to production, and pull requests automatically generate Netlify Deploy Previews.
- **Verified build gate:** Netlify runs `npm run build && npm test` (publishing `dist/` with `NODE_VERSION = "22"`), so every preview and production deploy is gated on [`scripts/verify-build.mjs`](./scripts/verify-build.mjs) and [sharing fixtures](./scripts/sharing.test.mjs).
- **Build-credit optimization:** The `[build] ignore` rule skips Netlify builds when commits only touch `README.md`, `docs/`, or `.github/`.
- **Headers & redirects:** [`netlify.toml`](./netlify.toml) configures security headers (`HSTS`, `Permissions-Policy`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`), `must-revalidate` caching for HTML routes, immutable 1-year caching for `/_astro/*`, and 301 redirects from legacy Pelican URLs.

## Optional Buffer sharing

Run `npm run review -- src/content/writing/example.md` with the entry's actual
filename (or a file under `src/content/notes/`). Open it from Writing or Lab Notes on the local site.
Edit the messages, select destinations and save. The panel saves only selected
messages and the reviewed path in one `sharing` frontmatter line. These become
public with the article. Restart the review after editing the file and save again if its title or URL changed.

Saving does not publish. On first publication, each approved message gets the
canonical link on a new line. No saved selections or a changed path means no
sharing. LinkedIn receives Writing only. Later edits do not trigger posts.

Sharing is off unless `BUFFER_MODE` is `dry-run` or `live`. Set variables in
Netlify for production only, available to Functions. Keep the API key out of
source and public variables.

The first automatic production deploy from `main` in each mode records a
baseline without sharing. The handler checks the deploy and commit against
the public, uncached `/publications.json`. A rebuild or gap in build history (including
a cleared build cache) can skip new articles to avoid sharing older ones.

- `dry-run` logs selected messages and links for both Writing and Lab Notes.
  It ignores section settings and never contacts Buffer.
- `live` requires `BUFFER_SECTIONS` (`posts`, `notes`, or `posts,notes`),
  `BUFFER_API_KEY` and three distinct channel IDs (`BUFFER_X_ID`,
  `BUFFER_MASTODON_ID` and `BUFFER_LINKEDIN_ID`). It requests immediate sharing.

Check Netlify's `on-deploy` logs for skips and failures and the
`publications-live` Blobs store for per-channel results. Confirm delivery in
Buffer. Interrupted, rejected and uncertain requests need manual review.
Redeploying will not retry them. To disable sharing, unset `BUFFER_MODE` and redeploy.
