---
name: ls-skills
description: List, inspect, and audit the AI agent skills installed on this machine for Claude Code and Codex, with context cost, usage, and broken-skill checks. Use when the user asks what skills they have, which skills are installed or loaded, how much context skills take, which skills are unused, duplicated, or broken, or wants to see their CLAUDE.md and AGENTS.md chain.
---

# ls-skills

Run `npx -y ls-skills --json` to get the inventory as JSON. Each source has a `label`, `dir`, and `skills`. Each skill has `name`, `description`, `path`, `files`, `problems`, and `discoveries` (which agent finds it and from where).

Answer from the JSON. Group by source, and call out skills with `problems` and skills only one agent can discover.

For context cost, usage counts, never-used skills, or to browse and read the skills, run `npx -y ls-skills`. It writes one offline HTML page and opens it in the browser. Use `--no-open` to write it without opening, or `--share` to open it on a phone on the same network.

Needs Node.js 18.17 or later. Nothing leaves the machine.
