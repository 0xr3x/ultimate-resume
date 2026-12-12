#!/usr/bin/env node
// Knowledge graph tool: validate, agree, build, query, stats.
// No dependencies. Node 20+.
//
//   node graph/scripts/kg.mjs validate [--dir <nodes dir>]
//   node graph/scripts/kg.mjs agree <node-id> [--dir <nodes dir>]
//   node graph/scripts/kg.mjs build [--dir <nodes dir>] [--out <file>]
//   node graph/scripts/kg.mjs query [--competency <id>] [--skill <id>] [--all]
//   node graph/scripts/kg.mjs stats
//
// Options common to all commands:
//   --dir <path>       nodes directory (default: graph/nodes)
//   --taxonomy <path>  taxonomy directory (default: graph/taxonomy)

import { readFileSync, writeFileSync, readdirSync, statSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const GRAPH = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const TYPES = ['person', 'role', 'story', 'bullet'];
const STATUSES = ['captured', 'drafted', 'agreed'];
const ORIGINS = ['user', 'proposed'];
const KINDS = ['job', 'volunteer', 'education', 'project', 'other'];
const TIERS = ['none', 'primary', 'secondary', 'tertiary'];
const STORY_SECTIONS = ['Situation', 'Task', 'Action', 'Result', 'Evidence'];
const STORY_REQUIRED = ['Situation', 'Action', 'Result'];

const REQUIRED = {
  person: ['id', 'type', 'name', 'email', 'status', 'origin'],
  role: ['id', 'type', 'kind', 'title', 'org', 'start', 'end', 'status', 'origin'],
  story: ['id', 'type', 'role', 'title', 'skills', 'competencies', 'status', 'origin'],
  bullet: ['id', 'type', 'story', 'text', 'verb', 'metrics', 'skills', 'competencies', 'status', 'origin'],
};
const LISTS = new Set(['skills', 'competencies', 'metrics', 'links']);
const PERSON_SECTIONS = ['Summary'];

// ---------------------------------------------------------------- parsing

function splitList(s) {
  const out = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '\\' && quoted) { cur += c + s[++i]; continue; }
    if (c === '"') { quoted = !quoted; cur += c; continue; }
    if (c === ',' && !quoted) { out.push(cur.trim()); cur = ''; continue; }
    cur += c;
  }
  if (quoted) throw new Error('unterminated quote in list');
  if (cur.trim() !== '') out.push(cur.trim());
  return out;
}

function scalar(raw) {
  const s = raw.trim();
  if (s.startsWith('"')) {
    if (s.length < 2 || !s.endsWith('"')) throw new Error(`unterminated quote: ${s}`);
    return JSON.parse(s);
  }
  return s;
}

function value(raw) {
  const s = raw.trim();
  if (s.startsWith('[')) {
    if (!s.endsWith(']')) throw new Error(`unterminated list: ${s}`);
    return splitList(s.slice(1, -1)).map(scalar);
  }
  return scalar(s);
}

function parseNode(text) {
  const m = text.replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) throw new Error('missing --- frontmatter block');
  const fm = {};
  m[1].split('\n').forEach((line, i) => {
    if (!line.trim() || line.trim().startsWith('#')) return;
    const k = line.match(/^([a-z_]+):\s*(.*)$/);
    if (!k) throw new Error(`frontmatter line ${i + 1}: unsupported syntax: "${line}"`);
    if (k[1] in fm) throw new Error(`frontmatter line ${i + 1}: duplicate key "${k[1]}"`);
    fm[k[1]] = value(k[2]);
  });
  const body = m[2];
  const sections = [];
  let name = '_intro';
  let buf = [];
  for (const line of body.split('\n')) {
    const h = line.match(/^## (.+?)\s*$/);
    if (h) { sections.push([name, buf.join('\n').trim()]); name = h[1]; buf = []; }
    else buf.push(line);
  }
  sections.push([name, buf.join('\n').trim()]);
  return { fm, body, sections: sections.filter(([n, t]) => n !== '_intro' || t) };
}

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir).sort()) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else if (name.endsWith('.md') && name !== 'README.md') out.push(p);
  }
  return out;
}

