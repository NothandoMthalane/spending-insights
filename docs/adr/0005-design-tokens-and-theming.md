# 5. Design Tokens and Theming

Status: Accepted (2026-12-19). Updated 2026-12-24 for the green and cream theme.

## Context

Every page needs one shared place that decides colour, type and the base controls, so no page hard-codes a look. The app has a light and a dark theme. It follows the device by default, and a toggle overrides it and is remembered. The wrong theme must never flash on load.

## Options considered

How tokens are layered:

- **Three layers (chosen):** `palette.css` holds raw values, `semantic.css` gives them roles (`--text`, `--surface`, `--line`) per theme, and `theme.css` maps the roles to Tailwind utilities. Components only ever see the roles. Tailwind's default colours are switched off, so a palette colour cannot be used by mistake.
- **Two layers (palette and Tailwind theme):** less to read, but a dark theme would mean a `dark:` variant on every component.

How the theme is applied:

- **A `data-theme` attribute (chosen):** the semantic layer is redeclared under `[data-theme="dark"]`, and components never mention dark.
- **A `.dark` class with `dark:` variants:** the Tailwind default, but it spreads the theme into every component.

Who does the switching:

- **`next-themes` (chosen):** it ships the inline script that sets the theme before first paint, the storage and the device listener. These are easy to get subtly wrong.
- **Hand-rolled script and context:** no dependency, but we would own the flash fix and its edge cases.

How the base components are made:

- **Hand-written, shadcn-style components (chosen):** the shadcn CLI generates names such as `primary-foreground` and `muted-foreground`, which clash with the names in our semantic layer. We use the CLI later for the date picker and the table, and adapt what it generates.
- **The shadcn CLI for everything:** faster, but we would rename every generated token.

## Decision

- Tokens live in `src/design-system/tokens/` as `palette.css`, `semantic.css` and `theme.css`. Components use the semantic utilities only (`text-text`, `bg-tint`, `border-line`).
- The theme is set by `data-theme` on `<html>`. `ThemeProvider` wraps `next-themes` with `defaultTheme="system"`.
- A stored value that is not `light`, `dark` or `system` is removed on mount, and the toggle treats it as the device setting. `next-themes` does not validate stored values.
- The palette is green and cream: cream pages and cards with deep green text and controls in light mode, pine and forest green with cream text in dark mode, sage for tints and chart bars, and terracotta for rises. The menu and phone top bar stay deep green in both themes, through their own `nav` roles.
- Page and section titles use Cormorant Garamond 600, never below 24px. All other text uses DM Sans with tabular numbers. Both load through `next/font/google`, which downloads them at build time and serves them from the app's own origin, so browsers never contact Google. Storybook has no root layout, so it loads the same families from Google Fonts and sets the same CSS variables.
- Cards have a 20px radius on phones and 22px on desktop, with a soft shadow; both are tokens. Buttons are pills with regular-weight labels. Icons on headings, figure tiles and rows sit in sage circles. Icons come from `lucide-react`.
- `Button`, `Card`, `Skeleton`, `Alert`, `Badge`, `CategoryIcon` and `Field` (with `TextInput` and `Select`) live in `src/design-system/ui/`. `ThemeToggle` lives in `src/components/`. Each has a story.
- `Alert` has three tones (error, empty, info) and an inline or centred layout. Only its icon is coloured, so the title never carries meaning by colour alone. The info tone covers the mockups' notice.
- `CategoryIcon` takes a Lucide icon component, not a name, so the mapping from category to icon stays in the feature code.
- Components that hold state or data (stat card, month strip, period card, transaction list, pager, tabs) are not here. They belong to the features that use them. Storybook has a light and dark switch in its toolbar.
- `cn` knows the custom font sizes, so `tailwind-merge` does not read `text-body` as a colour.
- A test reads the token files and checks contrast for every text and surface pair, in both themes, including text on the sage tint and cream on the menu green. It also checks that no hex value or palette variable appears outside the token files.
- Two target colours from the design fell below 3:1 for non-text contrast: the pale sage field border and the pale sage chart bar. Fields and bars use darker sage shades that pass; the pale border is kept for dividers and card edges, which are decorative.

## Consequences

- A new colour role means editing three files, in order.
- A junk stored value shows the light theme for one frame before the cleanup runs.
- `next-themes` is a dependency we do not control. If it stops being maintained, the provider is the only file to replace.
- The shadcn components we add later need their class names adapted to our tokens.
- Builds need network access to fetch the fonts. If that becomes a problem, the fonts can move to `next/font/local` files without touching any component.
- The dark palette sits close to the contrast limits for secondary text on the sage tint, so a lighter dark background would need lighter text too.
