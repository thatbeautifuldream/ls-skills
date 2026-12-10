# ls-skills

See every AI agent skill on your machine in one local page.

```sh
npx ls-skills
```

https://github.com/user-attachments/assets/d5bd3f63-8504-47ce-8782-3e80f7cb605a


- Finds skills in `~/.claude`, `~/.agents`, `~/.codex`, the current project, and your Claude Code plugins.
- Lists your global `AGENTS.md`, `AGENTS.override.md`, and `CLAUDE.md` under **Global instructions**, using `CODEX_HOME` and `CLAUDE_CONFIG_DIR` when set.
- Shows how much context each skill costs, and flags broken ones.
- Reads each skill's markdown and opens it in your editor.
- Runs offline. Nothing leaves your machine.

Want JSON instead? Run `npx ls-skills --json`. The inventory includes instruction file paths when present. Add `--no-open` to write the page without opening it, or see `--help` for the rest.

Needs Node.js 18.17 or later.

## Development

```sh
npm install
npm run dev
```

## License

MIT. Fonts: [Allo](https://allo.joshpuckett.me/) and [Paper Mono](https://github.com/paper-design/paper-mono), SIL Open Font License 1.1.
