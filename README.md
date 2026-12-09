# ls-skills

List the global AI agent skills installed on your machine, and read them, in one local page.

```sh
npx ls-skills
```

It scans your skill folders, builds a single HTML file in your temp directory, and opens it in your default browser. Nothing is uploaded and nothing leaves your machine.

To get the inventory as JSON instead, for scripts and agents, run:

```sh
npx ls-skills --json
```

It prints each source with its skills: name, description, path, file list, and problems. It leaves out file contents and doesn't open the page.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://github.com/user-attachments/assets/a70b3c94-d1e5-4c08-82ee-be4127158796" />
  <img alt="The ls-skills page: folders in a sidebar, a searchable list of skills, and the selected skill's SKILL.md rendered in a reader pane" src="https://github.com/user-attachments/assets/91e316d6-c46b-49ba-aef2-eb0d77e797d7" />
</picture>

## What it shows

- Every skill in `~/.claude/skills`, `~/.agents/skills`, and `~/.codex/skills`, with the `name` and `description` from its `SKILL.md` frontmatter.
- Skills in the project you run it from, in `.claude/skills` and `.agents/skills`.
- Skills from your enabled Claude Code plugins, named `plugin:skill` as Claude Code lists them.
- Problems with a skill: missing frontmatter, a name that doesn't match its folder, a missing or very short description, a description Claude Code cuts off, a `SKILL.md` over 500 lines, and links to files that don't exist. Skill folders that are broken symlinks are listed too.
- Each skill's markdown files, rendered as HTML: `SKILL.md` plus any other `.md` files in the skill folder, such as `references/`.
- An estimate of the context each skill costs: the name and description that are always loaded, the `SKILL.md` body that loads when the skill is used, and each other file, which loads only when it is read. Estimates assume about 3.5 characters per token.
- How much of Claude Code's skill listing your skills use, counting personal, project, and plugin skills. The listing gets 1% of the context window, about 6,000 characters for 200K tokens and 30,000 for 1M, and past that Claude Code drops descriptions. Skills with `disable-model-invocation: true` are marked manual and left out, since their description never loads.
- Skills that are symlinks into another scanned folder appear once, under the folder that holds the real files. The folder shows how many entries link to it.

## Using the page

- Filter by name or description with the search box.
- Pick a folder or plugin in the sidebar, or in the tabs on smaller screens. Pick Problems to see only skills with problems.
- Select a skill to read it. Use the file menu to switch between its markdown files. Links between those files open in the reader.
- Sort the list by name, by listing cost, or by size, the tokens `SKILL.md` adds when the skill is used.
- Switch between the rendered file and its raw markdown, frontmatter included.
- Copy the skill's folder path, or open the current file in any installed editor (VS Code, Cursor, Windsurf, Zed, VSCodium, Kiro, IntelliJ IDEA, WebStorm, PyCharm), with logos from [svgl](https://svgl.app).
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
| `src/template.html` | Page markup, filtering, and routing |
| `src/reader.js` | Markdown rendering with markdown-it, sanitizing with DOMPurify, and code highlighting with Shiki, bundled into the page at build time |
| `src/styles.css` | Tailwind CSS v4 theme tokens, fonts, and reader styles |
| `src/fonts/` | Allo and Paper Mono webfonts with their licenses |

The package has no runtime dependencies. The reader's libraries are bundled into `dist/reader.js` at build time.

## Publishing

```sh
npm login
npm publish
```

Use this for the first release. After that, GitHub Actions publishes new versions, so you never handle an npm token:

```sh
npm version patch -m "chore: release %s"
git push --follow-tags
```

Pushing the `v*` tag runs [`.github/workflows/publish.yml`](.github/workflows/publish.yml). It authenticates to npm with trusted publishing (OIDC) and publishes with provenance. To set it up once, open the package's settings on npmjs.com, add a trusted publisher, and enter `thatbeautifuldream`, `ls-skills`, and `publish.yml`.

`prepublishOnly` runs the build, so `dist/` is always fresh. To check the package contents first, run `npm pack --dry-run`. It should list `dist/index.js`, `dist/template.html`, `dist/styles.css`, and `dist/fonts/`.

## Fonts

The page uses [Allo](https://allo.joshpuckett.me/) by Josh Puckett and [Paper Mono](https://github.com/paper-design/paper-mono). Both are licensed under the SIL Open Font License 1.1. The licenses ship in `dist/fonts/`.

## License

MIT
