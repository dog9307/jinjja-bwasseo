// 물어볼 이름 목록: data/pick.txt(손으로 고른 이름) + 답에 새로 나온 작품 → data/titles.json { slug: { id, name, kind, also, region?, inside?, not? } | { same: slug } }
// node scripts/titles.mjs          새로 나온 작품만 보탠다(매주). 이미 있는 이름은 그대로 둔다
// node scripts/titles.mjs --first  cache/에 받아 둔 모든 주에서 처음부터 다시 만든다(pick.txt를 고쳤을 때)
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { collect, dropOf, extraList, GROUP } from './words.mjs';

const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const FIRST = process.argv.includes('--first'), files = FIRST ? readdirSync(new URL('../cache/', import.meta.url)).filter((f) => /^(answers|\d{4}-\d\d-\d\d)\.json$/.test(f)) : ['answers.json'];
const answers = new Map(files.flatMap((f) => Object.values(JSON.parse(read('cache/' + f)))).map((r) => [r.question.slug + r.week_start, r])); // 같은 주의 같은 질문은 한 번만
const found = [...collect([...answers.values()]).values()];
const out = FIRST ? {} : JSON.parse(read('data/titles.json')), miss = [], inside = {}, not = {}, twins = {};

if (FIRST) for (const line of read('data/pick.txt').split(/\r?\n/)) {
  if (!line || line.startsWith('#')) continue;
  const at = line.indexOf(':'), label = line.slice(0, at), items = line.slice(at + 1).split(' / ').map((x) => x.trim());
  if (label === '안에') { for (const x of items) { const [home, list] = x.split('='); inside[home] = list.split(','); } continue; }
  if (label === '같은 것') { for (const x of items) { const [home, list] = x.split('='); twins[home] = list.split(','); } continue; }
  if (label === '다른 작품') { for (const x of items) { const [home, list] = x.split('='); not[home] = list.split(','); } continue; }
  const kind = label === '지역' ? '곳' : label;
  for (const item of items) {
    const [head, ...also] = item.split('+'), [src, show] = head.split('=');
    const same = found.filter((t) => t.name === src && (t.kinds[kind] || (['공연', '곳'].includes(kind) && (t.kinds.축제 || t.kinds.곳))));
    if (!same.length) { miss.push(kind + ':' + src); continue; }
    same.sort((a, b) => Object.keys(b.ai).length - Object.keys(a.ai).length);
    const name = show || src, id = name.replace(/[^가-힣A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase();
    same.forEach((t, i) => { if (out[t.slug]) return; out[t.slug] = i ? { same: same[0].slug } : { id, name, kind, also: [...new Set([src, ...also])], ...(label === '지역' && { region: true }) }; });
  }
}

// 새로 나온 작품을 저절로 들인다. AI 세 곳 이상이 말하고, 답에 《 》나 『 』로 묶여 나와 작품 이름이 분명한 것만.
// 네 글자가 안 되는 이름(첫사랑, 고백)은 보통 낱말과 섞이고, 이미 있는 이름이 든 것(약사의 혼잣말 3기)은 같은 작품이라 뺀다
const flat = (n) => n.toLowerCase().replace(/[^가-힣a-z0-9]/g, ''), known = Object.values(out).filter((t) => t.name).flatMap((t) => [t.name, ...t.also].map((n) => [flat(n), t])), added = [];
const extra = extraList(read('data/extra.txt'), dropOf(JSON.parse(read('data/not_words.json')))); // 유명한 말만 채워 둔 이름난 것. AI가 말하기 시작하면 이름이 짧아도, 한 곳만 말했어도 같은 주소로 들인다
const NEAR = [['영화', '애니'], ['드라마', '방송'], ['만화', '웹툰', '애니']]; // 답마다 다르게 적히는 갈래
const bound = (t) => Object.values(t.ai).flat().some((s) => ['《》', '〈〉', '<>', '「」', '『』'].some(([a, b]) => s.text.includes(a + t.name + b)));
for (const t of found.sort((a, b) => Object.keys(b.ai).length - Object.keys(a.ai).length)) {
  const kind = Object.entries(t.kinds).sort((a, b) => b[1] - a[1])[0][0], n = flat(t.name);
  const star = !out[t.slug] && extra.find((x) => [x.name, ...x.also.split(' ')].some((y) => y && flat(y) === n) && Object.keys(t.ai).length && Object.keys(t.kinds).some((k) => k === x.kind || NEAR.some((g) => g.includes(k) && g.includes(x.kind))) && !/film|뮤지컬|밴드/.test(t.slug));
  if (star) { const twin = Object.keys(out).find((x) => out[x].id === star.id); if (twin && !added.includes(`${star.kind}:${star.name}`)) continue; out[t.slug] = twin ? { same: twin } : { id: star.id, name: star.name, kind: star.kind, also: [...new Set([t.name, ...star.also.split(' ').filter(Boolean)])] }; if (!twin) { known.push([n, out[t.slug]]); added.push(`${star.kind}:${star.name}`); } continue; }
  if (out[t.slug] || GROUP[kind] !== '이야기' || !/^[가-힣]{4}/.test(n.replace(/[0-9]/g, '')) || Object.keys(t.ai).length < 3 || !bound(t) || /시리즈$/.test(t.name)) continue;
  const twin = Object.keys(out).find((x) => out[x].name && out[x].kind === kind && flat(out[x].name) === n); if (twin) { out[t.slug] = { same: twin }; continue; }
  if (known.some(([k]) => (k.length >= 3 && n.includes(k)) || k.includes(n))) continue;
  const one = { id: t.name.replace(/[^가-힣A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase(), name: t.name, kind, also: [t.name] };
  out[t.slug] = one; known.push([n, one]); added.push(`${kind}:${t.name}`);
}

for (const [home, list] of Object.entries(twins)) {
  const slug = Object.keys(out).find((x) => out[x].name === home); if (!slug) { miss.push('같은 것:' + home); continue; }
  for (const name of list) {
    const off = Object.keys(out).find((x) => out[x].name === name); if (!off) { miss.push('같은 것:' + name); continue; }
    out[slug].also = [...new Set([...out[slug].also, name, ...out[off].also])];
    for (const x of Object.keys(out)) if (x === off || out[x].same === off) out[x] = { same: slug };
  }
}
for (const t of FIRST ? Object.values(out) : []) if (t.name) {
  const near = [...(inside[t.name] || []), ...Object.keys(inside).filter((home) => inside[home].includes(t.name))];
  if (near.length) t.inside = near;
  if (not[t.name]) t.not = not[t.name];
}
writeFileSync(new URL('../data/titles.json', import.meta.url), JSON.stringify(out, null, 1) + '\n');

const named = Object.values(out).filter((t) => t.name), count = {};
for (const t of named) count[t.kind] = (count[t.kind] || 0) + 1;
const ids = named.map((t) => t.id);
console.log('새로 들어온 작품', added.length, added.join(', '));
console.log('이름', named.length, JSON.stringify(count), '| 겹친 주소', ids.filter((x, i) => ids.indexOf(x) !== i).join(',') || '없음', '| 못 찾음', miss.join(', ') || '없음');
