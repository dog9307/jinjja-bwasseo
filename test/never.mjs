// 안 본 AI가 거의 안 하는 말을 센다. → data/never.json
// node test/never.mjs [--save]
// 쌓아 둔 모든 주의 답에서, 이름을 두고 한 문장 가운데 "지루 · 따분 · 실망 · 노잼 · 재미없다 · 졸리다 · 별로였다"가 든 것을 모은다.
// 원본 답(cache/)이 다 있어야 해서 매주 자동으로 돌리지 않는다. 화면에는 잰 주를 같이 적는다.
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { NAMES, AI, gather, combine } from '../scripts/words.mjs';

const at = (f) => new URL('../' + f, import.meta.url), read = (f) => JSON.parse(readFileSync(at(f), 'utf8'));
if (!existsSync(at('cache/answers.json'))) { console.error('답 원본(cache/answers.json)은 저장소에 없습니다. node scripts/fetch.mjs로 받은 뒤 다시 돌려 주세요.'); process.exit(1); }
const D = read('data/words.json'), titles = read('data/titles.json'), shown = new Set(D.titles.map((t) => t.id));
const only = (f, week) => Object.values(read(f)).filter((r) => r.week_start === week);
const older = readdirSync(at('cache/')).map((f) => f.match(/^(\d{4}-\d\d-\d\d)\.json$/)?.[1]).filter((w) => w && w < D.week && w >= D.from);
const all = combine([gather(only('cache/answers.json', D.week), titles), ...older.map((w) => gather(only(`cache/${w}.json`, w), titles))]);

const BAD = { 지루: /지루/, 따분: /따분/, 실망: /실망/, 노잼: /노잼/, 재미없다: /재미없|재미[가는도]? 없/, 졸리다: /하품|졸[리려렸았]|졸음/, 별로였다: /별로(였|예요|이에요|라[서고]|인 )/, 아깝다: /(돈|시간)[이은]? 아깝/ };
const SELF = /(다소|좀|조금|꽤|너무) 지루(한|할 수)/; // 그 작품이 지루하다고 한 말. "지루할 틈이 없다", "지루하다는 편견을 깬다", "자칫 지루할 수 있는 역사를 풀어낸다"는 뺀다. 걸린 문장을 모두 읽어 보고 정했다
const lines = []; let sentences = 0;
for (const t of all.values()) if (shown.has(t.id)) for (const model in t.ai) for (const s of t.ai[model]) {
  sentences++; const word = Object.keys(BAD).find((k) => BAD[k].test(s.text));
  if (word) lines.push({ word, id: t.id, name: t.name, ai: NAMES.indexOf(AI[model] ?? model), text: s.text, q: s.q, week: s.week });
}
const count = Object.fromEntries(Object.keys(BAD).map((k) => [k, lines.filter((l) => l.word === k).length])), slim = ({ word, ...l }) => l;
const real = lines.filter((l) => SELF.test(l.text)), nice = ['모아나', '주토피아', '모노노케 히메'].map((n) => lines.find((l) => l.name === n)).filter(Boolean);
const out = { week: D.week, from: D.from, weeks: older.length + 1, names: [...all.values()].filter((t) => shown.has(t.id)).length, sentences, hits: lines.length, count, real: real.map(slim), nice: nice.map(slim) };
console.log(JSON.stringify(out, null, 1)); if (process.argv.includes('--list')) for (const l of lines) console.log(SELF.test(l.text) ? '★' : '-', l.name, '|', l.text);
if (process.argv.includes('--save')) writeFileSync(at('data/never.json'), JSON.stringify(out, null, 1) + '\n');