// -------------------------------------------------------------- hashing

function contentOf(n) {
  const f = n.fm;
  const sorted = (a) => [...(a || [])].sort();
  if (f.type === 'person') {
    return { type: 'person', id: f.id, name: f.name, email: f.email, phone: f.phone || '',
      location: f.location || '', links: sorted(f.links), origin: f.origin, sections: n.sections };
  }
  if (f.type === 'role') {
    return { type: 'role', id: f.id, kind: f.kind, title: f.title, org: f.org, start: f.start,
      end: f.end, location: f.location || '', origin: f.origin, sections: n.sections };
  }
  if (f.type === 'story') {
    return { type: 'story', id: f.id, role: f.role, title: f.title, skills: sorted(f.skills),
      competencies: sorted(f.competencies), origin: f.origin, sections: n.sections };
  }
  return { type: 'bullet', id: f.id, story: f.story, text: f.text, verb: f.verb,
    metrics: sorted(f.metrics), skills: sorted(f.skills), competencies: sorted(f.competencies),
    tier: f.tier || 'none', origin: f.origin, sections: n.sections };
}

const hashOf = (n) => createHash('sha256').update(JSON.stringify(contentOf(n))).digest('hex');

// ------------------------------------------------------------- loading

function loadTaxonomy(dir) {
  // A file missing from an override directory falls back to graph/taxonomy.
  const read = (name) => {
    try { return JSON.parse(readFileSync(join(dir, name), 'utf8')); }
    catch (e) {
      if (e.code !== 'ENOENT') throw e;
      return JSON.parse(readFileSync(join(GRAPH, 'taxonomy', name), 'utf8'));
    }
  };
  const comp = read('competencies.json');
  const skills = read('skills.json');
  return {
    competencies: new Map(comp.competencies.map((c) => [c.id, c])),
    clusters: new Map(comp.clusters.map((c) => [c.id, c])),
    skills: new Map(skills.skills.map((s) => [s.id, s])),
    categories: new Map(skills.categories.map((c) => [c.id, c])),
  };
}

function loadNodes(dir, errors) {
  const nodes = [];
  for (const file of walk(dir)) {
    try {
      const n = parseNode(readFileSync(file, 'utf8'));
      n.file = file;
      nodes.push(n);
    } catch (e) {
      errors.push(`${relative(process.cwd(), file)}: ${e.message}`);
    }
  }
  return nodes;
}

// ----------------------------------------------------------- validation

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const MONTH = /^\d{4}-\d{2}$/;
const ID = /^(person|role|story|bullet)-[a-z0-9]+(-[a-z0-9]+)*$/;

