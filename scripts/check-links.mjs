#!/usr/bin/env node
// Check a built site for broken internal links: every `href="/..."` must resolve to a built
// page or file, and every `#anchor` to an id on that page.
//
//   node node_modules/@kronuz/starlight-core/scripts/check-links.mjs [dist] [--base /Base] [--only /prefix ...]
//
// `--base` is the site's Astro `base` (e.g. /Detent): links under it are checked against dist,
// and other same-host links (another site on the domain) are skipped. `--only` limits the pages
// whose links are checked (the targets may be anywhere). Drafts are
// not built in production; to check them, build with drafts first:
//   NODE_ENV=development npx astro build --mode development --outDir dist-drafts
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const only = [];
let dir = 'dist';
let base = '';
for (let i = 0; i < args.length; i++) {
	if (args[i] === '--only') only.push(args[++i]);
	else if (args[i] === '--base') base = args[++i].replace(/\/$/, '');
	else dir = args[i];
}
const root = path.resolve(dir);

function walk(d) {
	return readdirSync(d, { withFileTypes: true }).flatMap((e) =>
		e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)],
	);
}
const fileOf = (urlPath) => {
	const p = path.join(root, decodeURIComponent(urlPath));
	if (existsSync(p) && statSync(p).isFile()) return p;
	const index = path.join(p, 'index.html');
	return existsSync(index) ? index : null;
};
const ids = new Map();
const idsOf = (file) => {
	if (!ids.has(file)) ids.set(file, new Set([...readFileSync(file, 'utf8').matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])));
	return ids.get(file);
};

const pages = walk(root).filter((f) => f.endsWith('.html'));
let broken = 0;
let checked = 0;
for (const page of pages) {
	const url = `${base}/${path.relative(root, page).replace(/index\.html$/, '')}`;
	if (only.length && !only.some((p) => url.startsWith(p))) continue;
	const html = readFileSync(page, 'utf8');
	// Redirect stubs and the noindex dashboards (which link drafts by design) are skipped.
	if (/<meta http-equiv="refresh"|<meta name="robots" content="noindex/.test(html)) continue;
	for (const [, href] of html.matchAll(/\shref="(\/(?![\/_])[^"]*|#[^"]*)"/g)) {
		const [target, anchor] = href.replace(/&amp;/g, '&').split(/#(.*)/s);
		if (target && base && target !== base && !target.startsWith(`${base}/`)) continue;
		const file = target ? fileOf(target.split('?')[0].slice(base.length) || '/') : page;
		checked++;
		if (!file) {
			console.error(`${url}: missing ${href}`);
			broken++;
		} else if (anchor && file.endsWith('.html') && !idsOf(file).has(decodeURIComponent(anchor))) {
			console.error(`${url}: no #${anchor} on ${target || url}`);
			broken++;
		}
	}
}
console.log(`${checked} internal links checked, ${broken} broken`);
process.exit(broken ? 1 : 0);
