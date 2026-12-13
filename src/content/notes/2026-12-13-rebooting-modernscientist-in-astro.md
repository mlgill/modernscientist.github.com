---
title: "Rebooting modernscientist.com in Astro"
date: 2026-12-13
tags: ["meta", "astro", "web"]
summary: "Moving a 2012–2017 Pelican/Octopress blog into a single Astro repo with Pagefind search, Shiki code blocks, and a Warm Lab Notebook theme."
---

This site spent nearly a decade frozen as compiled Pelican HTML—complete with jQuery 2.1, Modernizr 2.0, Bigfoot.js, and a 4 MB Tipue Search bundle.

For the 2026 holiday reboot, everything now lives in a single Astro repository deployed automatically via GitHub Actions:

- **All 20 classic posts preserved** at their exact `/posts/YYYY/YYYY-MM-DD-slug/` URLs, including all 5 Jupyter notebook posts and their downloadable `.ipynb` files.
- **Writing vs. Lab Notes:** Full essays and builds live in `src/content/writing/`, while quick snippets, tool discoveries, and short notes live here in `src/content/notes/`.
- **Zero-cruft reading:** Self-hosted typography (*Plus Jakarta Sans*, *Inter*, *JetBrains Mono*), Shiki syntax highlighting with click-to-copy, native footnote popovers, KaTeX math, and Pagefind `⌘K` search.

To add a new Lab Note, just drop a Markdown file into `src/content/notes/` and push.
