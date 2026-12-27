// 위키데이터(CC0)에서 출연자 · 등장인물 · 감독 · 지은이 · 명소 이름을 받아 data/facts.json에 둔다.
// 안 봐도 찾아보면 나오는 이름이다. 이름 목록(data/titles.json)을 고쳤을 때만 돌리면 된다.
//   node scripts/facts.mjs
// 공개 질의 서비스(https://query.wikidata.org)를 하나씩 차례로 묶어서 묻고, 429를 받으면 알려 준 시간만큼 쉰다.
// 위키데이터에 주연이 빠진 작품이 많아, 만들 때 Claude에게 물어 채운 이름(data/cast.txt)을 more 칸에 따로 둔다.
// 받은 것은 cache/facts/에 남겨 두어, 고르는 규칙만 고쳐 다시 돌릴 때는 묻지 않는다.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { GROUP, PLAIN, dropOf, famousList, parts } from './words.mjs';
import { root, isLink } from '../lib/match.js';

const at = (f) => new URL('../' + f, import.meta.url), read = (f) => JSON.parse(readFileSync(at(f), 'utf8'));
const titles = Object.values(read('data/titles.json')).filter((t) => t.name), drop = dropOf(read('data/not_words.json')), D = read('data/words.json');
const cast = famousList(readFileSync(at('data/cast.txt'), 'utf8'));
const said = new Map(D.titles.map((t) => [t.id, t.said]));
const sleep = (ms) => new Promise((done) => setTimeout(done, ms)), chunk = (list, n) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n));

mkdirSync(at('cache/facts/'), { recursive: true });
async function ask(query) {
  const file = at(`cache/facts/${createHash('sha1').update(query).digest('hex')}.json`);
  if (existsSync(file)) return JSON.parse(readFileSync(file, 'utf8'));
  for (let n = 1; ; n++) {
    const r = await fetch('https://query.wikidata.org/sparql', { method: 'POST', body: new URLSearchParams({ query }), headers: { accept: 'application/sparql-results+json', 'user-agent': 'names-bot/1.0 (small one-time batch) node' }, signal: AbortSignal.timeout(90e3) }).catch((e) => ({ ok: false, status: e.name }));
    if (r.ok) {
      const rows = (await r.json()).results.bindings.map((b) => Object.fromEntries(Object.entries(b).map(([k, v]) => [k, v.value.replace('http://www.wikidata.org/entity/', '')])));
      writeFileSync(file, JSON.stringify(rows)); await sleep(2500); return rows;
    }
    console.error('  위키데이터', r.status); if (n === 4 || r.status === 500) return []; // 500은 질의가 60초를 넘긴 것이라 다시 물어도 같다
    await sleep((Math.max(+r.headers?.get?.('retry-after') || 0, 30) + 5) * 1000);
  }
}

// ── 1. 이름이 똑같은 항목 찾기 ──
const quote = (s) => JSON.stringify(s) + '@ko', found = new Map();
const spell = (t) => [t.name, ...t.also, ...(t.region ? ['시', '군', '도', '섬', '현', '주'].map((x) => t.name + x) : [])]; // 발리 → 발리섬, 속초 → 속초시
for (const part of chunk([...new Set(titles.flatMap(spell))], 70)) {
  for (const r of await ask(`SELECT ?n ?item ?s (GROUP_CONCAT(DISTINCT ?tl; separator="|") AS ?types) WHERE { VALUES ?n { ${part.map(quote).join(' ')} } ?item rdfs:label|skos:altLabel ?n; wikibase:sitelinks ?s; wdt:P31 ?t. ?t rdfs:label ?tl. FILTER(lang(?tl) = "en") } GROUP BY ?n ?item ?s`)) (found.get(r.n) ?? found.set(r.n, []).get(r.n)).push({ q: r.item, s: +r.s, types: r.types });
}
const FILM = /film|movie/i, TV = /television|miniseries|web series|drama|show|program/i, COMIC = /manga|manhwa|comic|webtoon|anime|animated/i;
const TYPE = { 영화: [FILM], 드라마: [TV], 방송: [TV], 애니: [COMIC], 만화: [COMIC], 웹툰: [COMIC, TV, FILM], 책: [/literary|book|novel|written|poem|story|essay|fairy/i], 게임: [/game/i], 공연: [/musical|play|opera|dramatic|theat/i], 곳: [/city|town|county|district|province|country|state|island|region|municipality|capital|prefecture|metropol|commune/i], 축제: [/festival|event|carnival/i] };
const fits = new Map(titles.map((t) => { const seen = new Set(); return [t, spell(t).flatMap((n) => found.get(n) || []).filter((c) => TYPE[t.kind].some((re) => re.test(c.types)) && !/character/i.test(c.types) && !seen.has(c.q) && seen.add(c.q)).sort((a, b) => b.s - a.s).slice(0, 5)]; }));
console.log(`항목을 찾은 이름 ${[...fits.values()].filter((x) => x.length).length}/${titles.length}`);

