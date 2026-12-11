# AGENTS.md

ls-skills is a Node CLI, published to npm, that scans AI agent skills on the machine and writes one self-contained HTML page to `os.tmpdir()/ls-skills.html`.

## Layout

- `src/index.ts`: the CLI. Scans skills and instructions, then fills the placeholders in the template (`"__DATA__"`, `/*__CSS__*/`, `__TEXTS__`, and others) to build the page.
- `src/template.html`: the page markup and its script.
- `src/styles.css`: Tailwind CSS v4 styles.
- `src/reader.js`: markdown rendering and syntax highlighting, bundled separately.
- `src/fonts`, `src/icons`: copied into `dist` and inlined into the page.

## Commands

```sh
npm run build   # Tailwind, type check, and bundles into dist/
npm run dev     # build, then open the page
```

## Docs

- [docs/DESIGN.md](docs/DESIGN.md): design guidelines for the page. Read it before changing the UI.
- [docs/RESEARCH.md](docs/RESEARCH.md): research on similar tools, what they do better, and what to borrow.
- [CHANGELOG.md](CHANGELOG.md): changes in every release.

## Conventions

- Commit and push straight to `main`. Commit messages are lowercase Conventional Commits on one line, such as `fix: keep tables inside the reader`.
- Release with the `make-release` skill in `.claude/skills/make-release`. It updates the changelog, tags the version, and lets `.github/workflows/publish.yml` publish to npm. Never run `npm publish` locally.
- The page runs offline. The one exception is the Report a bug dialog, which posts to `https://ls-skills-internals.milind.app/report`. That endpoint is a Cloudflare Worker in the private `ls-skills-internals` repo, which holds the Discord webhook. Keep webhook URLs and other secrets out of this repo: it is public, and the page code ships in the npm package.