function validate(nodes, tax, errors, warnings) {
  const byId = new Map();
  for (const n of nodes) {
    const f = n.fm;
    const where = `${f.id || relative(process.cwd(), n.file)}`;
    const err = (m) => errors.push(`${where}: ${m}`);
    const warn = (m) => warnings.push(`${where}: ${m}`);

    if (!TYPES.includes(f.type)) { err(`type must be one of ${TYPES.join(', ')}`); continue; }
    for (const k of REQUIRED[f.type]) {
      if (!(k in f) || (!LISTS.has(k) && f[k] === '')) err(`missing required field "${k}"`);
    }
    for (const k of Object.keys(f)) if (LISTS.has(k) && !Array.isArray(f[k])) err(`"${k}" must be a [list]`);
    if (!f.id) continue;
    if (!ID.test(f.id) || !f.id.startsWith(`${f.type}-`)) err(`id must look like ${f.type}-some-slug`);
    if (relative(process.cwd(), n.file).split('/').pop() !== `${f.id}.md`) err('file name must be <id>.md');
    if (byId.has(f.id)) err('duplicate id'); else byId.set(f.id, n);

    if (f.status && !STATUSES.includes(f.status)) err(`status must be one of ${STATUSES.join(', ')}`);
    if (f.origin && !ORIGINS.includes(f.origin)) err(`origin must be one of ${ORIGINS.join(', ')}`);

    for (const c of f.competencies || []) if (!tax.competencies.has(c)) err(`unknown competency "${c}"`);
    for (const s of f.skills || []) if (!tax.skills.has(s)) err(`unknown skill "${s}" (add it to taxonomy/skills.json first)`);

    if (f.type === 'person') {
      if (f.email && !/^\S+@\S+$/.test(f.email)) err('email must look like name@host');
      for (const [s] of n.sections) if (!PERSON_SECTIONS.includes(s)) err(`unknown section "## ${s}" (allowed: ${PERSON_SECTIONS.join(', ')})`);
    }
    if (f.type === 'role') {
      if (f.kind && !KINDS.includes(f.kind)) err(`kind must be one of ${KINDS.join(', ')}`);
      if (f.start && !MONTH.test(f.start)) err('start must be YYYY-MM');
      if (f.end && f.end !== 'present' && !MONTH.test(f.end)) err('end must be YYYY-MM or present');
      if (f.start && f.end && f.end !== 'present' && MONTH.test(f.start) && MONTH.test(f.end) && f.end < f.start) err('end is before start');
    }
    if (f.type === 'story') {
      const names = n.sections.map(([s]) => s);
      for (const s of names) if (!STORY_SECTIONS.includes(s)) err(`unknown section "## ${s}" (allowed: ${STORY_SECTIONS.join(', ')})`);
      if (f.status === 'agreed') {
        for (const s of STORY_REQUIRED) {
          if (!n.sections.some(([name, t]) => name === s && t)) err(`agreed story needs a non-empty "## ${s}" section`);
        }
      }
    }
    if (f.type === 'bullet') {
      if (f.tier && !TIERS.includes(f.tier)) err(`tier must be one of ${TIERS.join(', ')}`);
      if (f.text && f.verb && !f.text.toLowerCase().startsWith(`${f.verb.toLowerCase()} `)) err('text must start with the verb');
      for (const m of f.metrics || []) if (f.text && !f.text.includes(m)) err(`metric "${m}" does not appear in text`);
      if (f.text && f.text.length > 260) warn(`text is ${f.text.length} characters; shorter bullets scan better`);
      if (f.text && /\b(I|my|me|we|our)\b/.test(f.text)) warn('text contains a personal pronoun');
      if (f.text && /\b(responsible for|various|numerous|approximately)\b/i.test(f.text)) warn('text contains a weak phrase the course advises dropping');
    }

    if (f.status === 'agreed') {
      if (!DATE.test(f.agreed_on || '')) err('agreed node needs agreed_on: YYYY-MM-DD');
      if (!f.agreed_hash) err('agreed node needs agreed_hash');
      else if (f.agreed_hash !== hashOf(n)) err('changed since it was agreed; the user must agree to it again');
    }
  }

  if (nodes.filter((n) => n.fm.type === 'person').length > 1) errors.push('person: only one person node is allowed');

  // references and hierarchy
  for (const n of byId.values()) {
    const f = n.fm;
    const err = (m) => errors.push(`${f.id}: ${m}`);
    if (f.type === 'story' && f.role) {
      const r = byId.get(f.role);
      if (!r || r.fm.type !== 'role') err(`role "${f.role}" does not exist`);
      else if (f.status === 'agreed' && r.fm.status !== 'agreed') err(`its role ${f.role} is not agreed`);
    }
    if (f.type === 'bullet' && f.story) {
      const s = byId.get(f.story);
      if (!s || s.fm.type !== 'story') err(`story "${f.story}" does not exist`);
      else if (f.status === 'agreed' && s.fm.status !== 'agreed') err(`its story ${f.story} is not agreed`);
    }
  }
  for (const n of byId.values()) {
    const f = n.fm;
    if (f.type === 'role' && ![...byId.values()].some((x) => x.fm.type === 'story' && x.fm.role === f.id)) warnings.push(`${f.id}: no stories yet`);
    if (f.type === 'story' && ![...byId.values()].some((x) => x.fm.type === 'bullet' && x.fm.story === f.id)) warnings.push(`${f.id}: no bullets yet`);
  }
  return byId;
}

// ------------------------------------------------------------- commands

function args(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) {
      const k = argv[i].slice(2);
      out[k] = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true;
    } else out._.push(argv[i]);
  }
  return out;
}

