# Kronuz Starlight core

Shared components, styles, and Markdown rendering for the public and internal
Kronuz blogs and the Xapiand and Detent documentation sites.

Each site supplies its content, navigation, logo, links, and deployment settings.
The package supplies the common reading controls, code and diagram rendering,
and blog or docs style preset. Sites pin the package to one Git commit.

A blog's `astro.config.mjs`:

```js
import { blogMarkdown, kronuzBlog } from '@kronuz/starlight-core/lib/kronuzBlog.mjs';
import starlightBlog from 'starlight-blog';

export default defineConfig({
	markdown: blogMarkdown,
	integrations: [
		starlight({
			title: 'My blog',
			plugins: kronuzBlog({ starlightBlog, discussions: { backend: 'https://comments.example.com/my-blog' } }),
		}),
	],
});
```

and its `src/content.config.ts`:

```ts
import { blogCollections } from '@kronuz/starlight-core/lib/content.mjs';

export const collections = blogCollections();
```

A docs site uses `docsMarkdown` and `kronuzDocs({ discussions, header, footer, restHost })` from
`lib/kronuzDocs.mjs` instead. The plugins register the shared components, pages, CSS, and
route middleware; a site's own `components` entries override them.

Both take a `palette` for the accent color: `green` (the default), `teal`, `blue`, `purple`,
`magenta`, `red` or `orange`. It colors links, highlights, selection, the docs quick-start bar
and the D2 diagrams, in the light and dark themes:

```js
plugins: kronuzDocs({ palette: 'purple' }),
```
