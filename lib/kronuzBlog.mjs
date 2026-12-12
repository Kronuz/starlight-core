// The Starlight setup of a Kronuz blog, as the `plugins` list of its starlight() config:
//
//   import starlightBlog from 'starlight-blog';
//   markdown: blogMarkdown,                       (top level of defineConfig)
//   plugins: kronuzBlog({ starlightBlog, discussions: { backend, accessKey }, footer, blog: { authors } })
//
// It registers the package's blog components and pages, the Markdown and Expressive Code
// setup, the route middleware, and starlight-blog itself, in the order they depend on:
// these components before starlight-blog's (so it keeps their overrides), and the RSS
// social icon removed after it adds one. A site's own `components` entries win.
//
// The site passes starlight-blog in because its entry point is TypeScript: the site's config
// loads it through Vite, while Node cannot strip types from a file under node_modules.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import remarkGfm from 'remark-gfm';
import remarkAnsi from '../plugins/remark-ansi.mjs';
import remarkD2 from '../plugins/remark-d2.mjs';
import remarkSnippet from '../plugins/remark-snippet.mjs';
import remarkSnippetLink from '../plugins/remark-snippet-link.mjs';
import remarkSoftBlogLinks from '../plugins/remark-soft-blog-links.mjs';
import { sidebarConfig } from './blogSidebar.mjs';
import { components, expressiveCode, markdown, siteConfig, siteIntegration, withComponents } from './kronuzSite.mjs';

const COMPONENTS = components({
	Head: 'Head',
	PageTitle: 'BlogPageTitle',
	EditLink: 'BlogEditLink',
	MarkdownContent: 'BlogMarkdownContent',
	TableOfContents: 'TableOfContents',
	Footer: 'Footer',
	ThemeSelect: 'BlogThemeSelect',
	Search: 'Search',
	Sidebar: 'BlogSidebar',
});

/** A blog's top-level Astro `markdown` config (see markdown() in kronuzSite.mjs). */
export const blogMarkdown = markdown([remarkGfm, remarkAnsi, remarkD2, remarkSnippet, remarkSnippetLink, remarkSoftBlogLinks]);

const ROUTES = {
	'/blog/all': 'blog-all.astro',
	'/blog/series': 'blog-series.astro',
	'/projects/all': 'projects-all.astro',
	'/projects/[...slug]': 'project.astro',
	'/snippets/raw/[...name].txt': 'snippet-raw.js',
	'/snippets/view/[...name]': 'snippet-view.astro',
	'/manifest.webmanifest': 'manifest.js',
};

// starlight-blog renders its prev/next list through PrevNextLinks.astro, which is not a
// Starlight override slot; this Vite redirect swaps in the package's version.
const prevNextLinks = {
	name: 'kronuz-blog-prev-next-links',
	enforce: 'pre',
	resolveId(source, importer) {
		if (importer?.includes('starlight-blog') && /\/PrevNextLinks\.astro$/.test(source)) {
			return fileURLToPath(new URL('../components/BlogPrevNextLinks.astro', import.meta.url));
		}
		return null;
	},
};

// postCount is the /blog/ page size and recentPostCount the sidebar's "Recent posts" size.
// Keep recentPostCount a multiple of postCount, so the sidebar's "View more" link lands on the
// /blog/ page right after the recent list: page floor(recentPostCount / postCount) + 1.
// The post lists show each post's subtitle under its title: starlight-blog's Preview.astro
// gets the line at build time. A starlight-blog release that moves the anchor fails the build.
const PREVIEW = /\/starlight-blog\/components\/Preview\.astro$/;
const PREVIEW_ANCHOR = '    <Metadata {config} {entry} />';
const previewSubtitle = {
	name: 'kronuz-blog-preview-subtitle',
	enforce: 'pre',
	load(id) {
		if (id.includes('?') || !PREVIEW.test(id)) return null;
		const code = readFileSync(id, 'utf8');
		if (code.includes('preview-subtitle')) return null;
		if (!code.includes(PREVIEW_ANCHOR)) throw new Error(`kronuzBlog: ${id} no longer has the line the subtitle goes before.`);
		return code
			.replace(PREVIEW_ANCHOR, `    {entry.data.subtitle && <p class="preview-subtitle">{entry.data.subtitle}</p>}\n${PREVIEW_ANCHOR}`)
			.replace(
				'</style>',
				`  .preview-subtitle {\n    margin-top: -1rem;\n    margin-bottom: 1.5rem;\n    font-size: var(--sl-text-lg);\n    color: var(--sl-color-gray-3);\n  }\n</style>`,
			);
	},
};

export function kronuzBlog({ starlightBlog, blog = {}, postCount = 5, recentPostCount = 20, restHost, ...options }) {
	const config = siteConfig('blog', { ...options, postCount, recentPostCount });
	return [
		{
			name: 'kronuz-blog',
			hooks: {
				'config:setup'({ config: starlight, updateConfig, addIntegration, addRouteMiddleware }) {
					updateConfig({
						customCss: ['@kronuz/starlight-core/styles/fonts.css', `@kronuz/starlight-core/styles/palettes/${config.palette}.css`, '@kronuz/starlight-core/styles/features.css', '@kronuz/starlight-core/styles/blog.css', '@kronuz/starlight-core/styles/footer.css', ...(starlight.customCss ?? [])],
						components: withComponents(starlight.components, COMPONENTS),
						sidebar: starlight.sidebar ?? sidebarConfig(),
						expressiveCode: expressiveCode(restHost),
						markdown: {
							...starlight.markdown,
							processedDirs: [...(starlight.markdown?.processedDirs ?? []), './src/content/projects/'],
						},
					});
					addRouteMiddleware({ entrypoint: '@kronuz/starlight-core/lib/routeData.mjs', order: 'pre' });
					addIntegration(
						siteIntegration(config, {
							routes: ROUTES,
							vitePlugins: [prevNextLinks, previewSubtitle],
						}),
					);
				},
			},
		},
		starlightBlog({ title: 'Blog', navigation: 'none', recentPostCount, postCount, ...blog }),
		{
			// The header and the sidebar carry the RSS link; drop the social icon starlight-blog adds.
			name: 'kronuz-blog-drop-rss-social',
			hooks: {
				'config:setup'({ config: starlight, updateConfig }) {
					updateConfig({ social: (starlight.social ?? []).filter((link) => link.icon !== 'rss') });
				},
			},
		},
	];
}
