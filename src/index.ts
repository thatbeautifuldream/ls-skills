#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { parseArgs } from 'node:util';
import http from 'node:http';
import zlib from 'node:zlib';
import { randomBytes } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import { renderUnicodeCompact } from 'uqr';
import { auditReport, listingCharacters, CHARS_PER_TOKEN, LISTING_CAP } from './audit.js';
import type { Agent, Finding, SkillScope } from './audit.js';

type File = { path: string; body: string };
type DocumentEntry = { name: string; description: string; whenToUse: string; manual: boolean; claude: boolean; path: string; dirs: string[]; files: File[]; problems: string[] };
type Discovery = {
  agent: Agent;
  scope: SkillScope;
  path: string;
  shadowedCommands?: { name: string; path: string }[];
};
type Usage = { count: number; last: string };
type Skill = DocumentEntry & { discoveries: Discovery[]; usage?: Usage };
type CodexStatus =
  | { status: 'loaded'; order: number }
  | { status: 'truncated'; order: number; includedBytes: number }
  | { status: 'empty' | 'overridden' | 'budget-exhausted' };
type Instruction = DocumentEntry & { scope: 'Global' | 'Project'; codex?: CodexStatus };
type Source = { dir: string; label: string; short: string; kind: SkillScope; prefix: string; agent: Agent };
type Group = Omit<Source, 'dir'> & { dir: string; skills: Skill[]; linkedFrom: Record<string, number>; broken: string[] };

const here = path.dirname(fileURLToPath(import.meta.url));
const usage = `Usage: ls-skills [options]

List the AI agent skills installed on your system and open them in a local page.

Options:
  --audit        Open the local audit view (with --json, print a sanitized audit report)
  --json         Print JSON instead of opening the page
  --no-open      Write the page but don't open it
  --share        Serve the page on your network and print a QR code to open it on another device
  -v, --version  Print the version
  -h, --help     Print this help`;
let args;
try {
  args = parseArgs({
    options: {
      json: { type: 'boolean' },
      audit: { type: 'boolean' },
      'no-open': { type: 'boolean' },
      share: { type: 'boolean' },
      version: { type: 'boolean', short: 'v' },
      help: { type: 'boolean', short: 'h' },
    },
  }).values;
} catch (e) {
  console.error(`ls-skills: ${(e as Error).message}\n\n${usage}`);
  process.exit(1);
}
if (args.help) {
  console.log(usage);
  process.exit();
}
const cliVersion = () => JSON.parse(fs.readFileSync(path.join(here, '../package.json'), 'utf8')).version as string;
if (args.version) {
  console.log(cliVersion());
  process.exit();
}
if (args.audit && args.share) {
  console.error('ls-skills: --audit cannot be combined with --share');
  process.exit(1);
}
if (args.audit) {
  process.on('uncaughtException', (error) => {
    console.error(`ls-skills: audit failed: ${error.message}`);
    process.exit(1);
  });
}
const home = os.homedir();
const cwd = process.cwd();
const codexHome = path.resolve(process.env.CODEX_HOME || path.join(home, '.codex'));
const claudeHome = path.resolve(process.env.CLAUDE_CONFIG_DIR || path.join(home, '.claude'));
const projectDirs = projectDirectories(cwd);
function projectDirectories(start: string): string[] {
  const ancestors = [start];
  let dir = start;
  while (!fs.existsSync(path.join(dir, '.git'))) {
    const parent = path.dirname(dir);
    if (parent === dir) return [start];
    ancestors.push(parent);
    dir = parent;
  }
  return ancestors.reverse();
}
const tilde = (p: string) => p === home || p.startsWith(home + path.sep) ? '~' + p.slice(home.length) : p;
let pluginMetadataWarnings = 0;
const readJson = (f: string) => {
  try {
    return JSON.parse(fs.readFileSync(f, 'utf8'));
  } catch (error) {
    if (args.audit && (error as NodeJS.ErrnoException).code !== 'ENOENT') {
      pluginMetadataWarnings++;
      console.error(`ls-skills: could not read ${path.basename(f)}; plugin discovery may be incomplete`);
    }
    return undefined;
  }
};