// ── 2. 작품마다 사람과 등장인물 ──
const ROLE = { P161: '출연자', P175: '출연자', P371: '진행자', P674: '등장인물', P57: '감독', P50: '지은이', P170: '만든 사람', P58: '각본가', P725: '성우' };
const people = new Map(), put = (q, name, role, s) => { const list = people.get(q) ?? people.set(q, []).get(q), clean = name.replace(/\s*\([^)]*\)\s*/g, ' ').trim(); if (/[가-힣]{2}/.test(clean) && !/(목록|등장인물|제작|회사|스튜디오|드래곤)/.test(clean) && !list.some((x) => x.name === clean)) list.push({ name: clean, role, s }); };
const works = [...new Set(titles.filter((t) => GROUP[t.kind] !== '곳').flatMap((t) => fits.get(t).map((c) => c.q)))];
for (const part of chunk(works, 50)) {
  const values = `VALUES ?item { ${part.map((q) => 'wd:' + q).join(' ')} }`;
  for (const r of await ask(`SELECT ?item ?p ?l ?s WHERE { ${values} VALUES ?p { ${Object.keys(ROLE).map((p) => 'wdt:' + p).join(' ')} } ?item ?p ?x. ?x rdfs:label ?l; wikibase:sitelinks ?s. FILTER(lang(?l) = "ko") }`)) put(r.item, r.l, ROLE[r.p.split('/').at(-1)], +r.s);
  for (const r of await ask(`SELECT ?item ?l ?s WHERE { ${values} ?x wdt:P1441 ?item; rdfs:label ?l; wikibase:sitelinks ?s. FILTER(lang(?l) = "ko") }`)) put(r.item, r.l, '등장인물', +r.s); // 루피 → 원피스처럼 인물 쪽에 적힌 것
  console.log(`작품 항목 ${people.size}/${works.length}`);
}

// ── 3. 지역 안의 이름난 곳 ──
const SIGHT = /museum|palace|temple|shrine|church|cathedral|basilica|mosque|castle|fort|tower|bridge|park|garden|beach|mountain|volcano|island|lake|river|waterfall|cave|market|square|street|avenue|monument|memorial|statue|sculpture|landmark|tourist|archaeological|ruins|tomb|opera|zoo|aquarium|amusement|gate|\barch\b|\bhill\b|desert|reef|skyscraper|village|neighbou?rhood|quarter|canal|cemetery|shopping|hot spring|pagoda|Buddhist/i;
const NOT_SIGHT = /university|railway station|metro station|airport|stadium|arena|attack|accident|battleship|enterprise|power plant|school|organi[sz]ation|tournament|shooting|murder|massacre|disaster|newspaper|academy|prefecture|\bward\b|district of|province/i;
const regions = titles.filter((t) => t.region && fits.get(t).length), places = new Map(), nation = (t) => /sovereign state|\bcountry\b/i.test(fits.get(t)[0].types);
for (const t of regions) {
  const q = fits.get(t)[0].q;
  places.set(q, await ask(`SELECT DISTINCT ?x ?l ?s WHERE { { ?x wdt:P131 wd:${q} } UNION { ?x wdt:P131/wdt:P131 wd:${q} } ?x wikibase:sitelinks ?s; wdt:P625 ?c. FILTER(?s > 12) ?x rdfs:label ?l. FILTER(lang(?l) = "ko") } ORDER BY DESC(?s) LIMIT 60`));
  if (nation(t)) continue;
  const have = new Set(places.get(q).map((r) => r.x)); // 루브르는 파리 1구 안의 동네에 속해 세 단계 아래에 있다
  places.get(q).push(...(await ask(`SELECT DISTINCT ?x ?l ?s WHERE { ?x wdt:P131/wdt:P131/wdt:P131 wd:${q}; wikibase:sitelinks ?s; wdt:P625 ?c. FILTER(?s > 30) ?x rdfs:label ?l. FILTER(lang(?l) = "ko") } ORDER BY DESC(?s) LIMIT 40`)).filter((r) => !have.has(r.x)));
}
const typesOf = new Map(); // 곳의 종류는 따로 묻는다. 한 질의에 묶으면 60초를 넘긴다
for (const part of chunk([...new Set([...places.values()].flat().map((r) => r.x))], 200)) for (const r of await ask(`SELECT ?x ?tl WHERE { VALUES ?x { ${part.map((q) => 'wd:' + q).join(' ')} } ?x wdt:P31 ?t. ?t rdfs:label ?tl. FILTER(lang(?tl) = "en") }`)) typesOf.set(r.x, (typesOf.get(r.x) || '') + '|' + r.tl);
const lands = new Set(regions.filter(nation).map((t) => fits.get(t)[0].q)); // 나라에는 그 나라의 도시도 넣는다(이집트 → 카이로)
for (const [q, rows] of places) for (const r of rows) { const types = typesOf.get(r.x) || ''; if (SIGHT.test(types) && !NOT_SIGHT.test(types)) put(q, r.l.replace(/(?<=[가-힣]{2})시$/, ''), '명소', +r.s); else if (lands.has(q) && /big city|capital|port city|megacity/i.test(types)) put(q, r.l.replace(/시$/, ''), '명소', +r.s); }
console.log(`지역 ${places.size}곳, 곳 ${typesOf.size}`);

