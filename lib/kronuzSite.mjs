// What kronuzBlog() and kronuzDocs() share: the site settings exposed to components as
// `virtual:kronuz/config`, the Astro integration that injects routes and Vite plugins, the
// Markdown setup, and the Expressive Code setup.
import rehypeExternalLinks from 'rehype-external-links';
import { checkPin } from './checkPin.mjs';
import { setPalette } from './palettes.mjs';
import { pluginRestCurl } from '../plugins/ec-rest-curl.mjs';
import { restLangs } from '../plugins/rest-lang.mjs';
import { kronuzDark, kronuzLight } from '../styles/themes.mjs';

const VIRTUAL = 'virtual:kronuz/config';

/** The settings every shared component reads, with each site's options filled in. The palette
 * (lib/palettes.mjs) also sets the colors renderD2 paints the site's diagrams with. */
export function siteConfig(kind, { discussions = {}, footer = {}, header = {}, palette = 'green', ...rest } = {}) {
	const resolved = { backend: '', accessKey: '', stripSuffix: '', giphyKey: '', ...discussions };
	setPalette(palette);
	return {
		kind,
		palette,
		discussions: resolved,
		footer: { statsNotice: Boolean(resolved.backend), ...footer },
		header,
		...rest,
	};
}

/** Starlight components the package provides, keyed by override name. */
export const components = (names) =>
	Object.fromEntries(Object.entries(names).map(([slot, file]) => [slot, `@kronuz/starlight-core/components/${file}.astro`]));

/**
 * The validated Starlight config fills every component slot with Starlight's default; the
 * package's components replace those, and a site's own overrides replace the package's.
 */
export function withComponents(current, ours) {
	const own = Object.entries(current ?? {}).filter(([, file]) => !file.startsWith('@astrojs/starlight/'));
	return { ...current, ...ours, ...Object.fromEntries(own) };
}

export const expressiveCode = (restHost) => ({
	themes: [kronuzDark, kronuzLight],
	shiki: { langs: restLangs },
	plugins: [pluginRestCurl(restHost ? { host: restHost } : undefined)],
});

/**
 * A site's top-level `markdown` config. Content rendering reads Astro's markdown config before
 * integrations added by a Starlight plugin run, so the site sets it: `markdown: blogMarkdown`.
 */
export const markdown = (remarkPlugins) => ({
	remarkPlugins,
	rehypePlugins: [[rehypeExternalLinks, { target: '_blank', rel: ['noopener', 'noreferrer'], protocols: ['http', 'https'] }]],
});

/** The Astro side of a Kronuz site: the settings module, routes, and Vite plugins. */
export function siteIntegration(config, { routes = {}, vitePlugins = [] } = {}) {
	const settings = {
		name: 'kronuz-config',
		resolveId: (id) => (id === VIRTUAL ? `\0${VIRTUAL}` : null),
		load: (id) => (id === `\0${VIRTUAL}` ? `export default ${JSON.stringify(config)};` : null),
	};
	return {
		name: `kronuz-${config.kind}`,
		hooks: {
			'astro:config:setup'({ config: astroConfig, injectRoute, updateConfig }) {
				checkPin(astroConfig.root);
				for (const [pattern, file] of Object.entries(routes)) {
					injectRoute({ pattern, entrypoint: `@kronuz/starlight-core/routes/${file}` });
				}
				updateConfig({ vite: { plugins: [settings, ...vitePlugins] } });
			},
		},
	};
}
