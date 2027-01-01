# ls-skills

List, inspect, and audit every AI agent skill installed on your machine. ls-skills finds the Claude Code and Codex skills on your system and shows them in one offline page, with their context cost, how often you use them, and which ones are broken.

```sh
npx ls-skills
```

https://github.com/user-attachments/assets/3b98643d-af6a-47f8-837c-e19534763560


- Finds skills in `~/.claude`, `~/.agents`, `~/.codex`, the current project, and your Claude Code plugins.
- Finds Codex and Claude Code project skills in `.agents/skills` and `.claude/skills` from the Git root to where you run the command.
- Skills only one agent can discover get a “Codex only” or “Claude Code only” badge. When a skill is found through more than one path, the reader lists them. Project slash commands that Claude Code resolves to a different personal copy show up under Problems. Discovery reflects the local files scanned by the app. Live session settings and permissions can affect availability.
- The **Instructions** tab shows your global `CLAUDE.md` and Codex’s global-to-project `AGENTS.md` chain, including overrides and skipped files. It uses `CODEX_HOME` and `CLAUDE_CONFIG_DIR` when set. Load order uses Codex defaults, including the 32 KiB project instruction budget. Custom root markers, fallback filenames, and budget settings are outside this preview.
- Shows how much context each skill costs, and flags broken ones.
- Reads your Claude Code session history to show how often and how recently each skill was used. The **Never used** folder lists skills Claude Code can see but hasn’t used, and how much of the listing budget they take. Codex usage isn’t tracked.
- Reads each skill's markdown and opens it in your editor.
- Runs offline. Nothing leaves your machine unless you send a bug report from the page.

Want JSON instead? Run `npx ls-skills --json`. The inventory includes instruction paths, scopes, and Codex load status when applicable. Add `--no-open` to write the page without opening it, or see `--help` for the rest.

Run `npx ls-skills --audit` to see an audit overview in the offline viewer. It shows which skills each agent can discover, existing findings, estimated Claude Code listing cost, and what retained usage history is available. For a compact report to give to an agent, use `npx ls-skills --audit --json`. See the [audit CLI contract](docs/AUDIT.md) for the report format and scanner coverage.

To open the page on your phone or another computer, run `npx ls-skills --share`. It serves the page on your local network and prints a QR code in the terminal. Both devices need to be on the same network, and the link stops working when you press Ctrl+C.

## Use it from your agent

Install the ls-skills skill so Claude Code, Codex, and other agents run it when you ask what skills you have:

```sh
npx skills add thatbeautifuldream/ls-skills
```

Or ask your agent to run `npx ls-skills --audit --json` directly for an audit summary.

## FAQ

**How do I list the skills installed for Claude Code?** Run `npx ls-skills`. It covers `~/.claude/skills`, project `.claude/skills`, and plugin skills.

**How do I see Codex skills?** The same command covers `~/.codex/skills`, `~/.agents/skills`, and project `.agents/skills`.

**How much context do my skills take?** The page shows the listing cost of each skill, the body cost when it loads, and the Claude Code listing budget.

**Which skills do I never use?** The **Never used** folder lists skills Claude Code can see but hasn't used in your session history.

**How is this different from `npx skills list`?** `skills` installs and updates skills. ls-skills reads what is already installed, from any source, and shows cost, usage, and problems.

Needs Node.js 18.17 or later. See what’s new in the [changelog](CHANGELOG.md).

## Development

```sh
npm install
npm run dev
```

## License

MIT. Fonts: [Allo](https://allo.joshpuckett.me/) and [Paper Mono](https://github.com/paper-design/paper-mono), SIL Open Font License 1.1.
