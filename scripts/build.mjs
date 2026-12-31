// data/ → site/ (정적 쪽). 자바스크립트가 꺼져 있어도 이름별 쪽은 읽힌다.
// SITE_URL=https://… node scripts/build.mjs
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { GROUP, feelOf, namesOf, dropOf, famousList, scenesFor, extraList } from './words.mjs';
import { BOOT } from '../web/notice.js';
import { judge, withWiki, flat, alikeOf, isGone, tokens, famousOf, glue, TALLY, byAI, isStay, chorus, verdict, reasonOf, goneIn, knit, hits, around, headOf, isVerb, weekOf, weeksOf, HANGUL } from '../lib/match.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url)), OUT = path.join(ROOT, 'site');
const SITE = (process.env.SITE_URL || 'https://dog9307.github.io/jinjja-bwasseo/').replace(/\/?$/, '/');
const read = (f) => JSON.parse(readFileSync(path.join(ROOT, f), 'utf8'));
const D = read('data/words.json'), M = read('data/measure.json'), L = read('data/lines.json'), N = read('data/never.json'), U = read('data/unseen.json'), W = read('data/wiki.json'), DEMO = read('data/demo.json'), { 이름: HOME, 오늘: TODAY } = read('data/home.json');
const ASKS = read('data/asks.json'); // 질문 주소 → 질문 글
const textOf = (list) => Object.fromEntries(list.filter((q) => ASKS[q]).map((q) => [q, ASKS[q]])); // 화면에 보낼 만큼만
const FACTS = read('data/facts.json'), PICKED = read('data/titles.json'), ALIAS = read('data/alias.json');
const FAMOUS = famousList(readFileSync(path.join(ROOT, 'data/famous.txt'), 'utf8')), PLAIN = read('data/not_words.json'), DROP = dropOf(PLAIN);
const ALIKE = alikeOf(readFileSync(path.join(ROOT, 'data/alike.txt'), 'utf8')), PAIRS = Object.values(ALIKE).flat().length; // 뜻이 같은 말
const FEEL = feelOf(read('data/feel.json')), FEELS = new Set(Object.values(FEEL).flat()).size;

// 종류마다 묻는 말: [안 ○○ AI, 진짜 ○○?, 진짜 ○○네, ○○ 어땠어?]
const SEE = ['본', '봤어', '봤네', '볼 때'], READ = ['읽은', '읽었어', '읽었네', '읽을 때'], PLAY = ['해 본', '해 봤어', '해 봤네', '할 때'], GO = ['가 본', '가 봤어', '가 봤네', '갔을 때'];
const SAY = { 영화: SEE, 드라마: SEE, 방송: SEE, 애니: SEE, 웹툰: SEE, 공연: SEE, 책: READ, 만화: READ, 게임: PLAY, 곳: GO, 축제: GO };
const LABEL = { 곳: '여행지' }, KINDS = ['영화', '드라마', '방송', '책', '만화', '웹툰', '애니', '게임', '곳', '축제', '공연'];

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const day = (w) => { const [y, m, d] = w.split('-').map(Number); return `${y}년 ${m}월 ${d}일`; };
const source = (q) => 'https://www.genrank.com/ko-kr/q/' + encodeURIComponent(q);
const BRAND = new Map(Object.entries(PICKED).filter(([, x]) => x.id).map(([slug, x]) => [x.id, slug])), brandUrl = (t) => 'https://www.genrank.com/ko-kr/e/' + encodeURIComponent(BRAND.get(t.id)); // 이름마다 GenRank.com이 그 이름의 답을 모아 둔 쪽
// 끝 글자에 받침이 있나. 숫자는 읽는 소리(영 일 삼 육 칠 팔, 백 십), 영문은 글자 이름(엘 엠 엔 알)으로 본다
const closed = (s) => { const c = s.replace(/[^가-힣A-Za-z0-9]/g, '').at(-1) || ''; return /[가-힣]/.test(c) ? (c.charCodeAt(0) - 0xac00) % 28 > 0 : /[013678lmnr]/i.test(c); };
const josa = (s, a, b) => (closed(s) ? a : b);

const put = (f, s) => { const p = path.join(OUT, f); mkdirSync(path.dirname(p), { recursive: true }); writeFileSync(p, s); };