// ── 4. 고르기 ──
const many = new Map(); for (const [id, words] of said) for (const k in words) (many.get(k) ?? many.set(k, []).get(k)).push(id);
const WRONG = new Set(['시카고', 'SNL 코리아', '더 복서', '마더', '숨바꼭질', '목격자', '날개', '문명', '스파이더맨: 어크로스 더 유니버스', '햄릿', '장마', '인간의 조건', '돼지우리', '학교 가는 길']), ODD = new Set(['요제프 운임', '한동']); // 제목만 같은 다른 항목, 잘못 옮긴 이름. 아래 '눈으로 볼 것'을 읽고 적었다
const PERSON = new Set(['출연자', '진행자', '감독', '지은이', '만든 사람', '각본가', '성우']);
const usable = (t, x) => parts(x).filter((k) => !isLink(k) && !PLAIN.has(k) && ![k, root(k)].some((y) => drop[GROUP[t.kind]].has(y)) && !t.name.includes(k)
  && !((many.get(root(k)) || []).filter((id) => id !== t.id).length >= 2 && !(x.name === k && k.length >= 3) && !(PERSON.has(x.role) && (x.name === k || k.length >= 4)))); // 다른 이름 둘 넘게 두고도 하는 말이면 보통 낱말이다. 다만 "디카프리오"처럼 긴 사람 이름은 여러 작품에 나와도 이름이다
const facts = {}, thin = []; let picked = 0;
for (const t of titles) {
  const own = said.get(t.id) || {}, cands = fits.get(t).filter((c) => people.has(c.q)); if (!cands.length || WRONG.has(t.name)) { if (cast.get(t.name)?.length) facts[t.id] = { names: [] }; continue; }
  // 제목이 같은 작품이 여럿이면 AI 답에 나온 이름과 가장 많이 겹치는 항목을 고른다(괴물 = 봉준호, 존 카펜터가 아니다)
  const overlap = (c) => people.get(c.q).filter((x) => parts(x).some((w) => w.length > 2 && root(w) in own)).length;
  const best = cands.map((c) => [overlap(c), c.s, c]).sort((a, b) => b[0] - a[0] || b[1] - a[1]); if (best.length > 1 && best[0][2] !== cands[0]) { picked++; console.log(`  ${t.name}: ${best[0][2].q} (겹친 이름 ${best[0][0]})`); }
  const use = t.kind === '웹툰' || t.kind === '만화' || t.kind === '애니' ? best.filter((b, i) => i === 0 || b[0] > 0).slice(0, 3) : best.slice(0, 1); // 만화와 그 영상판은 함께 쓴다
  const ORDER = ['등장인물', '출연자', '진행자', '명소', '지은이', '감독', '만든 사람', '각본가', '성우'], names = [], seen = new Set();
  const rank = (x) => (['영화', '드라마', '방송'].includes(t.kind) && x.role === '출연자' ? -1 : ORDER.indexOf(x.role));
  for (const x of use.flatMap((b) => people.get(b[2].q)).sort((a, b) => rank(a) - rank(b) || b.s - a.s)) {
    const w = usable(t, x);
    if ((!w.length && !(PERSON.has(x.role) && x.name.includes(' '))) || seen.has(x.name) || ODD.has(x.name) || names.length >= 60) continue;
    seen.add(x.name); names.push([x.name, x.role, ...w]);
  }
  if (names.length && !best[0][0] && names.length < 4) thin.push(`${t.name}(${names.map((x) => x[0]).join(', ')})`);
  if (names.length || cast.get(t.name)?.length) facts[t.id] = { q: use[0][2].q, names };
}
for (const t of titles) if (facts[t.id]) { // 위키데이터에 없던 사람만 more에
  const have = new Set(facts[t.id].names.map((x) => x[0]));
  const more = (cast.get(t.name) || []).map((x) => x.match(/^(.+?)\((.+)\)$/)).filter(Boolean).map(([, name, role]) => ({ name: name.trim(), role })).filter((x) => !have.has(x.name) && have.add(x.name)).map((x) => [x.name, x.role, ...(x.name.length > 1 ? usable(t, x) : PLAIN.has(x.name) ? [] : [x.name])]).filter((x) => x.length > 2 || x[0].includes(' '));
  if (more.length) facts[t.id].more = more;
}
writeFileSync(at('data/facts.json'), '{\n' + Object.entries(facts).map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v)).join(',\n') + '\n}\n');
console.log(`이름 ${Object.keys(facts).length}개에 ${Object.values(facts).reduce((a, f) => a + f.names.length, 0)}개 · Claude에게 물어 채운 것 ${Object.values(facts).reduce((a, f) => a + (f.more?.length || 0), 0)}개 · 동명 가운데 다시 고른 것 ${picked}`);
if (thin.length) console.log('AI 답과 겹치는 이름이 없어 눈으로 볼 것: ' + thin.join(' / '));
