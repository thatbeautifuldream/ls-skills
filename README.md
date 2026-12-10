# ls-skills

See every AI agent skill on your machine in one local page.

```sh
npx ls-skills
```

<video src="https://raw.githubusercontent.com/thatbeautifuldream/ls-skills/main/.github/ls-skills.webm" poster="https://raw.githubusercontent.com/thatbeautifuldream/ls-skills/main/.github/ls-skills.webp" autoplay loop muted playsinline controls>
  <img alt="ls-skills on desktop and mobile: a grid of skill cards and a skill open in the reader" src="https://raw.githubusercontent.com/thatbeautifuldream/ls-skills/main/.github/ls-skills.webp" />
</video>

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
