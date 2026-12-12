// Route middleware for every Kronuz site, registered by kronuzBlog() and kronuzDocs().
import { defineRouteMiddleware } from '@astrojs/starlight/route-data';
import kronuz from 'virtual:kronuz/config';
import { readerPreferences } from './readerPreferences.mjs';
import { resolveSeries } from './series.mjs';
import { tocHasHeadings } from './toc.mjs';

export const onRequest = defineRouteMiddleware(async (context, next) => {
	// The reading text size and the author's edit-link opt-in, remembered in localStorage, are
	// set on <html> from <head> before the first paint (TextSizeToggle.astro, EditLink.astro).
	context.locals.starlightRoute.head.push({ tag: 'script', content: readerPreferences });
	await fitTitleAndToc(context);
	// starlight-blog's middleware resolves each post's authors and runs after this one.
	await next();
	if (kronuz.kind === 'blog') addArticleMeta(context);
});

// Lead the "On this page" list with the page title instead of Starlight's generic "Overview";
// route.toc feeds both the desktop right sidebar and the mobile dropdown. On a blog, also drop
// the right column when it would be empty: a heading-less page keeps it only when a series
// stepper renders there (a project page hands its series in as `locals.projectSeries`).
async function fitTitleAndToc(context) {
	const route = context.locals.starlightRoute;
	const toc = route?.toc;
	const topItem = toc?.items?.find((it) => it.slug === '_top');
	if (topItem && route.entry?.data?.title) topItem.text = route.entry.data.title;

	if (kronuz.kind !== 'blog' || !toc || tocHasHeadings(toc)) return;
	let hasStepper = Boolean(context.locals.projectSeries?.inSeries);
	if (!hasStepper && route.entry?.data?.date) {
		const series = await resolveSeries((route.entry.id ?? '').replace(/\.mdx?$/, ''));
		hasStepper = Boolean(series?.inSeries);
	}
	if (!hasStepper) route.toc = undefined;
}

// Reader views and link previews read a post's byline and date from <meta> tags, under the
// conventional names `author`, `article:author` and `article:published_time`. The author comes
// from starlight-blog's resolved post, so the tags match the byline on the page.
function addArticleMeta(context) {
	const route = context.locals.starlightRoute;
	const entry = route?.entry;
	const date = entry?.data?.date;
	if (!date) return;
	const blogs = context.locals.starlightBlogs;
	const post = [...(blogs?.values() ?? [])].flatMap((blog) => blog.posts).find((p) => p.entry.id === entry.id);
	const names = (post?.authors ?? []).map((author) => author.name);
	if (names.length > 0) route.head.push({ tag: 'meta', attrs: { name: 'author', content: names.join(', ') } });
	for (const name of names) route.head.push({ tag: 'meta', attrs: { property: 'article:author', content: name } });
	route.head.push({ tag: 'meta', attrs: { property: 'article:published_time', content: date.toISOString() } });
}
