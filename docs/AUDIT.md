# List Skills Audit CLI contract

Run the CLI from the project directory the user wants to audit. The CLI owns discovery, findings, usage detection, and estimates. Future Claude Code, Codex, and supported ChatGPT Desktop local-session wrappers can consume the same report wherever they have a local shell and access to the user's files. A wrapper presents unavailable coverage when the host lacks that access.

```sh
ls-skills --audit          # Write and open the offline viewer
ls-skills --audit --no-open
ls-skills --audit --json    # One compact JSON object followed by a newline on stdout
```

Use Node.js 18.17 or later. A wrapper should pin a verified CLI package version that includes `--audit`, parse stdout, and require `schemaVersion: 1` before using the report. The audit flags and schema v1 are available starting with ls-skills 0.0.16. `cliVersion` follows the npm package version. The integer `schemaVersion` tracks the report contract. Readers can ignore additive fields within a supported schema version. Run `ls-skills --version` for package diagnostics.

The CLI honors `CLAUDE_CONFIG_DIR` and `CODEX_HOME`, defaulting to the user's `.claude` and `.codex` directories. It also checks the user's `.agents/skills`. Launch with an argument array and the intended working directory, using the environment and filesystem access of the local session. The scan reads installed skills, configuration, and history. The viewer writes `ls-skills.html` in the OS temp directory and keeps local file paths and rendered source available for inspection. The JSON command writes only to its output streams.

## JSON schema v1

See the [sanitized example](audit-example.json). The same inputs produce the same compact serialization, without a report timestamp or machine-specific paths. Array positions are unsuitable as persistent identities.

| Field | Meaning |
| --- | --- |
| `schemaVersion`, `cliVersion` | Report schema integer and CLI package version string. |
| `inventory.skills` | Count of distinct skill directories after resolving symlinks. Separate copies with the same name count separately. |
| `inventory.instructionFiles` | Count of discovered instruction files, including empty and skipped files. |
| `inventory.withFindings`, `inventory.brokenSkillLinks` | Counts of skill entries with at least one finding and dangling skill-directory links, respectively. |
| `inventory.visibleByAgent` | Counts for `claude` and `codex` include shared entries. `both` is the intersection. Visibility describes local discovery and can include shadowed commands. |
| `coverage.usage.claude` | `retained-history` when at least one Claude Code JSONL log was read, with `logFiles` and a count of discovered Claude-visible skills with zero observations. `unavailable` carries `logFiles: 0` and a null zero-observation count. |
| `coverage.usage.codex` | `unavailable`. This also applies in ChatGPT Desktop when a wrapper can invoke the CLI. |
| `coverage.pluginMetadataWarnings` | Count of unreadable or invalid JSON metadata files reported during Claude Code plugin discovery. Missing optional files are normal. |
| `coverage.limitations` | Human-readable statements of scanner scope and estimate limitations. |
| `listingCost.claude` | `estimate` with total characters, estimated tokens, description cap, and chars-per-token ratio. `listingCost.codex` is `unavailable`. |
| `skills[]` | One entry per resolved skill directory. `name` is an identifier-shaped skill or plugin-qualified name, or null if it cannot be safely represented. `visibility` gives unique pairs of `agent` (`claude` or `codex`) and `scope` (`Personal`, `Project`, or `Plugins`). |
| `skills[].claudeListingEstimate` | Character and estimated token counts for Claude-visible entries. A manual-only skill has zero listing cost. A Codex-only skill has null. |
| `skills[].claudeObservedUses` | Number of recognized usages matched by name in the retained logs, including zero. Null means unavailable for this skill. Same-named copies may share a count, so summing the values can double-count events. |
| `skills[].findings` | Sorted array of finding codes. Codes can repeat when the same check reports multiple occurrences. |
| `brokenSkillLinks[]` | One entry per dangling skill-directory link in a scanned root, with identifier-shaped `name` or null and the affected `visibility`. The viewer shows the local link details. |

Names accept up to 128 ASCII characters, with letters or digits at the start of each component, followed by letters, digits, dots, underscores or hyphens. A single colon can separate a plugin name from a skill name. Treat local identifiers as data. Descriptions, filesystem paths, raw scanner messages, timestamps, transcript records, skill bodies, and instruction contents are absent from the report. Keep stderr local when handing the report to a model.

The estimate matches the viewer's Claude Code listing heuristic. It counts the name and separator plus the first 1,536 characters of the trimmed description and `when_to_use` combined, using JavaScript string lengths. Tokens are the character count divided by 3.5 and rounded up. The total rounds after summing characters. The estimate covers metadata before the session listing budget and command precedence are applied.

## Existing findings

| Code | What to check |
| --- | --- |
| `missing-frontmatter` | Add a frontmatter block with the skill name and description. |
| `name-folder-mismatch` | Align the declared name with the skill directory. |
| `missing-description`, `short-description` | Add or expand the description so it explains what the skill does and when to use it. |
| `listing-description-truncated` | Move the most important details earlier or shorten the listing metadata. |
| `long-skill-body` | Move supporting material to files the agent can read as needed. |
| `broken-relative-link` | Use the viewer to identify the Markdown file and repair its missing relative link targets. |
| `shadowed-claude-command` | Inspect the matching personal and project Claude Code copies in the viewer. Claude Code resolves the detected bare command to the personal copy. |

## Scanner scope

Project discovery checks the working directory through its nearest Git root, or just the working directory outside Git. Claude Code discovery covers personal skills, project skills, and user-scope plugins. Codex discovery covers personal and project skill directories listed by the viewer. OpenAI plugin registries, ChatGPT Desktop-specific sources, other Claude Code plugin scopes, and live session availability are outside this scan. The instruction count covers global `CLAUDE.md` and global and project `AGENTS.md` and `AGENTS.override.md` using the viewer's existing Codex defaults.

Claude Code usage comes from recognized Skill tool calls and slash commands in retained JSONL files under its configuration directory across projects. Malformed JSONL lines and unrecognized events are skipped. Zero observations describes the retained files that were read, which may contain only unrelated events. Deleted history, other machines, and unrecognized event formats can limit the counts.

## Exit behavior

- **0** means the command completed. Findings and unavailable usage data are ordinary report results. Recoverable plugin metadata warnings go to stderr and are counted in coverage.
- **1** means the invocation was invalid or the scan or viewer failed. Audit JSON errors produce no report on stdout. An audit viewer launch failure leaves the generated page at the printed temp path.
- `--audit --share` is invalid. `--no-open` applies to the viewer. `--audit --json` always skips the viewer.
- The existing `ls-skills` and `ls-skills --json` entry points still provide the inventory viewer and legacy inventory JSON. Wrappers should use audit JSON for model input.