function setup(a) {
  const dir = resolve(typeof a.dir === 'string' ? a.dir : join(GRAPH, 'nodes'));
  const tax = loadTaxonomy(resolve(typeof a.taxonomy === 'string' ? a.taxonomy : join(GRAPH, 'taxonomy')));
  const errors = [];
  const warnings = [];
  const nodes = loadNodes(dir, errors);
  const byId = validate(nodes, tax, errors, warnings);
  return { dir, tax, nodes, byId, errors, warnings };
}

function report(ctx) {
  for (const w of ctx.warnings) console.log(`warning: ${w}`);
  for (const e of ctx.errors) console.log(`error:   ${e}`);
  const counts = {};
  for (const n of ctx.nodes) counts[n.fm.status] = (counts[n.fm.status] || 0) + 1;
  const summary = STATUSES.map((s) => `${counts[s] || 0} ${s}`).join(', ');
  console.log(`${ctx.nodes.length} nodes (${summary}); ${ctx.errors.length} errors, ${ctx.warnings.length} warnings`);
}

function setField(text, key, val) {
  const m = text.match(/^(---\n)([\s\S]*?)(\n---)/);
  const lines = m[2].split('\n');
  const i = lines.findIndex((l) => l.startsWith(`${key}:`));
  if (i >= 0) lines[i] = `${key}: ${val}`; else lines.push(`${key}: ${val}`);
  return text.replace(m[0], `${m[1]}${lines.join('\n')}${m[3]}`);
}

function cmdAgree(a) {
  const id = a._[1];
  if (!id) { console.error('usage: kg.mjs agree <node-id>'); return 2; }
  const ctx = setup(a);
  const n = ctx.byId.get(id);
  if (!n) { console.error(`no node with id ${id}`); return 1; }
  const own = ctx.errors.filter((e) => e.startsWith(`${id}:`) && !e.includes('changed since it was agreed'));
  if (own.length) { own.forEach((e) => console.log(`error:   ${e}`)); console.error(`${id} is not valid; fix it before agreeing`); return 1; }
  const f = n.fm;
  if (f.type === 'story' && ctx.byId.get(f.role)?.fm.status !== 'agreed') { console.error(`agree the role ${f.role} first`); return 1; }
  if (f.type === 'bullet' && ctx.byId.get(f.story)?.fm.status !== 'agreed') { console.error(`agree the story ${f.story} first`); return 1; }
  if (f.type === 'story') {
    for (const s of STORY_REQUIRED) {
      if (!n.sections.some(([name, t]) => name === s && t)) { console.error(`story needs a non-empty "## ${s}" section`); return 1; }
    }
  }
  const draft = { ...n, fm: { ...f, status: 'agreed' } };
  let text = readFileSync(n.file, 'utf8');
  text = setField(text, 'status', 'agreed');
  text = setField(text, 'agreed_on', typeof a.date === 'string' ? a.date : new Date().toISOString().slice(0, 10));
  text = setField(text, 'agreed_hash', hashOf(draft));
  writeFileSync(n.file, text);
  console.log(`agreed ${id}`);
  return 0;
}

function cmdBuild(a) {
  const ctx = setup(a);
  if (ctx.errors.length) { report(ctx); return 1; }
  const nodes = ctx.nodes.map((n) => ({ ...n.fm, sections: Object.fromEntries(n.sections) }));
  const edges = [];
  for (const n of ctx.nodes) {
    const f = n.fm;
    if (f.type === 'story') edges.push({ from: f.id, to: f.role, type: 'during' });
    if (f.type === 'bullet') edges.push({ from: f.id, to: f.story, type: 'part_of' });
    for (const s of f.skills || []) edges.push({ from: f.id, to: `skill-${s}`, type: 'uses' });
    for (const c of f.competencies || []) edges.push({ from: f.id, to: `competency-${c}`, type: 'evidences' });
  }
  const used = (prefix) => new Set(edges.filter((e) => e.to.startsWith(prefix)).map((e) => e.to));
  const tax = [
    ...[...ctx.tax.skills.values()].filter((s) => used('skill-').has(`skill-${s.id}`)).map((s) => ({ ...s, type: 'skill', id: `skill-${s.id}` })),
    ...[...ctx.tax.competencies.values()].filter((c) => used('competency-').has(`competency-${c.id}`)).map((c) => ({ ...c, type: 'competency', id: `competency-${c.id}` })),
  ];
  const out = resolve(typeof a.out === 'string' ? a.out : join(GRAPH, 'build', 'graph.json'));
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, `${JSON.stringify({ nodes: [...nodes, ...tax], edges }, null, 2)}\n`);
  console.log(`wrote ${relative(process.cwd(), out)}: ${nodes.length} nodes, ${tax.length} tag nodes, ${edges.length} edges`);
  return 0;
}

