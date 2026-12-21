# 5. Design Tokens and Theming

Status: Accepted (2026-12-19)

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
- Inter loads through `next/font/local`. Icons come from `lucide-react`.
- `Button`, `Card`, `Skeleton`, `Alert`, `Badge`, `CategoryIcon` and `Field` (with `TextInput` and `Select`) live in `src/design-system/ui/`. `ThemeToggle` lives in `src/components/`. Each has a story.
- `Alert` has three tones (error, empty, info) and an inline or centred layout. Only its icon is coloured, so the title never carries meaning by colour alone. The info tone covers the mockups' notice.
- `CategoryIcon` takes a Lucide icon component, not a name, so the mapping from category to icon stays in the feature code.
- Components that hold state or data (stat card, month strip, period card, transaction list, pager, tabs) are not here. They belong to the features that use them. Storybook has a light and dark switch in its toolbar.
- `cn` knows the custom font sizes, so `tailwind-merge` does not read `text-body` as a colour.
- A test reads the token files and checks contrast for every text and surface pair, in both themes. It also checks that no hex value or palette variable appears outside the token files.

## Consequences

- A new colour role means editing three files, in order.
- A junk stored value shows the light theme for one frame before the cleanup runs.
- `next-themes` is a dependency we do not control. If it stops being maintained, the provider is the only file to replace.
- The shadcn components we add later need their class names adapted to our tokens.
