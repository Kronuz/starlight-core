#!/usr/bin/env node
// Writes styles/palettes/<name>.css for every palette in lib/palettes.mjs.
//
//   node scripts/build-palettes.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { PALETTES, paletteCss } from '../lib/palettes.mjs';

const dir = new URL('../styles/palettes/', import.meta.url);
mkdirSync(dir, { recursive: true });
for (const name of PALETTES) writeFileSync(new URL(`${name}.css`, dir), paletteCss(name));
console.log(`wrote ${PALETTES.length} palettes: ${PALETTES.join(', ')}`);
