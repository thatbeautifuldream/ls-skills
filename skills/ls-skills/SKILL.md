---
name: ls-skills
description: List and audit the AI agent skills installed on this machine for Claude Code and Codex. Use when the user asks what skills they have, or which are broken, unused, or costly in context.
---

- `npx -y ls-skills --json`: print the skill and instruction inventory as JSON. Answer from it.
- `npx -y ls-skills`: open a local page with every skill, its context cost and usage, and the CLAUDE.md and AGENTS.md chain.
- `--no-open`: write the page without opening it.
- `--share`: serve the page on the local network and print a QR code to open it on another device.
- `--version`, `--help`: print the version or help.
