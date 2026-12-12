/**
 * Build-time D2 rendering, shared by the remark plugin (```d2 fences).
 * Shells out to the d2 CLI (must be on PATH at build).
 *
 * Goal: keep D2's per-shape fill VARIATION (a mix of darker "old" cards and
 * lighter accent cards, exactly what the palette's ramp produces) while
 * guaranteeing readable text on every card.
 *
 *  1. Render with the palette's `theme-overrides` ramp (varied fills, borders
 *     and arrows in the palette's hue) + a transparent background.
 *  2. For each node, set its label's text color to CONTRAST with that node's
 *     own fill: dark text on a light card, light text on a dark card. (D2 uses
 *     one neutral for all node text, so a single color can't work once fills are
 *     mixed; we fix it per node here.) Edge labels float on the page, so they're
 *     light on the dark theme, dark on the light theme.
 */
import { execFileSync } from "node:child_process";
import { currentPalette } from "./palettes.mjs";

// The palette's ramp (lib/palettes.mjs), per theme: muted, so the diagrams read soft. Light runs
// dark->light; dark is its reverse. These are the fills D2 paints, so they also decide whether a
// shape is light (dark text) or dark (light text). Any other hex in a rendered SVG is a leaked
// base-theme neutral (D2's ramp doesn't remap the N-series): it maps to the palette step of
// similar luminance.
const EDGE_LABEL_ON = { light: "darkOn", dark: "lightOn" };
const THEME_ID = { light: 0, dark: 200 };

const D2_CANDIDATES = ["d2", "/opt/homebrew/bin/d2", "/usr/local/bin/d2"];

function rampVars(theme, d2) {
  const r = d2[theme];
  const body = Object.entries(r).map(([k, v]) => `  ${k}: "${v}"`).join("\n");
  return `vars: { d2-config: { theme-overrides: {\n${body}\n} } }\nstyle.fill: transparent\n`;
}

function luminance(hex) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

// Map a leaked base color to the palette step of similar luminance.
function toStep(hex, steps) {
  return steps[Math.min(steps.length - 1, Math.floor(luminance(hex) * steps.length))];
}

function runD2(input, themeId, pad) {
  let notFound;
  for (const bin of D2_CANDIDATES) {
    try {
      return execFileSync(
        bin,
        ["--sketch", "--pad", String(pad), "--theme", String(themeId), "-", "-"],
        // Capture stderr instead of letting it inherit to the console: d2 prints a
        // "success: successfully compiled ..." line to stderr on every render, which
        // would otherwise spam the build/dev output (~one per diagram). Piping it
        // keeps it quiet and still exposes it as err.stderr for the error path below.
        { input, encoding: "utf8", maxBuffer: 16 * 1024 * 1024, stdio: ["pipe", "pipe", "pipe"] },
      );
    } catch (err) {
      if (err && err.code === "ENOENT") {
        notFound = err;
        continue;
      }
      const detail = err && err.stderr ? String(err.stderr).trim() : String(err);
      throw new Error(`D2: failed to render the diagram:\n${detail}`);
    }
  }
  throw new Error(
    `D2: could not find the d2 CLI on PATH (install it and build with d2 available). ${String(notFound)}`,
  );
}

/** Render one theme of a D2 diagram to a data-URI SVG string. */
export function renderD2(code, theme, pad = 24) {
  const d2 = currentPalette().d2;
  let svg = runD2(rampVars(theme, d2) + code, THEME_ID[theme], pad);
  svg = svg.slice(svg.indexOf("<svg")); // drop the XML prolog

  // Walk shapes and node labels in document order; each node's label text
  // follows its shape, so track the last shape fill and contrast the text to it.
  const ramp = d2[theme];
  let lastFill = d2.steps[0];
  svg = svg.replace(
    /class="shape[^"]*\bfill-(B[1-6]|AA[2-5]|AB[2-5])\b[^"]*"|<text\b[^>]*\bfill-N1\b[^>]*>/g,
    (m, fillClass) => {
      if (fillClass) {
        lastFill = ramp[fillClass] || lastFill;
        return m;
      }
      const color = luminance(lastFill) > 0.5 ? d2.darkOn : d2.lightOn;
      // Set via inline style (not the fill= attribute): D2 embeds a
      // `.fill-N1 { fill: ... }` class rule, and CSS beats presentation
      // attributes, so an inline style with !important is what actually wins.
      return m.includes('style="')
        ? m.replace('style="', `style="fill:${color} !important;`)
        : m.replace(/<text\b/, `<text style="fill:${color} !important"`);
    },
  );

  // Edge labels float on the page, not on a card: theme-contrasted via CSS.
  const inject = `<style>[class*="fill-N2"]{fill:${d2[EDGE_LABEL_ON[theme]]} !important}</style>`;
  svg = svg.replace("</svg>", inject + "</svg>");

  // De-leak: map any hex the palette does not produce (leaked base-theme neutrals) to a palette
  // step; the ramp's varied fills are known, so they're kept.
  const known = new Set([...Object.values(d2.light), ...Object.values(d2.dark), ...d2.steps, d2.darkOn, d2.lightOn]);
  svg = svg.replace(/#[0-9A-Fa-f]{6}/g, (h) => (known.has(h.toLowerCase()) ? h : toStep(h, d2.steps)));
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

function escapeAttr(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Render both themes into the `figure.diagram` HTML.
 *
 * The description is spoken and read once, however the page is consumed:
 *  - Both images are decorative (`alt=""`); the description is one `<figcaption>`, hidden
 *    visually (`sr-only`, Starlight's utility class) but present as text. The stylesheet
 *    shows one image per theme, so alt text on both would be read twice by Reader view,
 *    which ignores the stylesheet, and the figcaption stays whichever theme is active.
 *  - The dark image carries `hidden`, which Reader honors, so Reader shows the light diagram
 *    only; custom.css shows the dark one again in the dark theme (author CSS beats `hidden`).
 */
export function figureHtml(code, alt = "", pad = 24) {
  const light = renderD2(code, "light", pad);
  const dark = renderD2(code, "dark", pad);
  const a = escapeAttr(alt);
  return (
    `<figure class="diagram">` +
    `<img class="diagram-light" src="${light}" alt="" />` +
    `<img class="diagram-dark" src="${dark}" alt="" hidden />` +
    (a ? `<figcaption class="diagram-description sr-only">${a}</figcaption>` : "") +
    `</figure>`
  );
}
