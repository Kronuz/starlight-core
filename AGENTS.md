# AGENTS.md: Starlight core

This public package owns the common Astro and Starlight implementation for
`Kronuz.github.io`, `gmendezb-pages`, Xapiand docs, and Detent docs. Site
repositories own content, navigation, branding, and deployment configuration.

The blogs use `styles/blog.css`; the docs use `styles/docs.css`. The docs sites render
the package's `Docs*` components (site title, page title, social icons, sidebar, pager,
theme select, and Markdown content) and `OSDetect.astro`. Each keeps only its own
`Head.astro`, and sets its header pill and build badge through `Astro.locals.kzHeader`. All four sites
load `styles/footer.css` and render `components/Footer.astro`. The footer keeps
the public blog's centered copyright and social layout, with the GitHub hosting
credit. It derives the credit's repository link from Starlight's edit-link
base URL. A site can override copyright or social links through
`Astro.locals.kzFooter`, and turn on the anonymous page-view notice with its
`statsNotice` flag. Reading controls and Markdown plugins live once in
this package. A change to a shared control is tested in all four sites before
the package revision is updated there.

Public commits use `Germán Méndez Bravo <german.mb@gmail.com>` on `main`.
Do not add AI attribution. Commit messages have an imperative subject and a
short, wrapped body. Build and browser tests run under `quiet light` after
`quiet check` on the shared development machine.

Image zoom: on a desktop pointer, every content image opens in the modal, whole and fitted to
the window: at its natural size when that enlarges it, shrunk when it is larger than the window,
and scaled up when it is already shown 1:1 (by a whole factor with sharp pixels when 2x fits).
Linked images, snippets, code and `.not-content` are left alone. The rule lives in
`lib/imageZoom.mjs`; change it there and keep `node --test test/*.test.mjs` passing (the `test`
workflow runs it on every push).
