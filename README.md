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
    P --> T["npm test (scripts/verify-build.mjs)"]
    T --> N["Netlify"]
    N -->|"Pull requests"| PR["PR Deploy Previews"]
    N -->|"Push to master"| PROD["Production deploy to modernscientist.com"]
```

GitHub Actions ([`.github/workflows/ci.yml`](./.github/workflows/ci.yml)) also runs `npm ci`, `npm run build`, and `npm test` (`scripts/verify-build.mjs`) on pull requests and pushes to `master` and `reboot/*`.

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

Netlify's **Starter (Free) tier** covers custom domains with automatic HTTPS, build minutes, and pull request Deploy Previews with no paid plan required.

1. Sign in to [Netlify](https://app.netlify.com/) and choose **Add new site → Import an existing project → GitHub**.
2. Select `mlgill/modernscientist.github.com`.
3. Netlify auto-detects [`netlify.toml`](./netlify.toml) (`npm run build`, publish directory `dist`, `NODE_VERSION = "22"`). Set the **Production branch** to `master`.
4. Under **Site configuration → Build & deploy → Continuous deployment**, verify **Deploy Previews** are enabled so every pull request gets an automatic preview URL.
5. Under **Domain management**, add `modernscientist.com` as a custom domain.

### Cutting over DNS from GitHub Pages

Before changing DNS, confirm the site loads cleanly on the temporary `*.netlify.app` preview URL:

1. In your DNS provider, replace the existing GitHub Pages `A`/`ALIAS` records for `modernscientist.com` (and the optional `www` `CNAME`, if configured) with the target values shown under Netlify **Domain management**.
2. Wait for DNS propagation; Netlify provisions and renews the Let's Encrypt TLS certificate automatically once the domain resolves.
3. Once `https://modernscientist.com` serves the Netlify deployment, you can disable GitHub Pages in the repository's **Settings → Pages** (leaving `public/CNAME` is harmless, or it can be removed afterward).
