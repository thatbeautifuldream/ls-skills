# ls-skills

See every AI agent skill on your machine in one local page.

```sh
npx ls-skills
```

https://github.com/user-attachments/assets/d5bd3f63-8504-47ce-8782-3e80f7cb605a


- Finds skills in `~/.claude`, `~/.agents`, `~/.codex`, the current project, and your Claude Code plugins.
- Finds Codex project skills in every `.agents/skills` directory from the Git root to where you run the command.
- The **Instructions** tab shows your global `CLAUDE.md` and Codex’s global-to-project `AGENTS.md` chain, including overrides and skipped files. It uses `CODEX_HOME` and `CLAUDE_CONFIG_DIR` when set. Load order uses Codex defaults, including the 32 KiB project instruction budget. Custom root markers, fallback filenames, and budget settings are outside this preview.
- Shows how much context each skill costs, and flags broken ones.
- Reads each skill's markdown and opens it in your editor.
- Runs offline. Nothing leaves your machine.

Want JSON instead? Run `npx ls-skills --json`. The inventory includes instruction paths, scopes, and Codex load status when applicable. Add `--no-open` to write the page without opening it, or see `--help` for the rest.

Needs Node.js 18.17 or later.

## Development

```sh
npm install
npm run dev
```

## License

MIT. Fonts: [Allo](https://allo.joshpuckett.me/) and [Paper Mono](https://github.com/paper-design/paper-mono), SIL Open Font License 1.1.
