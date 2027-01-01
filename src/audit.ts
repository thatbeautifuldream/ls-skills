export const LISTING_CAP = 1536;
export const CHARS_PER_TOKEN = 3.5;

export type Agent = 'claude' | 'codex';
export type SkillScope = 'Personal' | 'Project' | 'Plugins';
type Location = { agent: Agent; scope: SkillScope };

type SkillMetadata = { name: string; description: string; whenToUse: string; manual: boolean };

export function listingCharacters(skill: SkillMetadata): number {
  const description = `${skill.description} ${skill.whenToUse}`.trim();
  return skill.manual ? 0 : skill.name.length + 2 + Math.min(description.length, LISTING_CAP);
}

type FindingCode =
  | 'missing-frontmatter'
  | 'name-folder-mismatch'
  | 'missing-description'
  | 'short-description'
  | 'listing-description-truncated'
  | 'long-skill-body'
  | 'broken-relative-link'
  | 'shadowed-claude-command';

export type Finding = { code: FindingCode; message: string };

type AuditSkill = SkillMetadata & {
  discoveries: Location[];
  usage?: { count: number };
};

const limitations = [
  'Visibility is based on scanned files. Live agent permissions, settings, and session state can change availability.',
  'Claude Code discovery covers personal skills, project skills, and user-scope plugins. Other plugin scopes are outside the scan.',
  'Codex discovery covers personal skills in .agents and the Codex home, and project skills in .agents. OpenAI plugin registries and ChatGPT Desktop-specific sources are outside the scan.',
  'Project discovery checks the current directory through the nearest Git root, or just the current directory outside Git.',
  'Instruction counts cover global CLAUDE.md and global and project AGENTS.md and AGENTS.override.md. Codex load previews use defaults.',
  'Claude Code usage counts recognized Skill tool calls and slash commands in retained JSONL logs across projects. Matching is by name, so copies can share observations.',
  'Listing cost uses Claude Code metadata from discovered skills before any session budget or precedence is applied. Codex listing cost is unavailable.',
];

function locations(discoveries: Location[]) {
  const keys = new Set(discoveries.map(({ agent, scope }) => `${agent}:${scope}`));
  return [...keys].sort().map((key) => {
    const [agent, scope] = key.split(':') as [Agent, SkillScope];
    return { agent, scope };
  });
}

// Only identifier-shaped names cross the report boundary. Descriptions, paths,
// scanner messages, and other free-form values stay in the local viewer.
function identifier(name: string) {
  return name.length <= 128 && /^[a-z0-9][a-z0-9._-]*(?::[a-z0-9][a-z0-9._-]*)?$/i.test(name) ? name : null;
}

function ordered<T>(items: T[]): T[] {
  return items.map((item) => [JSON.stringify(item), item] as const)
    .sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)
    .map(([, item]) => item);
}

export function auditReport({ version, entries, broken, instructionFiles, claudeLogFiles, pluginMetadataWarnings }: {
  version: string;
  entries: Iterable<{ skill: AuditSkill; findings: Finding[] }>;
  broken: { name: string; locations: Location[] }[];
  instructionFiles: number;
  claudeLogFiles: number;
  pluginMetadataWarnings: number;
}) {
  const skills = ordered([...entries].map(({ skill, findings }) => {
    const visibility = locations(skill.discoveries);
    const claudeVisible = visibility.some(({ agent }) => agent === 'claude');
    const characters = listingCharacters(skill);
    return {
      name: identifier(skill.name),
      visibility,
      claudeListingEstimate: claudeVisible ? { characters, tokens: Math.ceil(characters / CHARS_PER_TOKEN) } : null,
      claudeObservedUses: claudeVisible && claudeLogFiles ? skill.usage?.count ?? 0 : null,
      findings: findings.map(({ code }) => code).sort(),
    };
  }));
  const claude = skills.filter(({ claudeListingEstimate }) => claudeListingEstimate !== null);
  const codex = skills.filter(({ visibility }) => visibility.some(({ agent }) => agent === 'codex'));
  const characters = claude.reduce((sum, skill) => sum + (skill.claudeListingEstimate?.characters ?? 0), 0);
  return {
    schemaVersion: 1,
    cliVersion: version,
    inventory: {
      skills: skills.length,
      instructionFiles,
      withFindings: skills.filter(({ findings }) => findings.length).length,
      brokenSkillLinks: broken.length,
      visibleByAgent: { claude: claude.length, codex: codex.length, both: claude.length + codex.length - skills.length },
    },
    coverage: {
      pluginMetadataWarnings,
      usage: {
        claude: {
          status: claudeLogFiles ? 'retained-history' : 'unavailable',
          logFiles: claudeLogFiles,
          skillsWithZeroObservedUses: claudeLogFiles ? claude.filter((skill) => skill.claudeObservedUses === 0).length : null,
        },
        codex: { status: 'unavailable' },
      },
      limitations,
    },
    listingCost: {
      claude: {
        status: 'estimate',
        characters,
        tokens: Math.ceil(characters / CHARS_PER_TOKEN),
        descriptionCharacterCap: LISTING_CAP,
        charactersPerToken: CHARS_PER_TOKEN,
      },
      codex: { status: 'unavailable' },
    },
    skills,
    brokenSkillLinks: ordered(broken.map(({ name, locations: sources }) => ({ name: identifier(name), visibility: locations(sources) }))),
  };
}
