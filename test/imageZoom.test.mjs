import assert from "node:assert/strict";
import { test } from "node:test";
import { zoomSize } from "../lib/imageZoom.mjs";

const desktop = { width: 1440, height: 900 };
const large = { width: 1920, height: 1080 };

test("a screenshot shown at its natural size still opens, enlarged to fit", () => {
	const z = zoomSize({ natural: { width: 656, height: 416 }, shown: { width: 656, height: 416 }, view: desktop, vector: false });
	assert.ok(z.open);
	assert.ok(z.width > 656 && z.height <= desktop.height);
	assert.equal(z.pixelated, false);
});

test("when 2x or more fits, a raster scales by a whole factor with sharp pixels", () => {
	const z = zoomSize({ natural: { width: 656, height: 416 }, shown: { width: 656, height: 416 }, view: large, vector: false });
	assert.deepEqual([z.width, z.height, z.pixelated], [1312, 832, true]);
});

test("a raster shown smaller than its natural size opens at that natural size", () => {
	const z = zoomSize({ natural: { width: 640, height: 400 }, shown: { width: 240, height: 150 }, view: desktop, vector: false });
	assert.deepEqual([z.width, z.height, z.pixelated, z.open], [640, 400, false, true]);
});

test("an image already as large as the window allows does not open", () => {
	const z = zoomSize({ natural: { width: 1600, height: 900 }, shown: { width: 1300, height: 731 }, view: desktop, vector: false });
	assert.equal(z.open, false);
});

test("a vector scales to fit the window", () => {
	const z = zoomSize({ natural: { width: 500, height: 400 }, shown: { width: 500, height: 400 }, view: desktop, vector: true });
	assert.ok(z.open);
	assert.equal(Math.round(z.height), desktop.height - 96);
});

test("unknown sizes do not open", () => {
	assert.equal(zoomSize({ natural: { width: 0, height: 0 }, shown: { width: 0, height: 0 }, view: desktop, vector: false }), null);
});
