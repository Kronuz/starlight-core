// The Starlight setup of a Kronuz docs site, as the `plugins` list of its starlight() config:
//
//   markdown: docsMarkdown,                       (top level of defineConfig)
//   plugins: kronuzDocs({ discussions: { backend }, header: { pill, badge }, restHost })
//
// It registers the package's docs components, the Markdown and Expressive Code setup, and
// the route middleware. `header` sets the pill and build badge DocsSocialIcons shows;
// `restHost` is the host the REST examples' curl lines call. A site's own `components`
// entries win.
import remarkAnsi from '../plugins/remark-ansi.mjs';
import remarkD2 from '../plugins/remark-d2.mjs';
import remarkHints from '../plugins/remark-hints.mjs';
import { components, expressiveCode, markdown, siteConfig, siteIntegration, withComponents } from './kronuzSite.mjs';

/** A docs site's top-level Astro `markdown` config (see markdown() in kronuzSite.mjs). */
export const docsMarkdown = markdown([remarkAnsi, remarkHints, remarkD2]);

const COMPONENTS = components({
	Head: 'Head',
	SiteTitle: 'DocsSiteTitle',
	SocialIcons: 'DocsSocialIcons',
	PageTitle: 'DocsPageTitle',
	EditLink: 'EditLink',
	Search: 'Search',
	ThemeSelect: 'DocsThemeSelect',
	MarkdownContent: 'DocsMarkdownContent',
	Sidebar: 'DocsSidebar',
	Pagination: 'DocsPagination',
	Footer: 'Footer',
});

export function kronuzDocs({ restHost, ...options } = {}) {
	const config = siteConfig('docs', options);
	return [
		{
			name: 'kronuz-docs',
			hooks: {
				'config:setup'({ config: starlight, updateConfig, addIntegration, addRouteMiddleware }) {
					updateConfig({
						customCss: ['@kronuz/starlight-core/styles/fonts.css', `@kronuz/starlight-core/styles/palettes/${config.palette}.css`, '@kronuz/starlight-core/styles/features.css', '@kronuz/starlight-core/styles/docs.css', '@kronuz/starlight-core/styles/footer.css', ...(starlight.customCss ?? [])],
						components: withComponents(starlight.components, COMPONENTS),
						expressiveCode: expressiveCode(restHost),
					});
					addRouteMiddleware({ entrypoint: '@kronuz/starlight-core/lib/routeData.mjs', order: 'pre' });
					addIntegration(siteIntegration(config));
				},
			},
		},
	];
}
