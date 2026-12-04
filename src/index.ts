#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';

type File = { path: string; body: string };
type Skill = { name: string; description: string; whenToUse: string; manual: boolean; path: string; dirs: string[]; files: File[] };
type Group = { dir: string; skills: Skill[]; linkedFrom: Record<string, number> };

const here = path.dirname(fileURLToPath(import.meta.url));
const home = os.homedir();
const dirs = ['.claude/skills', '.agents/skills', '.codex/skills'].map((d) => path.join(home, d));

function frontmatter(text: string): Record<string, string> {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const out: Record<string, string> = {};
  const lines = m?.[1].split(/\r?\n/) ?? [];
  for (let i = 0; i < lines.length; i++) {
    const kv = lines[i].match(/^([\w-]+):\s*(.*)$/);
    if (!kv) continue;
    const parts = [kv[2].replace(/^[>|][-+]?$/, '')];
    while (i + 1 < lines.length && /^(\s|$)/.test(lines[i + 1])) parts.push(lines[++i].trim());
    out[kv[1]] = parts.join(' ').trim().replace(/^["']|["']$/g, '');
  }
  return out;
}

function markdown(dir: string): File[] {
  return (fs.readdirSync(dir, { recursive: true }) as string[])
    .filter((f) => f.endsWith('.md') && f !== 'SKILL.md' && !f.split(path.sep).some((s) => s.startsWith('.') || s === 'node_modules'))
    .sort()
    .map((f) => ({ path: f.split(path.sep).join('/'), body: fs.readFileSync(path.join(dir, f), 'utf8') }));
}

const tilde = (p: string) => p.replace(home, '~');
const realDirs = new Map(dirs.filter((d) => fs.existsSync(d)).map((d) => [fs.realpathSync(d), d]));
const byDir = new Map<string, Group>([...realDirs.values()].map((d) => [d, { dir: tilde(d), skills: [], linkedFrom: {} }]));
const seen = new Map<string, Skill>();

// Symlinked skills are listed once, under the scanned folder that holds the real files.
for (const dir of realDirs.values()) {
  for (const n of fs.readdirSync(dir).filter((n) => !n.startsWith('.'))) {
    const f = path.join(dir, n, 'SKILL.md');
    if (!fs.existsSync(f)) continue;
    const real = fs.realpathSync(path.join(dir, n));
    const owner = byDir.get(realDirs.get(path.dirname(real)) ?? dir)!;
    if (owner !== byDir.get(dir)) owner.linkedFrom[tilde(dir)] = (owner.linkedFrom[tilde(dir)] ?? 0) + 1;
    if (seen.has(real)) {
      seen.get(real)!.dirs.push(tilde(dir));
      continue;
    }
    const text = fs.readFileSync(f, 'utf8');
    const fm = frontmatter(text);
    const skill: Skill = {
      name: fm.name || n,
      description: fm.description ?? '',
      whenToUse: fm.when_to_use ?? '',
      manual: /^(true|yes|on|1)$/i.test(fm['disable-model-invocation'] ?? ''),
      path: real,
      dirs: [tilde(dir)],
      files: [{ path: 'SKILL.md', body: text }, ...markdown(real)],
    };
    seen.set(real, skill);
    owner.skills.push(skill);
  }
}

const groups = [...byDir.values()].filter((g) => g.skills.length);
for (const g of groups) g.skills.sort((a, b) => a.name.localeCompare(b.name));

const total = groups.reduce((n, g) => n + g.skills.length, 0);
console.log(`${total} skills found`);

const css = fs
  .readFileSync(path.join(here, 'styles.css'), 'utf8')
  .replace(/url\(["']?fonts\/([^"')]+)["']?\)/g, (_, f) => `url(data:font/woff2;base64,${fs.readFileSync(path.join(here, 'fonts', f)).toString('base64')})`);
const html = fs
  .readFileSync(path.join(here, 'template.html'), 'utf8')
  .replace('/*__CSS__*/', () => css)
  .replace('"__DATA__"', () => JSON.stringify(groups).replace(/</g, '\\u003c'));

const out = path.join(os.tmpdir(), 'ls-skills.html');
fs.writeFileSync(out, html);
console.log(out);
const opener = process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'explorer' : 'xdg-open';
execFile(opener, [out]);