const personal = ([
  [claudeHome, 'claude'],
  [path.join(home, '.agents'), 'codex'],
  [codexHome, 'codex'],
] as const).map(([root, agent]): Source => {
  const dir = path.join(root, 'skills');
  return { dir, label: tilde(dir), short: tilde(root), kind: 'Personal', prefix: '', agent };
});
const project = projectDirs.flatMap((dir) => {
  const relative = path.relative(cwd, dir).split(path.sep).join('/') || '.';
  return ([['.claude', 'claude'], ['.agents', 'codex']] as const).map(([folder, agent]): Source => ({
    dir: path.join(dir, folder, 'skills'),
    label: `${relative}/${folder}/skills`,
    short: `${relative}/${folder}`,
    kind: 'Project',
    prefix: '',
    agent,
  }));
});

// Plugin skills load as "plugin:skill" from skills/ plus any paths in the manifest's "skills" field.
// ponytail: user-scope plugins only; add project and local scopes when someone needs them.
const enabled = readJson(path.join(claudeHome, 'settings.json'))?.enabledPlugins ?? {};
const installed = readJson(path.join(claudeHome, 'plugins/installed_plugins.json'))?.plugins ?? {};
const plugins: Source[] = Object.entries(installed as Record<string, { scope: string; installPath: string }[]>)
  .filter(([id]) => enabled[id] !== false)
  .flatMap(([id, installs]) => {
    const install = installs.find((i) => i.scope === 'user');
    if (!install) return [];
    const manifest = readJson(path.join(install.installPath, '.claude-plugin/plugin.json')) ?? {};
    const name: string = manifest.name ?? id.split('@')[0];
    const extra: string[] = [manifest.skills ?? []].flat();
    return ['skills', ...extra].map((d) => ({
      dir: path.resolve(install.installPath, d),
      label: name,
      short: name,
      kind: 'Plugins' as const,
      prefix: `${name}:`,
      agent: 'claude' as const,
    }));
  });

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

const REPORT_URL = 'https://ls-skills-internals.milind.app/report';
const fmt = (n: number) => n.toLocaleString('en');

