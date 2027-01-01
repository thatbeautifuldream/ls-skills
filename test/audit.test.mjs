import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const cli = process.env.LS_SKILLS_TEST_CLI || fileURLToPath(new URL('../dist/index.js', import.meta.url));
const description = 'Fixture metadata for exercising the local skill scanner.';
const body = 'PRIVATE_SKILL_BODY';
const write = (file, contents) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, contents);
};
const skill = (dir, folder, { name = folder, extra = '', text = body, listing = description } = {}) =>
  write(path.join(dir, folder, 'SKILL.md'), `---\nname: ${name}\ndescription: ${listing}\n${extra}---\n${text}\n`);
const link = (target, file) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.symlinkSync(target, file, process.platform === 'win32' ? 'junction' : 'dir');
};
const snapshot = (dir) => fs.readdirSync(dir, { withFileTypes: true }).map((entry) => {
  const file = path.join(dir, entry.name);
  const value = entry.isSymbolicLink() ? fs.readlinkSync(file)
    : entry.isDirectory() ? snapshot(file) : fs.readFileSync(file, 'utf8');
  return [entry.name, value];
});

test('audit and legacy entry points share a read-only scan of the fixture project', (t) => {
  const fixture = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'ls-skills-test-')));
  t.after(() => fs.rmSync(fixture, { recursive: true, force: true }));
  const home = path.join(fixture, 'home');
  const claude = path.join(home, 'custom-claude');
  const codex = path.join(home, 'custom-codex');
  const repo = path.join(fixture, 'repo');
  const cwd = path.join(repo, 'nested');
  const tmp = path.join(fixture, 'tmp');
  const page = path.join(tmp, 'ls-skills.html');
  fs.mkdirSync(path.join(repo, '.git'), { recursive: true });
  fs.mkdirSync(cwd);
  fs.mkdirSync(tmp);

  skill(path.join(claude, 'skills'), 'review');
  skill(path.join(repo, '.claude/skills'), 'review', { text: '[missing](../PRIVATE_LINK_DESTINATION.md)' });
  skill(path.join(cwd, '.agents/skills'), 'check');
  skill(path.join(claude, 'skills'), 'manual', { extra: 'disable-model-invocation: true\n' });
  skill(path.join(claude, 'skills'), 'unsafe', { name: '/private/PRIVATE_DECLARED_NAME', listing: description.repeat(40) });
  link(path.join(claude, 'skills/review'), path.join(home, '.agents/skills/review'));
  link(path.join(fixture, 'missing'), path.join(repo, '.claude/skills/dead-link'));
  const plugin = path.join(home, 'PRIVATE_PLUGIN_INSTALL');
  skill(path.join(plugin, 'skills'), 'format');
  write(path.join(plugin, '.claude-plugin/plugin.json'), '{"name":"lint"}');
  write(path.join(claude, 'plugins/installed_plugins.json'), JSON.stringify({
    plugins: { 'lint@test': [{ scope: 'user', installPath: plugin }] },
  }));
  write(path.join(codex, 'AGENTS.md'), 'PRIVATE_GLOBAL_INSTRUCTIONS');
  write(path.join(repo, 'AGENTS.md'), 'PRIVATE_PROJECT_INSTRUCTIONS');
  write(path.join(claude, 'CLAUDE.md'), 'PRIVATE_CLAUDE_INSTRUCTIONS');
  const timestamp = '2025-01-01T00:00:00.000Z';
  const tool = { type: 'assistant', timestamp, message: {
    content: [{ type: 'tool_use', name: 'Skill', id: 'PRIVATE_TOOL_ID', input: { skill: 'review' } }],
  } };
  const slash = { type: 'user', timestamp, uuid: 'PRIVATE_MESSAGE_ID', message: { content: '<command-name>/review</command-name>' } };
  const log = path.join(claude, 'projects/PRIVATE_PROJECT/PRIVATE_SESSION.jsonl');
  write(log, [tool, tool, slash, { type: 'user', message: { content: 'PRIVATE_TRANSCRIPT' } }].map(JSON.stringify).join('\n'));
  const before = [snapshot(home), snapshot(repo)];
  const env = { ...process.env, HOME: home, USERPROFILE: home, CLAUDE_CONFIG_DIR: claude, CODEX_HOME: codex, TMPDIR: tmp, TEMP: tmp, TMP: tmp };
  if (process.platform !== 'win32') {
    const bin = path.join(fixture, 'bin');
    const opener = path.join(bin, process.platform === 'darwin' ? 'open' : 'xdg-open');
    const opened = path.join(tmp, 'opened');
    write(opener, '#!/bin/sh\nprintf "%s" "$1" > "$LS_SKILLS_TEST_OPENED"\n');
    fs.chmodSync(opener, 0o755);
    env.PATH = bin + path.delimiter + env.PATH;
    env.LS_SKILLS_TEST_OPENED = opened;
  }
  const run = (...args) => spawnSync(process.execPath, [cli, ...args], { cwd, env, encoding: 'utf8', timeout: 15000 });
  const audit = () => {
    const { status, stdout, stderr } = run('--audit', '--json');
    assert.equal(status, 0, stderr);
    assert.equal(stdout.trim().split('\n').length, 1);
    assert.doesNotMatch(stdout, /PRIVATE_|\/private|SKILL\.md|2025-01-01|Fixture metadata/);
    return { stdout, stderr, report: JSON.parse(stdout) };
  };

  const first = audit();
  assert.equal(first.stderr, '');
  assert.equal(first.stdout, audit().stdout);
  assert.equal(fs.existsSync(page), false);
  const { report } = first;
  assert.equal(report.schemaVersion, 1);
  assert.equal(report.cliVersion, run('--version').stdout.trim());
  assert.deepEqual(report.inventory, {
    skills: 6, instructionFiles: 3, withFindings: 2, brokenSkillLinks: 1,
    visibleByAgent: { claude: 5, codex: 2, both: 1 },
  });
  assert.deepEqual(report.coverage.usage, {
    claude: { status: 'retained-history', logFiles: 1, skillsWithZeroObservedUses: 3 },
    codex: { status: 'unavailable' },
  });
  assert.deepEqual(report.brokenSkillLinks, [{ name: 'dead-link', visibility: [{ agent: 'claude', scope: 'Project' }] }]);
  const projectReview = report.skills.find(({ name, visibility }) => name === 'review' && visibility[0].scope === 'Project');
  assert.deepEqual(projectReview.findings, ['broken-relative-link', 'shadowed-claude-command']);
  assert.deepEqual(report.skills.filter(({ name }) => name === 'review').map((item) => item.claudeObservedUses), [2, 2]);
  const check = report.skills.find(({ name }) => name === 'check');
  assert.equal(check.claudeObservedUses, null);
  assert.equal(check.claudeListingEstimate, null);
  const manual = report.skills.find(({ name }) => name === 'manual');
  assert.equal(manual.claudeObservedUses, 0);
  assert.deepEqual(manual.claudeListingEstimate, { characters: 0, tokens: 0 });
  const unsafe = report.skills.find(({ name }) => name === null);
  assert.deepEqual(unsafe.findings, ['listing-description-truncated', 'name-folder-mismatch']);
  assert.equal(unsafe.claudeListingEstimate.characters, report.listingCost.claude.descriptionCharacterCap + '/private/PRIVATE_DECLARED_NAME: '.length);
  assert.ok(report.skills.some(({ name }) => name === 'lint:format'));
  assert.equal(report.listingCost.claude.tokens, Math.ceil(report.listingCost.claude.characters / 3.5));

  const legacy = run('--json');
  assert.equal(legacy.status, 0, legacy.stderr);
  const inventory = JSON.parse(legacy.stdout);
  assert.ok(Array.isArray(inventory));
  const oldReview = inventory.flatMap((group) => group.skills || []).find((item) => item.path === path.join(claude, 'skills/review'));
  assert.deepEqual(oldReview.files, ['SKILL.md']);
  assert.deepEqual(oldReview.usage, { count: 2, last: timestamp });
  assert.ok(inventory.at(-1).instructions.some((item) => item.path === path.join(repo, 'AGENTS.md')));
  const legacyPage = process.platform === 'win32' ? run('--no-open') : run();
  assert.equal(legacyPage.status, 0, legacyPage.stderr);
  assert.ok(legacyPage.stdout.includes(page));
  assert.match(fs.readFileSync(page, 'utf8'), /const audit = null;/);
  if (process.platform !== 'win32') {
    assert.equal(fs.readFileSync(env.LS_SKILLS_TEST_OPENED, 'utf8'), page);
    fs.rmSync(env.LS_SKILLS_TEST_OPENED);
    const opened = run('--audit');
    assert.equal(opened.status, 0, opened.stderr);
    assert.equal(fs.readFileSync(env.LS_SKILLS_TEST_OPENED, 'utf8'), page);
  }
  const auditPage = run('--audit', '--no-open');
  assert.equal(auditPage.status, 0, auditPage.stderr);
  const html = fs.readFileSync(page, 'utf8');
  assert.match(html, /const audit = \{"inventory":/);
  assert.match(html, /PRIVATE_LINK_DESTINATION/);
  assert.deepEqual([snapshot(home), snapshot(repo)], before);

  fs.rmSync(log);
  const missing = audit().report;
  assert.deepEqual(missing.coverage.usage.claude, { status: 'unavailable', logFiles: 0, skillsWithZeroObservedUses: null });
  assert.ok(missing.skills.every(({ claudeObservedUses }) => claudeObservedUses === null));

  write(path.join(claude, 'settings.json'), 'invalid PRIVATE_SETTINGS');
  const partial = audit();
  assert.match(partial.stderr, /plugin discovery may be incomplete/);
  assert.equal(partial.report.coverage.pluginMetadataWarnings, 1);
  for (const args of [['--audit', '--json', '--share'], ['--audit', '--unknown']]) {
    const failure = run(...args);
    assert.equal(failure.status, 1);
    assert.equal(failure.stdout, '');
    assert.match(failure.stderr, /ls-skills:/);
  }
  write(path.join(codex, 'skills'), 'A source root must be a directory.');
  const failure = run('--audit', '--json');
  assert.equal(failure.status, 1);
  assert.equal(failure.stdout, '');
  assert.match(failure.stderr, /audit failed/);
});
