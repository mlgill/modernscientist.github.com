# modernscientist.com

Source repository for [modernscientist.com](https://modernscientist.com), built with **Astro**, **Tailwind CSS**, and **Pagefind** using the **Warm Lab Notebook** theme.

## Overview

- **Framework:** [Astro 5](https://astro.build/) with static output (`dist/`)
- **Styling:** [Tailwind CSS v4](https://tailwindcss.com/) with `@tailwindcss/typography` and self-hosted variable fonts (*Plus Jakarta Sans*, *Inter*, *JetBrains Mono*)
- **Search:** Static client-side search powered by [Pagefind](https://pagefind.app/)
- **Code & Math:** Shiki syntax highlighting (`github-light` / `github-dark`) and KaTeX math rendering (`remark-math` + `rehype-katex`)
- **Legacy URLs:** Original `/posts/YYYY/YYYY-MM-DD-slug/` URLs and downloadable `.ipynb` notebooks (`public/notebooks/`) are preserved, with 301 redirects in [`netlify.toml`](./netlify.toml) for legacy Pelican routes

## Local Development

Requires **Node.js 22** (matching Netlify and GitHub CI).

```bash
# Install dependencies
npm install

# Start the local Astro dev server (http://localhost:4321)
npm run dev

# Build the production site and generate the Pagefind search index in dist/
npm run build

# Preview the production build locally (including Pagefind search)
npm run preview
```

> **Note:** Pagefind indexes the compiled HTML in `dist/` during `npm run build`, so run `npm run build && npm run preview` whenever you want to test site search locally.

## Publishing Content

Content lives in two Astro collections defined in [`src/content.config.ts`](./src/content.config.ts):

### Writing Posts (`src/content/writing/`)

Long-form essays, tutorials, and notebook write-ups live in `src/content/writing/` as Markdown files (for example, `src/content/writing/2026-12-15-my-post-title.md`). Each post is published at `/posts/YYYY/YYYY-MM-DD-slug/` using its `date` and `slug`.

```markdown
---
title: "My Post Title"
date: 2026-12-15
slug: "my-post-title"
summary: "A brief one- or two-sentence overview for listings and feeds."
tags: ["python", "science"]
notebook: "OptionalNotebook.ipynb" # Optional: file placed in public/notebooks/
hasMath: false                     # Optional: set true for KaTeX math rendering
featured: false                    # Optional: highlight as a featured post
draft: false                       # Optional: set true to omit from production builds
---

Post content in Markdown...
```

### Lab Notes (`src/content/notes/`)

Shorter notes, snippets, and discoveries live in `src/content/notes/` as Markdown files (for example, `src/content/notes/2026-12-15-quick-discovery.md`). Each note is published at `/notes/<filename-without-ext>/`.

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

Images can be placed in `public/images/` and referenced as `/images/...`.

## Deployment (Netlify + GitHub CI)

Production deployments and pull request **Deploy Previews** are handled by **Netlify** using [`netlify.toml`](./netlify.toml). GitHub Actions runs build verification via [`.github/workflows/ci.yml`](./.github/workflows/ci.yml) on pull requests and pushes to `master` and `reboot/*`.

### Connecting this Repository to Netlify

Netlify's **Free (Starter) tier** is plenty for this static site—no paid upgrade is needed. It includes custom domains with automatic HTTPS, generous bandwidth/build minutes, and automatic PR Deploy Previews.

1. Sign in to [Netlify](https://app.netlify.com/) and select **Add new site → Import an existing project → GitHub**.
2. Choose this repository (`mlgill/modernscientist.github.com`).
3. Netlify automatically reads [`netlify.toml`](./netlify.toml) (`npm run build`, publish directory `dist`, `NODE_VERSION = "22"`). Set the **Production branch** to `master`.
4. Under **Site configuration → Build & deploy → Continuous deployment**, verify **Deploy Previews** are enabled so every pull request gets an automatic preview URL.
5. Under **Domain management**, add `modernscientist.com` as a custom domain.

#### Cutting Over DNS from GitHub Pages

Because `modernscientist.com` is currently served by GitHub Pages, complete the DNS cutover after verifying the site on your temporary `*.netlify.app` URL:

1. In your DNS provider, replace the existing GitHub Pages `A`/`ALIAS` records for `modernscientist.com` (and `CNAME` for `www`, if configured) with the Netlify DNS target shown under **Domain management**.
2. Wait for DNS propagation; Netlify will automatically provision and renew a Let's Encrypt TLS certificate once the domain resolves to Netlify.
3. After confirming `https://modernscientist.com` serves the Netlify deployment, you can disable GitHub Pages in the GitHub repository's **Settings → Pages** (leaving `public/CNAME` is harmless, or it can be removed later).
