import { existsSync, readFileSync } from 'node:fs';

// Fails the build when the installed package is not the revision the site's package.json pins
// (a lockfile left on an older commit makes `npm ci` install that one without a word).
export function checkPin(root) {
	const read = (file) => (existsSync(new URL(file, root)) ? JSON.parse(readFileSync(new URL(file, root), 'utf8')) : {});
	const pin = read('package.json').dependencies?.['@kronuz/starlight-core']?.match(/#([0-9a-f]{7,40})$/)?.[1];
	const installed = read('node_modules/.package-lock.json').packages?.['node_modules/@kronuz/starlight-core']?.resolved;
	const sha = installed?.match(/^git\+.*#([0-9a-f]{40})$/)?.[1];
	if (pin && sha && !sha.startsWith(pin)) {
		throw new Error(
			`@kronuz/starlight-core: package.json pins ${pin}, but ${sha.slice(0, 7)} is installed. ` +
				'Point package-lock.json at the pinned commit and run npm ci.',
		);
	}
}
