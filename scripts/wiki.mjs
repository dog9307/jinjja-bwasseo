// 한국어 위키백과에서 두 가지를 받아 data/wiki.json에 둔다. 안 본 사람이 찾아볼 만한 곳은 AI 말고 위키백과도 있다.
//   words  작품 글의 머리말과 줄거리에 나온 낱말(글은 옮기지 않고 낱말만). 이 말은 흐려진다
//   views  지난 이레 동안 많이 읽힌 작품 글의 조회수. 첫 화면의 "요즘 사람들이 많이 찾아본 작품"
//   node scripts/wiki.mjs          글이 바뀌었을 때나 이름 목록을 고쳤을 때
//   node scripts/wiki.mjs --views  조회수만(매일)
//   node scripts/wiki.mjs --words  받아 둔 글에서 낱말만 다시 뽑기
// 키가 필요 없는 공개 API다. 쉰 편씩 묶어 차례로 묻고, 받은 글은 cache/wiki/에 두어 다시 묻지 않는다.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { GROUP, PLAIN, dropOf } from './words.mjs';
import { root, tokens, isLink } from '../lib/match.js';

const at = (f) => new URL('../' + f, import.meta.url), read = (f) => JSON.parse(readFileSync(at(f), 'utf8'));
const titles = Object.values(read('data/titles.json')).filter((t) => t.name), facts = read('data/facts.json');
const old = existsSync(at('data/wiki.json')) ? read('data/wiki.json') : { pages: {}, words: {} };
const sleep = (ms) => new Promise((done) => setTimeout(done, ms)), chunk = (list, n) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n));

async function get(url) {
  for (let n = 1; ; n++) {
    const r = await fetch(url, { headers: { 'user-agent': 'words-bot/1.0 (small weekly batch) node' }, signal: AbortSignal.timeout(30e3) }).catch((e) => ({ ok: false, status: e.name }));
    if (r.ok) return r.json();
    if (r.status === 404 || n === 4) return null;
    await sleep((Math.max(+r.headers?.get?.('retry-after') || 0, 5 * n)) * 1000);
  }
}
const api = (host, props) => get(`https://${host}/w/api.php?` + new URLSearchParams({ format: 'json', formatversion: 2, maxlag: 5, ...props }));

// ── 1. 이름 → 위키백과 글 이름(위키데이터 항목 번호로 잇는다) ──
async function pagesOf() {
  const byQ = new Map(titles.filter((t) => facts[t.id]?.q).map((t) => [facts[t.id].q, t.id])), pages = {};
  for (const part of chunk([...byQ.keys()], 50)) {
    const r = await api('www.wikidata.org', { action: 'wbgetentities', ids: part.join('|'), props: 'sitelinks', sitefilter: 'kowiki' }); if (!r?.entities) throw Error('위키데이터가 답하지 않아 멈춤. 지난 자료는 그대로다');
    for (const [q, e] of Object.entries(r?.entities ?? {})) if (e.sitelinks?.kowiki) pages[byQ.get(q)] = e.sitelinks.kowiki.title;
    await sleep(300);
  }
  return pages;
}

// ── 2. 글에서 머리말과 줄거리만 ──
const PLOT = /^(줄거리|시놉시스|개요|내용|이야기|스토리|설정|배경|소개|등장인물|명소|관광|볼거리|관광지|지리|특징|게임플레이|게임 플레이|작품 소개|주요 내용|프로그램 소개|코너)$/;
// 위키 문법을 벗긴다. 틀 · 표 · 각주 · 그림은 버리고, 링크는 보이는 글만 남긴다
function plainOf(wiki) {
  let s = wiki.replace(/<!--[\s\S]*?-->/g, '').replace(/<ref[^>]*\/>/gi, '').replace(/<ref[\s\S]*?<\/ref>/gi, '').replace(/<(gallery|math|timeline|syntaxhighlight)[\s\S]*?<\/\1>/gi, '');
  for (let was = ''; was !== s;) { was = s; s = s.replace(/\{\{[^{}]*\}\}/g, ' ').replace(/\{\|(?:(?!\{\|)[\s\S])*?\|\}/g, ' '); }
  for (let was = ''; was !== s;) { was = s; s = s.replace(/\[\[(?:파일|그림|File|Image|분류|Category):[^[\]]*(?:\[\[[^[\]]*\]\][^[\]]*)*\]\]/gi, ' '); if (was === s) s = s.replace(/\[\[(?:[^[\]|]*\|)?([^[\]|]*)\]\]/g, '$1'); }
  return s.replace(/\[https?:\S+ ?([^\]]*)\]/g, '$1').replace(/<[^>]+>/g, ' ').replace(/'{2,}/g, '').replace(/&nbsp;/g, ' ');
}
function partsOf(text) {
  const out = []; let on = true, level = 0;
  for (const line of text.split('\n')) {
    const h = line.trim().match(/^(=+)\s*(.*?)\s*\1$/);
    if (h) { const n = h[1].length; if (PLOT.test(h[2])) { on = true; level = n; } else if (!level || n <= level) { on = false; level = 0; } continue; } // 아랫단 제목은 윗단을 따른다
    if (on && line.trim()) out.push(line.replace(/\([^)]*\)/g, ' '));
  }
  return out;
}
async function textsOf(pages) { // 글 이름 → 글. 한 번에 쉰 편씩 묻는다
  mkdirSync(at('cache/wiki/'), { recursive: true });
  const file = at('cache/wiki/pages.json'), have = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}, need = pages.filter((p) => !(p in have));
  for (const part of chunk(need, 50)) {
    const r = await api('ko.wikipedia.org', { action: 'query', prop: 'revisions', rvprop: 'content', rvslots: 'main', redirects: 1, titles: part.join('|') });
    if (!r?.query) throw Error('위키백과가 답하지 않아 멈춤. 받은 글은 cache에 남아 이어 받는다 ' + JSON.stringify(r?.error ?? null));
    const to = new Map([...(r.query.normalized ?? []), ...(r.query.redirects ?? [])].map((x) => [x.from, x.to])), got = new Map(r.query.pages.map((p) => [p.title, p.revisions?.[0]?.slots?.main?.content]));
    for (const p of part) { let name = p; for (let n = 0; to.has(name) && n < 3; n++) name = to.get(name); if (got.get(name)) have[p] = partsOf(plainOf(got.get(name))).join('\n'); }
    writeFileSync(file, JSON.stringify(have)); console.log(`글 ${Object.keys(have).length}/${pages.length}`); await sleep(6000);
  }
  return have;
}

