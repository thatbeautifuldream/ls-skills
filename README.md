# ls-skills

See every AI agent skill on your machine in one local page.

```sh
npx ls-skills
```

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://github.com/user-attachments/assets/a70b3c94-d1e5-4c08-82ee-be4127158796" />
  <img alt="The ls-skills page: folders in a sidebar, a searchable list of skills, and the selected skill's SKILL.md rendered in a reader pane" src="https://github.com/user-attachments/assets/91e316d6-c46b-49ba-aef2-eb0d77e797d7" />
</picture>

- Finds skills in `~/.claude`, `~/.agents`, `~/.codex`, the current project, and your Claude Code plugins.
- Shows how much context each skill costs, and flags broken ones.
- Reads each skill's markdown and opens it in your editor.
- Runs offline. Nothing leaves your machine.

Want JSON instead? Run `npx ls-skills --json`.

Needs Node.js 18.17 or later.

## Development

```sh
npm install
npm run dev
```

## License

MIT. Fonts: [Allo](https://allo.joshpuckett.me/) and [Paper Mono](https://github.com/paper-design/paper-mono), SIL Open Font License 1.1.
