#!/usr/bin/env node
// Knowledge graph tool: validate, agree, build, query, stats.
// No dependencies. Node 20+.
//
//   node scripts/kg.mjs validate [--dir <nodes dir>]
//   node scripts/kg.mjs agree <node-id> [--dir <nodes dir>]
//   node scripts/kg.mjs build [--dir <nodes dir>] [--out <file>]
//   node scripts/kg.mjs query [--competency <id>] [--skill <id>] [--all]
//   node scripts/kg.mjs stats
//   node scripts/kg.mjs export [--out <file>]
//   node scripts/kg.mjs verify <document.md> [--posting <file>] [--no-prose]
//   node scripts/kg.mjs agree-summary <document.md>
//   node scripts/kg.mjs skill-add <id> --name "<Name>" --category <id> [--aliases "a,b"]
//
// Options common to all commands:
//   --dir <path>       nodes directory (default: ./graph/nodes)
//   --taxonomy <path>  taxonomy directory (default: ./graph/taxonomy, then the plugin default)
//   KG_DATA_DIR        folder that holds graph/ (default: the working directory)

import { readFileSync, writeFileSync, readdirSync, statSync, mkdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

// The plugin root holds the tool, templates, examples and taxonomy defaults.
// The user's data lives in graph/ under the working directory (or KG_DATA_DIR).
const PLUGIN = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DATA = resolve(process.env.KG_DATA_DIR || process.cwd(), 'graph');

const TYPES = ['person', 'role', 'story', 'bullet', 'statement', 'credential'];
const STATUSES = ['captured', 'drafted', 'agreed'];
const ORIGINS = ['user', 'proposed'];
const KINDS = ['job', 'volunteer', 'education', 'project', 'other'];
const STATEMENT_KINDS = ['availability', 'connection', 'motivation', 'other'];
const CREDENTIAL_KINDS = ['certification', 'licence', 'award', 'publication', 'language', 'other'];
const TIERS = ['none', 'primary', 'secondary', 'tertiary'];
const YESNO = ['yes', 'no'];
const STORY_SECTIONS = ['Situation', 'Task', 'Action', 'Result', 'Evidence'];
const STORY_REQUIRED = ['Situation', 'Action', 'Result'];

const REQUIRED = {
  person: ['id', 'type', 'name', 'email', 'status', 'origin'],
  role: ['id', 'type', 'kind', 'title', 'org', 'start', 'end', 'status', 'origin'],
  story: ['id', 'type', 'role', 'title', 'skills', 'competencies', 'status', 'origin'],
  bullet: ['id', 'type', 'story', 'text', 'verb', 'metrics', 'skills', 'competencies', 'status', 'origin'],
  statement: ['id', 'type', 'kind', 'text', 'status', 'origin'],
  credential: ['id', 'type', 'kind', 'title', 'status', 'origin'],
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
  if (!existsSync(dir)) return out;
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
  // Optional fields are added only when set, so nodes agreed before a field
  // existed keep their hash.
  const signature = f.signature === 'yes' ? { signature: 'yes' } : {};
  if (f.type === 'statement') {
    return { type: 'statement', id: f.id, kind: f.kind, text: f.text, org: f.org || '',
      valid_until: f.valid_until || '', origin: f.origin, sections: n.sections };
  }
  if (f.type === 'credential') {
    return { type: 'credential', id: f.id, kind: f.kind, title: f.title, issuer: f.issuer || '',
      date: f.date || '', level: f.level || '', detail: f.detail || '', skills: sorted(f.skills),
      competencies: sorted(f.competencies), origin: f.origin, sections: n.sections };
  }
  if (f.type === 'story') {
    return { type: 'story', id: f.id, role: f.role, title: f.title, skills: sorted(f.skills),
      competencies: sorted(f.competencies), ...signature, origin: f.origin, sections: n.sections };
  }
  return { type: 'bullet', id: f.id, story: f.story, text: f.text, verb: f.verb,
    metrics: sorted(f.metrics), skills: sorted(f.skills), competencies: sorted(f.competencies),
    tier: f.tier || 'none', ...signature, origin: f.origin, sections: n.sections };
}

const credentialLine = (f) => [f.title, f.issuer, f.date, f.level].filter(Boolean).join(', ');
const today = () => new Date().toISOString().slice(0, 10);

const hashOf = (n) => createHash('sha256').update(JSON.stringify(contentOf(n))).digest('hex');

// ------------------------------------------------------------- loading

function loadTaxonomy(dir) {
  // A file missing from an override directory falls back to the plugin's taxonomy.
  const read = (name) => {
    try { return JSON.parse(readFileSync(join(dir, name), 'utf8')); }
    catch (e) {
      if (e.code !== 'ENOENT') throw e;
      return JSON.parse(readFileSync(join(PLUGIN, 'taxonomy', name), 'utf8'));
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
const ID = /^(person|role|story|bullet|statement|credential)-[a-z0-9]+(-[a-z0-9]+)*$/;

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

    if (f.signature && !YESNO.includes(f.signature)) err(`signature must be one of ${YESNO.join(', ')}`);
    if (f.type === 'statement') {
      if (f.kind && !STATEMENT_KINDS.includes(f.kind)) err(`kind must be one of ${STATEMENT_KINDS.join(', ')}`);
      if (f.valid_until && !DATE.test(f.valid_until)) err('valid_until must be YYYY-MM-DD');
      else if (f.valid_until && f.valid_until < today()) warn(`expired on ${f.valid_until}; it will not be exported`);
      if (n.sections.length) err('a statement has no body; put the wording in "text"');
    }
    if (f.type === 'credential') {
      if (f.kind && !CREDENTIAL_KINDS.includes(f.kind)) err(`kind must be one of ${CREDENTIAL_KINDS.join(', ')}`);
      if (f.date && !MONTH.test(f.date)) err('date must be YYYY-MM');
      if (n.sections.length) err('a credential has no body; put extra wording in "detail"');
    }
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
      if (f.text && /\b(responsible for|various|numerous|approximately)\b/i.test(f.text)) warn('text contains a weak phrase the method advises dropping');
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
      const flag = k === 'all' || k === 'no-prose';
      out[k] = !flag && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true;
    } else out._.push(argv[i]);
  }
  return out;
}

function setup(a) {
  const dir = resolve(typeof a.dir === 'string' ? a.dir : join(DATA, 'nodes'));
  const tax = loadTaxonomy(resolve(typeof a.taxonomy === 'string' ? a.taxonomy : join(DATA, 'taxonomy')));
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
  const out = resolve(typeof a.out === 'string' ? a.out : join(DATA, 'build', 'graph.json'));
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

const isAgreed = (n) => n.fm.status === 'agreed';
const sectionMap = (n) => Object.fromEntries(n.sections);
// An agreed statement is live until its valid_until date has passed.
const liveStatement = (n) => n.fm.type === 'statement' && isAgreed(n) && (!n.fm.valid_until || n.fm.valid_until >= today());

// export: everything a document generator may use, and nothing else.
// Only agreed nodes appear with their content. Anything not agreed appears
// only as an id with its tags, so a generator can say it exists but cannot
// quote it.
function cmdExport(a) {
  const ctx = setup(a);
  if (ctx.errors.length) { report(ctx); return 1; }
  const usedSkills = new Set();
  const usedComps = new Set();
  const note = (f) => { (f.skills || []).forEach((s) => usedSkills.add(s)); (f.competencies || []).forEach((c) => usedComps.add(c)); };

  const p = ctx.nodes.find((n) => n.fm.type === 'person' && isAgreed(n));
  const person = p ? {
    id: p.fm.id, name: p.fm.name, email: p.fm.email, phone: p.fm.phone || '',
    location: p.fm.location || '', links: p.fm.links || [], summary: sectionMap(p).Summary || '',
  } : null;

  const roles = ctx.nodes.filter((n) => n.fm.type === 'role' && isAgreed(n)).map((r) => {
    const stories = ctx.nodes.filter((n) => n.fm.type === 'story' && isAgreed(n) && n.fm.role === r.fm.id).map((s) => {
      note(s.fm);
      const bullets = ctx.nodes.filter((n) => n.fm.type === 'bullet' && isAgreed(n) && n.fm.story === s.fm.id).map((b) => {
        note(b.fm);
        return { id: b.fm.id, text: b.fm.text, verb: b.fm.verb, metrics: b.fm.metrics, skills: b.fm.skills,
          competencies: b.fm.competencies, tier: b.fm.tier || 'none', signature: b.fm.signature || 'no' };
      });
      return { id: s.fm.id, title: s.fm.title, skills: s.fm.skills, competencies: s.fm.competencies,
        signature: s.fm.signature || 'no', sections: sectionMap(s), bullets };
    });
    return { id: r.fm.id, kind: r.fm.kind, title: r.fm.title, org: r.fm.org, start: r.fm.start, end: r.fm.end,
      location: r.fm.location || '', description: sectionMap(r)._intro || '', stories };
  }).sort((x, y) => roleOrder(y).localeCompare(roleOrder(x)));

  const statements = ctx.nodes.filter(liveStatement).map((n) => ({
    id: n.fm.id, kind: n.fm.kind, text: n.fm.text, org: n.fm.org || '', valid_until: n.fm.valid_until || '',
  }));

  const credentials = ctx.nodes.filter((n) => n.fm.type === 'credential' && isAgreed(n)).map((n) => {
    note(n.fm);
    return { id: n.fm.id, kind: n.fm.kind, title: n.fm.title, issuer: n.fm.issuer || '', date: n.fm.date || '',
      level: n.fm.level || '', detail: n.fm.detail || '', skills: n.fm.skills || [],
      competencies: n.fm.competencies || [], line: credentialLine(n.fm) };
  }).sort((x, y) => (y.date || '').localeCompare(x.date || ''));

  const pending = ctx.nodes.filter((n) => !isAgreed(n) && n.fm.type !== 'person').map((n) => ({
    id: n.fm.id, type: n.fm.type, status: n.fm.status,
    skills: n.fm.skills || [], competencies: n.fm.competencies || [],
  }));

  const tags = {
    competencies: Object.fromEntries([...usedComps].map((c) => [c, { name: ctx.tax.competencies.get(c).name, cluster: ctx.tax.competencies.get(c).cluster }])),
    skills: Object.fromEntries([...usedSkills].map((s) => [s, { name: ctx.tax.skills.get(s).name, category: ctx.tax.skills.get(s).category }])),
  };
  const json = `${JSON.stringify({ person, roles, credentials, statements, tags, pending }, null, 2)}\n`;
  if (typeof a.out === 'string') {
    writeFileSync(resolve(a.out), json);
    console.error(`wrote ${a.out}`);
  } else process.stdout.write(json);
  return 0;
}

// verify: a generated document may only quote agreed wording and may not
// introduce figures that appear nowhere in the agreed graph.
//   1. Every list item ("- ...") must equal the text of an agreed bullet, or
//      the exported line of an agreed credential.
//   2. A line that equals the text of a live agreed statement is accepted.
//   3. In other prose lines (eight or more words) every figure must occur in
//      agreed content or in the --posting file.
//   4. With --no-prose, such lines are not allowed at all, except the agreed
//      person summary and lines made only of known names joined by " · ".
//   5. Text under "## Summary" must be the person summary or a summary the
//      user agreed for this document (agree-summary), unchanged since. Its
//      figures must occur in agreed content or the posting, and it may not
//      use personal pronouns.
// Headings, short lines and <!-- comments --> are not checked.
// A summary written for one document is agreed by the user, not stored in the
// graph. agree-summary records a hash of the "## Summary" section in the
// document itself; verify accepts that text only while the hash still matches.
const SUMMARY_MARK = /^\s*<!--\s*summary-agreed\s+(\d{4}-\d{2}-\d{2})\s+([0-9a-f]{64})\s*-->\s*$/;
const PRONOUN = /\b(?:I|[Mm]e|[Mm]y|[Mm]ine|[Ww]e|[Oo]ur|[Oo]urs)\b/;
function summaryOf(text) {
  const out = [];
  let inSection = false;
  for (const raw of text.replace(/\r\n/g, '\n').split('\n')) {
    const t = raw.trim();
    if (/^#{1,2}\s/.test(t)) { inSection = /^##\s+Summary\s*$/i.test(t); continue; }
    if (inSection && t && !/^<!--.*-->$/.test(t)) out.push(t);
  }
  return out.join('\n');
}
const summaryHash = (text) => createHash('sha256').update(summaryOf(text)).digest('hex');

function cmdAgreeSummary(a) {
  const file = a._[1];
  if (!file) { console.error('usage: kg.mjs agree-summary <document.md>'); return 2; }
  const path = resolve(file);
  const text = readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
  if (!summaryOf(text)) { console.error('error: the document has no text under "## Summary"'); return 1; }
  const lines = text.split('\n').filter((l) => !SUMMARY_MARK.test(l));
  const at = lines.findIndex((l) => /^##\s+Summary\s*$/i.test(l.trim()));
  const date = typeof a.date === 'string' ? a.date : new Date().toISOString().slice(0, 10);
  lines.splice(at + 1, 0, `<!-- summary-agreed ${date} ${summaryHash(lines.join('\n'))} -->`);
  writeFileSync(path, lines.join('\n'));
  console.log(`summary in ${file} recorded as agreed on ${date}`);
  return 0;
}

const FIGURE = /[$€£]?\d[\d,.]*%?/g;
const figures = (s) => new Set((s.match(FIGURE) || []).map((t) => t.replace(/[.,]+$/, '')));

function cmdVerify(a) {
  const file = a._[1];
  if (!file) { console.error('usage: kg.mjs verify <document.md> [--posting <file>] [--no-prose]'); return 2; }
  const ctx = setup(a);
  if (ctx.errors.length) { report(ctx); return 1; }
  const agreed = ctx.nodes.filter(isAgreed);
  const bullets = new Set(agreed.filter((n) => n.fm.type === 'bullet').map((n) => n.fm.text));
  const credentialLines = new Set(agreed.filter((n) => n.fm.type === 'credential').map((n) => credentialLine(n.fm)));
  const statements = new Set(ctx.nodes.filter(liveStatement).map((n) => n.fm.text));
  const summaryLines = new Set();
  const structural = new Set([...ctx.tax.competencies.values(), ...ctx.tax.skills.values()].map((t) => t.name));
  const known = [];
  for (const n of agreed) {
    const f = n.fm;
    known.push(...Object.values(f).filter((v) => typeof v === 'string'), ...n.sections.map(([, t]) => t));
    if (f.type === 'person') {
      (sectionMap(n).Summary || '').split('\n').forEach((l) => l.trim() && summaryLines.add(l.trim()));
      [f.name, f.email, f.phone, f.location, ...(f.links || [])].filter(Boolean).forEach((v) => structural.add(v));
    }
    if (f.type === 'role') [f.title, f.org, f.location].filter(Boolean).forEach((v) => structural.add(v));
  }
  const allowed = figures(known.join('\n'));
  if (typeof a.posting === 'string') figures(readFileSync(resolve(a.posting), 'utf8')).forEach((t) => allowed.add(t));

  const problems = [];
  let inComment = false;
  let section = '';
  const doc = readFileSync(resolve(file), 'utf8').replace(/\r\n/g, '\n');
  const mark = doc.split('\n').map((l) => l.match(SUMMARY_MARK)).find(Boolean);
  const docSummaryAgreed = Boolean(mark) && mark[2] === summaryHash(doc.split('\n').filter((l) => !SUMMARY_MARK.test(l)).join('\n'));
  if (mark && !docSummaryAgreed) problems.push('the summary has changed since the user agreed it; it must be agreed again');
  doc.split('\n').forEach((raw, i) => {
    let line = raw;
    if (inComment) {
      const end = line.indexOf('-->');
      if (end < 0) return;
      line = line.slice(end + 3);
      inComment = false;
    }
    while (line.includes('<!--')) {
      const s = line.indexOf('<!--');
      const e = line.indexOf('-->', s);
      if (e < 0) { line = line.slice(0, s); inComment = true; break; }
      line = line.slice(0, s) + line.slice(e + 3);
    }
    const t = line.trim();
    if (!t) return;
    if (t.startsWith('#')) { if (/^#{1,2}\s/.test(t)) section = /^##\s+Summary\s*$/i.test(t) ? 'summary' : ''; return; }
    if (section === 'summary' && !summaryLines.has(t)) {
      if (!docSummaryAgreed) problems.push(`line ${i + 1}: summary text is not agreed for this document: "${t.slice(0, 90)}"`);
      else {
        if (PRONOUN.test(t)) problems.push(`line ${i + 1}: the summary uses a personal pronoun: "${t.slice(0, 90)}"`);
        for (const fig of figures(t)) if (!allowed.has(fig)) problems.push(`line ${i + 1}: figure "${fig}" in the summary is not in any agreed node or the posting`);
      }
      return;
    }
    if (t.startsWith('- ')) {
      const text = t.slice(2);
      if (!bullets.has(text) && !credentialLines.has(text)) problems.push(`line ${i + 1}: list item is not the exact text of an agreed bullet or credential: "${text.slice(0, 90)}"`);
      return;
    }
    if (statements.has(t)) return;
    if (t.split(/\s+/).length < 8) return;
    if (a['no-prose']) {
      const parts = t.split(' · ').map((p) => p.trim());
      const isNames = parts.length >= 2 && parts.every((p) => structural.has(p));
      if (!summaryLines.has(t) && !isNames) problems.push(`line ${i + 1}: prose is not allowed in this document: "${t.slice(0, 90)}"`);
      return;
    }
    for (const fig of figures(t)) {
      if (!allowed.has(fig)) problems.push(`line ${i + 1}: figure "${fig}" is not in any agreed node or the posting`);
    }
  });
  problems.forEach((p) => console.log(`error:   ${p}`));
  console.log(problems.length ? `${problems.length} problem(s) in ${file}` : `${file}: every list item is agreed wording and every figure is accounted for${a['no-prose'] ? '; no unagreed prose' : ''}`);
  return problems.length ? 1 : 0;
}

// skill-add: add one skill to the vocabulary. Run only once the user has
// agreed to the skill and its name.
function cmdSkillAdd(a) {
  const id = a._[1];
  if (!id || typeof a.name !== 'string' || typeof a.category !== 'string') {
    console.error('usage: kg.mjs skill-add <id> --name "<Name>" --category <category-id> [--aliases "a,b"]');
    return 2;
  }
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) { console.error('skill id must be lowercase letters, digits and hyphens'); return 1; }
  const dir = resolve(typeof a.taxonomy === 'string' ? a.taxonomy : join(DATA, 'taxonomy'));
  mkdirSync(dir, { recursive: true });
  const file = join(dir, 'skills.json');
  let data;
  try { data = JSON.parse(readFileSync(file, 'utf8')); }
  catch (e) {
    if (e.code !== 'ENOENT') throw e;
    data = JSON.parse(readFileSync(join(PLUGIN, 'taxonomy', 'skills.json'), 'utf8'));
  }
  if (!data.categories.some((c) => c.id === a.category)) { console.error(`unknown category "${a.category}"; categories: ${data.categories.map((c) => c.id).join(', ')}`); return 1; }
  if (data.skills.some((s) => s.id === id)) { console.error(`skill "${id}" already exists`); return 1; }
  const aliases = typeof a.aliases === 'string' ? a.aliases.split(',').map((s) => s.trim()).filter(Boolean) : [];
  data.skills.push({ id, name: a.name, category: a.category, aliases });
  const line = (o) => `    ${JSON.stringify(o)}`;
  const text = `{\n  "source": ${JSON.stringify(data.source)},\n  "categories": [\n${data.categories.map(line).join(',\n')}\n  ],\n  "skills": [${data.skills.length ? `\n${data.skills.map(line).join(',\n')}\n  ` : ''}]\n}\n`;
  writeFileSync(file, text);
  console.log(`added skill ${id} to ${relative(process.cwd(), file)}`);
  return 0;
}

const a = args(process.argv.slice(2));
const cmd = a._[0];
const COMMANDS = {
  'skill-add': cmdSkillAdd,
  export: cmdExport,
  verify: cmdVerify,
  'agree-summary': cmdAgreeSummary,
  validate: (x) => { const c = setup(x); report(c); return c.errors.length ? 1 : 0; },
  agree: cmdAgree,
  build: cmdBuild,
  query: cmdQuery,
  stats: cmdStats,
};
if (!COMMANDS[cmd]) {
  console.error('usage: kg.mjs <validate|agree|build|query|stats|export|verify|agree-summary|skill-add> [options]');
  process.exit(2);
}
process.exit(COMMANDS[cmd](a));
