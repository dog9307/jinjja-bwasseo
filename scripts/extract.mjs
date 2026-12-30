// cache/answers.json(원본 답) + data/titles.json → data/words.json(화면이 쓰는 자료)
// 원본은 저장소에 넣지 않는다. 이번 주에 한 말은 짧은 문장과 원문 주소, 잰 주를 남기고, 지난 주에만 한 말은 문장 하나만 남긴다.
// node scripts/extract.mjs ["이름" ...]   이름을 주면 뽑힌 결과를 보여 준다.
// 처음에는 --first: cache/에 받아 둔 지난 주들(2026-12-13.json …)과 이번 주를 한꺼번에 쌓는다. 그 뒤로는 옵션 없이 새 주만 얹는다.
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { AI, NAMES, GROUP, clean, gather, combine, wordsOf, isUsual, dropOf, feelOf, famousList, extraList } from './words.mjs';
import { tokens } from '../lib/match.js';

const at = (f) => new URL('../' + f, import.meta.url);
const read = (f) => JSON.parse(readFileSync(at(f), 'utf8'));
const MIN_AI = 2;        // AI 두 곳은 말한 이름만 쪽을 만든다(유명한 장면을 물어 둔 이름은 한 곳)
const KEEP_WEEKS = 12;   // AI가 한 말은 이만큼 둔다. 이번 주에 안 한 말도 지난 열두 주 안에 했으면 지운다
const PROOF = 3, MANY = 4; // 말 하나에 싣는 근거 문장. 옮겨 싣는 원문을 줄이려고 셋까지만 싣되, AI 넷 넘게 똑같이 한 말은 나란히 보여 주려고 AI마다 하나씩 싣는다

const FIRST = process.argv.includes('--first'), file = 'cache/answers.json';
if (!existsSync(at(file))) { console.error(`${file}이 없습니다. 먼저 node scripts/fetch.mjs로 답을 받아 주세요.`); process.exit(1); }
const titles = read('data/titles.json'), plan = new Set(read('data/questions.json'));
const drop = dropOf(read('data/not_words.json')), famous = famousList(readFileSync(at('data/famous.txt'), 'utf8'));
for (const x of extraList(readFileSync(at('data/extra.txt'), 'utf8'), drop)) if (!famous.has(x.name)) famous.set(x.name, x.famous);
const old = existsSync(at('data/words.json')) && !FIRST ? read('data/words.json') : { titles: [] };

// ── 한 주의 답만 쓴다. 새 주를 다 받을 때까지는 지난 자료를 그대로 둔다 ──
const got = Object.values(read(file)), latest = got.filter((r) => plan.has(r.question.slug)).map((r) => r.week_start).sort().at(-1), all = got.filter((r) => r.week_start === latest);
const planned = all.filter((r) => plan.has(r.question.slug)).length;
if (planned < plan.size * 0.95) { console.log(`${latest ?? '이번'} 주 답이 아직 ${planned}/${plan.size}개입니다. 지난 자료(${old.week})를 그대로 둡니다.`); process.exit(0); }
const countOf = (list) => list.flatMap((r) => r.responses.filter((a) => a.response_text && AI[a.model_id])).length;
if (old.week === latest && countOf(all) <= (old.answers?.[latest] || 0)) { console.log(`${latest} 주 답 ${old.answers[latest]}개로 만든 자료가 이미 있습니다. 그대로 둡니다.`); process.exit(0); }

const now = gather(all, titles), weekNo = (week) => Math.round((Date.parse(week) - Date.parse('2026-01-04')) / 6048e5), LATEST = weekNo(latest);
const recent = (week) => LATEST - weekNo(week) < KEEP_WEEKS, alive = (who) => who.map((n) => (LATEST - n < KEEP_WEEKS ? n : 0)), heads = (who) => who.filter(Boolean).length;
const older = FIRST ? readdirSync(at('cache/')).map((f) => f.match(/^(\d{4}-\d\d-\d\d)\.json$/)?.[1]).filter((w) => w && w < latest && LATEST - weekNo(w) < KEEP_WEEKS).sort().reverse() : [];
const past = older.map((w) => gather(Object.values(read(`cache/${w}.json`)).filter((r) => r.week_start === w), titles)), merged = combine([now, ...past]);

