#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';

type Skill = { name: string; description: string };
type Group = { dir: string; skills: Skill[] };

const here = path.dirname(fileURLToPath(import.meta.url));
const home = os.homedir();
const dirs = ['.claude/skills', '.agents/skills', '.codex/skills'].map((d) => path.join(home, d));

function frontmatter(file: string): Record<string, string> {
  const m = fs.readFileSync(file, 'utf8').match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const out: Record<string, string> = {};
  for (const line of m?.[1].split(/\r?\n/) ?? []) {
    const kv = line.match(/^(\w+):\s*(.*)$/);
    if (kv) out[kv[1]] = kv[2].replace(/^["']|["']$/g, '');
  }
  return out;
}

const groups: Group[] = dirs
  .filter((dir) => fs.existsSync(dir))
  .map((dir) => ({
    dir: dir.replace(home, '~'),
    skills: fs
      .readdirSync(dir)
      .filter((n) => !n.startsWith('.'))
      .map((n) => path.join(dir, n, 'SKILL.md'))
      .filter((f) => fs.existsSync(f))
      .map((f) => {
        const fm = frontmatter(f);
        return { name: fm.name || path.basename(path.dirname(f)), description: fm.description ?? '' };
      })
      .sort((a, b) => a.name.localeCompare(b.name)),
  }))
  .filter((g) => g.skills.length);

const total = groups.reduce((n, g) => n + g.skills.length, 0);
console.log(`${total} skills found`);

const css = fs.readFileSync(path.join(here, 'styles.css'), 'utf8');
const html = fs
  .readFileSync(path.join(here, 'template.html'), 'utf8')
  .replace('/*__CSS__*/', css)
  .replace('"__DATA__"', JSON.stringify(groups).replace(/</g, '\\u003c'));

const out = path.join(os.tmpdir(), 'ls-skills.html');
fs.writeFileSync(out, html);
console.log(out);
const opener = process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'explorer' : 'xdg-open';
execFile(opener, [out]);
