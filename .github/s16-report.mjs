// Rezumatul rularii, scris ca adnotari (citite de Quick prin API). Max 10 adnotari/pas.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
const enc = (s) => s.replace(/%/g, '%25').replace(/\r/g, '').replace(/\n/g, '%0A');
const note = (title, body) => console.log(`::notice title=${title}::${enc(body.slice(0, 7000))}`);
const read = (f) => (existsSync(f) ? readFileSync(f, 'utf8') : `(lipseste ${f})`);
const tail = (s, n) => s.split('\n').slice(-n).join('\n');
note('setup', read('versions.txt') + '\n--- hygiene\n' + tail(read('hygiene.txt'), 12) + '\n--- typecheck\n' + tail(read('typecheck.txt'), 30));
const list = read('list.txt');
const perProject = {};
for (const m of list.matchAll(/^\s*\[([^\]]+)\]/gm)) perProject[m[1]] = (perProject[m[1]] || 0) + 1;
note('list', JSON.stringify(perProject) + '\n' + tail(list, 2) + '\n' + read('list-extra.txt').slice(0, 2500));
const fails = []; const sums = [];
for (const [tag, file, txt] of [['live', 'results.json', 'tests.txt'], ['local', 'results-local.json', 'tests-local.txt']]) {
  if (!existsSync(file)) { sums.push(tag + ': ' + file + ' lipseste\n' + tail(read(txt), 20)); continue; }
  const r = JSON.parse(readFileSync(file, 'utf8'));
  const byProject = {};
  const walk = (suite, f) => {
    for (const spec of suite.specs || []) {
      for (const t of spec.tests || []) {
        const p = t.projectName; byProject[p] = byProject[p] || { ok: 0, bad: 0, flaky: 0, skip: 0 };
        const k = t.status === 'expected' ? 'ok' : t.status === 'unexpected' ? 'bad' : t.status === 'flaky' ? 'flaky' : 'skip';
        byProject[p][k]++;
        if (t.status === 'unexpected' || t.status === 'flaky') {
          const res = t.results[t.results.length - 1] || {};
          const err = (res.error && (res.error.message || '')) || (res.errors && res.errors[0] && res.errors[0].message) || '';
          fails.push(`(${tag}) [${p}] ${spec.file || f}:${spec.line} › ${spec.title} (${t.status})\n  ${err.replace(/\u001b\[[0-9;]*m/g, '').split('\n').slice(0, 5).join('\n  ')}`);
        }
      }
    }
    for (const s of suite.suites || []) walk(s, suite.file || f);
  };
  for (const s of r.suites || []) walk(s, s.file);
  const st = r.stats || {};
  sums.push(`${tag}: expected ${st.expected} unexpected ${st.unexpected} flaky ${st.flaky} skipped ${st.skipped} (${Math.round((st.duration || 0) / 1000)} s)\n  ${JSON.stringify(byProject)}` + ((r.errors || []).length ? '\n  errors: ' + r.errors.map((e) => (e.message || '').slice(0, 300)).join(' | ') : ''));
}
note('tests', sums.join('\n'));
const ctx = []; const walkDir = (d) => { if (!existsSync(d)) return; for (const f of readdirSync(d)) { const p = d + '/' + f; if (statSync(p).isDirectory()) walkDir(p); else if (f === 'error-context.md') ctx.push(p); } };
walkDir('test-results');
if (ctx.length) note('ctx', ctx.length + ' error-context.md; primul: ' + ctx[0] + '\n' + read(ctx[0]).split('# Test source')[0].slice(0, 4000));
const chunks = []; let cur = '';
for (const f of fails) { if ((cur + f).length > 6500) { chunks.push(cur); cur = ''; } cur += f + '\n\n'; }
if (cur) chunks.push(cur);
chunks.slice(0, 5).forEach((c, i) => note(`fail-${i + 1}`, c));
if (chunks.length > 5) note('fail-more', `${fails.length} esecuri in total, afisate primele 5 blocuri`);