// ── 주마다 모은 답의 수 ──
const answers = Object.fromEntries(Object.entries(old.answers || {}).filter(([w]) => recent(w)));
for (const [week, list] of [[latest, all], ...older.map((w) => [w, Object.values(read(`cache/${w}.json`)).filter((r) => r.week_start === w)])]) {
  answers[week] = Math.max(answers[week] || 0, countOf(list)); // 같은 주를 질문을 줄여 다시 받아도 많은 쪽을 둔다
}

// ── 화면에 보일 문장 고르기 ──
const cut = (s, n) => {
  if (s.length <= n) return s;
  const c = s.slice(0, n);
  return c.slice(0, Math.max(c.lastIndexOf(' '), n - 15)).replace(/[\s,·(—-]+$/, '') + '…';
};
const find = (s, key) => tokens(s).find((t) => t.key === key && !t.tail);
const around = (s, key) => { // 말이 뒤쪽에 있으면 앞을 줄인다. 자른 문장에도 그 말은 꼭 들어간다
  const i = find(s, key)?.at ?? 0;
  return cut(i > 50 ? '…' + s.slice(s.lastIndexOf(' ', i - 25) + 1) : s, 84);
};
// 문장의 한 마디만 따온 것이면 끊긴 자리를 "…"로 적는다. "《대탈출》은 세트와 세계관에 푹 빠지는 쪽," → "… 쪽…"
const tidy = (raw) => { const s = raw.replace(/^(특징|줄거리|내용|설명|소개|이유|추천 이유|선정 이유|한 줄 평|한줄평|포인트|매력|장점|의의|평가)\s*[:：]\s*(?=\S{2,}\s\S)/, ''), end = s.replace(/[\s,·&:–—-]+$/, ''); return end === s || isSentence(end) ? end : end + '…'; };
const isSentence = (s) => /(다|요|죠|까)[.!?”"')]*$/.test(s) && !/ · .* · /.test(s);
const tells = (s, name) => { const self = new Set(tokens(name).map((t) => t.key)); return tokens(s).filter((t) => !t.link && !t.tail && !self.has(t.key) && !/^\d+$/.test(t.key) && /[가-힣]/.test(t.word)).length >= 4; }; // 이름과 연도만 적힌 줄이 아니다
const names = (s) => (s.match(/[《〈<「『]/g) || []).length;
const safe = (s) => s.replace(/[.*+?^$()|[\]{}\\]/g, '\\$&');
const inList = (s, name) => new RegExp('(, |· ?)' + safe(name) + '(, | 등|와 |과 |·)|' + safe(name) + ', ?[가-힣]|(1위|2위|순위|시리즈) .*' + safe(name) + '.*(2위|3위|순이)').test(s); // "파리, 로마, 프라하가"처럼 늘어놓은 이름
// 순위와 집계를 옮긴 문장은 그 작품을 두고 한 말이 아니라 대표 문장으로 쓰지 않는다
const RANKED = /병원|진료|의료|은퇴|할인|사양|RAM|구독|초대합니다|최저가|예매|요금제|GenRank|집계|점유율|매출|추천 점수|티어|투표|PC방|자료(에|만으)|확인하기 어려|평점에 따라/;
function plainness(s, words, name, place) { // 그 이름만 두고 또박또박 말한 문장일수록 높다
  const shared = tokens(s.use).filter((t) => !t.link && words.get(t.key)?.ai.size >= 2).length;
  return Math.min(shared, 5) - Math.abs(s.use.length - 55) / 25 - (names(s.text) > 1 ? 2 : 0) - (s.use === s.text ? 0 : 1.5) - (inList(s.use, name) ? 3 : 0) - (s.text.includes(name) ? 0 : place ? 3 : 0.5) - (/[,&]\s*$|[^가-힣]·\s*-?$/.test(s.use) ? 1 : 0)
    - (/순위|[1-9]위|상위권/.test(s.text) ? 3 : 0) - (/추천|투표|다음|아래|목록|원하|고른다면|고르라면|보라면|조사|BEST|언급|꼽|상위|올라|등이|등은/.test(s.text) ? 1.5 : 0);
}

// 가장 자주 나온 겉모습에서 확실한 조사만 뗀다. "마을 · 사랑 · 바다"처럼 조사로 보이는 글자는 그대로 둔다.
const batchim = (c) => (c.charCodeAt(0) - 0xac00) % 28 > 0;
const JOSA = /^(이|가|은|는|을|를|의|도|과|와|에|에서|로|으로|까지|만|이나|나|처럼|보다|부터|인|이라는|이다|입니다|이에요|예요|하고|이고|이며)$/;
function faceOf(faces, key) {
  if (key === '칸영화제') return key;
  const list = Object.entries(faces).sort((a, b) => b[1] - a[1] || a[0].length - b[0].length).map((x) => x[0]);
  const top = list[0].replace(/(?<=[가-힣]{2})(이었습니다|입니다|이에요|예요|이며|이고|하는|되는|하며|하고|했습니다|합니다|해요|하기|한다|했던|적인|적이고|적으로)$/, '');
  const m = key[0] !== '!' && top.match(/^([가-힣]{2,}?)(에서|으로|은|는|을|를|의|과|와|에|이|가|(?<!으)로)$/);
  if (!m) return top;
  const end = batchim(m[1].at(-1)), fits = { 은: end, 는: !end, 을: end, 를: !end, 과: end, 와: !end, 이: end, 가: !end, 으로: end, 로: !end || m[1].at(-1) === '일' }[m[2]];
  if (fits === false) return top;
  const seen = list.some((x) => x !== top && (x === m[1] || (x.startsWith(m[1]) && JOSA.test(x.slice(m[1].length))))); // 조사 없이, 또는 다른 조사를 달고도 나왔다
  if (m[2] === '는' && /[하되보주가오리키지르기치내나드우추시쓰크두누이]$/.test(m[1]) && !seen) return top; // "바라보는"은 조사가 아니다
  if (/^(이|가|로|와|에|의|과)$/.test(m[2])) return seen ? m[1] : top; // "이시구로 · 하노이 · 오키나와"의 끝 글자는 조사가 아니다
  return m[1];
}

// 이름씨인가: 조사를 달고 나온 적이 있다. 이름쪽에 늘어놓을 말을 고를 때만 쓴다("꼽혔고 · 사로잡"은 늘어놓지 않는다)
const isNoun = (w, face, k) => k[0] !== '!' && !/^\d/.test(face) && !/들(이|은|을|의)?$/.test(face)
  && Object.keys(w.face).some((x) => x.startsWith(face) && /^(이|가|를|의|과|와|에서|에|로|으로|도)$/.test(x.slice(face.length)));

// ── 어디에나 붙이는 말 ──
const feel = feelOf(read('data/feel.json'));
const bare = (face, k) => face.replace(/(?<=[가-힣]{2})(이었습니다|입니다|이에요|예요|합니다|해요|되고|하고|하는|되는|적인|적으로)$/, '') || k;
function commonOf(list) { // 쌓아 둔 열두 주에서 센다. 문턱은 words.mjs의 usualOf와 같다
  const seen = { 이야기: new Map(), 게임: new Map(), 곳: new Map() }, size = { 이야기: 0, 게임: 0, 곳: 0 }, common = {};
  for (const t of list) {
    if (t.n < 3) continue;
    const g = GROUP[t.kind]; size[g]++;
    for (const [k, [proof, face, , who]] of Object.entries(t.said)) {
      const u = seen[g].get(k) ?? seen[g].set(k, { n: 0, bits: 0, faces: {}, best: null }).get(k), l = t.lines[proof[0]], v = -Math.abs(l[1].length - 60) + (isSentence(l[1]) ? 30 : 0) + (l[3] === latest ? 30 : 0) - (l[1].includes('…') ? 15 : 0);
      u.n++; who.forEach((x, i) => { if (x) u.bits |= 1 << i; }); u.faces[face] = (u.faces[face] || 0) + 1; if (!u.best || v > u.best.v) u.best = { v, l, name: t.name };
    }
  }
  for (const g in seen) common[g] = Object.fromEntries([...seen[g]].filter(([k, u]) => isUsual(u.n, size[g], g, k, feel) && !drop[g].has(k) && !drop.두루.has(k)).sort((a, b) => b[1].n - a[1].n)
    .map(([k, { n, bits, faces, best }]) => [k, [n, bare(Object.entries(faces).sort((a, b) => b[1] - a[1])[0][0], k), ...best.l, best.name, bits]])); // [이름 수, 겉모습, AI, 문장, 질문, 주, 이름, 말한 AI(비트)]
  return { common, size };
}

// ── 이름마다 정리 ──
const twice = new Map(); // 두 이름에 똑같이 실린 문장은 어느 쪽 이야기인지 몰라 대표 문장으로 쓰지 않는다
for (const t of merged.values()) for (const list of Object.values(t.ai)) for (const s of list) (twice.get(s.use) ?? twice.set(s.use, new Set()).get(s.use)).add(t.id);

const hitsOf = (from) => { const n = {}; for (const x of from) { const w = weekNo(x.slice(0, 10)); n[w] = (n[w] || 0) + 1; } return n; }; // 그 이름을 말한 AI 답이 주마다 몇 개였나
const out = [], STEADY = 4; // 새로 나온 말은 네 주는 쌓인 뒤에 고른다. 그 전에는 못 들은 말일 뿐 새 말이 아니다
const asked = new Set(past.flatMap((m) => [...m.values()].flatMap((t) => Object.values(t.ai).flat().map((s) => s.q)))); // 지난 주에도 물은 질문
const pastIds = past.map((m) => new Set([...m.values()].map((t) => t.id))); // 주마다 이야기된 이름
const whoOf = (list) => NAMES.map((_, i) => Math.max(0, ...list.filter((s) => s.ai === i).map((s) => weekNo(s.week)))); // AI마다 마지막으로 그 말을 한 주
for (const t of merged.values()) {
  const words = wordsOf({ ...t, name: [t.name, ...t.also].join(' ') }), self = new Set(tokens([t.name, ...t.also].join(' ')).map((x) => x.key));
  const lines = [], where = new Map();
  const put = (model, s, text) => {
    const id = model + (text || s.q + s.week);
    if (!where.has(id)) where.set(id, lines.push([NAMES.indexOf(AI[model]), text, s.q, s.week]) - 1);
    return where.get(id);
  };
  const talk = [];
  for (const [model, list] of Object.entries(t.ai)) {
    const whole = (s) => s.split('(').length === s.split(')').length && !/^[a-z,)&]/.test(s); // 괄호가 잘리지 않은 문장
    const own = list.filter((s) => whole(s.use) && !RANKED.test(s.use) && twice.get(s.use).size === 1), full = own.filter((s) => isSentence(s.use) && s.use.length >= 18);
    const fit = (full.length ? full : own.filter((s) => s.use.length >= 24)).filter((s) => tells(s.use, [t.name, ...t.also].join(' '))), fresh = fit.filter((s) => s.week === latest), good = fresh.length ? fresh : fit; // 이번 주에 한 말부터
    if (!good.length) continue;
    const place = GROUP[t.kind] === '곳', best = good.sort((a, b) => plainness(b, words, t.name, place) - plainness(a, words, t.name, place))[0];
    if (!isSentence(best.use) && (inList(best.use, t.name) || best.use.split(' · ').every((x) => x.length < 14))) continue; // "3위 · 모래시계 · SBS"는 말이 아니라 표다
    talk.push(put(model, best, cut(tidy(best.use), 110)));
  }
  // 말마다 근거 문장. 이미 실은 문장에 그 말이 있으면 그 문장을 쓰고, 새로 실을 때는 아직 근거가 없는 말이 많이 든 문장부터 싣는다. 옮겨 싣는 원문을 줄인다
  const said = {}, born = [], keysOf = (text) => new Set(tokens(text).filter((x) => !x.tail && words.has(x.key)).map((x) => x.key));
  const has = lines.map((l) => keysOf(l[1])), bare = new Set(words.keys());
  const proofFor = (model, k, list) => {
    const ai = NAMES.indexOf(AI[model]), old = lines.findIndex((l, i) => l[0] === ai && has[i].has(k) && list.some((s) => s.week === l[3])); if (old >= 0) return old;
    let best = null;
    for (const s of list.slice(0, 16)) {
      const text = around(tidy(s.use), k), keys = keysOf(text); if (!keys.has(k)) continue; // 한 문장에 다른 작품이 섞였으면 이 이름을 두고 한 마디(use)만 싣는다. 온 문장을 실으면 남의 말까지 근거가 된다
      const v = [...keys].filter((x) => bare.has(x)).length - text.length / 40 - (isSentence(s.use) ? 0 : 1); if (!best || v > best.v) best = { v, s, text, keys };
    }
    if (!best) return null;
    const n = put(model, best.s, best.text); has[n] ??= best.keys; return n;
  };
  const common = {}; // 누구나 쓰는 말이라 안 지우지만 AI도 그 이름을 두고 한 말 → 마지막으로 한 주
  for (const [k, w] of [...words].sort((a, b) => b[1].ai.size - a[1].ai.size)) {
    if (drop[GROUP[t.kind]].has(k)) { common[k] = Math.max(...[...w.ai.values()].flat().map((s) => weekNo(s.week))); continue; }
    const face = faceOf(w.face, k), who = [...w.ai].flatMap(([model, all]) => all.map((s) => ({ ai: NAMES.indexOf(AI[model]), week: s.week }))), seen = [];
    const already = (model) => lines.some((l, i) => l[0] === NAMES.indexOf(AI[model]) && has[i].has(k));
    for (const [model, all] of [...w.ai].sort((a, b) => already(b[0]) - already(a[0]))) { // 근거는 셋까지. 말한 AI는 다 센다
      const list = all.filter((x) => x.week === latest || (w.ai.size >= MANY && !all.some((y) => y.week === latest))), n = list.length && seen.length < (w.ai.size >= MANY ? 6 : PROOF) ? proofFor(model, k, list) : null; if (n !== null) seen.push(n);
    }
    if (!seen.length) for (const [model, all] of w.ai) { const n = proofFor(model, k, all); if (n !== null) { seen.push(n); break; } } // 이번 주에 한 말이 없으면 지난 주 문장 하나
    if (!seen.length) continue; seen.forEach((n) => has[n].forEach((x) => bare.delete(x)));
    said[k] = [seen, face, +isNoun(w, face, k), whoOf(who)]; if (who.every((x) => x.week === latest) && [...w.ai.values()].flat().some((s) => asked.has(s.q))) born.push(k); // 이번 주에 처음 나온 말
  }
  const beside = {}; // 여러 이름을 한 문장에서 말해 누구 이야기인지 모르는 말. 지우지는 않지만 "AI가 안 한 말"이라고도 하지 않는다 → 마지막으로 한 주
  for (const s of t.beside) for (const { key, link, tail } of tokens(s.text)) if (!link && !tail && /^!?[가-힣]{2,}$/.test(key) && !words.has(key) && !self.has(key)) beside[key] = Math.max(beside[key] || 0, weekNo(s.week));
  if (Object.keys(said).length < (famous.get(t.name)?.length ? 1 : talk.length ? 5 : 8)) continue; // 이름만 불리고 말한 것이 거의 없다
  out.push({ id: t.id, name: t.name, kind: t.kind, also: t.also.filter((a) => a !== t.name), who: whoOf(Object.entries(t.ai).flatMap(([m, list]) => list.map((s) => ({ ai: NAMES.indexOf(AI[m]), week: s.week })))), week: latest, hits: hitsOf(t.from), talk, said, common, beside, lines, ...(past.length >= STEADY - 1 && pastIds[0].has(t.id) ? { since: older[0], fresh: born.filter((k) => said[k][2] && heads(said[k][3]) >= 2).slice(0, 16) } : {}),
    ...(past.length >= STEADY - 1 && !pastIds.some((ids) => ids.has(t.id)) && Object.values(t.ai).flat().some((s) => asked.has(s.q)) ? { born: latest } : {}) }); // 지난 주에도 물은 질문에 처음 나온 이름
}

// ── 지난 자료와 견주기: 새로 지워지는 말, 이번 주 답에 안 나온 이름 ──
const before = new Map(old.titles.map((t) => [t.id, t])), listed = new Set(Object.values(titles).map((t) => t.id));
const both = (a, b) => a.map((n, i) => Math.max(n, b[i]));
const result = [];
for (const t of out) {
  const was = before.get(t.id);
  if (was) { t.who = both(t.who, alive(was.who)); for (const [w, n] of Object.entries(was.hits || {})) if (LATEST - w < KEEP_WEEKS) t.hits[w] = Math.max(t.hits[w] || 0, n); }
  t.n = heads(t.who); if (t.n < (famous.get(t.name)?.length >= 5 ? 1 : MIN_AI)) continue; // 유명한 장면을 따로 물어 둔 이름은 한 곳만 말했어도 쪽을 만든다
  before.delete(t.id);
  t.born = was ? was.born : old.week ? latest : t.born; // 이번 주에 처음 들어온 이름
  if (was && was.week < latest) {
    t.since = was.week;
    if (old.from && LATEST - weekNo(old.from) >= STEADY - 1) t.fresh = Object.entries(t.said).filter(([k, w]) => !(k in was.said) && w[2] && heads(w[3]) >= 2).slice(0, 16).map(([k]) => k);
  } else if (was?.fresh) { t.since = was.since; t.fresh = was.fresh; }
  if (was) for (const [k, n] of Object.entries(was.common || {})) if (LATEST - n < KEEP_WEEKS) t.common[k] = Math.max(t.common[k] || 0, n);
  if (was) for (const [k, n] of Object.entries(was.beside || {})) if (LATEST - n < KEEP_WEEKS && !t.said[k]) t.beside[k] = Math.max(t.beside[k] || 0, n);
  if (was) for (const [k, [proof, face, noun, who]] of Object.entries(was.said)) { // 지난 열두 주 안에 한 말을 근거 문장과 함께 이어 둔다
    if (k in t.said) { t.said[k][3] = both(t.said[k][3], alive(who)); continue; }
    const still = proof.map((i) => was.lines[i]).filter((l) => recent(l[3])).slice(0, 1);
    if (!still.length || drop[GROUP[t.kind]].has(k)) continue;
    t.said[k] = [still.map((l) => { const i = t.lines.findIndex((x) => x.every((v, n) => v === l[n])); return i >= 0 ? i : t.lines.push(l) - 1; }), face, noun, alive(who)];
  }
  result.push(t);
}
for (const t of before.values()) { // 이번 주 답에 안 나온 이름. 친구에게 보낸 링크가 끊기지 않게 쪽은 두고, 열두 주가 지난 근거만 뺀다
  if (!listed.has(t.id)) continue;
  const at = new Map(), lines = t.lines.filter((l, i) => recent(l[3]) && at.set(i, at.size)), keep = (list) => list.filter((i) => at.has(i)).map((i) => at.get(i));
  const said = Object.fromEntries(Object.entries(t.said).map(([k, [proof, face, noun, who]]) => [k, [keep(proof), face, noun, alive(who)]]).filter(([, w]) => w[0].length)), who = alive(t.who);
  result.push({ ...t, who, n: heads(who), hits: Object.fromEntries(Object.entries(t.hits || {}).filter(([w]) => LATEST - w < KEEP_WEEKS)), lines, talk: keep(t.talk), said, common: Object.fromEntries(Object.entries(t.common || {}).filter(([, n]) => LATEST - n < KEEP_WEEKS)), beside: Object.fromEntries(Object.entries(t.beside || {}).filter(([, n]) => LATEST - n < KEEP_WEEKS)), fresh: undefined });
}

const from = result.flatMap((t) => t.lines.map((l) => l[3])).sort()[0]; // 쌓아 둔 답 가운데 가장 이른 주
const { common, size } = commonOf(result);

// 실은 문장이 어느 질문의 답인지. 문장마다 붙는 원문 링크와 설명 쪽에 질문 글을 적는다. 잰 질문(data/measure.json)도 쓰니 지난 것도 남긴다
const asks = existsSync(at('data/asks.json')) ? read('data/asks.json') : {}, texts = Object.fromEntries([...all, ...older.flatMap((w) => Object.values(read(`cache/${w}.json`)))].map((r) => [r.question.slug, r.question.text]));
writeFileSync(at('data/asks.json'), JSON.stringify(Object.fromEntries([...new Set([...Object.keys(asks), ...result.flatMap((t) => t.lines.map((l) => l[2])), ...Object.values(common).flatMap((g) => Object.values(g).map((u) => u[4]))])].sort().map((q) => [q, texts[q] ?? asks[q]]).filter((x) => x[1])), null, 1) + '\n');
writeFileSync(at('data/words.json'), JSON.stringify({ week: latest, from, ai: NAMES, answers, size, usual: common, titles: result }));

const kb = Math.round(readFileSync(at('data/words.json')).length / 1024) + 'KB';
const by = (n) => result.filter((t) => t.n === n).length;
console.log(`이름 ${result.length}(여섯 곳 ${by(6)}, 두 곳 ${by(2)}) · 질문 ${all.length} · 쌓은 주 ${older.length + 1} · 어디에나 ${Object.entries(common).map(([g, u]) => g + Object.keys(u).length + '/' + size[g]).join(' ')} · ${kb}`);
console.log('빠진 이름:', Object.values(titles).filter((t) => t.name && !result.some((x) => x.id === t.id)).map((t) => t.name).join(', ') || '없음');
for (const name of process.argv.slice(2).filter((a) => !a.startsWith('--'))) {
  const t = result.find((x) => x.name === name); if (!t) continue;
  console.log(`\n## ${name} (${t.n}곳, 말 ${Object.keys(t.said).length})`);
  t.talk.forEach((i) => console.log('  ' + NAMES[t.lines[i][0]] + ': ' + t.lines[i][1]));
  console.log('  말:', Object.values(t.said).filter((w) => heads(w[3]) >= 2).slice(0, 40).map((w) => w[1] + heads(w[3])).join(' '));
}
