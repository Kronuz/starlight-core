# AGENTS.md: Starlight core

This public package owns the common Astro and Starlight implementation for
`Kronuz.github.io`, `gmendezb-pages`, Xapiand docs, and Detent docs. Site
repositories own content, navigation, branding, and deployment configuration.

Each site's `astro.config.mjs` adds one Starlight plugin list and one Markdown setup:
`kronuzBlog()` with `blogMarkdown` (`lib/kronuzBlog.mjs`) for the blogs, `kronuzDocs()` with
`docsMarkdown` (`lib/kronuzDocs.mjs`) for the docs. The plugin registers the package's
components, CSS, Expressive Code setup, and route middleware (`lib/routeData.mjs`); a blog's
also registers starlight-blog (passed in by the site), the shared pages under `routes/`, and the
menu from `lib/blogSidebar.mjs`. A blog's `src/content.config.ts` uses `blogCollections()`
from `lib/content.mjs`. A site's own `components` entries win over the package's.

Site settings reach the components as `virtual:kronuz/config` (`lib/kronuzSite.mjs`): the
Discussions backend and key, the footer (`Footer.astro`: social links, PayPal, the
anonymous page-view notice), the docs header pill and build badge
(`DocsSocialIcons.astro`), and the blog's post counts. `Head.astro` renders the page-view
beacon on all four sites. Every footer reads "© YYYY Germán Méndez Bravo (Kronuz).", and the
name and the docs header's Kronuz mark link to `KRONUZ_HOME` (`lib/home.mjs`).

A site keeps only its content, branding (`SiteTitle`, the public blog's `SocialIcons`, the
home page hero), redirects, `head` tags, and deployment. Markdown, reading controls, code and
diagram rendering, and the page chrome live once in this package. A shared change is tested in
all four sites, by before/after builds compared page by page, before the package revision is
updated there. Update the revision in a site's `package.json` and `package-lock.json` together
(the root entry and the `resolved` URL): the build fails when the installed revision is not the
pinned one (`lib/checkPin.mjs`).

The code font, a subset of MesloLGL Nerd Font, lives in `fonts/` and loads through
`styles/fonts.css` on all four sites. `kronuzBlog()` adds each post's subtitle to
starlight-blog's post-list `Preview.astro` with a Vite transform, and fails the build if a
starlight-blog release moves the line it goes before.

`scripts/build-icons.mjs` renders a site's icons from its `src/assets/logo.svg` (each site's
`npm run icons`); `scripts/build-themes.mjs` regenerates `styles/themes.mjs`;
`scripts/subset-fonts.py` rebuilds `fonts/`; `scripts/check-links.mjs` checks a built site's
internal links and anchors (each site's `npm run links`, with `--base` on the docs sites).

Public commits use `Germán Méndez Bravo <german.mb@gmail.com>` on `main`.
Do not add AI attribution. Commit messages have an imperative subject and a
short, wrapped body. Build and browser tests run under `quiet light` after
`quiet check` on the shared development machine.

Home features: `Features.astro` and `Feature.astro` (`title`, `href`, `link`) render every
home page's feature grid with `styles/features.css`: borderless, three columns on desktop, the
title linking where the "→" link goes. The grid is set in Lato Light.

Palettes: a site picks its accent with `palette` (`lib/palettes.mjs`). Green holds the
hand-tuned Kronuz colors; the others turn green to another OKLCH hue, keeping lightness and
chroma, so contrast carries over: every palette's accent text measures at least green's, 4.0:1
on the light theme and 11.8:1 on the dark. `scripts/build-palettes.mjs` writes `styles/palettes/<name>.css`, which the plugins
load, and `test/palettes.test.mjs` fails when those files are stale. renderD2 paints diagrams
in the site's palette (set by `siteConfig()`); Astro caches rendered Markdown, so a palette
change needs `astro build --force`. Code colors and the green "Copied" tooltip stay.

Fonts: every site is set in Lato (`--sl-font`), and code in MesloLGL Nerd Font
(`--sl-font-mono`), both self-hosted in `fonts/` and declared in `styles/fonts.css`, so no site
loads a font from elsewhere.

Theme: `ThemeToggle.astro` replaces Starlight's theme dropdown with one icon button that cycles
System, Light and Dark (laptop, sun, moon). From System it first switches to the opposite of the
system's scheme, so the first click always changes the page. It stores Starlight's own
`starlight-theme` key, which ThemeProvider applies before paint. Like `TextSizeToggle.astro` it
renders twice, at the header's end on desktop and beside search on a phone (`Search.astro`).

Image zoom: on a desktop pointer, every content image opens in the modal, whole and fitted to
the window: at its natural size when that enlarges it, shrunk when it is larger than the window,
and scaled up when it is already shown 1:1 (by a whole factor with sharp pixels when 2x fits).
Linked images, snippets, code and `.not-content` are left alone. The rule lives in
`lib/imageZoom.mjs`; change it there and keep `node --test test/*.test.mjs` passing (the `test`
workflow runs it on every push).
