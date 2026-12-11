import MarkdownIt from 'markdown-it';
import anchor from 'markdown-it-anchor';
import footnote from 'markdown-it-footnote';
import taskLists from 'markdown-it-task-lists';
import alerts from 'markdown-it-github-alerts';
import DOMPurify from 'dompurify';
import { createHighlighterCore } from 'shiki/core';
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript';

// Tags that render as HTML. Any other tag, such as <example> in a prompt, shows as text.
const ALLOWED = new Set(
  'a abbr b br code dd del details div dl dt em h1 h2 h3 h4 h5 h6 hr i img input ins kbd label li mark ol p picture pre q s samp small source span strong sub summary sup table tbody td tfoot th thead tr u ul var'.split(' '),
);
const tags = (html) => [...html.matchAll(/<\/?([a-zA-Z][\w-]*)/g)].map((m) => m[1].toLowerCase());
const allowed = (html) => tags(html).every((t) => ALLOWED.has(t)) && !/^\s*<!--/.test(html);

const slug = (s) =>
  'h-' +
  s
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/\s+/g, '-');

const md = MarkdownIt({ html: true, linkify: true })
  .use(anchor, { slugify: slug, tabIndex: false })
  .use(footnote)
  .use(taskLists, { label: true })
  .use(alerts);

const escape = md.utils.escapeHtml;
const { rules } = md.renderer;
rules.html_block = (tokens, i) => (allowed(tokens[i].content) ? tokens[i].content : `<pre data-raw-html>${escape(tokens[i].content.replace(/\n$/, ''))}</pre>`);
rules.html_inline = (tokens, i) => (allowed(tokens[i].content) ? tokens[i].content : `<code data-raw-html>${escape(tokens[i].content)}</code>`);
rules.fence = (tokens, i) => {
  const lang = tokens[i].info.trim().split(/\s+/)[0];
  const label = lang ? `<span>${escape(lang)}</span>` : '<span></span>';
  return `<div data-code>${label}<button type="button" data-copy>Copy</button><pre><code data-lang="${escape(lang.toLowerCase())}">${escape(tokens[i].content)}</code></pre></div>`;
};
rules.table_open = () => '<div data-table><table>';
rules.table_close = () => '</table></div>';
rules.code_block = (tokens, i) => `<div data-code><span></span><button type="button" data-copy>Copy</button><pre><code>${escape(tokens[i].content)}</code></pre></div>`;

// Simple YAML frontmatter: top-level keys, with folded or indented continuation lines joined.
function frontmatter(src) {
  const m = src.match(/^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/);
  if (!m) return { rows: [], body: src };
  const rows = [];
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([\w-]+):\s*(.*)$/);
    if (kv) rows.push([kv[1], kv[2].replace(/^[>|][-+]?$/, '')]);
    else if (rows.length && line.trim()) rows.at(-1)[1] += (rows.at(-1)[1] ? ' ' : '') + line.trim();
  }
  for (const r of rows) r[1] = r[1].trim().replace(/^(["'])(.*)\1$/, '$2');
  return { rows, body: src.slice(m[0].length) };
}

let rewrite = (url) => url;
for (const [type, attr] of [
  ['link_open', 'href'],
  ['image', 'src'],
]) {
  const base = rules[type] ?? ((tokens, i, opts, env, self) => self.renderToken(tokens, i, opts));
  rules[type] = (tokens, i, opts, env, self) => {
    const t = tokens[i];
    const url = t.attrGet(attr);
    if (url && !url.startsWith('#')) {
      const next = rewrite(url);
      if (next == null) t.attrs = t.attrs.filter(([k]) => k !== attr);
      else t.attrSet(attr, next);
    }
    return base(tokens, i, opts, env, self);
  };
}

const purify = (html) =>
  DOMPurify.sanitize(html, {
    ADD_ATTR: ['target'],
    ALLOWED_URI_REGEXP: /^(?:(?:https?|mailto|file|vscode):|#|[^a-z]|[a-z+.-]+(?:[^a-z+.:-]|$))/i,
  });

export function render(src, resolve) {
  rewrite = resolve;
  const { rows, body } = frontmatter(src);
  const meta = rows.length
    ? `<div data-table data-frontmatter><table><tbody>${rows.map(([k, v]) => `<tr><th>${escape(k)}</th><td>${escape(v)}</td></tr>`).join('')}</tbody></table></div>`
    : '';
  return purify(meta + md.render(body));
}

export function raw(src) {
  return `<div data-code><span>markdown</span><button type="button" data-copy>Copy</button><pre><code data-lang="markdown">${escape(src)}</code></pre></div>`;
}

const LANGS = {
  bash: () => import('@shikijs/langs/shellscript'),
  css: () => import('@shikijs/langs/css'),
  diff: () => import('@shikijs/langs/diff'),
  dockerfile: () => import('@shikijs/langs/dockerfile'),
  go: () => import('@shikijs/langs/go'),
  html: () => import('@shikijs/langs/html'),
  javascript: () => import('@shikijs/langs/javascript'),
  json: () => import('@shikijs/langs/json'),
  jsonc: () => import('@shikijs/langs/jsonc'),
  jsx: () => import('@shikijs/langs/jsx'),
  kotlin: () => import('@shikijs/langs/kotlin'),
  markdown: () => import('@shikijs/langs/markdown'),
  python: () => import('@shikijs/langs/python'),
  rust: () => import('@shikijs/langs/rust'),
  sql: () => import('@shikijs/langs/sql'),
  swift: () => import('@shikijs/langs/swift'),
  toml: () => import('@shikijs/langs/toml'),
  tsx: () => import('@shikijs/langs/tsx'),
  typescript: () => import('@shikijs/langs/typescript'),
  xml: () => import('@shikijs/langs/xml'),
  yaml: () => import('@shikijs/langs/yaml'),
};
const ALIASES = { sh: 'bash', shell: 'bash', zsh: 'bash', shellscript: 'bash', console: 'bash', js: 'javascript', mjs: 'javascript', cjs: 'javascript', ts: 'typescript', mts: 'typescript', py: 'python', rs: 'rust', yml: 'yaml', md: 'markdown', kt: 'kotlin', svg: 'xml', docker: 'dockerfile', json5: 'jsonc' };

let highlighter;
const loaded = new Set();
async function highlighterFor(lang) {
  highlighter ??= createHighlighterCore({
    themes: [import('@shikijs/themes/github-light'), import('@shikijs/themes/github-dark')],
    langs: [],
    engine: createJavaScriptRegexEngine(),
  });
  const h = await highlighter;
  if (!loaded.has(lang)) {
    loaded.add(lang);
    await h.loadLanguage((await LANGS[lang]()).default);
  }
  return h;
}

export async function highlight(root) {
  for (const code of root.querySelectorAll('code[data-lang]')) {
    const lang = ALIASES[code.dataset.lang] ?? code.dataset.lang;
    if (!LANGS[lang]) continue;
    const h = await highlighterFor(lang);
    if (!code.isConnected) return;
    const html = h.codeToHtml(code.textContent, { lang, themes: { light: 'github-light', dark: 'github-dark' }, defaultColor: false });
    const pre = new DOMParser().parseFromString(html, 'text/html').querySelector('pre');
    code.innerHTML = pre.querySelector('code').innerHTML;
    code.closest('pre').classList.add('shiki');
  }
}
