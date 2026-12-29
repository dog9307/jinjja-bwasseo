// 지우는 말이 정말 "안 겪은 쪽이 다 같이 하는 말"인지 재 본다. → data/measure.json
// node test/measure.mjs [--save]
// AI 하나를 "안 본 사람"으로 놓는다. 그 AI가 이번 주에 쓴 문장을, 그 AI의 답은 빼고 나머지 AI가 쌓아 둔 모든 주에 한 말로만 지운다.
// 원본 답(cache/)이 다 있어야 해서 매주 자동으로 돌리지 않는다. 화면에는 잰 주를 같이 적는다.
//   same   같은 이름을 두고 나머지 AI가 한 말로 지웠을 때
//   other  같은 묶음의 다른 이름 다섯을 두고 한 말로 지웠을 때(그냥 흔한 말이라 지워지는 몫)
//   rule   이 도구의 규칙을 다 썼을 때
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { AI, GROUP, gather, combine, wordsOf, usualOf, feelOf, dropOf, namesOf, famousList, scenesFor } from '../scripts/words.mjs';
import { judge, withWiki, alikeOf, counted, tokens, famousOf } from '../lib/match.js';

const at = (f) => new URL('../' + f, import.meta.url), read = (f) => JSON.parse(readFileSync(at(f), 'utf8'));
if (!existsSync(at('cache/answers.json'))) { console.error('답 원본(cache/answers.json)은 저장소에 없습니다. node scripts/fetch.mjs로 받은 뒤 다시 돌려 주세요.'); process.exit(1); }
const D = read('data/words.json'), feel = feelOf(read('data/feel.json'));
const only = (f, week) => Object.values(read(f)).filter((r) => r.week_start === week);
const older = readdirSync(at('cache/')).map((f) => f.match(/^(\d{4}-\d\d-\d\d)\.json$/)?.[1]).filter((w) => w && w < D.week && w >= D.from);
const drop = dropOf(read('data/not_words.json')), facts = read('data/facts.json'), wiki = read('data/wiki.json').words, famous = famousList(readFileSync(at('data/famous.txt'), 'utf8')), shown = new Set(D.titles.map((t) => t.id));
const alike = alikeOf(readFileSync(at('data/alike.txt'), 'utf8'));
const MIN_WORDS = 3, OTHERS = 5;

const titles = read('data/titles.json'), now = gather(only('cache/answers.json', D.week), titles), merged = combine([now, ...older.map((w) => gather(only(`cache/${w}.json`, w), titles))]), list = [...merged.values()].filter((t) => shown.has(t.id) && Object.keys(t.ai).length >= 3);
const usualBut = Object.fromEntries(Object.keys(AI).map((m) => [m, usualOf(merged, drop, m, feel).usual]));
const memo = new Map();
const said = (t, except) => { const k = t.id + except; return memo.get(k) ?? memo.set(k, new Set([...wordsOf({ ...t, name: [t.name, ...t.also].join(' ') }, except).keys()].filter((x) => !drop[GROUP[t.kind]].has(x)))).get(k); };

const from = new Set(), sum = { n: 0, same: 0, other: 0, rule: 0 }, lines = { n: 0, ruleHalf: 0 };
for (const [i, t] of list.entries()) {
  const g = GROUP[t.kind], title = new Set([t.name, ...t.also].flatMap((n) => tokens(n).map((x) => x.key)));
  const kin = list.filter((x) => x !== t && GROUP[x.kind] === g), others = Array.from({ length: Math.min(OTHERS, kin.length) }, (_, j) => kin[(i + Math.floor(j * kin.length / OTHERS)) % kin.length]);
  for (const model in t.ai) for (const s of t.ai[model]) {
    if (s.week !== D.week) continue;
    const gone = (words, usual = new Set(), names = {}, scenes = undefined, pairs = []) => counted(judge(s.use, { said: words, usual, names, famous: scenes, title, plain: drop[g], alike: pairs }));
    const base = gone(new Set()).length; if (base < MIN_WORDS) continue;
    const hit = (x) => x.filter((w) => w.kind !== 'mine').length;
    const rule = hit(gone(said(t, model), new Set([...usualBut[model][g].keys(), ...feel.모두, ...feel[g]]), namesOf(facts[t.id]), withWiki(famousOf(scenesFor(t.name, famous, facts[t.id], titles), drop), wiki[t.id]), alike[g]));
    sum.n += base; sum.same += hit(gone(said(t, model))); sum.rule += rule;
    sum.other += others.reduce((a, o) => a + hit(gone(said(o, model))), 0) / others.length;
    from.add(s.q); lines.n++; if (rule > base / 2) lines.ruleHalf++;
  }
}
const pct = (a, b) => +(a / b * 100).toFixed(1);
const out = { week: D.week, weeks: older.length + 1, names: list.length, lines: lines.n, words: sum.n, minWords: MIN_WORDS, others: OTHERS, same: pct(sum.same, sum.n), other: pct(sum.other, sum.n), rule: pct(sum.rule, sum.n), ruleHalf: pct(lines.ruleHalf, lines.n), asks: [...from].sort() }; // asks: 잰 줄이 나온 질문
console.log({ ...out, asks: out.asks.length });
if (process.argv.includes('--save')) writeFileSync(at('data/measure.json'), JSON.stringify(out, null, 1) + '\n');
