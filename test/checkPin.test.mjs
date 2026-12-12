import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
import { checkPin } from '../lib/checkPin.mjs';

const A = 'fabe4727444e9276855a6a955ad10cbd507713ff';
const B = '495363757b236466a5e14d1a6a7d5ee9f29e86a2';
function site(pin, resolved) {
	const dir = mkdtempSync(join(tmpdir(), 'pin-'));
	writeFileSync(join(dir, 'package.json'), JSON.stringify({ dependencies: { '@kronuz/starlight-core': `github:Kronuz/starlight-core#${pin}` } }));
	mkdirSync(join(dir, 'node_modules'));
	const packages = { 'node_modules/@kronuz/starlight-core': { resolved } };
	writeFileSync(join(dir, 'node_modules/.package-lock.json'), JSON.stringify({ packages }));
	return pathToFileURL(`${dir}/`);
}

test('passes when the installed commit is the pinned one', () => {
	checkPin(site('fabe472', `git+ssh://git@github.com/Kronuz/starlight-core.git#${A}`));
});

test('fails when the lockfile installed another commit', () => {
	assert.throws(() => checkPin(site('fabe472', `git+ssh://git@github.com/Kronuz/starlight-core.git#${B}`)), /pins fabe472, but 4953637 is installed/);
});

test('ignores a local tarball install', () => {
	checkPin(site('fabe472', 'file:../kronuz-starlight-core-0.1.0.tgz'));
});