// ── 3. 조회수: 하루에 가장 많이 읽힌 글 1,000개가 이레 치 ──
async function viewsOf(pages) {
  const spots = new Set(titles.filter((t) => t.kind === '곳').map((t) => t.id)), byPage = new Map(Object.entries(pages).map(([id, p]) => [p.replace(/ /g, '_'), id])), sum = {}; let from = '', to = '', got = 0;
  for (let back = 1; got < 7 && back < 10; back++) {
    const day = new Date(Date.now() - back * 864e5).toISOString().slice(0, 10);
    const r = await get(`https://wikimedia.org/api/rest_v1/metrics/pageviews/top/ko.wikipedia/all-access/${day.replace(/-/g, '/')}`); if (!r) { if (got) return null; continue; } // 어제 것은 아직 없을 수 있다. 가운데 날이 빠지면 지난 값을 둔다
    got++; from = day; to ||= day;
    for (const a of r.items[0].articles) { const id = byPage.get(a.article); if (id && !spots.has(id)) sum[id] = (sum[id] || 0) + a.views; }
  }
  return got === 7 ? { from, to, count: Object.fromEntries(Object.entries(sum).sort((a, b) => b[1] - a[1])) } : null; // 1,000위 안에 든 날만 더한 수. 글마다 따로 물으면 요청이 많아 막힌다
}

const onlyViews = process.argv.includes('--views'), onlyWords = process.argv.includes('--words'), pages = onlyViews || onlyWords ? old.pages : await pagesOf(); let words = old.words;
if (!onlyViews) {
  const kindOf = new Map(titles.map((t) => [t.id, t])), drop = dropOf(read('data/not_words.json')), bag = new Map(), many = new Map(), texts = await textsOf(Object.values(pages));
  for (const [id, page] of Object.entries(pages)) {
    const t = kindOf.get(id), seen = new Map(), text = texts[page] ?? '';
    for (const x of tokens(text)) if (!x.link && !isLink(x.word) && x.key.length >= 2 && !PLAIN.has(x.key) && !drop[GROUP[t.kind]].has(x.key) && !/^\d+$/.test(x.key) && !t.name.includes(x.key) && !/^!|다$|^[가-힣](은|는|한|인|던|을|를)$/.test(x.key)) seen.set(x.key, (seen.get(x.key) || 0) + 1);
    if (seen.size) bag.set(id, seen); for (const k of seen.keys()) many.set(k, (many.get(k) || 0) + 1);
  }
  const common = 4; // 다섯 편 넘는 글에 나오는 낱말은 그 작품만의 이야기가 아니다. 두 배로 늘리면 본 사람이 쓸 법한 줄이 더 흐려졌다(test/lines.mjs)
  words = Object.fromEntries([...bag].map(([id, seen]) => [id, [...seen.keys()].filter((k) => many.get(k) <= common).join(' ')]).filter(([, s]) => s));
  console.log(`글 ${Object.keys(pages).length}, 낱말을 뽑은 글 ${bag.size}, 낱말 ${Object.values(words).reduce((a, s) => a + s.split(' ').length, 0)}`);
}
const views = onlyWords ? old.views : await viewsOf(pages) ?? old.views; // 못 받으면 지난 값을 그대로 둔다. 화면에 날짜를 같이 적는다
writeFileSync(at('data/wiki.json'), JSON.stringify({ pages, views, words }) + '\n');
console.log(`조회수 ${views?.from} ~ ${views?.to}`, Object.entries(views?.count ?? {}).slice(0, 12).map(([id, v]) => `${id} ${v}`).join(', '));
