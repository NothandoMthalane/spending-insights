import { readFileSync, readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = join(process.cwd(), "src");
const TOKENS = join(SRC, "design-system", "tokens");

const read = (file: string) => readFileSync(join(TOKENS, file), "utf8");

function parsePalette(css: string): Record<string, string> {
  const palette: Record<string, string> = {};
  for (const [, name, hex] of css.matchAll(
    /--palette-([\w-]+):\s*(#[0-9a-fA-F]{6})\s*;/g,
  )) {
    palette[name] = hex;
  }
  return palette;
}

function blockBody(css: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = new RegExp(`^${escaped} \\{`, "m").exec(css);
  expect(match, `selector ${selector} not found`).not.toBeNull();
  const start = match!.index;
  return css.slice(start, css.indexOf("\n}", start));
}

function roleNames(css: string, selector: string): string[] {
  return [...blockBody(css, selector).matchAll(/^\s+--([\w-]+):/gm)]
    .map(([, name]) => name)
    .filter((name) => !/-(size|leading|radius)$/.test(name));
}

function parseBlock(
  css: string,
  selector: string,
  palette: Record<string, string>,
): Record<string, string> {
  const body = blockBody(css, selector);
  const colours: Record<string, string> = {};
  for (const [, role, name] of body.matchAll(
    /--([\w-]+):\s*var\(--palette-([\w-]+)\)\s*;/g,
  )) {
    colours[role] = palette[name];
  }
  return colours;
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const palette = parsePalette(read("palette.css"));
const semantic = read("semantic.css");
const themes = {
  light: parseBlock(semantic, ":root", palette),
  dark: parseBlock(semantic, '[data-theme="dark"]', palette),
};

const TEXT_PAIRS = [
  ["text", "page"],
  ["text", "card"],
  ["muted", "page"],
  ["muted", "card"],
  ["primary", "page"],
  ["primary", "card"],
  ["on-primary", "primary"],
  ["up", "page"],
  ["up", "card"],
  ["down", "page"],
  ["down", "card"],
  ["text", "tint"],
  ["muted", "tint"],
  ["primary", "tint"],
  ["on-nav", "nav"],
];
const NON_TEXT_PAIRS = [
  ["field", "page"],
  ["field", "card"],
  ["bar", "card"],
  ["primary", "card"],
  ["primary", "page"],
  ["on-nav", "nav"],
];

describe("dark theme", () => {
  it("overrides every role the light block defines", () => {
    const light = roleNames(semantic, ":root");
    const dark = roleNames(semantic, '[data-theme="dark"]');
    expect(light).toEqual(expect.arrayContaining(["line", "tint"]));
    expect(dark.sort()).toEqual(light.sort());
  });
});

describe("contrast", () => {
  for (const [mode, colours] of Object.entries(themes)) {
    it(`text pairs meet 4.5:1 in ${mode}`, () => {
      for (const [fg, bg] of TEXT_PAIRS) {
        expect(colours[fg], `${fg} in ${mode}`).toBeDefined();
        expect(
          contrast(colours[fg], colours[bg]),
          `${fg}/${bg} in ${mode}`,
        ).toBeGreaterThanOrEqual(4.5);
      }
    });

    it(`non-text pairs meet 3:1 in ${mode}`, () => {
      for (const [fg, bg] of NON_TEXT_PAIRS) {
        expect(colours[fg], `${fg} in ${mode}`).toBeDefined();
        expect(
          contrast(colours[fg], colours[bg]),
          `${fg}/${bg} in ${mode}`,
        ).toBeGreaterThanOrEqual(3);
      }
    });
  }
});

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx|css)$/.test(entry.name) ? [path] : [];
  });
}

function scan(exclude: (rel: string) => boolean, pattern: RegExp): string[] {
  const files = sourceFiles(SRC)
    .map((file) => relative(SRC, file).split(sep).join("/"))
    .filter((rel) => !exclude(rel));
  expect(files.length).toBeGreaterThan(0);
  return files.filter((rel) =>
    pattern.test(readFileSync(join(SRC, rel), "utf8")),
  );
}

const inTests = (rel: string) => rel.split("/").includes("__tests__");

describe("token hygiene", () => {
  it("no hex value exists outside palette.css", () => {
    const offenders = scan(
      (rel) =>
        rel === "design-system/tokens/palette.css" ||
        inTests(rel) ||
        rel.startsWith("__generated__/"),
      /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/,
    );
    expect(offenders).toEqual([]);
  });

  it("components do not use palette variables", () => {
    const offenders = scan(
      (rel) =>
        rel.startsWith("design-system/tokens/") ||
        inTests(rel) ||
        rel.startsWith("__generated__/"),
      /var\(--palette-/,
    );
    expect(offenders).toEqual([]);
  });
});
