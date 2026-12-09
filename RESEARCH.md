# Prior art

Research on tools that overlap with ls-skills, as of December 2026. The goal is to see what we offer, what others do better, and what to borrow.

## What ls-skills is today

One command, `npx ls-skills`, writes a single self-contained HTML file and opens it. It is read-only, has no runtime dependencies and no server, and needs no install.

- Scans `~/.claude/skills`, `~/.agents/skills`, and `~/.codex/skills`.
- Folder sidebar, search by name or description, a reader for `SKILL.md` and other `.md` files, links between files.
- Context cost per skill: listing (name and description), body, and each other file.
- The Claude Code listing budget meter, with manual-only skills left out.
- Symlinked skills shown once, under the folder that holds the real files.
- URL keeps the open skill and file. Light and dark themes.

## The landscape

The tools fall into four groups.

### 1. Local viewers (our direct competitors)

| Tool | Form | Notable ideas |
| --- | --- | --- |
| [skills-viewer](https://github.com/watanabeyu/skills-viewer) (`npx skills-viewer`) | Local server and web UI, zero runtime deps | Closest match. Scans every project in `~/.claude.json`, plugins, and built-ins. Home page answers "what changed since you last looked" and "what does this session load". Usage stats from transcripts. Same-name diffs. Flow diagram of a skill's steps. Hands changes to Claude Code as a paste-ready instruction, or opens your editor. Covers CLAUDE.md, memory, agents, commands, and hooks too. |
| [skillview](https://github.com/pc-style/skill-view) (`npx @pc_style/skillview`) | Local server and web UI | Provenance: the same skill as an installed plugin copy, a cached version, and a marketplace source, each labelled. Sources include project `.claude/skills`, `~/.claude/plugins/installed_plugins.json`, the plugin cache, and marketplaces. Tabs for rendered markdown, raw `SKILL.md`, file tree, and metadata. Filter by source. |
| [skillview (Rust)](https://github.com/galElmalah/skillview) | CLI with JSON output, optional TUI | JSON inventory first, made for agents. Duplicate clusters by MinHash similarity. Scan stats in the header (paths scanned, time). Streams NDJSON. |
| [skillbrowse](https://github.com/dchancogne/skillbrowse) | Go TUI | Read-only, keyboard-first. List plus rendered detail pane. |
| [LazySkills](https://lazyskills.sh/) | Go TUI | Agent visibility: pick an agent and see which skills it can actually use. Flags missing `SKILL.md`, invalid frontmatter, broken symlinks. Keymap: `/` search, `o` open in editor, `1/2/3` focus panes. Enable or disable skills. |
| [Skills Desktop](https://github.com/laststance/skills-desktop) | Electron app (macOS) | Symlink health per agent: valid, broken, inaccessible, missing. List and tree views. Bookmarks with categories. |

### 2. Installers and package managers

| Tool | Notable ideas |
| --- | --- |
| [vercel-labs/skills](https://github.com/vercel-labs/skills) (`npx skills`), with [skills.sh](https://skills.sh/) | The de facto installer. `skills list`, `check`, `update`, `remove`. Writes `skills-lock.json` with source and content hash, so an installed skill can be traced to its repo and checked for updates. |
| [asm](https://github.com/luongnv89/asm) | `--json` on every command. `asm stats --tokens` and `asm audit residency` for context cost. 21 providers. |
| [Skills Atlas](https://github.com/devohmycode/Skills-Atlas) | Browse the public catalog, tick to install, untick to uninstall. Risk check on a `SKILL.md`: what it runs, reads, or sends, and names that imitate a popular skill. |

### 3. Context audits

[claude-context-audit](https://github.com/itskeKs/claude-context-audit), [context-audit](https://github.com/CShark-Hub/context-audit), [claude-diet](https://github.com/unusdon/claude-diet) (`npx`, terminal, HTML, and JSON output), [claude-skill-audit](https://github.com/itsrahulap/claude-skill-audit), and [claude-context-lint](https://github.com/skibidiskib/claude-context-lint).

Shared ideas:

- Split listing cost (every turn) from body cost (on use). We already do this.
- Count real usage from local transcripts in `~/.claude/projects/*/*.jsonl`, and flag skills unused for 30 to 90 days.
- Flag near-duplicate descriptions (Jaccard similarity of word sets, about 0.75).
- A single health score. Gimmicky, but it gives a headline.

### 4. Linters

[amagi-skill-lint](https://github.com/amagilabs/amagi-skill-lint), [skillcheck](https://github.com/moonrunnerkc/skillcheck), [skilllint](https://github.com/bitflight-devops/skilllint), and [markdown-health-check](https://github.com/ncoevoet/claude-markdown-health-check).

Checks worth borrowing, because they are cheap and we already parse the data:

- Frontmatter `name` differs from the folder name.
- Description missing, too short to choose by, or with no "when to use" cue.
- Description plus `when_to_use` over 1,536 characters, where the listing cuts it off.
- Description over 1,024 characters, the limit for API and claude.ai uploads.
- Links to files in the skill that do not exist.
- `SKILL.md` over 500 lines, or a body over about 5,000 tokens.
- Overlapping descriptions likely to fire for each other's prompts.

## Where we stand

What we do that others don't, or do less well:

- **Zero friction.** One static HTML file. No server, no port, no install, no Python or Rust. Works offline, and the file can be shared or attached.
- **Reading first.** A calm reader with real typography, links between a skill's files, and back-button routing. Most competitors are TUIs or dashboards.
- **Budget meter.** Few viewers show the listing budget. skills-viewer is the only other one.

Where we fall short:

- **Coverage.** No plugin skills (`~/.claude/plugins`), no project skills (`./.claude/skills`, `./.agents/skills`), no other agents (Cursor, Gemini, OpenCode). For a heavy Claude Code user, plugin skills are often the largest share of the listing, so the budget meter undercounts.
- **No problems view.** We parse frontmatter but never say when it is broken.
- **Terminal output.** The command prints a count and a path. No `--json`, no table.
- **No way to act.** Can't open a skill in the editor or copy its path.
- **No usage data.** We show cost but not whether a skill earns it.

## What to borrow

Ranked by value for effort. Each keeps the one-file, read-only, zero-dependency design.

1. **Plugin and project sources.** Read `~/.claude/plugins/installed_plugins.json` for active plugin skills, and scan `./.claude/skills` and `./.agents/skills` from the working directory. Add them as sidebar groups. This makes the budget meter honest. *(skillview, skills-viewer)*
2. **Problems.** A small warning badge on a skill, and a "Problems" filter in the sidebar: name mismatch, missing or short description, description cut off in the listing, broken links, oversized body, broken symlink. *(linters, LazySkills)*
3. **Copy path and open in editor.** A button in the reader that copies the skill folder path, and a `vscode://file/...` link. Static pages can't run commands, so a link and a copy button are the limit. *(LazySkills, skills-viewer)*
4. **Raw view.** A toggle between rendered markdown and raw `SKILL.md`, so frontmatter is visible. *(skillview)*
5. **`--json` flag.** Print the scanned data instead of opening the page. Nearly free, since the data already exists. Useful for agents and scripts. *(asm, skillview Rust)*
6. **Sort by cost.** Sort the list by listing or body tokens, so the heaviest skills come first. *(claude-diet, claude-context-lint)*
7. **Usage from transcripts.** Count `Skill` tool calls in `~/.claude/projects/**/*.jsonl` and show "last used" and a count. Highest value for deciding what to remove, but transcripts are large, so scanning must stay fast. *(skills-viewer, audits)*
8. **Overlapping descriptions.** Jaccard similarity on description words, shown as "Similar to …" in the reader. *(claude-context-lint, amagi-skill-lint)*

Not worth borrowing:

- Installing, updating, or removing skills. `npx skills` owns that, and doing it would end the read-only promise.
- A health score. A number without a cause is noise. The problems list says the same thing with reasons.
- Covering CLAUDE.md, memory, hooks, and MCP. That is a different tool (skills-viewer, the audits). Stay focused on skills.
- A server, TUI, or desktop app. The single file is the point.

## Interface changes

What items 1 to 6 change on the page:

- **Sidebar.** Group by source: Personal (`~/.claude/skills`, `~/.agents/skills`, `~/.codex/skills`), Project (current directory), and Plugins (one entry per plugin). Add a "Problems" entry with a count when there are any.
- **List.** A sort control: name or cost. A warning dot on skills with problems.
- **Reader header.** Source, path with a copy button, "Open in editor", a Rendered and Raw toggle, and the problems for this skill in plain language with the fix.
- **Budget meter.** Includes plugin and project skills, so it matches what Claude Code sees in that directory.
- **CLI.** `npx ls-skills --json` prints the inventory. With no flag, it also prints a short summary: skill count by source, listing budget used, and problem count.