function roleOrder(r) {
  return `${r.end === 'present' ? '9999-99' : r.end}|${r.start}`;
}

function cmdQuery(a) {
  const ctx = setup(a);
  if (ctx.errors.length) { report(ctx); return 1; }
  const rows = [];
  for (const n of ctx.nodes) {
    const f = n.fm;
    if (f.type !== 'bullet') continue;
    if (!a.all && f.status !== 'agreed') continue;
    const story = ctx.byId.get(f.story).fm;
    const role = ctx.byId.get(story.role).fm;
    const comps = new Set([...f.competencies, ...story.competencies]);
    const skills = new Set([...f.skills, ...story.skills]);
    if (typeof a.competency === 'string' && !comps.has(a.competency)) continue;
    if (typeof a.skill === 'string' && !skills.has(a.skill)) continue;
    rows.push({ f, story, role, comps: [...comps], skills: [...skills] });
  }
  rows.sort((x, y) => roleOrder(y.role).localeCompare(roleOrder(x.role)));
  for (const r of rows) {
    console.log(`[${r.f.id}] (${r.f.status}) ${r.f.text}`);
    console.log(`    ${r.role.title}, ${r.role.org} ${r.role.start}..${r.role.end}; story: ${r.story.id}`);
    console.log(`    competencies: ${r.comps.join(', ') || '-'}; skills: ${r.skills.join(', ') || '-'}`);
  }
  console.log(`${rows.length} bullet(s)${a.all ? '' : ' (agreed only; use --all to include drafts)'}`);
  return 0;
}

function cmdStats(a) {
  const ctx = setup(a);
  if (ctx.errors.length) { report(ctx); return 1; }
  const byType = {};
  for (const n of ctx.nodes) {
    byType[n.fm.type] ||= { captured: 0, drafted: 0, agreed: 0 };
    byType[n.fm.type][n.fm.status]++;
  }
  for (const t of TYPES) {
    const c = byType[t] || { captured: 0, drafted: 0, agreed: 0 };
    console.log(`${t.padEnd(7)} captured ${c.captured}  drafted ${c.drafted}  agreed ${c.agreed}`);
  }
  const evidence = new Map([...ctx.tax.competencies.keys()].map((k) => [k, 0]));
  for (const n of ctx.nodes) {
    if (n.fm.type !== 'bullet' || n.fm.status !== 'agreed') continue;
    const story = ctx.byId.get(n.fm.story).fm;
    for (const c of new Set([...n.fm.competencies, ...story.competencies])) evidence.set(c, (evidence.get(c) || 0) + 1);
  }
  console.log('\nagreed bullets per competency:');
  for (const [cluster] of ctx.tax.clusters) {
    const rows = [...ctx.tax.competencies.values()].filter((c) => c.cluster === cluster);
    console.log(`  ${ctx.tax.clusters.get(cluster).name}`);
    for (const c of rows) console.log(`    ${String(evidence.get(c.id)).padStart(3)}  ${c.id}`);
  }
  return 0;
}

const a = args(process.argv.slice(2));
const cmd = a._[0];
const COMMANDS = {
  validate: (x) => { const c = setup(x); report(c); return c.errors.length ? 1 : 0; },
  agree: cmdAgree,
  build: cmdBuild,
  query: cmdQuery,
  stats: cmdStats,
};
if (!COMMANDS[cmd]) {
  console.error('usage: kg.mjs <validate|agree|build|query|stats> [options]');
  process.exit(2);
}
process.exit(COMMANDS[cmd](a));