// Relative links in a skill's markdown that point at files that are not there.
function brokenLinks(dir: string, files: File[]): Finding[] {
  return files.flatMap((f) => {
    const urls = [...f.body
        .replace(/^---\r?\n[\s\S]*?\r?\n---/, '')
        .replace(/^ {0,3}(`{3,}|~{3,})[\s\S]*?^ {0,3}\1/gm, '')
        .replace(/(`+)[^\n]*?\1/g, '')
        .matchAll(/\[[^\]\n]*\]\(<?([^)\s>]+)>?/g)]
      .map((m) => m[1].split(/[?#]/)[0])
      .filter((url) => url && !/^([a-z][\w+.-]*:|\/|~)/i.test(url))
      .filter((url) => {
        try {
          return !fs.existsSync(path.join(dir, path.dirname(f.path), decodeURIComponent(url)));
        } catch {
          return true;
        }
      });
    const missing = [...new Set(urls)];
    if (!missing.length) return [];
    const named = missing.slice(0, 3).map((u) => `“${u}”`).join(', ');
    const more = missing.length > 3 ? `, and ${missing.length - 3} more` : '';
    return [{
      code: 'broken-relative-link',
      message: `${f.path} links to ${missing.length === 1 ? 'a file that doesn’t' : 'files that don’t'} exist: ${named}${more}.`,
    }];
  });
}

function problems(folder: string, text: string, fm: Record<string, string>, manual: boolean, dir: string, files: File[]): Finding[] {
  const out: Finding[] = [];
  const add = (code: Finding['code'], message: string) => out.push({ code, message });
  const listing = `${fm.description ?? ''} ${fm.when_to_use ?? ''}`.trim().length;
  const lines = text.split(/\r?\n/).length;
  if (!/^---\r?\n/.test(text)) add('missing-frontmatter', 'SKILL.md has no frontmatter. Start it with a --- block that sets name and description.');
  if (fm.name && fm.name !== folder) add('name-folder-mismatch', `Its name, “${fm.name}”, doesn’t match its folder, “${folder}”. The Agent Skills format expects them to match.`);
  if (!fm.description) add('missing-description', 'It has no description, so the agent can’t tell when to use it. Add a description to the frontmatter.');
  else if (fm.description.length < 40) add('short-description', `Its description is ${fm.description.length} characters, too short to choose by. Say what it does and when to use it.`);
  if (!manual && listing > LISTING_CAP)
    add('listing-description-truncated', `Its description and when_to_use add up to ${fmt(listing)} characters. Claude Code cuts them at ${fmt(LISTING_CAP)}, so the rest is never seen.`);
  if (lines > 500) add('long-skill-body', `SKILL.md is ${fmt(lines)} lines. Keep it under 500 and move detail into files that load only when read.`);
  return [...out, ...brokenLinks(dir, files)];
}

const sources = [...personal, ...project, ...plugins];
const groups: Group[] = [];
const owners = new Map<string, Group>();
const sourcesByRoot = new Map<string, Source[]>();
for (const source of sources) {
  const { dir, ...src } = source;
  if (!fs.existsSync(dir)) continue;
  const real = fs.realpathSync(dir);
  const aliases = sourcesByRoot.get(real);
  if (aliases) {
    aliases.push(source);
    continue;
  }
  sourcesByRoot.set(real, [source]);
  const g: Group = { ...src, dir: tilde(dir), skills: [], linkedFrom: {}, broken: [] };
  owners.set(real, g);
  groups.push(g);
}
const seen = new Map<string, { skill: Skill; findings: Finding[]; declaredName?: string; userInvocable: boolean }>();
const brokenSkillLinks: { name: string; locations: Pick<Discovery, 'agent' | 'scope'>[] }[] = [];

// Symlinked skills are listed once, under the scanned folder that holds the real files.
for (const [realDir, group] of owners) {
  const roots = sourcesByRoot.get(realDir)!;
  const entries = fs.readdirSync(realDir).filter((n) => !n.startsWith('.'));
  if (args.audit) entries.sort();
  for (const n of entries) {
    const entry = path.join(realDir, n);
    if (!fs.existsSync(entry)) {
      if (fs.lstatSync(entry).isSymbolicLink()) {
        group.broken.push(n);
        brokenSkillLinks.push({ name: n, locations: roots.map(({ agent, kind }) => ({ agent, scope: kind })) });
      }
      continue;
    }
    const f = path.join(entry, 'SKILL.md');
    if (!fs.existsSync(f)) continue;
    const real = fs.realpathSync(entry);
    const owner = owners.get(path.dirname(real)) ?? group;
    if (owner !== group) owner.linkedFrom[group.dir] = (owner.linkedFrom[group.dir] ?? 0) + 1;
    const discoveries = roots.map(({ agent, kind, dir }): Discovery => ({
      agent,
      scope: kind,
      path: path.join(dir, n, 'SKILL.md'),
    }));
    const dirs = roots.map(({ dir }) => tilde(dir));
    const claude = discoveries.some(({ agent }) => agent === 'claude');
    const known = seen.get(real);
    if (known) {
      known.skill.dirs.push(...dirs);
      known.skill.discoveries.push(...discoveries);
      known.skill.claude ||= claude;
      continue;
    }
    const text = fs.readFileSync(f, 'utf8');
    const fm = frontmatter(text);
    const manual = /^(true|yes|on|1)$/i.test(fm['disable-model-invocation'] ?? '');
    const files = [{ path: 'SKILL.md', body: text }, ...markdown(real)];
    const findings = problems(path.basename(real), text, fm, manual, real, files);
    const skill: Skill = {
      name: owner.prefix + (fm.name || n),
      description: fm.description ?? '',
      whenToUse: fm.when_to_use ?? '',
      manual,
      claude,
      path: real,
      dirs,
      discoveries,
      files,
      problems: findings.map(({ message }) => message),
    };
    seen.set(real, { skill, findings, declaredName: fm.name, userInvocable: !/^(false|no|off|0)$/i.test(fm['user-invocable'] ?? '') });
    owner.skills.push(skill);
  }
}

// Claude's bare slash commands give personal skills precedence over project skills.
const personalCommands = new Map<string, { skill: Skill; path: string }>();
const projectCommands: { skill: Skill; findings: Finding[]; discovery: Discovery; names: string[] }[] = [];
for (const { skill, findings, declaredName, userInvocable } of seen.values()) {
  if (!userInvocable) continue;
  for (const discovery of skill.discoveries) {
    if (discovery.agent !== 'claude' || discovery.scope === 'Plugins') continue;
    const folder = path.basename(path.dirname(discovery.path));
    const names = declaredName && declaredName !== folder ? [folder, declaredName] : [folder];
    if (discovery.scope === 'Personal') {
      for (const name of names) {
        if (name === folder || !personalCommands.has(name)) {
          personalCommands.set(name, { skill, path: discovery.path });
        }
      }
    } else {
      projectCommands.push({ skill, findings, discovery, names });
    }
  }
}
for (const { skill, findings, discovery, names } of projectCommands) {
  const shadowedCommands = names.flatMap((name) => {
    const personal = personalCommands.get(name);
    return personal && personal.skill !== skill ? [{ name, path: personal.path }] : [];
  });
  if (!shadowedCommands.length) continue;
  discovery.shadowedCommands = shadowedCommands;
  for (const { name, path: winner } of shadowedCommands) {
    const message = `Claude Code runs /${name} from your personal skill at ${tilde(winner)}, not this project copy at ${tilde(discovery.path)}.`;
    findings.push({ code: 'shadowed-claude-command', message });
    skill.problems.push(message);
  }
}

let historySince = 0;
let claudeLogFiles = 0;
// Claude Code logs each session as JSONL: Skill tool calls name the skill, typed slash commands appear as <command-name>.
function claudeUsage(auditMode: boolean): Map<string, Usage> {
  const out = new Map<string, Usage>();
  const seenIds = new Set<string>();
  const add = (name: string, id: string, at: string) => {
    if (seenIds.has(id)) return;
    seenIds.add(id);
    const u = out.get(name) ?? { count: 0, last: '' };
    u.count++;
    if (at > u.last) u.last = at;
    out.set(name, u);
  };
  const dir = path.join(claudeHome, 'projects');
  if (!fs.existsSync(dir)) return out;
  const files = fs.readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.jsonl'));
  if (auditMode) files.sort();
  for (const f of files) {
    const file = path.join(dir, f);
    const stat = fs.statSync(file);
    if (auditMode && !stat.isFile()) continue;
    const { mtimeMs } = stat;
    const text = fs.readFileSync(file, 'utf8');
    claudeLogFiles++;
    if (!historySince || mtimeMs < historySince) historySince = mtimeMs;
    if (!text.includes('"Skill"') && !text.includes('<command-name>')) continue;
    for (const line of text.split('\n')) {
      if (!line.includes('"Skill"') && !line.includes('<command-name>')) continue;
      let e;
      try {
        e = JSON.parse(line);
      } catch {
        continue;
      }
      const content = e.message?.content;
      if (e.type === 'assistant' && Array.isArray(content)) {
        for (const b of content) if (b.type === 'tool_use' && b.name === 'Skill' && typeof b.input?.skill === 'string') add(b.input.skill, b.id, e.timestamp);
      } else if (e.type === 'user' && typeof content === 'string') {
        const m = content.match(/<command-name>\/?([^<\s]+)<\/command-name>/);
        if (m) add(m[1], e.uuid, e.timestamp);
      }
    }
  }
  return out;
}
const claudeUses = claudeUsage(!!args.audit);
// ponytail: matched by name, so same-named copies Claude can see share one count.
for (const { skill } of seen.values()) {
  if (!skill.claude) continue;
  const names = new Set([skill.name, ...skill.discoveries.filter((d) => d.agent === 'claude' && d.scope !== 'Plugins').map((d) => path.basename(path.dirname(d.path)))]);
  for (const name of names) {
    const u = claudeUses.get(name);
    if (!u) continue;
    skill.usage = skill.usage
      ? { count: skill.usage.count + u.count, last: u.last > skill.usage.last ? u.last : skill.usage.last }
      : { ...u };
  }
}

const shown = groups.filter((g) => g.skills.length || g.broken.length);
for (const g of shown) g.skills.sort((a, b) => a.name.localeCompare(b.name));

const instructions: Instruction[] = [];
function readInstruction(dir: string, name: string, scope: Instruction['scope']): Instruction | undefined {
  const file = path.join(dir, name);
  if (!fs.statSync(file, { throwIfNoEntry: false })?.isFile()) return;
  return {
    name,
    description: tilde(file),
    scope,
    whenToUse: '',
    manual: false,
    claude: false,
    path: dir,
    dirs: [],
    files: [{ path: name, body: fs.readFileSync(file, 'utf8') }],
    problems: [],
  };
}

let order = 0;
let projectBytesRemaining = 32 * 1024;
for (const [dir, scope] of [[codexHome, 'Global'], ...projectDirs.map((dir) => [dir, 'Project'] as const)] as const) {
  let selected = false;
  for (const name of ['AGENTS.override.md', 'AGENTS.md']) {
    const doc = readInstruction(dir, name, scope);
    if (!doc) continue;
    const body = doc.files[0].body;
    if (selected) {
      doc.codex = { status: 'overridden' };
    } else if (!body.trim()) {
      doc.codex = { status: 'empty' };
      // For project files, Codex selects the filename before reading its contents.
      selected = scope === 'Project';
    } else {
      selected = true;
      const bytes = Buffer.byteLength(body);
      if (scope === 'Global') {
        doc.codex = { status: 'loaded', order: ++order };
      } else if (!projectBytesRemaining) {
        doc.codex = { status: 'budget-exhausted' };
      } else {
        const includedBytes = Math.min(bytes, projectBytesRemaining);
        projectBytesRemaining -= includedBytes;
        doc.codex = includedBytes < bytes
          ? { status: 'truncated', order: ++order, includedBytes }
          : { status: 'loaded', order: ++order };
      }
    }
    instructions.push(doc);
  }
}
const claudeInstructions = readInstruction(claudeHome, 'CLAUDE.md', 'Global');
if (claudeInstructions) instructions.push(claudeInstructions);

const instructionLabel = 'Instructions';
const audit = args.audit ? auditReport({
  version: cliVersion(),
  entries: seen.values(),
  broken: brokenSkillLinks,
  instructionFiles: instructions.length,
  claudeLogFiles,
  pluginMetadataWarnings,
}) : null;

if (args.json) {
  process.stdout.on('error', (e: NodeJS.ErrnoException) => {
    if (e.code !== 'EPIPE') throw e;
    process.exit();
  });
  if (audit) {
    await new Promise((done) => process.stdout.write(JSON.stringify(audit) + '\n', done));
    process.exit();
  }
  const skillInventory = shown.map(({ prefix, agent, ...g }) => ({
    ...g,
    skills: g.skills.map(({ files, ...s }) => ({ ...s, files: files.map((f) => f.path) })),
  }));
  const inventory = [
    ...skillInventory,
    ...(instructions.length ? [{
      kind: 'Instructions',
      label: instructionLabel,
      instructions: instructions.map(({ name, path: dir, scope, codex }) => ({ name, path: path.join(dir, name), scope, codex })),
    }] : []),
  ];
  await new Promise((done) => process.stdout.write(JSON.stringify(inventory, null, 2) + '\n', done));
  process.exit();
}

const all = shown.flatMap((g) => g.skills);
const flagged = all.filter((s) => s.problems.length).length;
const broken = shown.reduce((n, g) => n + g.broken.length, 0);
console.log(
  [`${all.length} skills found`, instructions.length && `${instructions.length} instruction ${instructions.length === 1 ? 'file' : 'files'}`, flagged && `${flagged} with problems`, broken && `${broken} broken ${broken === 1 ? "link" : "links"}`].filter(Boolean).join(', '),
);

const pageGroups = instructions.length ? [...shown, {
  kind: 'Instructions',
  label: instructionLabel,
  short: instructionLabel,
  skills: instructions,
  linkedFrom: {},
  broken: [],
}] : shown;

const texts: string[] = [];
const textIds = new Map<string, number>();
const textId = (body: string) => {
  if (!textIds.has(body)) textIds.set(body, texts.push(body) - 1);
  return textIds.get(body);
};
const pageData = pageGroups.map((g) => ({
  ...g,
  skills: g.skills.map((s) => ({
    ...s,
    listingCharacters: listingCharacters(s),
    files: s.files.map((f, i) => ({
      path: f.path,
      size: (i ? f.body : f.body.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '')).length,
      text: textId(f.body),
    })),
  })),
}));

const css = fs
  .readFileSync(path.join(here, 'styles.css'), 'utf8')
  .replace(/url\(["']?fonts\/([^"')]+)["']?\)/g, (_, f) => `url(data:font/woff2;base64,${fs.readFileSync(path.join(here, 'fonts', f)).toString('base64')})`);
const html = fs
  .readFileSync(path.join(here, 'template.html'), 'utf8')
  .replace('"__REPORT_URL__"', () => JSON.stringify(REPORT_URL))
  .replace('"__VERSION__"', () => JSON.stringify(cliVersion()))
  .replace('"__AUDIT__"', () => JSON.stringify(audit && { inventory: audit.inventory, coverage: audit.coverage, listingCost: audit.listingCost }))
  .replace('"__LISTING_CAP__"', () => String(LISTING_CAP))
  .replace('"__CHARS_PER_TOKEN__"', () => String(CHARS_PER_TOKEN))
  .replace('"__RUNTIME__"', () => JSON.stringify(`${process.platform} · node ${process.versions.node}`))
  .replace('/*__CSS__*/', () => css)
  .replace('/*__READER__*/', () => fs.readFileSync(path.join(here, 'reader.js'), 'utf8').replace(/<\/script/gi, '<\\/script'))
  .replace('__TEXTS__', () => zlib.gzipSync(JSON.stringify(texts)).toString('base64'))
  .replace('"__DATA__"', () => JSON.stringify(pageData).replace(/</g, '\\u003c'));

const pathDirs = (process.env.PATH ?? '').split(path.delimiter).filter(Boolean);
const exts = process.platform === 'win32' ? ['.cmd', '.exe'] : [''];
const editors = (
  [
    ['VS Code', 'vscode://file', ['Visual Studio Code'], ['code'], ['vscode']],
    ['VS Code Insiders', 'vscode-insiders://file', ['Visual Studio Code - Insiders'], ['code-insiders'], ['vscode']],
    ['Cursor', 'cursor://file', ['Cursor'], ['cursor'], ['cursor_light', 'cursor_dark']],
    ['Windsurf', 'windsurf://file', ['Windsurf'], ['windsurf'], ['windsurf-light', 'windsurf-dark']],
    ['Zed', 'zed://file', ['Zed'], ['zed', 'zeditor'], ['zed-logo', 'zed-logo_dark']],
    ['VSCodium', 'vscodium://file', ['VSCodium'], ['codium'], ['vscodium']],
    ['Kiro', 'kiro://file', ['Kiro'], ['kiro'], ['kiro']],
    ['IntelliJ IDEA', 'idea://open?file=', ['IntelliJ IDEA', 'IntelliJ IDEA CE', 'IntelliJ IDEA Ultimate'], ['idea'], ['intellijidea']],
    ['WebStorm', 'webstorm://open?file=', ['WebStorm'], ['webstorm'], ['webstorm']],
    ['PyCharm', 'pycharm://open?file=', ['PyCharm', 'PyCharm CE', 'PyCharm Professional Edition'], ['pycharm'], ['pycharm']],
  ] as const
)
  .filter(
    ([, , apps, bins]) =>
      (process.platform === 'darwin' && apps.some((a) => ['/Applications', path.join(home, 'Applications')].some((d) => fs.existsSync(path.join(d, `${a}.app`))))) ||
      bins.some((b) => pathDirs.some((d) => exts.some((x) => fs.existsSync(path.join(d, b + x))))),
  )
  .map(([name, url, , , icons]) => ({
    name,
    url,
    icons: icons.map((i) => `data:image/svg+xml;base64,${fs.readFileSync(path.join(here, 'icons', `${i}.svg`)).toString('base64')}`),
  }));
const page = html.replace('"__HISTORY_SINCE__"', () => JSON.stringify(historySince ? new Date(historySince).toISOString() : null));

const out = path.join(os.tmpdir(), 'ls-skills.html');
fs.writeFileSync(out, page.replace('"__EDITORS__"', () => JSON.stringify(editors)));
console.log(out);
if (!args['no-open'] && !args.share) {
  const opener = process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'explorer' : 'xdg-open';
  if (audit) {
    execFile(opener, [out], (error) => {
      if (!error) return;
      console.error(`ls-skills: could not open the audit page. Open ${out} in your browser.`);
      process.exitCode = 1;
    });
  } else {
    execFile(opener, [out]);
  }
}

if (args.share) {
  // ponytail: first external IPv4 wins, so a VPN interface can shadow Wi-Fi; add --host if that bites.
  const ip = Object.values(os.networkInterfaces())
    .flat()
    .find((i) => i?.family === 'IPv4' && !i.internal)?.address;
  if (!ip) {
    console.error('ls-skills: no network connection to share on');
    process.exit(1);
  }
  const token = randomBytes(12).toString('base64url');
  const body = zlib.gzipSync(page.replace('"__EDITORS__"', '[]'));
  const server = http
    .createServer((req, res) => {
      if (req.url !== `/${token}`) return res.writeHead(404).end();
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'content-encoding': 'gzip', 'cache-control': 'no-store' }).end(body);
    })
    .listen(0, ip, () => {
      const url = `http://${ip}:${(server.address() as AddressInfo).port}/${token}`;
      console.log(`\n${renderUnicodeCompact(url)}\n\nScan to open on a device on the same network:\n${url}\n\nPress Ctrl+C to stop sharing.`);
    });
}
