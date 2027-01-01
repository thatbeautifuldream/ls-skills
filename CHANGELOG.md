# Changelog

All notable changes to ls-skills. Run the latest with `npx ls-skills@latest`.

## [0.0.16](https://github.com/thatbeautifuldream/ls-skills/releases/tag/v0.0.16) · 2027-01-01

### Added

- `ls-skills --audit` opens an offline overview of skill visibility, broken links, shadowed Claude Code commands, and estimated listing cost. It distinguishes zero observed uses in retained Claude Code history from unavailable usage data.
- `ls-skills --audit --json` returns a versioned report for agents and local integrations. It omits local paths, transcripts, and the contents of skills and instructions.

## [0.0.15](https://github.com/thatbeautifuldream/ls-skills/releases/tag/v0.0.15) · 2026-12-21

### Added

- An ls-skills agent skill. Install it with `npx skills add thatbeautifuldream/ls-skills`, and Claude Code, Codex, and other agents run ls-skills when you ask what skills you have, or which are broken, unused, or costly in context.

## [0.0.14](https://github.com/thatbeautifuldream/ls-skills/releases/tag/v0.0.14) · 2026-12-11

### Added

- **Report a bug** button in the header. It opens a dialog where you can describe a problem and attach screenshots or screen recordings: up to 10 images or videos and 10 MB in total. You can also paste an image straight into the message.
- Each report includes the details needed to reproduce the bug: the ls-skills version, OS, Node and browser versions, which screen you were on, window size and theme, how many skills and files you have, and any recent errors on the page. Skill names, file paths, search text and file names are never sent.
- The dialog closes as soon as you press Send. If the report can't be sent, your message and files come back with the reason.

### Fixed

- Buttons and dropdowns show a pointer cursor.

## [0.0.13](https://github.com/thatbeautifuldream/ls-skills/releases/tag/v0.0.13) · 2026-12-11

### Performance

- The page loads about twice as fast and is 60% smaller (28 MB to 11 MB with 562 skills). File contents are compressed, duplicate files are stored once, and the page reads them only after the skill list is on screen.

## [0.0.12](https://github.com/thatbeautifuldream/ls-skills/releases/tag/v0.0.12) · 2026-12-11

### Performance

- Opening a skill, going back, and switching folders are 3 to 6 times faster on slow phones, because cards that are off screen are no longer laid out during the transition.

### Fixed

- `--share` no longer opens the page on your computer, so you can scan the QR code first.

## [0.0.11](https://github.com/thatbeautifuldream/ls-skills/releases/tag/v0.0.11) · 2026-12-11

### Added

- `--share` serves the page on your local network and prints a QR code in the terminal, so you can open it on your phone or another computer. The link stops working when you press Ctrl+C.
- The footer credits the author and links to the source on GitHub.

### Fixed

- Tables and long file paths stay inside the reader on phones instead of pushing the page sideways.

## [0.0.10](https://github.com/thatbeautifuldream/ls-skills/releases/tag/v0.0.10) · 2026-12-11

### Added

- See how often and when you last used each skill, read from your Claude Code session history, and sort by last used.
- Filter skills by agent: Claude Code only or Codex only.

### Fixed

- Outline links scroll the reader instead of the whole page.

## [0.0.9](https://github.com/thatbeautifuldream/ls-skills/releases/tag/v0.0.9) · 2026-12-10

### Added

- Each skill shows which agents discover it: Claude Code, Codex, or both.
- Codex project instructions and nested skills are listed.

### Fixed

- The page opens on the skill grid.

## [0.0.8](https://github.com/thatbeautifuldream/ls-skills/releases/tag/v0.0.8) · 2026-12-10

### Added

- `--help`, `--version` and `--no-open` flags.
- Global agent instruction files such as `~/.claude/CLAUDE.md` are listed alongside skills.

### Fixed

- macOS `.DS_Store` files are ignored.

## [0.0.7](https://github.com/thatbeautifuldream/ls-skills/releases/tag/v0.0.7) · 2026-12-10

### Added

- Skill cards show both context costs: tokens always loaded for the listing, and tokens added when the skill is used.

## [0.0.6](https://github.com/thatbeautifuldream/ls-skills/releases/tag/v0.0.6) · 2026-12-10

### Changed

- Each release now has a GitHub release page listing its changes.

## [0.0.5](https://github.com/thatbeautifuldream/ls-skills/releases/tag/v0.0.5) · 2026-12-10

### Added

- A grid of skill cards on the home page. Opening a card animates it into the reader.
- Open any skill in your editor, picked from the editors you have installed.

### Changed

- Tighter listing budget panel.

## [0.0.4](https://github.com/thatbeautifuldream/ls-skills/releases/tag/v0.0.4) · 2026-12-10

### Added

- Markdown is rendered with syntax-highlighted code blocks.
- A wider reader with a bar that sticks to the top as you scroll, showing the skill name and reading progress.

## [0.0.3](https://github.com/thatbeautifuldream/ls-skills/releases/tag/v0.0.3) · 2026-12-09

### Added

- Plugin and project skills are scanned along with personal ones.
- Problems are flagged: a name that doesn't match its folder, a description that's too short or too long, a `SKILL.md` over 500 lines, and links to files that don't exist.
- Sort skills, view the raw markdown, copy a skill's path, and open it in your editor.
- `--json` prints the inventory instead of opening the page.

## [0.0.2](https://github.com/thatbeautifuldream/ls-skills/releases/tag/v0.0.2) · 2026-12-04

### Added

- Estimated context cost for each skill.
- A listing budget meter showing how much of the skill listing fits in the agent's context.
- Skills that can only be run by hand are marked as manual.

## [0.0.1](https://github.com/thatbeautifuldream/ls-skills/releases/tag/v0.0.1) · 2026-12-04

First release.

- `npx ls-skills` scans your agent skills and opens them as one page in your browser.
- A sidebar of skill folders and a reader for each skill's markdown files.
- Light and dark themes, with ⌘D or Ctrl+D to switch.
