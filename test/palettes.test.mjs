import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { PALETTES, palette, paletteCss } from '../lib/palettes.mjs';

test('the committed palette CSS matches lib/palettes.mjs', () => {
	for (const name of PALETTES) {
		const file = readFileSync(new URL(`../styles/palettes/${name}.css`, import.meta.url), 'utf8');
		assert.equal(file, paletteCss(name), `${name}.css is stale: run node scripts/build-palettes.mjs`);
	}
});

test('green keeps the hand-tuned colors', () => {
	assert.equal(palette('green').light.accent, '#5d8a2c');
	assert.equal(palette('green').d2.dark.AB5, '#1c280f');
});

test('an unknown palette names the choices', () => {
	assert.throws(() => palette('chartreuse'), /choose one of green, teal/);
});
