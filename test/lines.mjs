// 사람 말투로 쓴 줄에서 얼마나 지워지는지 잰다. → data/lines.json
// node test/lines.mjs [--save] [--show]
//   test/lines.txt의 A = 안 본 사람이 본 척하는 줄, B = 본 사람이 쓸 법한 줄.
//   ai = 지워진 말 가운데 GenRank.com 답에서 온 말(줄이 그이는 말). 나머지는 이름 · 유명한 말 · 손으로 고른 감상 말(흐려지기만 하는 말)
//   doubt = “글쎄” 단추가 앞에 놓이는 줄, sure = “인정” 단추가 앞에 놓이는 줄. 화면과 같은 lib/match.js의 verdict로 센다
//   둘 다 이 도구의 규칙을 모르는 Claude가 지어 썼다. 진짜 사람 글이 아니다. 받은 뒤 고치지 않았고, 이 줄을 보고 규칙을 고치지도 않는다.
import { readFileSync, writeFileSync } from 'node:fs';
import { GROUP, feelOf, dropOf, namesOf, famousList, scenesFor } from '../scripts/words.mjs';
import { judge, withWiki, alikeOf, counted, tokens, famousOf, isGone, verdict } from '../lib/match.js';

const text = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), read = (f) => JSON.parse(text(f));
const D = read('data/words.json'), feel = feelOf(read('data/feel.json')), drop = dropOf(read('data/not_words.json')), facts = read('data/facts.json'), famous = famousList(text('data/famous.txt')), picked = read('data/titles.json'), wiki = process.argv.includes('--nowiki') ? {} : read('data/wiki.json').words;
const alike = alikeOf(text('data/alike.txt'));
const find = new Map(D.titles.flatMap((t) => [t.name, ...(t.also || [])].map((n) => [n, t])));

const sum = { A: { lines: 0, words: 0, gone: 0, ai: 0, bare: 0, doubt: 0, sure: 0 }, B: { lines: 0, words: 0, gone: 0, ai: 0, bare: 0, doubt: 0, sure: 0 } }, names = new Set();
for (const row of text('test/lines.txt').split(/\r?\n/)) {
  const m = row.match(/^([AB])\|([^|]+)\|(.+)$/), t = m && find.get(m[2]); if (!t) continue; // 이번 주에 쪽이 없는 이름은 뺀다
  const g = GROUP[t.kind], all = judge(m[3], {
    said: new Set(Object.keys(t.said)), usual: new Set([...Object.keys(D.usual[g]), ...feel.모두, ...feel[g]]),
    names: namesOf(facts[t.id]), famous: withWiki(famousOf(scenesFor(t.name, famous, facts[t.id], picked), drop), wiki[t.id]), title: new Set([t.name, ...(t.also || [])].flatMap((n) => tokens(n).map((x) => x.key))), plain: drop[g], alike: alike[g],
  }), c = counted(all), bits = (w) => w[3].reduce((a, n, i) => a | !!n << i, 0), { doubt, sure } = verdict(all, { ai: D.ai, group: g, name: t.name, said: Object.fromEntries(Object.entries(t.said).map(([k, w]) => [k, [w[0], w[1], bits(w)]])), usual: D.usual[g], lines: t.lines, common: Object.keys(t.common || {}), beside: Object.keys(t.beside || {}), seen: Object.values(t.hits || {}).reduce((a, n) => a + n, 0) }, { verb: '본' });
  const left = c.filter((w) => w.kind === 'mine'), s = sum[m[1]];
  names.add(t.id); s.lines++; s.words += c.length; s.gone += c.length - left.length; s.ai += c.filter((w) => w.kind === 'said' || (w.kind === 'usual' && Object.hasOwn(D.usual[g], w.key))).length; if (!left.length) s.bare++; if (doubt) s.doubt++; if (sure) s.sure++;
  if (process.argv.includes('--show')) console.log(m[1], m[2], `${c.length - left.length}/${c.length}`, '남음:', left.map((w) => w.word).join(' '), '◁', m[3]);
}
const pct = (s) => +(s.gone / s.words * 100).toFixed(1);
const out = { week: D.week, names: names.size, unseen: { ...sum.A, pct: pct(sum.A) }, seen: { ...sum.B, pct: pct(sum.B) } };
console.log(out);
if (process.argv.includes('--save')) writeFileSync(new URL('../data/lines.json', import.meta.url), JSON.stringify(out, null, 1) + '\n');