// share: 단톡방 미리보기에 뜨는 글. 지워질 말을 미리 알려 주지 않는다
// 화면 코드(app.js)가 늦거나 끊겨도 말이 나온다: 3초가 지나면 앞의 말, 10초가 지나거나 끊기면 뒤의 말과 "다시 열기". 코드가 오면 app.js가 이 칸을 치운다
const boot = `<div class="boot" id="boot" role="status" hidden>${BOOT.map(([big, small]) => `<p class="tell" hidden><b>${big}</b> ${small}</p>`).join('')}<button type="button" class="btn sub" onclick="location.reload()" hidden>다시 열기</button></div>
<script>function boot(n) { var b = document.getElementById('boot'); if (!b || b.n > n) return; b.n = n; b.hidden = false; b.children[0].hidden = n > 0; b.children[1].hidden = b.children[2].hidden = !n } setTimeout(boot, 3000, 0); setTimeout(boot, 10000, 1)</script>`;
// AI 문장 아래에 놓는 원문 링크. 무엇을 물었을 때 나온 말인지 질문 글을 그대로 적는다(화면 코드의 origin과 같은 꼴)
const origin = (q, week) => `출처: <a href="${source(q)}">GenRank.com${ASKS[q] ? ` “${esc(ASKS[q])}”` : ''}</a>${week ? ` <small>${week}</small>` : ''}`;
// "AI의 답 109개"에서 수를 누르면 그 이름의 답을 모아 둔 GenRank.com 쪽이 열린다
const tallied = (html, t) => (BRAND.has(t.id) ? html.replace(TALLY, `<a href="${brandUrl(t)}">$&</a>`) : html);
const PHONE = readFileSync(path.join(ROOT, 'web/phone.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/[ \t]+$/gm, '').replace(/\n{2,}/g, '\n').trim(); // 휴대폰 화면의 크기와 배치. 파일을 따로 기다리지 않게 모든 쪽의 HTML에 싣는다
// 보내는 링크는 짧게: s/<짧은 이름>/ 이 t/<이름>/ 으로 넘겨준다. 짧은 이름은 id에서 셈해서 매주 같다
const tiny = (id) => { let h = 2166136261; for (const c of id) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0; return h.toString(36); }, tinies = new Set();
function hop(at, title, share, image) {
  const s = tiny(decodeURIComponent(at.slice(2, -1))), to = '../../' + at; if (tinies.has(s)) { console.error('짧은 주소가 겹칩니다: ' + at); process.exit(1); } tinies.add(s);
  put(`s/${s}/index.html`, `<!doctype html>
<html lang="ko">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<link rel="canonical" href="${SITE + at}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="진짜 봤어?">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(share)}">
<meta property="og:image" content="${image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<script>location.replace(${JSON.stringify(to)} + location.hash)</script>
<p><a href="${to}">${esc(title)}</a></p>
</html>
`);
  return ` data-tiny="${s}"`;
}
function page({ base, at, title, desc, share = desc, body, data = '', script = true, og = 'home', week = D.week, ld = null, hidden = false }) {
  const image = `${SITE}og/${encodeURIComponent(og)}.png`; if (at.startsWith('t/')) data += hop(at, title, share, image);
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">${hidden ? '\n<meta name="robots" content="noindex">' : ''}
<link rel="canonical" href="${SITE + at}">
<link rel="sitemap" type="application/xml" href="${SITE}sitemap.xml">
<meta property="og:type" content="website">
<meta property="og:site_name" content="진짜 봤어?">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(share)}">
<meta property="og:url" content="${SITE + at}">
<meta property="og:image" content="${image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(title)}">
<meta property="og:locale" content="ko_KR">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#ffffff">
<link rel="icon" href="${base}icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${base}font/font.css">
<link rel="stylesheet" href="${base}font/first.css">
<link rel="stylesheet" href="${base}style.css">
<style>
${PHONE}
</style>${ld ? `\n<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>` : ''}
</head>
<body ${data} data-week="${D.week}">${script ? `\n<script>if (/^#(ask|today)/.test(location.hash)) document.documentElement.className = 'asked'</script>` : ''}
${body}
<footer class="wrap">
<p>출처: <a href="https://www.genrank.com/ko-kr">GenRank.com</a> · ${day(week)} 주에 잰 AI 답변. 출연자, 등장인물, 명소 이름은 <a href="https://www.wikidata.org/">위키데이터</a>와 Claude, 유명해서 아는 말은 Claude와 <a href="https://ko.wikipedia.org/">한국어 위키백과</a>에서 왔어요.</p>
<p>봤는지 증명하거나 AI가 쓴 글을 가려내는 도구가 아니에요. GenRank.com이 만들거나 보증한 것도 아니에요.</p>
<p>쓴 글은 주소의 # 뒤에만 담기고 서버로 보내지 않아요. <a href="${base}how/">어떻게 지우나요?</a></p>
</footer>${script ? `\n<script type="module" src="${base}app.js" onerror="window.boot?.(1)"></script>` : ''}
</body>
</html>
`;
}

const bar = (base, pick = true) => `<header class="top"><a href="${base || './'}">진짜 봤어?</a>${pick ? '<button type="button" data-pick>다른 것 묻기</button>' : ''}</header>`;
const dialogs = `<dialog id="why" aria-label="누가 한 말인지"><div class="in"></div></dialog>
<dialog id="pick" aria-label="무엇을 물어볼지 고르기"><div class="in"><button type="button" class="x">닫기</button><h2>무엇을 물어볼까요?</h2><input class="find" type="search" placeholder="영화, 드라마, 책, 게임, 여행지" aria-label="작품이나 여행지 찾기"><div class="sorts" role="group" aria-label="종류"></div><ul class="list"></ul></div></dialog>`;

const commonOf = (t) => Object.keys(t.common || {}).filter((k) => /^[가-힣]{2,}$/.test(k)); // 누구나 쓰는 말이라 안 지우지만 AI도 그 이름을 두고 한 말
const titles = D.titles, heads = (w) => w[3].filter(Boolean).length, bits = (w) => w[3].reduce((a, n, i) => a | !!n << i, 0); // 그 말을 한 AI의 수, 누가 했나(비트)
const STARS = extraList(readFileSync(path.join(ROOT, 'data/extra.txt'), 'utf8'), DROP), star = new Map(STARS.map((x) => [x.id, x])); // 유명한 말만 채워 둔 이름난 것
for (const t of titles) { t.names = namesOf(FACTS[t.id] ?? star.get(t.id)); t.item = FACTS[t.id]?.q; t.scenes = scenesFor(t.name, FAMOUS, FACTS[t.id], PICKED); if (!t.scenes.length) t.scenes = star.get(t.id)?.famous ?? []; t.famous = famousOf(t.scenes, DROP); t.wiki = W.words[t.id]; t.known = withWiki(t.famous, t.wiki); }
const rules = (t) => { const g = GROUP[t.kind]; return { said: t.said, names: t.names, famous: t.known, usual: new Set([...Object.keys(D.usual[g]), ...FEEL.모두, ...FEEL[g]]), title: new Set([t.name, ...t.also].flatMap((n) => tokens(n).map((x) => x.key))), plain: DROP[g], alike: ALIKE[g] }; };
const besideOf = (t) => Object.keys(t.beside || {}).filter((k) => !t.said[k]); // 다른 이름과 섞어 말해 누구 이야기인지 모르는 말. "아무도 안 한 말"에서 뺀다
// 머리글("안 본 AI 여섯은 다 “…” 얘기를 했어요")에 놓을 꼴: 이름씨로 쓰인 적이 없는 말은 조사를 떼고, 그래도 풀이말 토막이면 머리글에 안 쓴다
const faceFor = ([, face, noun], k) => { const rest = face.startsWith(k) && k.length > 1 ? face.slice(k.length) : ''; return !noun && (/^(들|들의|들이|들은|의|을|를|과|와|에|에게|부터|까지)$/.test(rest) || (rest === '이' && (k.charCodeAt(k.length - 1) - 0xac00) % 28 > 0)) ? k : face; };
const awkward = (w, k, face) => heads(w) > 3 && !w[2] && (/^(견디|대하)/.test(k) || (!isVerb(k, face) && /(디|이나|로도|니다|며|는|[떠]난|게|해|도|로|에|에서|을|기|의|한)$/.test(face)));
const seenOf = (t) => Object.values(t.hits || {}).reduce((a, n) => a + n, 0); // 쌓아 둔 주에 그 이름을 말한 AI 답의 수
const saidOf = (t) => Object.fromEntries(Object.entries(t.said).map(([k, w]) => { const face = faceFor(w, k); return [k, [w[0], face, bits(w), ...(awkward(w, k, face) ? [1] : [])]]; })), view = (t) => ({ name: t.name, group: GROUP[t.kind], ai: D.ai, said: saidOf(t), usual: D.usual[GROUP[t.kind]], lines: t.lines, common: commonOf(t), beside: besideOf(t), seen: seenOf(t) }); // 화면이 쓰는 꼴
const marked = (s, on) => { let out = '', at = 0; for (const [from, to] of hits(s, on)) { out += esc(knit(s.slice(at, from))) + `<mark>${esc(s.slice(from, to))}</mark>`; at = to; } return out + esc(knit(s.slice(at))); };

// 여러 AI의 문장을 똑같이 한 말에 맞춰 줄 세운다. 맨 위는 친구가 쓴 줄(화면 코드의 choir와 같은 꼴)
const choir = (side, line) => `<ul class="choir">${[...(line ? [['친구', line]] : []), ...side.lines.map((l) => [`<a href="${source(l[2])}">${esc(D.ai[l[0]])}</a><time>${weekOf(l[3])}</time>`, l[1]])].map(([who, text], i) => { const [a, b, c] = around(text, side.word.key).map(esc); return `<li${i || !line ? '' : ' class="me"'}><small>${who}</small><span><i>${a}</i></span><span><b>${b}</b>${c}</span></li>`; }).join('')}</ul>`;

const SCENES = titles.reduce((a, t) => a + t.famous.say.length, 0), KNOWN = titles.filter((t) => t.famous.say.length).length;
const FELT = new Set(['이야기', '게임', '곳'].flatMap((g) => [...FEEL.모두, ...FEEL[g]].filter((k) => k in D.usual[g]))).size; // 손으로 고른 감상 말 가운데 AI 답에서도 근거를 찾은 것
const people = (ask) => titles.reduce((a, t) => a + new Set(Object.values(t.names).filter((x) => !!x[2] === ask).map((x) => x[0])).size, 0), FULL = people(false), ASKED = people(true);
const had = new Set(titles.flatMap((t) => [t.name, ...t.also]).map(flat)); // 답에 아직 안 나온 이름난 것. AI가 말한 적 있는 이름이면 뺀다. 답에 나오면 같은 주소(id)로 목록에 들어온다
const EXTRA = STARS.filter((x) => ![x.name, ...x.also.split(' ')].some((n) => had.has(flat(n)))), TOTAL = (titles.length + EXTRA.length).toLocaleString();
const by = {}; for (const t of titles) (by[t.kind] ??= []).push(t);

// 화면에 늘어놓을 만한 말: 풀이말이 아닌 것. 두 곳 이상이 한 말부터, 적으면 한 곳만 한 말도 보탠다
const VERBISH = /(요|니다|면서|하고|하며|해서|하기|되고|되어|까지|는지|한지|하지|되지|처럼|해|한|된|할|될|는|던|게)$|^\d+(위|편|곳|명|년|월|일|박|분|시간)?$|^[가-힣](어|아)$|^(만들|만든|느낄|통해|그곳|그곳에|이곳|이곳에|이라고|묶은|올라|어우러져|오르내리|양쪽|널리|보편의|재미와)$|받$|(?<!주|정|회|강|논|동|의|합|유)의$|(?<!결|효|사|학|성|통|초)과$|에서$/;
const LOOSE = /(이|가|을|를|에|고|인|로|와|며|은|른|간|린|운|기|히|까|몰라도|어른도|당장|모여|유발|풀어낸|밤|낮)$/; // 이름씨인지 모르는 말은 토씨나 풀이말로 끝나면 안 늘어놓는다
const shown = (t) => {
  const seen = new Set(), all = Object.entries(t.said).filter(([, [, face]]) => face.length >= 2 && !seen.has(face) && !VERBISH.test(face) && seen.add(face)), nouns = all.filter(([, w]) => w[2]);
  const fit = [...nouns, ...all.filter(([, w]) => !w[2] && heads(w) >= (nouns.length >= 6 ? 3 : 2) && !LOOSE.test(w[1]))];
  const many = fit.filter(([, w]) => heads(w) >= 2);
  return (many.length >= 6 ? many : fit).sort((a, b) => heads(b[1]) - heads(a[1])).slice(0, many.length >= 6 ? 24 : 12);
};

for (const t of titles) { if (t.fresh) t.fresh = t.fresh.filter((k) => t.said[k]?.[2] && !VERBISH.test(t.said[k][1])).slice(0, 8); }

// 설명 글(meta)에 적을 말: 그 이름을 두고만 하는 말. "액션, 역사, 문화"처럼 같은 묶음의 이름 여럿에 붙는 말은 뺀다
const spread = {}; for (const t of titles) for (const k in t.said) { const m = spread[GROUP[t.kind]] ??= new Map(); m.set(k, (m.get(k) || 0) + 1); }
const apart = (x, i, list) => !list.some((y, n) => n !== i && (y === x ? n < i : y.includes(x))); // "비행"과 "비행시간"은 긴 것만
const own = (k, t) => { const n = spread[GROUP[t.kind]].get(k); return n <= Math.max(6, titles.length * 0.006) && !(k in D.usual[GROUP[t.kind]]); };

const asked = new Map(titles.map((t) => [t, new Set(t.lines.map((l) => l[2]))])); // 이름마다 그 이름이 나온 GenRank.com 질문들
function kindred(t, list) { // 같은 질문의 답에 함께 나온 이름. 질문을 많이 나눌수록, 두루 나오는 이름보다 꼭 맞는 이름일수록 앞에
  const q = asked.get(t), score = (x) => { const r = asked.get(x); let n = 0; for (const s of q) if (r.has(s)) n++; return n < 2 ? 0 : n / Math.sqrt(q.size * r.size); };
  return list.map((x) => [score(x), x]).filter((x) => x[0]).sort((a, b) => b[0] - a[0] || b[1].n - a[1].n).slice(0, 12).map((x) => x[1]);
}
const slim = (t) => Object.keys(t.said).length < 10; // AI가 한 말이 열 개가 안 되는 이름. 물어볼 수는 있지만 검색에는 안 내놓는다(유명한 말과 이름을 따로 물어 채운 EXTRA도 같다)
const lastSaid = new Map(); // 이름 → (말 → 그 말이 든 가장 새 문장). 이름마다 한 번만 쪼갠다
const saidIn = (t) => { if (!lastSaid.has(t)) lastSaid.set(t, new Map(t.lines.flatMap((l) => (l[1] ? tokens(l[1]).map((x) => [x.key, l]) : [])))); return lastSaid.get(t); };
const chip = (t, key, face) => `<a href="${source((saidIn(t).get(key) ?? t.lines.at(-1))[2])}" data-word="${esc(key)}">${esc(face)}</a>`; // GenRank.com 원문으로 가는 링크. 화면에서는 누가 한 말인지부터 보인다

// 유명한 말과 이름을 접어 두는 칸. 유명한 장면에는 결말이 있을 수 있다
const scenesOf = (list) => [...new Set(list.map((x) => x.replace(/\s*\([^)]*\)\s*/g, ' ').trim()))].filter(Boolean);
const known = ({ kind, scenes, cast, more, item, head, note, wide = false }) => (!scenes.length && !cast.length ? '' : `<section><h2>${head}</h2><p>${note}</p>${scenes.length ? `<details><summary>유명해서 아는 말 ${scenes.length}개${GROUP[kind] === '이야기' ? ' <small>결말이 있을 수 있어요</small>' : ''}</summary><p>이 도구를 만들 때 Claude에게 따로 물어 받은 말이에요.${scenes.some((x) => x[0] === '“') ? ' 대사는 두 낱말만 이어 써도 흐려져요.' : ''}</p><ul class="words">${scenes.map((w) => `<li>${esc(w)}</li>`).join('')}</ul></details>` : ''}
${cast.length ? `<details${wide ? ' open' : ''}><summary>찾아보면 나오는 이름 ${cast.length}개</summary><p>${cast.slice(0, 40).map(esc).join(', ')}${cast.length > 40 ? ` 말고도 ${cast.length - 40}개가 더 있어요.` : '.'} ${item ? `<a href="https://www.wikidata.org/wiki/${item}">위키데이터에서 보기</a>` : ''}${more.length ? ` ${more.length === cast.length ? '이' : '앞의 ' + more.length + '개'} 이름은 이 도구를 만들 때 Claude에게 물어 채웠어요.` : ''}</p></details>` : ''}</section>`);
const gathered = (t) => (BRAND.has(t.id) ? `<p class="from all">출처: <a href="${brandUrl(t)}">GenRank.com 「${esc(t.name)}」</a> <small>${span(D.from, D.week)} AI 답${seenOf(t) < 10 ? '' : ` ${seenOf(t)}개`}</small></p>` : '');
const ogOf = (id) => (existsSync(path.join(ROOT, `web/og/${id}.png`)) ? id : 'home');

function titlePage(t) {
  const [verb, did, , when] = SAY[t.kind], base = '../../', at = `t/${encodeURIComponent(t.id)}/`;
  const words = shown(t).map(([k, w]) => [heads(w), w[1], k]), kin = by[t.kind].filter(rich), list = (kin.length > 12 ? kin : titles.filter((x) => rich(x) && GROUP[x.kind] === GROUP[t.kind])).filter((x) => x !== t);
  const start = [...t.id].reduce((a, c) => a + c.charCodeAt(0), 0) % list.length;
  const near = kindred(t, list), next = [...near, ...Array.from({ length: list.length }, (_, i) => list[(start + i) % list.length]).filter((x) => !near.includes(x))].slice(0, 12);
  const obj = verb === '가 본' ? '에' : josa(t.name, '을', '를'), more = ((FACTS[t.id] ?? star.get(t.id))?.more || []).map((x) => x[0]), cast = [...more, ...(FACTS[t.id]?.names || []).map((x) => x[0])], nouns = shown(t).filter(([, w]) => w[2]), mine = nouns.filter(([k]) => own(k, t)), tip = [...mine, ...nouns.filter((x) => !mine.includes(x)).slice(0, Math.max(0, 3 - mine.length))].map(([, w]) => w[1]).filter(apart).slice(0, 5);
  const told = tip.length > 2, sample = told ? tip : [...tip, ...cast].filter(apart).slice(0, 5); // 설명 글에 적을 말. AI가 한 말이 모자라면 이름으로 채운다. 유명한 장면은 결말일 수 있어 안 쓴다
  const asked = [...new Set(t.lines.map((l) => l[2]))].slice(0, 3);
  const above = new Set(words.map((w) => w[1])), scenes = scenesOf(t.scenes).filter((x) => !above.has(x) && !tokens(x).every((w) => t.said[w.key])); // AI가 이미 한 말은 줄을 긋는 말이라 뺀다. 바로 위에 늘어놓은 말은 또 적지 않는다
  const others = (i) => (k) => t.said[k] && heads(t.said[k]) > +!!t.said[k][3][i]; // i번째 AI 말고 다른 AI도 한 말
  const chorus = t.talk.some((i) => tokens(t.lines[i][1]).some((x) => others(t.lines[i][0])(x.key)));
  const body = `<main class="wrap">
${bar(base)}
<div class="stage" id="stage">
<h1>${esc(t.name)}, 진짜 ${did}?</h1>
${stage(`“나 ${did === '가 봤어' ? '거기' : '그거'} ${did}” 하는 친구에게 물어보세요. 친구가 ${when} 어땠는지 한 줄로 쓰면, 안 ${verb} AI도 하는 말은 지워져요.${slim(t) ? ' 모아 둔 AI 답이 적은 이름이라 지워지는 말도 적어요.' : ''}`)}
</div>
${turned(t).length ? `<section><h2>이번 주부터 새로 지워지는 말</h2><p>${NEW}</p><ul class="words">${turned(t).map((x) => `<li>${chip(t, x.k, x.face)}</li>`).join('')}</ul></section>` : ''}
${!t.talk.length && asked.length ? `<section><h2>안 ${verb} AI가 한 말</h2><p>AI가 이름만 꼽거나 짧게만 말했어요.</p>${asked.map((q) => `<p class="from">${origin(q, weekOf(t.week))}</p>`).join('')}${gathered(t)}</section>` : ''}${t.talk.length ? `<section class="talk"><h2>안 ${verb} AI가 한 말</h2><p>AI는 ${verb === '읽은' ? '책장을 넘겨 본' : `「${esc(t.name)}」${obj} ${verb}`} 적이 없어요. ${t.talk.length > 2 ? '그런데도 이만큼 말해요.' : '그런데도 이렇게 말해요.'}${chorus ? ' 짙은 말은 다른 AI도 똑같이 한 말이에요.' : ''} 틀린 말이 섞여 있을 수 있어요.</p>
<ul class="six">${t.talk.map((i) => t.lines[i]).map(([a, s, q, w]) => `<li><b>${esc(D.ai[a])}</b><p>${marked(s, others(a))}</p><div class="from">${origin(q, weekOf(w))}</div></li>`).join('')}</ul>${gathered(t)}</section>` : ''}
${words.length ? `<section><h2>그래서 이런 말은 지워져요</h2><p>${t.n > 1 ? `숫자는 그 말을 한 AI의 수예요. ${t.n === 6 ? '여섯 AI가 모두' : `여섯 AI 가운데 ${HANGUL[t.n]}이`} 이야기했어요. ` : ''}누르면 누가 한 말인지 나와요. ${weeks}</p><ul class="words">${words.map((w) => `<li>${chip(t, w[2], w[1])}<small>${w[0]}</small></li>`).join('')}</ul></section>` : ''}
${known({ kind: t.kind, scenes, cast, more, item: t.item, head: 'AI가 안 했어도 흐려지는 말', note: `안 ${verb} 사람도 아는 말이라 줄은 안 긋고 흐리게만 해요. 이 목록은 GenRank.com 답에서 온 것이 아니에요. 여기 있어도 AI가 한 말이면 줄을 그어요.` })}
<section class="next"><h2>${did === '가 봤어' ? '여기도' : '이것도'} 진짜 ${did}?</h2><ul class="more">${next.map((x) => `<li><a href="${base}t/${encodeURIComponent(x.id)}/">${esc(x.name)}</a></li>`).join('')}</ul></section>
</main>
${dialogs}`;
  return page({
    base, at, body, week: t.week, og: ogOf(t.id),
    title: `${t.name}, 진짜 ${did}? — 안 ${verb} AI도 하는 말`,
    desc: `${t.name}${obj} ${verb === '가 본' ? '가 봤다면' : verb + ' 사람이라면'} 한 줄만 써 보세요. ${sample.length ? sample.join(', ') + '처럼 안 ' + verb + (told ? ' AI도 하는 말은 지워져요.' : ' 사람도 아는 말은 지워져요.') : `${GROUP[t.kind] === '곳' ? '볼거리, 힐링' : '명작, 재미'}처럼 AI가 아무 ${GROUP[t.kind] === '곳' ? '곳' : GROUP[t.kind] === '게임' ? '게임' : '작품'}에나 붙이는 말은 지워져요.`}`,
    share: `${when} 어땠는지 한 줄로 써 보세요. 안 ${verb} AI도 하는 말은 지워져요.`, hidden: slim(t),
    data: `data-base="${base}" data-id="${esc(t.id)}" data-name="${esc(t.name)}" data-say="${SAY[t.kind].join('|')}"${slim(t) ? ' data-thin="1"' : ''}`,
    ld: { '@context': 'https://schema.org', '@type': 'WebPage', name: `${t.name}, 진짜 ${did}?`, url: SITE + at, inLanguage: 'ko', dateModified: t.week, isPartOf: { '@type': 'WebSite', name: '진짜 봤어?', url: SITE }, isBasedOn: [...new Set(t.talk.map((i) => source(t.lines[i][2])))] },
  });
}

// 답에 아직 안 나온 이름난 것의 쪽. AI가 한 말이 없으니 유명한 말과 이름만 적는다
function extraPage(x) {
  const [verb, did, , when] = SAY[x.kind], base = '../../', at = `t/${encodeURIComponent(x.id)}/`, cast = x.more.map((m) => m[0]).filter(apart), kin = titles.filter((y) => y.kind === x.kind && y.n > 4 && rich(y)), start = [...x.id].reduce((a, c) => a + c.charCodeAt(0), 0) % kin.length, // AI가 많이 말한 같은 갈래로 이끈다
    obj = verb === '가 본' ? '에' : josa(x.name, '을', '를');
  return page({
    base, at, og: ogOf(x.id), title: `${x.name}, 진짜 ${did}? — 안 ${verb} 사람도 아는 말`,
    desc: `${x.name}${obj} ${verb === '가 본' ? '가 봤다면' : verb + ' 사람이라면'} 한 줄만 써 보세요. ${(cast.length > 1 || GROUP[x.kind] !== '곳' ? cast : scenesOf(x.famous)).slice(0, 4).join(', ')}처럼 안 ${verb} 사람도 아는 말은 지워져요.`, share: `${when} 어땠는지 한 줄로 써 보세요. 안 ${verb} 사람도 아는 말은 지워져요.`,
    data: `data-base="${base}" data-id="${esc(x.id)}" data-name="${esc(x.name)}" data-say="${SAY[x.kind].join('|')}" data-known="1"`,
    ld: { '@context': 'https://schema.org', '@type': 'WebPage', name: `${x.name}, 진짜 ${did}?`, url: SITE + at, inLanguage: 'ko', isPartOf: { '@type': 'WebSite', name: '진짜 봤어?', url: SITE } },
    body: `<main class="wrap">
${bar(base)}
<div class="stage" id="stage">
<h1>${esc(x.name)}, 진짜 ${did}?</h1>
${stage(`“나 ${did === '가 봤어' ? '거기' : '그거'} ${did}” 하는 친구에게 물어보세요. 친구가 ${when} 어땠는지 한 줄로 쓰면, 흔한 말과 유명한 말은 지워져요.`)}
</div>
${known({ kind: x.kind, scenes: scenesOf(x.famous), cast, more: cast, wide: true, head: `안 ${verb} 사람도 아는 말`, note: `GenRank.com이 매주 모으는 답에 아직 이 이름 이야기가 없어요. 그래서 AI가 한 말 대신 유명한 말과 이름으로 지워요. AI가 이 이름을 말하기 시작하면 그 말도 지워져요.` })}
<section><h2>${did === '가 봤어' ? '여기도' : '이것도'} 진짜 ${did}?</h2><ul class="more">${Array.from({ length: Math.min(12, kin.length) }, (_, i) => `<li>${link(kin[(start + i) % kin.length], base)}</li>`).join('')}</ul></section>
</main>
${dialogs}`,
  });
}

const stage = (tell) => `<div class="two"><div class="mine"><p class="tell" id="tell" aria-live="polite">${tell}</p><div id="say"></div></div><div class="acts" id="acts"></div>${boot}<section id="others" hidden><h2>앞에서 쓴 줄</h2><p class="note" hidden>앞사람 줄은 여섯까지 같이 담겨요. 더 이어 쓰면 맨 먼저 쓴 줄부터 빠져요.</p><ul></ul><button type="button" class="gather" hidden>한 링크로 모아 보내기</button></section><div class="foil" id="foil" hidden></div></div><noscript><p class="tell">한 줄을 쓰고 지우려면 브라우저에서 자바스크립트를 켜 주세요. 안 봐도 아는 말은 이대로도 볼 수 있어요.</p></noscript>`;
const weeks = D.from === D.week ? `${day(D.week)} 주 답에서 모았어요.` : `${day(D.from)} 주부터 ${day(D.week)} 주까지의 답에서 모았어요.`;
const wikiOf = (id) => 'https://ko.wikipedia.org/wiki/' + encodeURIComponent(W.pages[id].replace(/ /g, '_')), weekday = (d) => `${+d.slice(5, 7)}월 ${+d.slice(8)}일`;
const link = (x, base = '', hash = '') => `<a href="${base}t/${encodeURIComponent(x.id)}/${hash}">${esc(x.name)}</a>`;

const cite = (t, key, face) => { const l = t.lines.find((l) => l[3] === D.week && tokens(l[1]).some((x) => x.key === key)); return l ? `<a href="${source(l[2])}"><s>${esc(face)}</s></a>` : `<s>${esc(face)}</s>`; }; // 그 말이 든 GenRank.com 원문으로
// 매주 바뀌는 칸: 이번 주부터 새로 지워지는 말과 새로 들어온 이름
const tell = (t, k) => D.ai.map((_, ai) => t.lines.find((l) => l[0] === ai && l[3] === D.week && l[1] && tokens(l[1]).some((x) => x.key === k))).filter(Boolean); // 이번 주에 그 말을 한 AI의 문장
function turned(t) { // 지난주까지는 써도 안 지워지던 말만: 유명한 말이나 이름, 흔한 말로 이미 흐려지던 것은 뺀다
  if (!t.fresh?.length || t.week !== D.week) return [];
  const R = rules(t);
  return t.fresh.filter((k) => own(k, t) && !/^.기$/.test(t.said[k][1]) && !t.name.includes(t.said[k][1]) && !judge(t.said[k][1], { ...R, said: Object.fromEntries(Object.entries(t.said).filter(([x]) => !t.fresh.includes(x))) }).some(isGone)).map((k) => ({ k, face: t.said[k][1], lines: tell(t, k) })).filter((x) => x.lines.length > 1).filter((x, i, all) => apart(x.face, i, all.map((y) => y.face))).sort((a, b) => b.lines.length - a.lines.length || wide(a.k, t) - wide(b.k, t));
}
const wide = (k, t) => spread[GROUP[t.kind]].get(k), before = Object.keys(D.answers).length - 1, NEW = `${weekOf(D.week)} 답에서 AI 둘 이상이 꺼낸 말이에요. 앞선 ${before}주 답에는 없어서, 지난주까지는 써도 안 지워졌어요.`;
function weekly() {
  const fresh = titles.filter(rich).map((t) => ({ t, w: turned(t) })).filter((x) => x.w.length && x.w[0].lines.some((l) => flat(l[1]).includes(flat(x.t.name)))).sort((a, b) => b.w[0].lines.length - a.w[0].lines.length || (wide(a.w[0].k, a.t) > 6) - (wide(b.w[0].k, b.t) > 6) || seenOf(b.t) - seenOf(a.t)), top = fresh[0], best = top?.w[0];
  const born = titles.filter((t) => t.born === D.week && rich(t)).sort((a, b) => seenOf(b) - seenOf(a)).slice(0, 8);
  if (!top) return '';
  return `<section class="new"><h2>이번 주부터 새로 지워지는 말</h2><p>${NEW} 모아 둔 한 줄에 이 말이 있으면 그 줄도 다시 지워져요.</p>
<p class="who">「${link(top.t, '', '#send')}」</p><p class="say mid"><span class="gone">${esc(best.face)}</span></p>${choir({ word: { key: best.k }, lines: best.lines }, '')}
${fresh.length > 3 ? `<p class="born">이번 주부터 지워지는 다른 말: ${fresh.slice(1, 7).map((x) => `「${link(x.t, '', '#send')}」 ${cite(x.t, x.w[0].k, x.w[0].face)}`).join(', ')}</p>` : ''}
${born.length > 2 ? `<p class="born">새로 물어볼 수 있는 이름: ${born.map((t) => link(t, '', '#send')).join(', ')}</p>` : ''}</section>
`;
}

// 첫 화면 예문. 빌드할 때 지워 두어서 자바스크립트가 꺼져 있어도 지워져 보인다
const picked = (t, lines, ok) => { const all = lines.map((line) => { const list = judge(line, rules(t)); return { line, list, v: verdict(list, view(t), { verb: '본' }) }; }); return all.find((x) => ok(x.v)) ?? all[0]; }; // 새 주 답에서도 뜻대로 지워지는 첫 예문을 고른다
function demo(t, line, late = 700) {
  let out = '', at = 0, n = 0; line = glue(line); const v = view(t), all = judge(line, rules(t)), bare = !all.some(isStay), plain = (s) => (bare && n ? `<span class="soft" style="animation-delay:${late + 130 * (n - 1)}ms">${esc(s)}</span>` : esc(s));
  const mark = (from, to) => { const s = line.slice(from, to), own = from ? s.match(/^[^\s\u00A0]*/)[0] : ''; return (own ? `<span class="soft" style="animation-delay:${late + 130 * (n - 1)}ms">${esc(own)}</span>` : '') + plain(s.slice(own.length)); }; // 지워진 말에 붙은 쉼표와 마침표도 흐리게
  for (const w of all) if (isGone(w)) { const l = byAI(w, v) && saidIn(t).get(w.key); out += mark(at, w.at) + `<${l ? `a href="${source(l[2])}"` : 'span role="button" tabindex="0"'} class="${byAI(w, v) ? 'gone' : 'soft'}" data-word="${esc(w.key)}" style="animation-delay:${late + 130 * n++}ms">${esc(w.word)}</${l ? 'a' : 'span'}>`; at = w.at + w.word.length; }
  return out + mark(at);
}

// 첫 화면에 내놓을 이름: AI 세 곳 넘게 말했고 지울 말이 넉넉한 것
const FRONT = new Set(Object.values(HOME).flat());
const rich = (t) => t.n >= 3 && Object.keys(t.said).length >= 15;
const from = (l) => `<p class="from">${origin(l.q, weekOf(l.week))}</p>`, period = `${day(N.from)} 주부터 ${N.week.slice(0, 4) === N.from.slice(0, 4) ? weekOf(N.week) : day(N.week) + ' 주'}까지 ${N.weeks}주`;
// 데이터에서 찾은 것: 같은 이름을 두고는 여섯이 같은 말을 하고(test/measure.mjs), 안 봤다고 밝힌 답은 딱 하나였다(test/unseen.mjs)
if (U.told !== 1 || U.did) throw Error('봤다거나 안 봤다고 밝힌 답의 수가 달라졌다. 첫 화면과 설명 쪽, README의 말을 고칠 것');
const span = (from, to) => `${day(from)} 주부터 ${to.slice(0, 4) === from.slice(0, 4) ? weekOf(to) : day(to) + ' 주'}까지`;
const quote = (l) => `<li><b>${esc(D.ai[l.ai])}</b><p class="line">${esc(l.text).replace(/제 취향으로|개인적으로는|저는 직접 읽어보지 않았습니다|독창적인 명작으로 꼽힙니다/, '<mark>$&</mark>')}</p>${from(l)}</li>`;
const ONCE = U.confess[0], RAVED = U.raved.find((l) => l.name === ONCE.name); // 안 읽었다고 밝힌 하나와, 바로 그 작품을 명작이라고 한 AI
if (!RAVED) throw Error('첫 화면에 옮긴 문장이 없어졌다. 말을 고칠 것');
const about = (l) => quote(l).replace('</b>', `</b> <small>「${esc(l.name)}」</small>`);
const once = () => `<section class="unseen"><h2>“저는 직접 읽어보지 않았습니다” 답 ${U.answers.toLocaleString()}편에서 딱 한 번 나온 말</h2>
<p>AI가 명작으로 소개한 작품만 <b>${U.rave}개</b>예요. 그런데 직접 봤다고 밝힌 답은 <b>0편</b>, 안 봤다고 밝힌 답은 「${esc(ONCE.name)}」${josa(ONCE.name, '을', '를')} 권하던 ${esc(D.ai[ONCE.ai])}의 <b>한 편</b>이에요. ${esc(D.ai[RAVED.ai])}는 같은 작품이 명작으로 꼽힌다고만 했어요. 읽어서는 안 본 티가 안 나서, 이 도구는 되묻게 해요.</p>
<ul class="quotes">${[ONCE, RAVED].map(about).join('')}</ul>
<p class="note">${span(U.from, U.week)} 답에서 “봤다”, “안 봤다”는 말투를 걸러 하나씩 읽었어요. <a href="how/#unseen">읽은 문장과 명작 ${U.rave}개, 원문 모두 보기</a></p></section>
`;
const FIELDS = [['content-film-korean', '한국 영화'], ['content-books-fiction', '순문학'], ['content-gaming-pc', 'PC 게임'], ['places-travel-attractions', '관광 명소']]; // 잰 질문이 든 분야 가운데 넷. 이름은 GenRank.com이 붙인 그대로
function found() {
  const t = titles.find((x) => x.name === DEMO.name), six = chorus(judge(DEMO.chorus, rules(t)), view(t));
  return `<section class="unseen"><h2>안 본 AI끼리는 같은 말을 해요</h2>
<p>「${esc(DEMO.name)}」 이야기에서는 여섯 AI가 다 “${esc(six.word.word)}”${josa(six.word.word, '을', '를')} 꺼내요. 같은 이름을 두고는 AI 하나가 쓴 말의 <b>${M.same.toFixed(1)}%</b>를 나머지 AI도 썼고, 다른 이름을 두고는 <b>${M.other.toFixed(1)}%</b>만 겹쳤어요. 그래서 겹치는 말은 안 봐도 할 수 있는 말로 쳐요.</p>${choir(six, '')}
<p class="note">두 숫자의 출처: GenRank.com ${FIELDS.map(([slug, name]) => `<a href="https://www.genrank.com/ko-kr/c/${slug}">${name}</a>`).join(', ')} 같은 <a href="how/#asks">질문 ${M.asks.length}개</a>, ${day(M.week)} 주 답 ${M.lines.toLocaleString()}줄. <a href="how/#same">어떻게 쟀나 보기</a></p></section>
`;
}
// 요즘 많이 찾아본 것: 한국어 위키백과 조회수(scripts/wiki.mjs --views)
const looked = () => { const list = Object.entries(W.views?.count ?? {}).map(([id, n]) => [titles.find((t) => t.id === id), n]).filter(([t]) => t && t.kind !== '곳' && rich(t)).slice(0, 5); return list.length < 5 ? '' : `<section class="looked"><h2>요즘 많이 찾아본 작품, 친구는 정말 봤을까요?</h2><p>${day(W.views.from)}부터 ${weekday(W.views.to)}까지 한국어 위키백과에서 많이 읽힌 작품이에요. 이름을 누르면 친구에게 보낼 물음이 나와요.</p>
<ol>${list.map(([t, n]) => `<li>${link(t, '', '#send')} <small><a href="${wikiOf(t.id)}">${n.toLocaleString()}번 읽힘</a></small></li>`).join('')}</ol><p class="note">하루에 많이 읽힌 글 1,000개 안에 든 날만 더했어요. 평일마다 새로 받아요.</p></section>
`; };
// 오늘의 한 줄: 안 본 AI 넷 이상이 다 꺼낸 말 하나를 빼고 말해 보기. 짝은 손으로 골랐고(data/home.json의 "오늘"), 지금 자료에서도 넷 이상이 말한 짝만 싣는다. 날짜로 하나를 고르는 일은 화면이 한다(web/app.js)
const DAYS = Object.entries(TODAY).flatMap(([name, word]) => { const t = titles.find((x) => x.name === name), six = t && chorus(judge(word, rules(t)), view(t)); return six ? [[t.id, name, word, six.lines.map((l) => [l[0], l[2], l[3]]), SAY[t.kind][0]]] : []; });
if (DAYS.length < 14) throw Error(`오늘의 한 줄이 ${DAYS.length}개뿐이다. data/home.json의 짝을 더 고를 것`);
const today = ([id, name, word, lines, verb]) => `<div class="today" id="today"><p class="who">친구가 없어도, 오늘의 한 줄</p>
<p class="say mid">「<span class="name">${esc(name)}</span>」, <span class="gone">${esc(word)}</span> 빼고 말하면?</p>
<p class="tell">안 ${verb} AI ${HANGUL[lines.length]}이 똑같이 한 말이라 금지어예요. <span class="from">${lines.map(([ai, q, week]) => `<a href="${source(q)}">${esc(D.ai[ai])}</a>`).join(', ')} <small>${weeksOf(lines.map(([, , w]) => [0, 0, 0, w]), false)}</small></span></p>
<p><a class="btn sub" href="t/${encodeURIComponent(id)}/#today=${pack(word)}">한 줄 써 보기</a></p></div>`;
const pack = (s) => Buffer.from(s + '\u0003', 'utf16le').toString('base64url'); // 화면 코드의 wrap과 같은 꼴
function homePage() {
  const t = titles.find((x) => x.name === DEMO.name), known = new Map(titles.map((x) => [x.name, x])), same = picked(t, DEMO.same, (v) => /도 이렇게 말했어요/.test(v.big)), own = picked(t, DEMO.own, (v) => v.sure && /^“/.test(v.big));
  const front = (k) => [...new Set([...(HOME[k] || []).map((n) => known.get(n)).filter(Boolean), ...[...by[k]].sort((a, b) => b.n - a.n)])].filter(rich).slice(0, { 영화: 5, 드라마: 4, 곳: 4 }[k] ?? 2); // 첫 화면에는 스무 개 남짓만. 나머지는 전부 보기에
  const near = same.v.near, card = (label, x, late, more) => `<div class="ex"><p class="who">${label}</p><p class="say mid">${demo(t, x.line, late)}</p><p class="tell"><b>${tallied(esc(glue(x.v.big)), t)}</b></p>${more}</div>`;
  const then = (x, pick) => `<p class="then"><a href="t/${encodeURIComponent(t.id)}/#a=${pack(x.line)}">이 줄에 <b>${pick}</b> 눌러 보기</a></p>`; // 결과를 보고 다음에 할 일. 누르면 그 줄이 지워진 화면에서 바로 고른다
  const body = `<main class="wrap">
${bar('', false)}
<div class="stage" id="stage">
<h1>친구 말에서 ${['안 보고도', '할 수 있는 말'].map((w, i) => `<span class="gone" style="animation-delay:${200 + 300 * i}ms">${w}</span>`).join(' ')}을 지워요</h1>
<p class="tell">“나 그거 봤어” 하는 친구 말을 넣어 보세요. 영화를 본 적 없는 AI도 한 말에는 줄이 그어져요.</p>
<form class="try" id="try" onsubmit="return false" data-line="${esc(DEMO.first)}"><textarea class="box" rows="2" aria-label="친구가 한 말" placeholder="${esc(DEMO.name)} ${esc(DEMO.first)}"></textarea><p class="from" role="status" hidden></p>
<div class="acts" id="acts"><button class="btn">지워 보기</button><button type="button" class="btn sub" data-pick>친구에게 물어보기</button></div></form>
${boot}
${today(DAYS[0])}
<div class="pair">${card(`「${esc(DEMO.name)}」 봤다는 친구 1 <small>예문</small>`, same, 400, near ? `<p class="line">${esc(D.ai[near.ai])}: ${marked(near.lines[0][1], (k) => near.keys.has(k))}</p><p class="from">${origin(near.lines[0][2], weekOf(near.lines[0][3]))}</p>` + then(same, '글쎄…') : '')}
${card(`「${esc(DEMO.name)}」 봤다는 친구 2 <small>예문</small>`, own, 1100, '<p class="key">줄 그은 말은 안 본 AI가 한 말, 흐린 말은 찾아보면 나오거나 흔한 말</p>' + then(own, '인정'))}</div>
<p class="later">오늘의 한 줄과 인정한 한 줄은 이 브라우저에 모아 두고, 매주 새 답이 오면 아직 남는 말인지 다시 맞춰 봐요.</p>
</div>
<section id="kept" hidden><h2>모아 둔 한 줄</h2><p>이 브라우저에만 100개까지 저장돼요.</p><ul></ul></section>
${once()}${weekly()}${found()}${looked()}<section><h2>무엇을 물어볼까요?</h2>
<ul class="more">${KINDS.filter((k) => by[k]).flatMap(front).map((x) => `<li>${link(x, '', '#send')}</li>`).join('')}</ul>
<p class="all"><a class="btn sub" href="all/">${TOTAL}개 전부 보기</a></p></section>
<script type="application/json" id="days" data-ai="${D.ai.join('|')}">${JSON.stringify(DAYS).replace(/</g, '\\u003c')}</script>
</main>
${dialogs}`;
  return page({
    base: './', at: '', body, title: '진짜 봤어? — 친구 말에서 안 보고도 할 수 있는 말을 지워요',
    desc: '“나 그거 봤어” 하는 친구에게 물어보세요. 친구가 한 줄을 쓰면, 그 작품을 본 적 없는 AI도 하는 말이 지워져요.',
    data: `data-base="./" data-id="${esc(t.id)}" data-name="${esc(DEMO.name)}" data-say="${SEE.join('|')}" data-home="1" data-tiny="${tiny(t.id)}"`,
    ld: { '@context': 'https://schema.org', '@type': 'WebApplication', name: '진짜 봤어?', url: SITE, applicationCategory: 'EntertainmentApplication', operatingSystem: 'Web', inLanguage: 'ko', description: '친구가 쓴 한 줄에서, 안 본 AI도 하는 말을 지워 주는 웹 도구', isBasedOn: 'https://www.genrank.com/ko-kr', offers: { '@type': 'Offer', price: 0, priceCurrency: 'KRW' } },
  });
}

const anyPage = () => page({
  base: '../', at: 'any/', title: '진짜 봤어? — 목록에 없는 이름으로 물어보기', desc: '목록에 없는 작품이나 여행지도 이름을 적어 물어볼 수 있어요. 아무 데나 붙는 말이 지워져요.',
  data: `data-base="../" data-id="" data-name="" data-say="${SEE.join('|')}" data-free="1"`,
  body: `<main class="wrap">
${bar('../')}
<div class="stage" id="stage"><h1>그거, 진짜 봤어?</h1>${stage('한 줄을 쓰면 아무 데나 붙는 말은 지워져요.')}</div>
</main>
${dialogs}`,
});

const allPage = () => page({
  base: '../', at: 'all/', title: '물어볼 수 있는 작품과 여행지 — 진짜 봤어?', desc: `영화, 드라마, 책, 만화, 게임, 여행지 ${TOTAL}개. 이름을 누르면 안 본 AI도 하는 말과 유명해서 아는 말이 나와요.`,
  data: 'data-base="../" data-id="" data-name="" data-say="|||" data-list="1"',
  body: `<main class="wrap">
${bar('../')}
<div class="stage"><h1>물어볼 수 있는 ${TOTAL}개</h1><p class="tell">이름을 누르면 안 본 AI도 하는 말과 유명해서 아는 말이 나와요. 여기 없는 이름은 위의 “다른 것 묻기”에서 적어 물을 수 있어요.</p></div>
${KINDS.map((k) => [k, [...(by[k] ?? []), ...EXTRA.filter((x) => x.kind === k)]]).filter(([, list]) => list.length).map(([k, list]) => `<section><h2>${LABEL[k] || k} <small>${list.length}</small></h2><ul class="more">${list.sort((a, b) => a.name.localeCompare(b.name, 'ko')).map((x) => `<li>${link(x, '../')}</li>`).join('')}</ul></section>`).join('\n')}
</main>
${dialogs}`,
});

function howPage() {
  const row = (name, n) => `<tr><td>${name}</td><td>${n.toFixed(1)}%</td></tr>`;
  const body = `<main class="wrap doc">
${bar('../', false)}
<h1>어떻게 지우나요?</h1>
<p>AI는 영화관에 앉아 보거나 책장을 넘기거나 경주를 걸어 본 적이 없어요. 배운 글과 웹에서 찾은 글로 말해요. 그러니 AI가 하는 말은 안 겪은 사람도 할 수 있는 말이에요. 그 말을 지워요.</p>
<h2>줄 그은 말은 AI가 한 말이에요</h2>
<ol class="steps"><li><b>그 이름을 두고 AI가 한 말.</b> 「살인의 추억」의 “봉준호”, “긴장감” 같은 말이에요. 한 곳만 한 말도 지우고, 누르면 어느 AI가 어떤 문장에 썼는지 나와요.</li>
<li><b>AI가 여기저기 두루 붙이는 말.</b> AI 세 곳 이상이 말한 이야기 ${D.size.이야기}개, 게임 ${D.size.게임}개, 곳 ${D.size.곳}개를 두고 한 말을 세어, 되풀이된 말을 골랐어요. “명작”, “매력” 같은 말이죠.</li></ol>
<h2>흐리기만 한 말은 AI 답에 없던 말이에요</h2>
<p>안 겪은 사람도 아는 말이라 같이 지우되, GenRank.com 답에서 온 말이 아니라서 줄은 안 그어요.</p>
<ol class="steps" start="3"><li><b>찾아보면 나오는 이름.</b> 출연자, 등장인물, 감독, 지은이, 그 도시의 이름난 곳이에요. AI 답은 추천하는 글이라 이런 이름이 자주 빠져서, 누구나 쓸 수 있는 <a href="https://www.wikidata.org/wiki/Wikidata:Licensing">위키데이터(CC0)</a>에서 ${FULL.toLocaleString()}개를 받고, 거기에도 없는 주연과 주인공 ${ASKED.toLocaleString()}개는 이 도구를 만들 때 Claude에게 물어 채웠어요.</li>
<li><b>유명해서 안 겪은 사람도 아는 말.</b> 유명한 장면과 대사, 줄거리 소개에 꼭 나오는 말, 그 도시의 이름난 먹거리 같은 것이에요. “빙산”이나 “황남빵”은 추천하는 글에 잘 안 나와서, 이 도구를 만들 때 Claude에게 따로 물었어요. 작품과 여행지 ${KNOWN.toLocaleString()}개에 ${SCENES.toLocaleString()}개예요. 거기에 한국어 위키백과의 그 작품 글(${Object.keys(W.pages).length.toLocaleString()}편)에 나온 말도 더했어요. 안 본 사람이 찾아 읽으면 할 수 있는 말이니까요. 글을 옮기지 않고 낱말만 뽑았고, 여러 글에 두루 나오는 낱말은 뺐어요. 그렇게 흐려진 말을 누르면 위키백과 글로 가는 링크가 나와요.</li>
<li><b>아무 데나 붙는 감상 말.</b> “연기”, “소름”, “꿀잼”처럼 무엇에 붙여도 말이 되는 칭찬과 감상 ${FEELS}개를 손으로 골랐어요. 이 가운데 ${FELT}개는 AI도 여러 이름에 붙인 말이라 줄을 긋고, 나머지는 흐리게만 해요.</li></ol>
<p>“재미없다”, “무섭지 않다”처럼 뜻이 뒤집힌 말은 다른 말로 세요. 거꾸로 “부자랑 가난한 사람”과 “빈부격차”처럼 글자는 달라도 뜻이 같은 말은 ${PAIRS}묶음을 손으로 적어 두고, AI가 그 말을 했을 때만 같이 지워요. 친구, 시간, 잡다, 받다처럼 누구나 쓰는 보통 낱말은 AI가 말했어도 지우지 않고 세지도 않아요. 조사와 어미만 떼어 맞추기 때문에 놓치거나 잘못 지우는 말도 있어요.</p>
<p>단어는 띄어 쓴 낱말마다 하나로 세요. 역시, 근데, 나처럼 뜻이 없는 이음말과 작품 이름은 안 세고, 유명한 대사와 온전한 사람 이름은 여러 낱말이어도 하나로 세요.</p>
<h2>“Gemini와 단어 3개가 같아요”는 어떻게 세나요?</h2>
<p>여섯 AI가 저마다 그 이름을 두고 쓴 문장을 둘까지 골라, 내가 쓴 단어가 가장 많이 든 AI를 옆에 놓아요. 그 문장에 들어 있는 단어만 세니까, 화면에서 짙은 말을 세어 보면 같은 수가 나와요. 문장은 GenRank.com 답에서 옮겼고, 긴 문장은 줄였어요. 겹친 말이 셋이 안 되고 AI 넷 이상이 똑같이 한 말이 있으면, 그 말에 맞춰 문장들을 줄 세워요.</p>
<h2>“안 본 AI의 답 ${seenOf(titles.find((t) => t.name === DEMO.name))}개에 없는 말”은 어떻게 고르나요?</h2>
<p>${seenOf(titles.find((t) => t.name === DEMO.name))}개는 여섯 AI가 「${esc(DEMO.name)}」 이야기를 한 답을 쌓아 둔 주만큼 센 수예요. 이름마다 다르고, 매주 새 답이 오면 바뀌어요. 수를 누르면 GenRank.com이 그 이름의 답을 모아 둔 쪽이 열려요. 그쪽은 최근 4주만 세어서 수가 조금 달라요. 답이 열 개가 안 되는 이름은 수를 적지 않아요.</p>
<p>거의 다 지워진 줄이 아니면, 남은 말 가운데 이어진 토막 하나를 쓴 그대로 골라요. AI가 그 이름을 두고 한 말이 하나라도 끼면 그 자리에서 끊어요. 어느 토막이 좋은지는 몰라서, 끝까지 이어지는 짧은 마디를 골라요. 글자가 같은지만 보니까, 뜻은 비슷해도 다르게 쓴 말이면 없다고 나올 수 있어요. AI가 여러 이름을 한 문장에 섞어 말해 누구 이야기인지 모르는 말은, 지우지도 않고 이 토막에도 안 넣어요.</p>
<h2>“인정”과 “글쎄” 가운데 무엇이 앞에 놓이나요?</h2>
<p>거의 다 지워졌고 그 가운데 AI와 겹친 말이 여럿이면 “글쎄”를 앞에 놓아요. 지워진 말도 있지만 남은 말이 더 많고, 그중에 따옴표로 짚을 만큼 이어진 이야기가 있으면 “인정”을 앞에 놓아요. 그 사이거나, 지워진 말이 없거나 감상 말뿐이거나, 맞대어 볼 AI 답이 다섯 개가 안 되는 이름이면 어느 쪽도 앞에 놓지 않아요. 이름도 줄거리도 겹치지 않으면 그 작품 얘기인지 다른 날 얘기인지 이 도구도 모르거든요. “아직 안 봤어”라고 털어놓은 줄에는 같이 보자고 보내는 단추가 나와요. 어느 쪽이든 정하는 건 물어본 사람이에요.</p>
<h2>AI가 아직 말하지 않은 작품은요?</h2>
<p>「${EXTRA[0]?.name}」처럼 널리 알려졌는데 모아 둔 답에 아직 이야기가 없는 ${EXTRA.length}개는 유명한 말과 이름을 Claude에게 물어 두었어요. AI가 두루 붙이는 말에만 줄을 긋고, 유명한 말과 이름은 흐리게만 해요. AI가 말하기 시작하면 그 말도 저절로 지워져요.</p>
<h2>남은 말이 진짜라는 뜻은 아니에요</h2>
<p>똑같이 말한 AI가 없다는 뜻일 뿐이에요. AI가 안 한 말이면 지어낸 말도 남아요. 「살인의 추억」에 “감자 캐는 장면”이라고 지어 써도 안 지워져요. 덜 알려진 줄거리도 AI가 말한 적이 없으면 남아요. 그래서 이 도구는 판정하지 않고, 물어본 사람이 정해요.</p>
<h2 id="same">안 본 쪽은 정말 같은 말을 할까요?</h2>
<p>AI 하나를 ‘안 본 사람’으로 놓고 재 봤어요. 그 AI가 쓴 문장을, 그 AI의 답은 빼고 나머지 AI가 ${M.weeks > 1 ? `${M.weeks}주 동안 ` : ''}한 말로만 지웠어요. 이름 ${M.names.toLocaleString()}개를 두고 쓴 ${M.lines.toLocaleString()}줄, 세는 말 ${M.words.toLocaleString()}개예요.</p>
<table><thead><tr><th>무엇으로 지웠나</th><th>지워진 말</th></tr></thead><tbody>
${row('같은 이름을 두고 나머지 AI가 한 말', M.same)}
${row('다른 이름을 두고 나머지 AI가 한 말', M.other)}
${row('이 도구처럼 다섯 가지를 다 썼을 때', M.rule)}
</tbody></table>
<p>같은 이름의 말로 지울 때가 다른 이름의 말로 지울 때의 ${(M.same / M.other).toFixed(0)}배쯤이에요. 안 본 쪽끼리는 같은 이름을 두고 겹치는 말을 많이 한다는 뜻이에요. 그래도 AI가 쓴 말 가운데 ${(100 - M.rule).toFixed(0)}%는 안 지워지니, 남았다고 본 것은 아니에요.</p>
<p class="note">${day(M.week)} 주 답으로 잰 값이에요. 다른 이름은 같은 묶음에서 ${M.others}개씩 골라 평균을 냈고, 세는 말이 ${M.minWords}개는 되는 줄만 썼어요.</p>
<details class="asks" id="asks"><summary>잰 줄이 나온 GenRank.com 질문 ${M.asks.length}개와 원문</summary><p>${M.asks.filter((q) => ASKS[q]).map((q) => `<a href="${source(q)}">${esc(ASKS[q])}</a>`).join(' ')}</p></details>
<h2 id="unseen">안 봤다고 밝힌 답은 정말 하나뿐인가요?</h2>
<p>웹에 실은 작품과 게임 ${U.works.toLocaleString()}개 가운데 AI가 “명작입니다”, “명작으로 꼽힙니다”처럼 명작으로 소개한 것이 ${U.rave}개예요. “고전 명작부터 최근작까지”처럼 어느 작품을 이르는지 흐린 말은 안 세어서, 실제로는 더 많아요.</p>
<p>${span(U.from, U.week)} 작품, 게임, 여행지를 묻는 질문 ${U.questions}개에 AI 여섯이 한 답 ${U.answers.toLocaleString()}편, 문장 ${U.lines.toLocaleString()}개를 두 번 뒤졌어요. “직접 봤다”, “다녀왔다”, “울었어요”처럼 겪었다는 말투로 ${U.seen}개가 걸려 모두 읽었는데, 글 제목, 옮겨 온 후기, 다른 매체의 평, “AI에게 물어 보았다”처럼 다른 뜻으로 쓴 말뿐이었어요. “골라 봤어요”의 “봤”은 해 보았다는 뜻이라 뺐어요.</p>
<p>거꾸로 “직접 보지는 않았다”, “가 본 적은 없다”, “AI라서 볼 수 없다” 같은 말투를 넓게 걸러 나온 문장은 ${U.caught}개였어요. 하나씩 읽어 보니 ${U.caught - U.told}개는 줄거리, 볼 수 없는 작품이나 기기 이야기, 글자만 겹친 말이었고, 정말 안 봤다고 밝힌 것은 ${day(ONCE.week)} 주에 무협 웹소설을 권하던 ${esc(D.ai[ONCE.ai])}의 “${esc(ONCE.text)}” <b>하나</b>였어요. 자료를 확인하지 못했다거나 기억에 기대 답한다고 밝힌 답은 더 있어요.</p>
<p>그런데 “제 취향으로”, “저는 이걸 추천할게요”처럼 사람이 고르듯 말한 답은 ${U.mine}편이었어요. ${D.ai.map((n, i) => [n, U.by[i]]).filter((x) => x[1]).map(([n, c]) => `${n} ${c}편`).join(', ')}이에요. 물음이 “추천해 줘”라 굳이 밝히지 않았을 수도 있어요.</p>
<details><summary>명작으로 소개한 작품 ${U.rave}개와 원문</summary><ul class="raved">${U.raved.map((l) => `<li><a href="../t/${encodeURIComponent(l.id)}/">${esc(l.name)}</a> <small><a href="${source(l.q)}">${esc(D.ai[l.ai])}, ${weekOf(l.week)}</a></small></li>`).join('')}</ul></details>
<details><summary>봤다는 말투로 걸러 읽은 문장 ${U.eyed.length}개</summary><ul class="quotes">${U.eyed.map(quote).join('')}</ul></details>
<details><summary>안 봤다는 말투로 걸러 읽은 문장 ${U.read.length}개</summary><ul class="quotes">${U.read.map(quote).join('')}</ul></details>
<details><summary>사람이 고르듯 말한 문장 ${U.say.length}개</summary><ul class="quotes">${U.say.map(quote).join('')}</ul></details>
<h2 id="never">안 본 AI가 거의 안 하는 말은 무엇인가요?</h2>
<p>지루하다는 말이에요. ${period} 동안 AI 여섯이 이름 ${N.names.toLocaleString()}개를 두고 쓴 문장 ${N.sentences.toLocaleString()}개에서 “지루”, “따분”, “실망”, “노잼”, “재미없다”, “졸리다”, “별로였다”, “돈이 아깝다”를 찾았어요. 이런 말이 든 문장은 ${N.hits}개였고, 모두 읽어 봤어요.</p>
<table><thead><tr><th>문장에 든 말</th><th>문장</th></tr></thead><tbody>
<tr><td>그 작품에 지루한 데가 있다고 한 문장</td><td>${N.real.length}개</td></tr>
<tr><td>“지루할 틈이 없다”, “지루하다는 편견을 깬다”처럼 안 지루하다는 말이거나, 다른 작품 이야기</td><td>${N.hits - N.real.length}개</td></tr>
<tr><td>“재미없다”, “졸리다”, “별로였다”, “돈이 아깝다”</td><td>${N.count.재미없다 + N.count.졸리다 + N.count.별로였다 + N.count.아깝다}개</td></tr>
</tbody></table>
<p>${N.real.length}개는 이래요.${N.real.length > 1 && new Set(N.real.map((l) => l.name + l.ai)).size === 1 ? ` 모두 ${esc(D.ai[N.real[0].ai])}가 「${esc(N.real[0].name)}」 앞부분을 두고 한 말이에요.` : ''}</p>
<div class="never">${[...Map.groupBy(N.real, (l) => l.q)].map(([q, list]) => list.map((l) => `<p class="line">「${esc(l.name)}」 ${esc(D.ai[l.ai])}, ${weekOf(l.week)}: ${esc(l.text.replace(/^이유: /, ''))}</p>`).join('\n') + `<p class="from">${origin(q)}</p>`).join('\n')}</div>
<p>GenRank.com의 질문은 거의 다 골라 달라는 물음이라, AI가 나쁜 말을 꺼낼 일이 적은 까닭도 있어요. “호불호가 갈린다”, “전개가 느린 편”처럼 에둘러 말한 문장도 드물게 있어요. AI에게 “뭐가 별로야?” 하고 따로 물으면 지어서라도 답할 수 있어요. 그래서 이 말이 있다고 진짜 봤다는 뜻은 아니에요. 다만 추천하는 말을 옮겨 적어서는 잘 안 나오는 말이라, “글쎄…”를 누르면 별로였던 데를 물어요. 같은 까닭으로 “지루하다”, “별로다”, “실망”, “재미없다”는 아무 데나 붙는 감상 말인데도 흐리지 않고 남겨요. AI가 그 이름을 두고 지루하다고 한 문장이 있을 때만 지워요.</p>
<h2>카톡 말투로 쓰면 얼마나 지워지나요?</h2>
<p>이 도구의 규칙을 모르는 Claude에게 이름 ${L.names}개를 주고, 안 본 사람이 본 척하는 줄과 본 사람이 쓸 법한 줄을 하나씩 짓게 했어요. 받은 줄은 고치지 않았고, 이 줄을 보고 규칙을 고치지도 않았어요.</p>
<table class="four"><thead><tr><th>어떤 줄인가</th><th>지워진 말</th><th>“글쎄”가 앞</th><th>“인정”이 앞</th><th>둘 다 같게</th></tr></thead><tbody>
${[['안 본 사람이 본 척하는 줄', L.unseen], ['본 사람이 쓸 법한 줄', L.seen]].map(([name, x]) => `<tr><td>${name}</td><td>${x.pct.toFixed(1)}%</td><td>${x.doubt}줄</td><td>${x.sure}줄</td><td>${x.lines - x.doubt - x.sure}줄</td></tr>`).join('\n')}
</tbody></table>
<p>줄은 ${L.unseen.lines}개씩이에요. 본 척하는 줄도 ${L.unseen.sure}줄은 “인정”이 앞에 놓였어요. AI가 안 한 말을 지어 섞으면 이 도구는 몰라요. 그래서 단추만 권하고 판정은 안 해요.</p>
<p>안 본 사람이 본 척하는 줄에서 지워진 단어 ${L.unseen.gone}개 가운데 ${L.unseen.ai}개(${Math.round(L.unseen.ai / L.unseen.gone * 100)}%)는 GenRank.com 답에서 온 말이라 줄이 그어지고, 나머지는 이름과 유명한 말, 감상 말이라 흐려져요.</p>
<p class="note">${day(L.week)} 주 자료로 쟀어요. 두 쪽 다 지어 쓴 줄이라 진짜 사람은 다를 수 있어요. 지우는 말 가운데 Claude에게 물어 채운 것도 있어서, 안 본 쪽은 실제보다 잘 지워졌을 거예요. 진짜 본 사람의 글로는 아직 재지 않았어요.</p>
<h2>AI 답은 어디서 왔나요?</h2>
<p><a href="https://www.genrank.com/ko-kr">GenRank.com</a>이 매주 여섯 AI(${D.ai.join(', ')})에 같은 질문을 하고 모은 답을 API로 받아요. 지금은 이름 ${TOTAL}개를 담았어요. ${titles.length.toLocaleString()}개는 AI 답에 나온 이름이고, ${EXTRA.length}개는 답에 아직 이야기가 없는 널리 알려진 이름이에요. 새 작품은 AI 세 곳 이상이 말하면 매주 저절로 들어와요. AI 답에서 온 말에는 모두 원문으로 가는 길과 잰 주를 붙였어요. 매주 새 답을 더하고, 열두 주가 지난 말은 빼요. 지난 주에만 한 말은 문장 하나만 남겨요. 지금 쌓인 답은 ${D.from === D.week ? day(D.week) + ' 주 것이에요.' : `${day(D.from)} 주부터 ${day(D.week)} 주까지예요.`}</p>
<p>네이버와 구글의 AI는 웹에서 찾은 글을 바탕으로 답해서, 본 사람의 글에서 옮겨 온 말도 섞여 있어요. 검색만 해도 할 수 있는 말이라 그것도 지워요.</p>
<h2>새 답을 못 받거나 인터넷이 느리면요?</h2>
<p>이 화면은 GenRank.com API를 바로 부르지 않고, 미리 받아 둔 답을 써요. API가 막히거나 하루 몫이 다 되면 받아 둔 답으로 계속 지우고, 새 답이 15일 넘게 없으면 단추 바로 아래에 “GenRank.com의 새 답을 받지 못하고 있어요”와 잰 주를 적어요. 지울 말을 받는 데 3초가 넘으면 “지울 말을 받는 데 오래 걸려요”, 끊기면 “지울 말을 불러오지 못했어요”와 다시 해 보는 단추가 나와요. 화면 코드부터 안 오면 “${BOOT[1][0].slice(0, -1)}”와 다시 여는 단추가 나와요. 목록에 없는 이름은 없다고 알리고, 적은 그대로 물을 수 있게 해요.</p>
<h2>내가 쓴 글은 어디에 남나요?</h2>
<p>친구에게 보내는 링크의 # 뒤에만 있어요. 이 부분은 브라우저가 서버로 보내지 않아요. 인정한 한 줄은 이 브라우저에만 100개까지 저장되고, 첫 화면에서 뺄 수 있어요. 내가 쓴 줄은 글 대신 되돌릴 수 없는 짧은 지문만 이 브라우저에 남겨서, 그 링크를 다시 열었을 때 내 줄인지 알아봐요. 친구가 보낸 줄은 물음 하나에 여섯 개까지, 물음 서른 개까지 이 브라우저에 남겨 두어, 따로 온 줄을 한 링크로 모을 수 있어요. 별명을 적으면 그것도 링크의 # 뒤에 같이 담기고, 다음에 다시 안 적어도 되게 이 브라우저에 남아요. 오늘의 한 줄은 쓴 날짜도 남겨요.</p>
</main>`;
  return page({ base: '../', at: 'how/', script: false, title: '어떻게 지우나요? — 진짜 봤어?', desc: '안 본 AI가 한 말을 어떻게 모으고 지우는지, 안 본 쪽끼리는 정말 같은 말을 하는지 재 본 결과를 적었어요.', body });
}

const lostPage = () => page({
  base: SITE, at: '', script: false, title: '없는 페이지예요 — 진짜 봤어?', desc: '찾는 페이지가 없어요.',
  body: `<main class="wrap doc"><header class="top"><a href="${SITE}">진짜 봤어?</a></header><h1>이 페이지는 없어요</h1><p>주소가 잘렸거나 이름이 바뀌었을 수 있어요.</p><p><a class="btn" href="${SITE}">처음으로 가기</a></p></main>`,
});

// ── 쓰기 ──
rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true });
cpSync(path.join(ROOT, 'web'), OUT, { recursive: true });
cpSync(path.join(ROOT, 'lib/match.js'), path.join(OUT, 'match.js'));
for (const t of titles) {
  put(`t/${t.id}/index.html`, titlePage(t));
  put(`t/${t.id}/w.json`, JSON.stringify({ name: t.name, also: t.also, group: GROUP[t.kind], week: t.week, said: saidOf(t), names: t.names, item: t.item, famous: t.famous, ...(t.wiki ? { wiki: t.wiki, page: W.pages[t.id] } : {}), common: commonOf(t), beside: besideOf(t), seen: seenOf(t), brand: BRAND.get(t.id), asks: textOf(t.lines.map((l) => l[2])), lines: t.lines }));
}
for (const x of EXTRA) {
  put(`t/${x.id}/index.html`, extraPage(x));
  put(`t/${x.id}/w.json`, JSON.stringify({ name: x.name, also: x.also.split(' ').filter(Boolean), group: GROUP[x.kind], known: true, said: {}, names: namesOf({ more: x.more }), famous: famousOf(x.famous, DROP), ...(W.words[x.id] ? { wiki: W.words[x.id], page: W.pages[x.id] } : {}), lines: [] }));
}
put('usual.json', JSON.stringify({ ai: D.ai, size: D.size, week: D.week, usual: D.usual, asks: textOf(Object.values(D.usual).flatMap((g) => Object.values(g)).map((u) => u[4])), feel: FEEL, alike: ALIKE, plain: Object.fromEntries(['모두', '이야기', '게임', '곳'].map((g) => [g, PLAIN[g]])) }));
// 고르는 목록 맨 위: 첫 화면에 내놓은 이름, 그다음은 AI가 많이 말한 이름
put('titles.json', JSON.stringify([...titles].sort((a, b) => FRONT.has(b.name) - FRONT.has(a.name) || b.n - a.n || Object.keys(b.said).length - Object.keys(a.said).length).map((t) => { const more = [...new Set([...t.also, ...(ALIAS[t.name] || '').split(' ')].map(flat).filter(Boolean))].join('|'); return more ? [t.id, t.name, t.kind, more] : [t.id, t.name, t.kind]; }).concat(EXTRA.map((x) => [x.id, x.name, x.kind, x.also.split(' ').map(flat).filter(Boolean).join('|')]))));
put('index.html', homePage()); put('how/index.html', howPage()); put('any/index.html', anyPage()); put('all/index.html', allPage()); put('404.html', lostPage());
put('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[['', D.week], ['all/', D.week], ['how/', D.week], ...titles.filter((t) => !slim(t)).map((t) => [`t/${encodeURIComponent(t.id)}/`, t.week]), ...EXTRA.map((x) => [`t/${encodeURIComponent(x.id)}/`, D.week])].map(([u, w]) => `<url><loc>${SITE + u}</loc><lastmod>${w}</lastmod></url>`).join('\n')}\n</urlset>\n`);
put('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE}sitemap.xml\n`); // 저장소 이름이 붙은 주소에서는 검색 로봇이 읽지 않는다. 자기 도메인을 쓸 때를 위해 둔다
put('.nojekyll', '');

// ── 내보내기 전에 살피기: 찌꺼기 글자가 화면에 남으면 멈춘다 ──
const junk = titles.flatMap((t) => [...t.lines.map((l) => l[1]).filter((s) => /InlineEntity|\\[~\-*]|\$\\|\*\*|\]\(http/.test(s)), ...shown(t).map(([, w]) => w[1]).filter((s) => /[가-힣]{2}(되|시키|스러)$|(운영|대표|제공|포함|위치|자랑|표현|묘사|등장|유명|추천|선정|기록|활동|시작)하$/.test(s))].map((s) => t.name + ': ' + s));
if (junk.length) { console.error('찌꺼기 글자:\n' + junk.slice(0, 10).join('\n')); process.exit(1); }
console.log(`이름 ${titles.length} + ${EXTRA.length}개 · 쪽 ${titles.length + EXTRA.length + 5}개`);
