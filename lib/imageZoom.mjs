// How large the zoom modal (components/ImageZoom.astro) shows an image, and whether that is
// worth opening. Kept pure so test/imageZoom.test.mjs can pin the rule.

// The least enlargement that counts as enlarging a raster at its natural size.
export const GAIN = 1.15;
// Window margin plus the image's padding in the modal, in px.
export const FRAME = 96;

/**
 * natural: the image's own pixel size; shown: its size on the page; view: the window size.
 * Every image opens, so a click always shows the whole image at once, fitted to the window:
 * a vector scales to fit; a raster opens at its natural size (shrunk to fit when larger than
 * the window), or, when that would not enlarge it (a screenshot already shown 1:1), scaled up
 * to fit, by a whole factor with sharp pixels when 2x or more fits. Returns null when the sizes
 * are unknown.
 */
export function zoomSize({ natural, shown, view, vector }) {
	const width = natural.width || shown.width;
	const height = natural.height || shown.height;
	if (!width || !height || !shown.width) return null;
	const fit = Math.min((view.width - FRAME) / width, (view.height - FRAME) / height);
	let scale = fit;
	let pixelated = false;
	if (!vector) {
		const native = Math.min(fit, 1);
		if ((width * native) / shown.width >= GAIN) {
			scale = native;
		} else if (fit >= 2) {
			scale = Math.floor(fit);
			pixelated = true;
		}
	}
	return { width: width * scale, height: height * scale, pixelated };
}
