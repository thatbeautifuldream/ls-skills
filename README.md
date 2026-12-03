# ls-skills

List the global AI agent skills installed on your machine, and read them, in one local page.

```sh
npx ls-skills
```

It scans your skill folders, builds a single HTML file in your temp directory, and opens it in your default browser. Nothing is uploaded and nothing leaves your machine.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/thatbeautifuldream/ls-skills/main/.github/screenshot-dark.png" />
  <img alt="The ls-skills page: folders in a sidebar, a searchable list of skills, and the selected skill's SKILL.md rendered in a reader pane" src="https://raw.githubusercontent.com/thatbeautifuldream/ls-skills/main/.github/screenshot-light.png" />
</picture>

## What it shows

- Every skill in `~/.claude/skills`, `~/.agents/skills`, and `~/.codex/skills`, with the `name` and `description` from its `SKILL.md` frontmatter.
- Each skill's markdown files, rendered as HTML: `SKILL.md` plus any other `.md` files in the skill folder, such as `references/`.
- Skills that are symlinks into another scanned folder appear once, under the folder that holds the real files. The folder shows how many entries link to it.

## Using the page

- Filter by name or description with the search box.
- Pick a folder in the sidebar, or in the tabs on smaller screens.
- Select a skill to read it. Use the file menu to switch between its markdown files. Links between those files open in the reader.
- The address keeps the open skill and file, so refresh and the back button work.
- Press <kbd>⌘</kbd> <kbd>D</kbd> (macOS) or <kbd>Ctrl</kbd> <kbd>D</kbd> (Windows and Linux) to switch between light and dark. The page follows your system theme until you do.

## Requirements

Node.js 18.17 or later.

## Development

```sh
npm install
npm run dev
```

`npm run dev` builds the CSS and TypeScript, then generates and opens the page.

| Path | Purpose |
| --- | --- |
| `src/index.ts` | Scans the skill folders and writes the page |
| `src/template.html` | Page markup, filtering, routing, and the markdown renderer |
| `src/styles.css` | Tailwind CSS v4 theme tokens, fonts, and reader styles |
| `src/fonts/` | Allo and Paper Mono webfonts with their licenses |

The package has no runtime dependencies.

## Publishing

```sh
npm login
npm publish
```

`prepublishOnly` runs the build, so `dist/` is always fresh. To check the package contents first, run `npm pack --dry-run`. It should list `dist/index.js`, `dist/template.html`, `dist/styles.css`, and `dist/fonts/`.

## Fonts

The page uses [Allo](https://allo.joshpuckett.me/) by Josh Puckett and [Paper Mono](https://github.com/paper-design/paper-mono). Both are licensed under the SIL Open Font License 1.1. The licenses ship in `dist/fonts/`.

## License

MIT
