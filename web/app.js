// 화면. 쓴 글은 주소의 # 뒤에만 담긴다(# 뒤는 서버로 가지 않는다).
//   #send           내가 물어본다 → 링크 보내기
//   #ask=번호       친구가 물어봤다 → 한 줄 쓰기. 번호는 같은 물음에 온 줄끼리 모으려고 &q=번호로 따라다닌다
//   #today=말       오늘의 한 줄. 안 본 AI가 다 한 그 말을 빼고 써 본다. &m=글이 붙으면 친구가 먼저 쓰고 넘긴 것이다
//   #a=글           친구가 쓴 한 줄 → 인정 / 글쎄. 금지어를 빼고 쓴 줄이면 &today=말이 끝까지 따라다닌다
//   #y=글  #n=글    인정받음 / 다시 쓰기(&w=더 듣고 싶은 말)
//   #paste          친구가 이미 한 말을 붙여 넣기 → 바로 인정 / 글쎄
//   &m=글.글         앞사람들이 쓴 줄(단톡방에서 이어 쓸 때)
//   글은 "별명\n쓴 글" 꼴로 담는다(별명은 없을 수 있다). 화면 코드에서는 이 덩어리를 row라고 부른다
//   &v=주&g=표      그 링크를 보낼 때 어느 주 답으로 무엇이 지워졌었나
//   /any/#t=이름&k=종류&…   목록에 없는 이름
import { judge, withWiki, flat, talkOf, callsOf, namesIn, counted, isGone, isStay, stays, tokens, root, glue, TALLY, byAI, minds, verdict, reasonOf, goneIn, knit, iga, neun, hits, around, headOf, weekOf, weeksOf, HANGUL } from './match.js';
import { attempt, get, SLOW, LOST, STALE, LIST_WAIT, LIST_LOST, EMPTY, NO_NAME, CUT, CUT_NAME, LOCKED, NO_PICTURE } from './notice.js';

const $ = (s, root = document) => root.querySelector(s);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
$('#boot')?.remove(); // 화면 코드가 왔으니 "불러오지 못했어요" 칸을 치운다
const body = document.body.dataset, BASE = body.base, HOME = !!body.home, FREE = !!body.free, LIST = !!body.list;
const HERE = HOME ? 't/' + encodeURIComponent(body.id) + '/' : './';
const h1 = $('h1'), tell = $('#tell'), acts = $('#acts');

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms) => new Promise((done) => setTimeout(done, calm ? 0 : ms));

// 글 ↔ 주소(UTF-16 → base64url). 이모지는 두 칸짜리라 글자가 아니라 칸마다 옮긴다.
const pack = (s) => btoa(String.fromCharCode(...new Uint8Array(Uint16Array.from({ length: s.length }, (_, i) => s.charCodeAt(i)).buffer))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unpack = (s) => {
  try {
    const bytes = Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
    return String.fromCharCode(...new Uint16Array(bytes.buffer, 0, bytes.length >> 1)).slice(0, 400); // 글자 120개와 별명 10개가 모두 두 칸짜리여도 남는다
  } catch { return ''; }
};
// 담은 글 끝에는 끝 표시를 붙인다. 메신저가 링크를 중간에서 자르면 이 표시가 없어서, 잘린 글을 온전한 줄처럼 보이지 않는다
const END = '\u0003', wrap = (row) => pack(row + END), open = (s) => { const raw = unpack(s || ''); return raw.endsWith(END) ? raw.slice(0, -1) : ''; };
const lineOf = (row) => row.slice(row.indexOf('\n') + 1), nickOf = (row) => row.slice(0, Math.max(0, row.indexOf('\n'))), rowOf = (nick, line) => (nick ? nick + '\n' : '') + line;
const unwrap = (s) => {
  const raw = open(s), nick = nickOf(raw).replace(/\s+/g, ' ').trim(), line = lineOf(raw).replace(/\s+/g, ' ').trim();
  return !/[가-힣A-Za-z0-9ㄱ-ㅎㅏ-ㅣ]/.test(line) || /[\u0000-\u001f\ufffd]/.test(line) ? '' : rowOf(nick.slice(0, 10), line);
};
const byWho = (row) => iga(nickOf(row) || '친구'); // "민지가" · "친구가"

// ── 이름 ──
const KIND = { // 목록에 없는 이름의 종류
  s: { say: ['본', '봤어', '봤네', '볼 때'], group: '이야기', label: '봤대요', hint: '영화 · 드라마 · 공연' },
  r: { say: ['읽은', '읽었어', '읽었네', '읽을 때'], group: '이야기', label: '읽었대요', hint: '책 · 만화' },
  p: { say: ['해 본', '해 봤어', '해 봤네', '할 때'], group: '게임', label: '해 봤대요', hint: '게임' },
  g: { say: ['가 본', '가 봤어', '가 봤네', '갔을 때'], group: '곳', label: '가 봤대요', hint: '여행지 · 축제' },
};
const part = new URLSearchParams(location.hash.slice(1));
const free = FREE ? { name: open(part.get('t')).slice(0, 30) || '그거', k: KIND[part.get('k')] ? part.get('k') : 's' } : null;
const NAME = free ? free.name : body.name;
const [VERB, DID, DIDNE, WHEN] = free ? KIND[free.k].say : body.say.split('|');
const [WHAT, OBJ] = { 본: ['장면은 뭐야?', '장면을'], 읽은: ['대목은 뭐야?', '대목을'], '해 본': ['건 뭐야?', '걸'], '가 본': ['데는 어디야?', '데를'] }[VERB] ?? ['건 뭐야?', '걸'], sour = (s) => tokens(s).some((x) => !x.link && /^(별로|지루|지겹다|실망|따분|돈아깝다|!재미.*|졸[았리려렸림].*)$/.test(x.key)), nextOf = (s, blank) => (blank ? WHERE : (sour(s) ? '제일 좋았던 ' : '별로였던 ') + WHAT), WHERE = { 본: '어느 장면이 기억나?', 읽은: '어느 대목이 기억나?', '해 본': '뭐가 제일 기억나?', '가 본': '거기서 뭐가 제일 기억나?' }[VERB] ?? '뭐가 제일 기억나?'; // 글쎄일 때 되묻는 말. 안 본 AI는 지루하다는 말을 거의 안 해서(data/never.json) 별로였던 데를 묻는다. 겹친 말이 하나도 없으면 작품 이야기를 묻는다
const JOIN = { 본: ['같이 볼래?', '같이 보재요'], 읽은: ['빌려줄까?', '빌려준대요'], '해 본': ['같이 할래?', '같이 하재요'], '가 본': ['같이 갈래?', '같이 가재요'] }[VERB] ?? ['같이 볼래?', '같이 보재요']; // 안 봤다고 털어놓았을 때
if (free) h1.textContent = document.title = `${NAME}, 진짜 ${DID}?`;

// ── 지울 말 ──
const source = (q) => 'https://www.genrank.com/ko-kr/q/' + encodeURIComponent(q);
let shared = null; // 모든 이름이 같이 쓰는 말
async function wordsFor(name, own) {
  shared ??= get(BASE + 'usual.json').then((all) => { for (const g in all.plain) all.plain[g] = new Set(all.plain[g].split(' ').map(root)); return all; });
  let all; try { [all, own] = await Promise.all([shared, own]); } catch (e) { shared = null; throw e; }
  const usual = all.usual[own.group], feel = [...all.feel.모두, ...all.feel[own.group]], names = own.names || {};
  return { ...own, name, asks: { ...all.asks, ...own.asks }, ai: all.ai, names, famous: own.famous && withWiki(own.famous, own.wiki), usual, size: all.size[own.group], feel, plain: new Set([...all.plain.모두, ...all.plain[own.group]]), week: all.week, // week: 지울 말을 마지막으로 새로 고친 주. 문장마다 잰 주는 따로 있다
    alike: all.alike[own.group] ?? [], either: new Set([...Object.keys(usual), ...feel]), title: new Set([name, ...own.also].flatMap((n) => tokens(n).map((x) => x.key))) };
}
const none = (group) => ({ also: [], said: {}, lines: [], group }); // 목록에 없는 이름
let T = null;
const load = async () => (T ??= await wordsFor(NAME, free ? none(KIND[free.k].group) : get(HERE + 'w.json')));
const faint = (t, w) => (byAI(w, t) ? 'gone' : 'soft'), tellOf = (t, list, verb = VERB) => verdict(list, t, { verb, free: t.known ? 'known' : !!free });
const check = (t, text) => judge(text, { said: t.said, names: t.names, famous: t.famous, usual: t.either, title: t.title, plain: t.plain, alike: t.alike });

// ── 화면 조각 ──
const buttons = (...list) => acts.replaceChildren(...list.map(([label, act, sub, off]) => {
  const b = el('button', { type: 'button', className: 'btn' + (sub === 'thin' ? ' thin' : sub ? ' sub' : ''), textContent: label, disabled: !!off });
  b.onclick = () => act(b); return b;
}));
let telling = 0;
const tallied = (s) => { const m = T?.brand && s.match(TALLY); return m ? [s.slice(0, m.index), el('a', { href: 'https://www.genrank.com/ko-kr/e/' + encodeURIComponent(T.brand), target: '_blank', rel: 'noopener', textContent: m[0] }), s.slice(m.index + m[0].length)] : [s]; }; // "AI의 답 109개"에서 수를 누르면 그 이름의 답을 모아 둔 GenRank.com 쪽이 열린다
const say = (big, small = '') => { telling++; tell.replaceChildren(...(big ? [el('b', {}, ...tallied(big))] : []), small); };
const reveal = (r, small = '', own = false) => { const id = ++telling, v = tellOf(T, r.list); r.shown.then(() => { if (id === telling) say(glue(own && v.never ? v.big.replace('난대요', '나는군요').replace('대요', '군요') : v.big), [v.small, small].filter(Boolean).join(' ')); }); }; // 다 지워지고 나서 결과를 말한다. 단추는 그 전에 나와 있다
const put = (node) => { node.id = 'say'; $('#say').replaceWith(node); return node; };

async function copy(btn, text) {
  const was = btn.textContent;
  try { await navigator.clipboard.writeText(text); btn.textContent = '복사했어요. 붙여 넣으세요'; } catch { prompt('이 글을 복사하세요', text); }
  setTimeout(() => { btn.textContent = was; }, 2200);
}
const share = (btn, hash, text) => pass(btn, new URL(free || !body.tiny ? HERE : `${BASE}s/${body.tiny}/`, location.href.split('#')[0]).href + (free ? `#t=${wrap(NAME)}&k=${free.k}&${hash}` : '#' + hash), text);
async function pass(btn, url, text) {
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try { await navigator.share({ text, url }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  copy(btn, text + '\n' + url);
}

// ── 지우기 ──
function pieces(text, list) { // 글 → [글자, 낱말]. 낱말이 아닌 자리는 [글자]
  const out = []; let at = 0;
  list.forEach((w, i) => {
    const end = w.at + w.word.length, after = text.slice(end, list[i + 1]?.at ?? text.length).match(/^\S*/)[0];
    out.push([text.slice(at, w.at)], [w.word, w], [after, null, w]); at = end + after.length;
  });
  const all = [...out, [text.slice(at)]], one = !list.some(isStay) && list.find(isGone); return one ? all.map(([s, w, own]) => (w && !isGone(w) ? [s, null, one] : [s, w, own])) : all; // 남은 말이 없으면 이음말도 같이 흐린다
}
const hide = (r) => `“${pieces(r.text, r.list).map(([s, w]) => (w && isGone(w) ? '■'.repeat(s.length) : s)).join('')}”`; // 단톡방 글에서도 바로 보이게 지워진 말을 가린 한 줄
const line = (text) => el('p', { className: 'say' + (text.length > 52 ? ' long' : text.length > 26 ? ' mid' : ''), textContent: glue(text) });
const dim = (s, late = 0) => { const x = el('span', { className: 'soft', textContent: s }); x.style.animationDelay = late + 'ms'; return x; }; // 지워진 말에 붙은 쉼표와 마침표
const struck = (t, text, words) => pieces(glue(text), words).map(([s, w, own]) => (w && isGone(w) ? el('span', { className: faint(t, w), textContent: s }) : own && isGone(own) ? dim(s) : s)); // 누를 수 없는 작은 줄
const tap = (node, act) => { node.onclick = act; node.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(e); } }; };

let turn = 0;
async function erase(row) { const text = lineOf(row); // 글을 크게 놓고 지울 말을 차례로 흐린다. 글부터 놓아서, 지울 말을 못 받아도 글은 보인다
  const me = ++turn, p = put(line(text)); $('#foil').hidden = true; document.documentElement.classList.remove('told'); flip(false); const t = await attempt(load, { slow: () => { if (me === turn) say(...SLOW); }, lost: () => { if (me === turn) throw Error('lost'); } }); if (me !== turn) return null; // 못 받으면 부른 쪽의 fail이 받는다
  const list = check(t, text), step = Math.min(150, 1200 / Math.max(1, counted(list).filter(isGone).length)); let n = 0; // 말이 많아도 1.6초 안에 다 지운다
  p.replaceChildren(...pieces(glue(text), list).map(([s, w, own]) => {
    if (w && isStay(w)) return el('span', { className: 'stay', textContent: s });
    if (!w || !isGone(w)) return own && isGone(own) ? dim(s, 300 + step * n) : s;
    const x = el('span', { className: faint(t, w), textContent: s, tabIndex: 0 }); x.style.animationDelay = 450 + step * n++ + 'ms';
    x.setAttribute('role', 'button'); x.setAttribute('aria-label', `${s}, 지워진 말. 누가 했는지 보기`); tap(x, () => why(w)); return x;
  }));
  const shown = wait(650 + step * n).then(() => { if (me === turn) beside(t, row, list); });
  const c = counted(list); return { p, row, text, list, shown, all: c.length, gone: c.filter(isGone).length, left: c.filter((w) => !isGone(w)).map((w) => w.key) };
}
const flip = (on) => document.documentElement.classList.toggle('done', on); // 인정하면 화면이 검게 뒤집힌다
const marked = (text, keys) => { let at = 0; const out = []; for (const [from, to] of hits(text, (k) => keys.has(k))) { out.push(knit(text.slice(at, from)), el('mark', { textContent: text.slice(from, to) })); at = to; } return [...out, knit(text.slice(at))]; };
const quoted = ({ ai, keys }) => (keys.size ? `안 ${VERB} ${iga(T.ai[ai])} 한 말` : `안 ${VERB} ${neun(T.ai[ai])} 이렇게 말했어요`);
const link = (l, text, props = {}) => el('a', { href: source(l[2]), target: '_blank', rel: 'noopener', textContent: text, ...props });
const origin = (l) => ['출처: ', link(l, 'GenRank.com' + (T.asks[l[2]] ? ` “${T.asks[l[2]]}”` : '')), ' ', el('small', { textContent: weekOf(l[3]) })]; // 문장 아래에 놓는 원문. 무엇을 물었을 때 나온 말인지 질문 글을 그대로 적는다
// 여러 AI의 문장을 똑같이 한 말에 맞춰 줄 세운다. 친구도 그 말을 했으면 맨 위에 친구 줄을 놓는다
const seatOf = (list, w) => { let j = list.indexOf(w); while (list[j + 1]?.tail && list[j + 1].key === w.key) j++; return [w.at, list[j].at + list[j].word.length]; }; // 친구 줄에서 그 말이 놓인 자리
function choir(t, side, row, list) {
  const rows = [...(side.shared ? [[nickOf(row) || (isMine(row) ? '내 줄' : '친구'), lineOf(row)]] : []), ...side.lines.map((l) => [link(l, t.ai[l[0]]), l[1], weekOf(l[3])])], full = el('button', { type: 'button', className: 'inline', textContent: '문장 전체 보기' }); full.onclick = () => why(side.word, side.lines);
  return [el('p', { className: 'who', textContent: headOf(side, t, VERB) }), el('ul', { className: 'choir' }, ...rows.map(([who, text, week]) => {
    const [a, b, c] = around(text, side.word.key, week ? null : seatOf(list, side.word)); return el('li', week ? {} : { className: 'me' }, el('small', {}, who, ...(week ? [el('time', { textContent: week })] : [])), el('span', {}, el('i', { textContent: a })), el('span', {}, el('b', { textContent: b }), c));
  })), el('p', { className: 'from' }, full, ' ', el('small', { textContent: 'AI 이름을 누르면 GenRank.com 원문이 열려요.' }))];
}
// 옆에는 그 이름을 두고 AI가 실제로 쓴 문장을 늘 마주 놓는다. AI 넷 넘게 똑같이 한 말이 있으면 그 문장들을 줄 세우고, 없으면 가장 많이 겹친 AI의 문장에서 그 말을 짚고, 겹친 말도 없으면 가장 AI다운 문장을 놓는다
const keyOf = (t, list) => { const gone = list.filter(isGone); return [gone.some((w) => byAI(w, t)) && `줄 그은 말은 안 ${VERB} AI가 한 말`, gone.some((w) => !byAI(w, t)) && '흐린 말은 찾아보면 나오거나 흔한\u00A0말'].filter(Boolean).join(', '); };
function beside(t, row, list) {
  const box = $('#foil'), v = tellOf(t, list), near = v.near ?? v.face, rows = goneIn(list, lineOf(row), t.common); if (v.never || (!rows.length && !near && !v.side)) return; // 안 봤다고 털어놓은 줄에는 맞대어 볼 것이 없다
  const whys = el('ul', { className: 'whys' }, ...rows.map(([w, s]) => { const b = el('button', { type: 'button', className: w.plain ? '' : faint(t, w), textContent: s }); b.onclick = () => why(w); return el('li', {}, b, el('span', { textContent: reasonOf(w, t, VERB) })); })), key = keyOf(t, list), first = [...(key ? [el('p', { className: 'key', textContent: key })] : []), whys], late = v.side && !v.side.shared && rows.length; // late: 이 줄에 없는 말로 맞세운다
  box.replaceChildren(...(late ? first : []), ...(v.side ? choir(t, v.side, row, list)
    : near ? [el('p', { className: 'who', textContent: quoted(near) }), ...near.lines.flatMap((l) => [el('p', { className: 'line' }, ...marked(l[1], near.keys)), el('p', { className: 'from' }, ...origin(l))])] : []), ...(late ? [] : first));
  const more = el('button', { type: 'button', className: 'inline', textContent: `안 ${VERB} AI가 한 말 더 보기` }); more.onclick = () => { document.documentElement.classList.remove('told'); $('.talk')?.scrollIntoView(); };
  if ($('.talk')) { document.documentElement.classList.add('told'); box.append(el('p', { className: 'from more-talk' }, more)); }
  box.hidden = false;
}
// 보낼 때 지워졌던 말을 링크에 같이 담는다. 그사이 새 주의 답이 와도 무엇이 달라졌는지 말해 줄 수 있다
const stampOf = (week, list, gone) => `&v=${week}&g=${BigInt('0b1' + counted(list).map((w) => +gone(w)).join('')).toString(36)}`, mark = (r) => stampOf(T.week, r.list, isGone);
function before(r) { // → { week, left: 그때 남았던 말, late: 그 뒤에 지워진 말, back: 그 뒤에 다시 남은 말 }
  const week = part.get('v') || '', g = part.get('g') || '', list = counted(r.list); if (!/^\d{4}-\d\d-\d\d$/.test(week) || !/^[0-9a-z]{1,40}$/.test(g)) return null;
  const bits = [...g].reduce((a, c) => a * 36n + BigInt(parseInt(c, 36)), 0n).toString(2).slice(1); if (bits.length !== list.length) return null;
  const was = (i) => bits[i] === '1', words = (test) => [...new Set(list.filter(test).map((w) => w.word))];
  return { week, left: list.filter((_, i) => !was(i)).map((w) => w.key), late: words((w, i) => isGone(w) && !was(i)), back: words((w, i) => !isGone(w) && was(i)) };
}
const since = (r) => { // 보낸 뒤에 달라진 것
  const was = before(r); if (!was || was.week === T.week || !(was.late.length + was.back.length)) return '';
  return `보낸 뒤 ${weekOf(T.week)} 답이 새로 와서 ${[was.late.length ? `“${was.late.join('”, “')}”까지 지워졌어요.` : '', was.back.length ? `다시 남은 말은 “${was.back.join('”, “')}”.` : ''].filter(Boolean).join(' ')} `;
};
const open1 = (d) => { if (!d.open) d.showModal(); };
function sorry(words = LOST) { // 근거를 못 불러왔거나(LOST) 오래 걸린다(SLOW)
  const d = $('#why'); $('.in', d).replaceChildren(el('button', { className: 'x', type: 'button', textContent: '닫기' }), el('h2', { textContent: words[0] }), el('p', { textContent: words[1] })); open1(d);
}
function why(w, lines = null) { // 누가 한 말인지. lines: 줄 세워 보인 문장들을 통째로
  const d = $('#why'), close = el('button', { className: 'x', type: 'button', textContent: '닫기' });
  const strong = (text, face) => { const hit = tokens(text).find((x) => x.key === w.key) || { at: text.indexOf(face), word: face }, i = hit.at; return i < 0 ? [text] : [text.slice(0, i), el('mark', { textContent: hit.word }), text.slice(i + hit.word.length)]; };
  const quote = ([ai, text, q, week], face, about = '') => el('li', {}, el('b', { textContent: T.ai[ai] + about }), el('p', {}, ...strong(text, face)), el('div', { className: 'from' }, ...origin([ai, text, q, week])));
  const said = T.said[w.key], name = w.kind === 'name' && T.names[w.key], heads = said ? minds(said[2]) : 0, famous = w.kind === 'famous' && T.famous.say[w.key[0] === '“' ? +w.key.slice(1) : T.famous.words[w.key]], usual = T.usual[w.key], what = { 이야기: '작품', 게임: '게임', 곳: '곳' }[T.group]; let parts;
  if (w.plain) parts = [el('h2', { textContent: `“${w.word}”, AI도 했지만 누구나 쓰는 말` }), el('p', { textContent: `AI가 ${NAME} 이야기에 쓴 말이지만, 친구나 시간처럼 누구나 쓰는 보통 낱말이라 지우지 않고 세지도 않아요.` })];
  else if (said) parts = [el('h2', { textContent: `“${w.like ? said[1] : w.full ?? w.word}”, 안 ${VERB} AI ${['', '하나가', '둘이', '셋이', '넷이', '다섯이', '여섯이'][heads]} 한 말` }), ...(w.like ? [el('p', { textContent: '친구가 쓴 말과 글자는 달라도 뜻이 같은 말로 봤어요. 이런 짝은 손으로 골라 뒀어요.' })] : []), el('ul', { className: 'six' }, ...(lines ?? said[0].map((i) => T.lines[i])).map((l) => quote(l, said[1]))), ...(!lines && heads > said[0].length ? [el('p', { className: 'note', textContent: `근거는 ${said[0].length}곳 것만 실었어요.` })] : [])];
  else if (name) parts = [el('h2', { textContent: `“${w.word}”, 안 ${VERB} 사람도 찾아보면 아는 이름` }), el('p', { textContent: `${name[0]}. ${NAME}${name[1] === '명소' ? '에 있는 곳 이름이에요.' : `${name[1] === '등장인물' ? '에 나오는' : `의 ${name[1]}`} 이름이에요.`} ${name[2] ? '이 도구를 만들 때 Claude에게 물어 채운 이름이에요. GenRank.com 답은 아니에요.' : 'GenRank.com 답이 아니라 위키데이터에 적힌 것이에요.'}` }),
    ...(name[2] ? [] : [el('p', {}, el('a', { href: 'https://www.wikidata.org/wiki/' + T.item, target: '_blank', rel: 'noopener', textContent: '위키데이터에서 보기' }))])];
  else if (w.wiki) parts = [el('h2', { textContent: `“${w.word}”, 위키백과에도 있는 말` }), el('p', { textContent: `한국어 위키백과의 「${T.page}」 글에 나오는 말이에요. 안 ${VERB} 사람도 찾아 읽으면 할 수 있는 말이라 흐려졌어요.` }), el('p', {}, el('a', { href: `https://ko.wikipedia.org/wiki/${encodeURIComponent(T.page.replace(/ /g, '_'))}#:~:text=${encodeURIComponent(w.key)}`, target: '_blank', rel: 'noopener', textContent: '위키백과에서 보기' }))];
  else if (famous) parts = [el('h2', { textContent: `“${w.word}”, 유명해서 안 ${VERB} 사람도 아는 말` }), el('p', { textContent: `${famous.replace(/[“”]/g, '')}. 이 도구를 만들 때 Claude에게 “안 ${VERB} 사람도 알 만큼 유명한 ${VERB === '가 본' ? '것' : '장면과 줄거리'}”${VERB === '가 본' ? '을' : '를'} 따로 물어 받은 말이에요. GenRank.com 답은 아니에요.` })];
  else if (usual) {
    const [n, face, ai, text, q, week, name] = usual;
    parts = [el('h2', { textContent: `“${w.full ?? w.word}”, AI가 여러 ${what}에 붙이는 말` }), el('p', { textContent: `AI가 말한 ${what} ${T.size}개 가운데 ${n}개에 붙였어요. 이를테면 이런 문장이에요.` }), el('ul', { className: 'six' }, quote([ai, text, q, week], face, `, ${name}`))];
  } else parts = [el('h2', { textContent: `“${w.full ?? w.word}”, 아무 ${what}에나 붙는 감상 말` }), el('p', { textContent: '어디에 붙여도 말이 되는 감상 말을 손으로 골라 뒀어요. 이 말은 AI 답에서 온 것이 아니에요.' })];
  $('.in', d).replaceChildren(close, ...parts); open1(d);
}

// ── 지워진 한 줄을 그림 한 장으로 ──
async function save(btn, r, stamp) {
  const was = btn.textContent; btn.disabled = true; btn.textContent = '그리는 중이에요';
  try { await picture(r, stamp); btn.textContent = was; } catch { btn.textContent = NO_PICTURE; }
  btn.disabled = false;
}
async function picture(r, stamp = '') { // 위에 친구의 한 줄, 아래에 결과와 AI의 문장
  const v = tellOf(T, r.list), side = v.side, pair = v.near ?? v.face, foil = side ? side.lines : pair?.lines, head = side ? headOf(side, T, VERB) : pair ? quoted(pair) : '', INK = stamp ? '#fff' : '#111', PAPER = stamp ? '#111' : '#fff', GREY = stamp ? '#a8a8a8' : '#767676', DIM = stamp ? '#b8b8b8' : '#5f5f5f', W = 1080, H = foil ? 1350 : 1080, PAD = 84, FONT = '"Wanted Sans Variable", "Wanted Sans", sans-serif', c = el('canvas', { width: W, height: H }), g = c.getContext('2d');
  const top = stamp ? `${NAME}, ${stamp}` : `${NAME}, 진짜 ${DID}?`, home = new URL(BASE, location.href), LINE = W - PAD * 2;
  const TOP = 690, ai = r.list.some((w) => isGone(w) && byAI(w, T)), foot = [keyOf(T, r.list), foil || ai ? `출처: GenRank.com, ${weeksOf(foil ?? [[0, 0, 0, T.week]])}` : '', decodeURI(home.host + home.pathname + (free ? '' : `t/${body.id}`)).replace(/\/$/, '') + ` · ${{ 읽은: '읽었다는', '해 본': '해 봤다는', '가 본': '가 봤다는' }[VERB] ?? '봤다는'} 증명은 아니에요`].filter(Boolean);
  const texts = head + (foil ?? []).map((l) => T.ai[l[0]] + l[1]).join('');
  await Promise.all([document.fonts.load('800 90px ' + FONT, r.text + top + v.big + texts), document.fonts.load('400 34px ' + FONT, foot.join('') + v.small + texts)]).catch(() => {});
  const cells = (text, list) => { const out = [[]]; for (const [s, w, own] of pieces(glue(text), list)) for (const x of s.split(/([ \n]+)/)) { if (!x) continue; if (/[^ \n]/.test(x)) out.at(-1).push([x, w && isGone(w) ? faint(T, w) : own && isGone(own) ? 'soft' : '']); else if (out.at(-1).length) out.push([]); } return out.filter((v) => v.length); }; // 어절마다 [글자, 지운 꼴]
  const plain = (text, keys) => { let at = 0; const bold = hits(text, (k) => keys.has(k)); return glue(text).split(/(?= )/).map((x) => { const from = at + (x[0] === ' '); at += x.length; const s = x.trimStart(), out = []; let i = 0; for (const [a, b] of bold) if (a < at && b > from) { out.push([s.slice(i, a - from), ''], [s.slice(a - from, b - from), 'hit']); i = b - from; } return [...out, [s.slice(i), '']].filter((y) => y[0]); }); }; // AI 문장: 겹친 말만 짙게
  const pen = (px, weight, color) => { g.font = `${weight} ${px}px ${FONT}`; g.fillStyle = color; if ('letterSpacing' in g) g.letterSpacing = -px * 0.04 + 'px'; }, wide = (list) => list.reduce((a, [x]) => a + g.measureText(x).width, 0);
  const fit = (s, px, least, weight, color, y) => { do pen(px, weight, color); while (g.measureText(s).width > LINE && (px -= 1) > least); g.fillText(s, PAD, y, LINE); };
  const split = (word) => { // 한 줄보다 긴 말은 글자에서 나눈다
    const out = [[]]; let x = 0;
    for (const [s, gone] of word) for (const c of s) { const n = g.measureText(c).width; if (x && x + n > LINE) { out.push([]); x = 0; } const row = out.at(-1); if (row.at(-1)?.[1] === gone) row.at(-1)[0] += c; else row.push([c, gone]); x += n; }
    return out;
  };
  const lay = (words, px, least, tall) => { // 칸 높이(tall)에 들어갈 때까지 글자를 줄인다
    for (;; px -= 2) {
      pen(px, 800, INK); const rows = [[]], gap = px * 0.24; let x = 0;
      for (const w of words.flatMap((v) => (px <= 60 && wide(v) > LINE ? split(v) : [v]))) { const n = wide(w); if (x && x + n > LINE) { rows.push([]); x = 0; } rows.at(-1).push([x, w]); x += n + gap; }
      if (px <= least || (rows.length * px * 1.26 < tall && words.every((w) => wide(w) <= LINE))) return { px, rows };
    }
  };
  const tone = (how, quote) => (!how === quote ? GREY : INK); // AI 문장에서는 겹친 말만 짙고, 친구의 한 줄에서는 지워진 말만 흐리다
  const write = ({ px, rows }, y, quote = false) => rows.forEach((row, i) => { for (const [x0, w] of row) { let x = PAD + x0; for (const [s, how] of w) { pen(px, 800, tone(how, quote)); g.fillText(s, x, y + i * px * 1.26); const n = g.measureText(s).width; if (how === 'gone') { g.fillStyle = INK; g.fillRect(x, y + i * px * 1.26 - px * 0.36, n, px * 0.06); } x += n; } } });
  g.fillStyle = PAPER; g.fillRect(0, 0, W, H); fit(top, 46, 24, 800, INK, 130);
  const big = lay(cells(r.text, r.list), 124, 48, TOP - 290); write(big, 176 + (TOP - 250 - big.rows.length * big.px * 1.26) / 2 + big.px);
  g.fillStyle = stamp ? '#3a3a3a' : '#e2e2e2'; g.fillRect(PAD, TOP, LINE, 2); fit(v.big, 58, 34, 800, INK, TOP + 86);
  if (foil) { pen(34, 400, DIM); g.fillText(head, PAD, TOP + 142, LINE); }
  if (side) { // 똑같이 한 말에 맞춰 여섯 문장을 줄 세운다
    const MID = PAD + 420, fade = (x, n, from) => { const f = g.createLinearGradient(x, 0, x + n, 0); f.addColorStop(from, PAPER); f.addColorStop(1 - from, PAPER + '0'); g.fillStyle = f; g.fillRect(x, TOP + 160, n, 300); }, clip = (x, n, draw) => { g.save(); g.beginPath(); g.rect(x, TOP + 160, n, 300); g.clip(); draw(); g.restore(); };
    side.lines.forEach((l, i) => {
      const y = TOP + 200 + i * 48, [a, b, c] = around(l[1], side.word.key); pen(25, 400, DIM); g.fillText(T.ai[l[0]], PAD, y, 164);
      pen(30, 500, GREY); clip(PAD + 178, MID - PAD - 178, () => g.fillText(a, MID - g.measureText(a).width - (/\s$/.test(a) ? 0 : 2), y)); pen(30, 800, INK); g.fillText(b, MID, y); const n = g.measureText(b).width; pen(30, 500, GREY); clip(MID + n, W - PAD - MID - n, () => g.fillText(c, MID + n + 1, y));
    });
    fade(PAD + 178, 44, 0); fade(W - PAD - 56, 56, 1);
  } else if (foil) foil.reduce((y, l) => { const s = lay(plain(l[1], pair.keys), foil.length > 1 ? 36 : 44, 26, 280 / foil.length); write(s, y, true); return y + s.rows.length * s.px * 1.26 + 22; }, TOP + 206); // 센 수가 맞게 문장을 둘 다 싣는다
  else if (v.small) fit(v.small, 32, 22, 400, DIM, 950);
  foot.reverse().forEach((s, i) => fit(s, 32, 22, 400, DIM, H - 56 - 44 * i));
  if (/KAKAOTALK|Instagram|FBA[NV]|Line\/|NAVER\(/i.test(navigator.userAgent)) { // 앱 안에서 열린 브라우저는 내려받기를 막는 곳이 있다. 그림을 띄워 길게 눌러 저장하게 한다
    const d = $('#why'); $('.in', d).replaceChildren(el('button', { className: 'x', type: 'button', textContent: '닫기' }), el('h2', { textContent: '그림을 길게 눌러 저장하세요' }), el('img', { src: c.toDataURL('image/png'), alt: `${top}. ${v.big}`, className: 'shot' })); d.showModal(); return;
  }
  const file = new File([await new Promise((done) => c.toBlob(done, 'image/png'))], `진짜봤어_${NAME.replace(/[\\/:*?"<>|\s]+/g, '_')}.png`, { type: 'image/png' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], text: location.href }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = el('a', { href: URL.createObjectURL(file), download: file.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5e3);
}

const KEY = 'jinjja-bwasseo', MAX_KEPT = 100; // 첫 화면에도 100개까지라고 적어 둔다
const kept = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
const SENT = KEY + '-sent', sent = () => { try { return JSON.parse(localStorage.getItem(SENT)) || []; } catch { return []; } }; // 이 브라우저에서 내가 써서 보낸 줄
const print = (line) => { let a = 0xdeadbeef, b = 0x41c6ce57; for (const c of NAME + '\n' + line) { a = Math.imul(a ^ c.codePointAt(0), 2654435761); b = Math.imul(b ^ c.codePointAt(0), 1597334677); } return (a >>> 0).toString(36) + (b >>> 0).toString(36); }; // 글은 남기지 않고 지문만 남긴다
const isMine = (line) => sent().includes(print(line)), wrote = (line) => { if (!isMine(line)) try { localStorage.setItem(SENT, JSON.stringify([print(line), ...sent()].slice(0, MAX_KEPT))); } catch {} };
const store = (list) => { try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX_KEPT))); return true; } catch { return false; } }; // 저장이 막힌 브라우저면 false
const same = (x, name, line) => x.name === name && x.line === line; // 모아 둔 줄(line)도 "별명\n쓴 글" 꼴이다
const has = (line) => kept().some((x) => same(x, NAME, line)), took = (line) => kept().some((x) => same(x, NAME, line) && x.mine === true); // mine: true 친구가 인정한 내 줄 · 'me' 오늘의 한 줄로 혼자 쓴 내 줄 · false 내가 인정한 친구 줄
function keep(line, left, mine, week = T.week) {
  if (has(line) && (took(line) || mine !== true)) return true;
  const row = { name: NAME, line, left, mine, week, ...(free ? { k: free.k } : { id: body.id }) };
  return store([row, ...kept().filter((x) => !(x.name === NAME && (x.mine === 'me' && mine === 'me' || x.line === line)))]); // 혼자 쓴 줄은 이름마다 마지막 것 하나만 둔다
}
let shelving = 0;
async function shelf() { // 첫 화면: 인정한 한 줄이 이번 주 답에도 남아 있는지 다시 맞춰 본다
  const box = $('#kept'), list = kept(); $('#stage').classList.toggle('back', !!list.length); if (!list.length) { box.hidden = true; return; } // 모아 둔 줄이 있으면 예문 대신 그 줄을 먼저 보인다
  const card = (x, p, note, news = '', was = '') => {
    const drop = el('button', { type: 'button', textContent: '빼기' }); drop.setAttribute('aria-label', `${x.name} 한 줄 빼기`);
    drop.onclick = () => { if (store(kept().filter((y) => !same(y, x.name, x.line)))) shelf(); else drop.textContent = '저장이 막혀 빼지 못했어요'; };
    const href = `${x.id ? `${BASE}t/${encodeURIComponent(x.id)}/#` : `${BASE}any/#t=${wrap(x.name)}&k=${x.k}&`}a=${wrap(x.line)}${was}`, open = el('a', { href, textContent: '누가 한 말인지 보기' });
    const again = news && el('button', { type: 'button', textContent: '친구에게 보내기' }); if (again) again.onclick = () => pass(again, new URL(href, location.href).href, `${x.name}, ${x.mine ? '내' : '네'} 한 줄에서 ${news}`); // 새로 지워진 말이 있으면 다시 이야깃거리가 된다
    return el('li', {}, el('b', { textContent: `${x.name}, ${x.mine === 'me' ? '내가 쓴' : x.mine ? '인정받은' : nickOf(x.line) ? `인정한 ${nickOf(x.line)}의` : '인정한'} 한 줄` }), p, el('small', { textContent: note }), el('div', {}, ...(again ? [again] : []), open, drop));
  };
  const bare = (x) => el('p', { className: 'line', textContent: lineOf(x.line) }), mine = ++shelving; $('ul', box).replaceChildren(...list.map((x) => card(x, bare(x), '이번 주 답에 다시 맞춰 보는 중이에요.'))); box.hidden = false; // 자료를 기다리지 않고 모아 둔 줄부터 보인다
  const rows = await Promise.all(list.map(async (x) => {
    const p = bare(x);
    try {
      const t = await wordsFor(x.name, x.id ? await get(`${BASE}t/${encodeURIComponent(x.id)}/w.json`) : none(KIND[x.k].group));
      const words = check(t, lineOf(x.line));
      p.replaceChildren(...struck(t, lineOf(x.line), words));
      const list = (test) => [...new Set(counted(words).filter(test).map((w) => w.word))], quote = (a) => `“${a.join('”, “')}”`, lost = list((w) => isGone(w) && x.left.includes(w.key)), back = list((w) => !isGone(w) && !x.left.includes(w.key));
      const bits = counted(words).reduce((a, w) => a | (lost.includes(w.word) && w.kind === 'said' ? t.said[w.key][2] : 0), 0), who = minds(bits) > 2 ? 'AI ' + HANGUL[minds(bits)] : t.ai.filter((_, i) => bits >> i & 1).join(', '), now = who ? `이제 ${who}도 하는 말이에요` : '이제 지워지는 말이에요', weeks = Math.round((Date.parse(t.week) - Date.parse(x.week)) / 6048e5);
      const note = lost.length ? `그때는 남았던 ${quote(lost)}, ${now}.` : back.length ? `그때는 지워졌던 ${quote(back)}, 이제 다시 남는 말이에요.` : weeks > 0 ? `${weeks}주가 지나도 남은 말이 그대로예요.` : '새 답이 나오면 아직 남는 말인지 다시 맞춰 봐요.';
      return [lost.length + back.length, card(x, p, note, lost.length ? `${quote(lost)}, ${now}` : '', stampOf(x.week, words, (w) => !x.left.includes(w.key)))];
    } catch { return [0, card(x, p, '지금은 다시 맞춰 보지 못했어요.')]; } // 자료를 못 받아도 모아 둔 줄은 보인다
  }));
  if (mine === shelving) $('ul', box).replaceChildren(...rows.sort((a, b) => (b[0] > 0) - (a[0] > 0)).map((x) => x[1])); // 이번 주에 더 지워진 줄부터
}

// ── 상태 ──
const fail = (...list) => { say(...LOST); buttons(...list); return null; };
const FRESH = Math.random().toString(36).slice(2, 7), ask = (b) => share(b, 'ask=' + FRESH, `${NAME}, 진짜 ${DID}?`); // 화면을 새로 열 때마다 다른 물음이다

function send() { // 내가 묻는다
  turn++; put(el('div', { className: 'none' })); // 칸을 비워 두지 않는다
  say('친구에게 이 물음을 보내세요.', `친구가 ${WHEN} 어땠는지 한 줄로 써서 돌려보내요. ${rule0()} 단톡방이면 앞사람 줄 아래에 이어 쓸 수 있어요.`);
  buttons(['링크 보내기', ask], ['친구 말 붙여 넣기', () => paste(), true], ['내가 먼저 써 보기', () => write(), 'thin']);
}

// 단톡방에서는 앞사람 줄 아래에 이어 쓴다. 앞사람들 줄도 # 뒤에 같이 담겨서, 마지막 링크 하나로 다 보인다
const MAX_CHAIN = 6;
const alone = open(part.get('today')).slice(0, 20), today = () => Math.floor((Date.now() + 324e5) / 864e5), DONE = KEY + '-today'; // alone: 오늘의 한 줄에서 빼고 쓸 말(금지어). today: 한국 날짜
const broke = (t, s) => { const key = counted(check(t, alone))[0]?.key; return !!alone && check(t, s).some((w) => w.kind !== 'title' && ((w.key === key && !w.like) || flat(w.word).includes(flat(alone)))); }; // 금지어를 썼나
let earlier = [...new Set((part.get('m') || '').split('.').map(unwrap).filter(Boolean))].slice(0, MAX_CHAIN);
const QID = (part.get('ask') || part.get('q') || '').replace(/[^a-z0-9]/g, '').slice(0, 8), only1 = (q) => (q ? '&q=' + q : ''), tag = () => only1(QID) + (alone ? '&today=' + wrap(alone) : ''), chain = () => tag() + (earlier.length ? '&m=' + earlier.map(wrap).join('.') : '');
// 같은 물음에 친구 둘이 따로 답하면 링크가 둘로 갈라진다. 이 브라우저에서 열어 본 줄을 물음마다 기억해 두었다가 한 링크로 모아 보낸다. 물음 번호가 없는 줄은 어느 단톡방 것인지 몰라 모으지 않는다
const SEEN = KEY + '-asked', seen = () => { try { const all = JSON.parse(localStorage.getItem(SEEN)); return Array.isArray(all) ? all.filter((x) => Array.isArray(x?.[1])) : []; } catch { return []; } }; // [[물음, [줄, …]], …]
const heard = () => (QID ? seen().find(([k]) => k === NAME + ' ' + QID)?.[1] ?? [] : []), remember = (line) => { if (QID) try { localStorage.setItem(SEEN, JSON.stringify([[NAME + ' ' + QID, [wrap(line), ...heard().filter((x) => unwrap(x) !== line)].slice(0, MAX_CHAIN)], ...seen().filter(([k]) => k !== NAME + ' ' + QID)].slice(0, 30))); } catch {} };
async function others(now) { // 이 줄(now) 말고 앞사람들이 쓴 줄
  const box = $('#others'), apart = now && !isMine(now) ? heard().map(unwrap).filter((x) => x && x !== now && !earlier.includes(x)) : [], list = [...earlier.filter((x) => x !== now), ...apart].slice(0, MAX_CHAIN); box.hidden = !list.length; if (!list.length) return;
  $('h2', box).textContent = list.every(isMine) ? '내가 쓴 줄' : apart.length ? '다른 친구가 쓴 줄' : alone ? '친구가 먼저 쓴 줄' : '앞에서 쓴 줄';
  const t = await load().catch(() => null); if (!t) { box.hidden = true; return; }
  $('.note', box).hidden = apart.length || list.length < MAX_CHAIN - 2;
  const all = $('.gather', box); all.hidden = !apart.length; all.onclick = () => share(all, 'a=' + wrap(now) + tag() + '&m=' + list.map(wrap).join('.'), `${NAME}, 진짜 ${DID}? 친구들이 쓴 ${list.length + 1}줄`);
  $('ul', box).replaceChildren(...list.map((x) => {
    const words = check(t, lineOf(x)), open = el('a', { textContent: '이 줄 보기', href: '#' + (free ? `t=${wrap(NAME)}&k=${free.k}&` : '') + 'a=' + wrap(x) + tag() + '&m=' + [...list.filter((y) => y !== x), ...(now ? [now] : [])].map(wrap).join('.') });
    return el('li', {}, ...(isMine(x) && !list.every(isMine) ? [el('b', { textContent: '내 줄' })] : nickOf(x) ? [el('b', { textContent: nickOf(x) })] : []), el('p', { className: 'line' }, ...struck(t, lineOf(x), words)), el('small', { textContent: tellOf(t, words).big + ' ' }), open);
  }));
}

let asked = false; // 친구가 물어봐서 들어왔나
const lastNick = () => { try { return localStorage.getItem(KEY + '-by') || ''; } catch { return ''; } };
const TITLE = HOME ? '' : `${NAME}, 진짜 ${DID}?`;
const rule0 = () => free ? '목록에 없는 이름이라 아무 데나 붙는 말만 지워져요.' : body.known ? 'GenRank.com이 모은 답에 아직 없는 이름이라, 흔한 말과 유명한 말만 지워져요.' : `안 ${VERB} AI도 하는 말은 지워져요.${body.thin ? ' 모아 둔 AI 답이 적은 이름이라 지워지는 말도 적어요.' : ''}`;
const MASH = /asd|sdf|dfg|fgh|ghj|hjk|jkl|qwe|wer|ert|rty|tyu|yui|uio|iop|zxc|xcv|cvb|vbn|bnm/i; // 자판을 그냥 훑은 글자
const thin = (t, s) => { if (sour(s)) return false; if (!/[가-힣]/.test(s) && (s.match(/[a-z]{3,}/gi) ?? []).some((w) => MASH.test(w))) return true; const list = check(t, s); return !counted(list).some(isGone) && stays(list).length < 2; }; // "asdf", "진짜 봤다니까"처럼 아직 이야기가 없는 글
const MOST = 120; // 한 번에 맞춰 보는 글자 수. 넘으면 잘라 내지 않고 알린다
function form(value, hint, label, nick, go) { // 글 한 칸(과 별명 칸). go(글, 별명)가 끝날 때까지 단추를 잠근다
  const box = el('textarea', { className: 'box', rows: 3, value, placeholder: hint }), by = nick === null ? null : el('input', { className: 'nick', maxLength: 10, placeholder: '별명 (안 적어도 돼요)', value: nick });
  box.setAttribute('aria-label', label); by?.setAttribute('aria-label', '별명'); const long = el('p', { className: 'from', hidden: true }); long.setAttribute('role', 'status'); put(el('div', {}, box, long, ...(by ? [by] : [])));
  const draw = () => { box.style.height = 'auto'; box.style.height = box.scrollHeight + 4 + 'px'; const b = $('.btn', acts); const n = [...box.value.trim()].length; long.hidden = n <= MOST; long.textContent = long.hidden ? '' : `${MOST}자까지 맞춰 볼 수 있어요. 지금 ${n}자니까 보고 싶은 부분만 남겨 주세요.`; if (b) b.disabled = !n || n > MOST; };
  let busy = false;
  const send = async () => {
    const s = box.value.replace(/\s+/g, ' ').trim(); if (!s || [...s].length > MOST || busy) return;
    const b = $('.btn', acts), was = b.dataset.was ??= b.textContent; busy = b.disabled = box.readOnly = true; b.textContent = '지우는 중이에요';
    const here = (words) => () => { if (box.isConnected) say(...words); }, t = await attempt(load, { slow: here(SLOW), lost: here(LOST) }); busy = box.readOnly = false; if (!box.isConnected) return; b.textContent = t ? was : '다시 해 보기'; draw(); if (!t) return; // 쓴 글은 그대로 두고, 같은 단추로 다시 해 본다
    if (thin(t, s)) { say(`아직 ${NAME} 이야기가 없어요.`, `${WHEN} 어땠는지 조금만 더 적어 보세요.`); box.focus(); return; }
    go(rowOf(by?.value.replace(/\s+/g, ' ').trim() || '', s));
  };
  box.oninput = draw; box.onkeydown = (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); send(); } }; if (by) by.onkeydown = (e) => { if (e.key === 'Enter' && !e.isComposing) send(); };
  return { box, by, draw, send };
}
function write(first = '') { // 한 줄 쓰기. first: 고쳐 쓸 줄
  turn++; $('#foil').hidden = true; flip(false); h1.textContent = TITLE; const guest = asked || earlier.length > 0; // 친구들 사이에서 쓴다. 다 쓸 때까지 AI가 한 말을 감춘다
  if ((guest || alone) && !first) document.documentElement.classList.add('asked');
  const relay = alone && earlier.length > 0; // 친구가 같은 말을 빼고 먼저 썼다. 다 쓸 때까지 친구 줄은 감춘다
  const { box, draw, send } = form(lineOf(first), `${WHEN} 어땠어?`, '내가 쓰는 한 줄', guest ? nickOf(first) || lastNick() : null, (row) => { if (broke(T, lineOf(row))) { say(`“${alone}”${iga(alone).slice(alone.length)} 들어 있어요.`, '오늘의 금지어예요. 빼고 다시 써 보세요.'); box.focus(); return; } if (guest) try { localStorage.setItem(KEY + '-by', nickOf(row)); } catch {} mine(row); });
  if (first) say(alone ? `“${alone}” 빼고 고쳐 써 보세요.` : '한 줄을 고쳐 써 보세요.', '나만 아는 얘기를 적어 보세요.');
  else if (asked) say('친구가 물어봤어요.', `${WHEN} 어땠는지 한 줄로 써 보세요. ${rule0()} 나만 아는 얘기를 적어 보세요.`);
  else if (alone) say(`“${alone}” 빼고 한 줄 써 보세요.`, `안 ${VERB} AI들이 똑같이 한 말이라 금지어예요. ${relay ? `${byWho(earlier[0])} 먼저 썼어요. 나도 쓰면 ${earlier.length > 1 ? '모두' : '두 줄이'} 같이 보여요.` : `${WHEN} 어땠는지, 나만 아는 얘기를 적어 보세요.`}`);
  else if (guest) say('앞사람 줄에 이어서 써요.', `${WHEN} 어땠는지 한 줄로 써 보세요. ${rule0()} 나만 아는 얘기를 적어 보세요.`);
  else say('', `“나 ${DID === '가 봤어' ? '거기' : '그거'} ${DID}” 하는 친구에게 물어보거나, 먼저 한 줄 써 보세요. ${rule0()}`);
  if (relay && !first) $('#others').hidden = true; else others(''); buttons(['지워 보기', send], ...(guest || first || alone ? [] : [['친구에게 물어보기', ask, true], ['친구 말 붙여 넣기', () => paste(), 'thin']]));
  draw(); if (asked || first || alone) box.focus({ preventScroll: true });
}
function paste() { // 친구가 단톡방에 이미 쓴 말을 붙여 넣는다. 답을 기다리지 않아도 바로 인정하거나 되물을 수 있다
  turn++; $('#foil').hidden = true; flip(false); h1.textContent = TITLE;
  const { box, by, draw, send } = form('', '친구가 쓴 말을 그대로', '친구가 한 말', '', (row) => { history.replaceState(null, '', '#' + (free ? `t=${wrap(NAME)}&k=${free.k}&` : '') + 'a=' + wrap(row)); theirs(row); });
  by.placeholder = '친구 별명 (안 적어도 돼요)'; box.onpaste = (e) => { const talk = talkOf(e.clipboardData?.getData('text') ?? ''); if (talk && !box.value.trim()) { e.preventDefault(); by.value = talk.who; box.value = talk.said; draw(); } };
  say('친구가 뭐라고 했나요?', `단톡방에 쓴 말을 붙여 넣으면 안 ${VERB} AI도 하는 말이 지워져요.`);
  buttons(['지워 보기', send], ['친구에게 물어보기', ask, true]); draw(); box.focus({ preventScroll: true });
}

const ABOUT = () => (T.group === '곳' ? '거기' : T.group === '게임' ? '게임' : '작품'), sendMine = (b, r) => share(b, 'a=' + wrap(r.row) + mark(r) + chain(), tellOf(T, r.list).never ? `${NAME}, 솔직히 말할게.\n“${lineOf(r.row)}”` : `${NAME}, ${alone ? `나도 “${alone}” 빼고 썼어` : `나 진짜 ${DID}`}. 인정?\n${r.list.some(isGone) ? hide(r) + '\n' : ''}${tellOf(T, r.list).big}`); // 지워진 말이 없으면 한마디가 그 줄을 그대로 옮기니 두 번 적지 않는다. 털어놓은 줄에는 "인정?"을 붙이지 않는다
const solo = (r) => alone && !asked && !earlier.length && !tellOf(T, r.list).never, SOLO = () => ` 친구도 “${alone}” 빼고 쓰면 두 줄이 같이 보여요.`; // 혼자 쓴 오늘의 한 줄은 친구에게 같은 금지어로 넘긴다
const mineButtons = (s, r, label) => buttons(solo(r) ? ['친구에게 넘기기', (b) => share(b, 'today=' + wrap(alone) + only1(QID || FRESH) + '&m=' + wrap(s), `${NAME}, “${alone}” 빼고 말해 봐.\n나는 썼어. 너도 쓰면 내 줄이 보여.`)] : [label, (b) => sendMine(b, r)], ['고쳐 쓰기', () => write(s), true], ['그림으로 저장', (b) => save(b, r), 'thin']);
async function mine(s) { // 내가 쓴 글이 지워진 뒤
  say('지우는 중이에요.'); buttons(['고쳐 쓰기', () => write(s), true]); others(s);
  const r = await erase(s).catch(() => fail(['다시 해 보기', () => mine(s)], ['고쳐 쓰기', () => write(s), true])); if (!r) return;
  wrote(s); history.replaceState(null, '', '#' + (free ? `t=${wrap(NAME)}&k=${free.k}&` : '') + 'a=' + wrap(s) + mark(r) + chain()); // 새로고침해도 내 줄이 남아 있게
  document.documentElement.classList.remove('asked');
  const put1 = alone && r.left.length && !tellOf(T, r.list).never && keep(s, r.left, 'me') ? ' 첫 화면에 모아 뒀어요.' : ''; if (alone) try { localStorage.setItem(DONE, body.id + ' ' + today()); } catch {}
  reveal(r, !r.all ? EMPTY(WHEN) : (({ doubt, blank, never }) => never ? '' : doubt ? '나만 아는 얘기를 하나 더 적어 보세요.' : blank ? `${ABOUT()} 얘기인 줄 친구가 알 수 있게, 뭐가 기억나는지도 적어 보세요.` : '')(tellOf(T, r.list)) + put1 + (solo(r) ? SOLO() : ''), true);
  mineButtons(s, r, asked || alone ? '친구에게 보내기' : '친구에게 보여 주기');
}

async function theirs(s) { // 친구가 쓴 글을 물어본 사람이 본다
  if (isMine(s) && took(s)) { answer(s, true); return; } // 첫 화면에 모아 둔, 인정받은 내 줄
  h1.textContent = `${NAME}, ${byWho(s)} 쓴 한\u00A0줄`; say('지우는 중이에요.'); buttons(); others(s); if (!isMine(s)) remember(s);
  const r = await erase(s).catch(() => fail(['다시 해 보기', () => theirs(s)])); if (!r) return;
  if (isMine(s)) { // 내가 써서 보낸 줄이다. 인정은 친구가 한다
    h1.textContent = `${NAME}, 내가 쓴 한\u00A0줄`; reveal(r, solo(r) ? SOLO().trim() : '친구에게 이렇게 보여요.');
    mineButtons(s, r, '친구에게 보내기'); return;
  }
  const rest = stays(r.list).length || !r.all; // 남은 말이 있나
  const v = tellOf(T, r.list), next = nextOf(s, v.blank);
  const choose = () => { // 거의 다 지워졌으면 “글쎄”를, 지워진 말도 있지만 남은 말이 더 많으면 “인정”을 먼저 권한다. 그 밖에는 어느 쪽도 권하지 않는다. 정하는 건 물어본 사람이다
    h1.textContent = `${NAME}, ${byWho(s)} 쓴 한\u00A0줄`; flip(false);
    reveal(r, since(r) + (alone && !broke(T, lineOf(s)) ? `“${alone}” 빼고 쓴 줄이에요. ` : '') + (v.never ? '스스로 털어놓았으니 말은 안 따져도 돼요.' : v.blank ? `${r.list.some(isGone) ? '누구나 하는 감상 말만 겹쳐서' : 'AI가 한 말과 겹친 말이 없어서'}, ${ABOUT()} 얘기인지는 이 도구도 몰라요. 애매하면 더 물어보세요.` : /없는 말이에요/.test(v.big) ? 'AI가 안 했을 뿐, 맞는 말인지는 내가 정해요.' : '인정할지는 내가 정해요.'));
    buttons(...(v.never ? [[`“${JOIN[0]}” 보내기`, (b) => share(b, 'n=' + wrap(s) + chain(), `${NAME}, ${v.never === '안' ? ({ 읽은: '안 읽었구나', '해 본': '안 해 봤구나', '가 본': '안 가 봤구나' }[VERB] ?? '안 봤구나') + '. ' : ''}${JOIN[0]}`)], ['그래도 인정', yes, true]] : v.doubt ? [['글쎄…', () => no()], [rest ? '인정' : '그래도 인정', yes, true]] : [['인정', yes, !v.sure], ['글쎄…', () => no(), true]]), ['나도 한 줄 써 보기', () => { earlier = [s, ...earlier.filter((x) => x !== s)].slice(0, MAX_CHAIN); write(); }, 'thin']);
  };
  const again = () => { turn++; store(kept().filter((x) => !same(x, NAME, s))); choose(); };
  const yes = () => {
    const old = has(s), saved = keep(s, r.left, false); h1.textContent = `${NAME}, 인정했어요`; flip(!old);
    say(rest ? `${nickOf(s) || '친구'} 말을 믿기로 했어요.` : '다 지워졌지만 믿어 주기로 했어요.', (saved ? '첫 화면에 모아 뒀어요. ' : LOCKED) + '알려 주면 이번엔 친구가 되물어요.');
    buttons(['친구에게 알려 주기', (b) => share(b, 'y=' + wrap(s) + mark(r) + chain(), `인정. ${NAME}, 진짜 ${DIDNE}`)], ['다시 정하기', again, true]);
  };
  const no = (picked = '') => { // 남은 말 하나를 골라 더 물을 수 있다. 안 겪었어도 물어볼 거리가 생긴다
    const stay = [...r.p.querySelectorAll('.stay')]; h1.textContent = `${NAME}, 글쎄…`;
    stay.forEach((x) => { const on = x.textContent === picked; x.classList.add('ask'); x.classList.toggle('on', on); x.tabIndex = 0; x.setAttribute('role', 'button'); x.setAttribute('aria-pressed', on); tap(x, () => no(on ? '' : x.textContent)); });
    say('아직 모르겠어요.', `“${next}” 하고 되물어 보세요.${v.blank || sour(s) ? '' : ' 안 ' + VERB + ' AI는 지루하다는 말을 거의 안 해요.'}${stay.length ? ' 남은 말을 하나 누르면 그 이야기를 더 물어요.' : ''}`);
    buttons([picked ? `“${picked}” 더 묻기` : `“${next}” 묻기`, (b) => share(b, 'n=' + wrap(s) + (picked ? '&w=' + wrap(picked) : '') + chain(), picked ? `글쎄… ${NAME}, “${picked}” 얘기 더 해 봐` : `글쎄… ${NAME}, ${next}`)], ['다시 정하기', () => { calmDown(); choose(); }, true]);
  };
  const calmDown = () => r.p.querySelectorAll('.stay').forEach((x) => { x.classList.remove('ask', 'on'); x.onclick = x.onkeydown = null; for (const a of ['tabindex', 'role', 'aria-pressed']) x.removeAttribute(a); });
  if (has(s)) yes(); else choose(); // 전에 인정한 줄을 다시 열었다
}

async function answer(s, ok) { // 인정 / 글쎄를 받았다
  const again = () => { asked = true; write(s); }; // 친구에게 다시 답하는 것이라 별명과 "친구에게 보내기"를 잇는다
  h1.textContent = ok ? `${NAME}, 인정받았어요` : `${NAME}, 친구가 더 물어봐요`; say('지우는 중이에요.'); buttons(); others(s);
  const r = await erase(s).catch(() => fail(['다시 해 보기', () => answer(s, ok)])); if (!r) return;
  if (ok && !isMine(s)) { h1.textContent = `${NAME}, 인정받은 한 줄`; say('친구가 인정한 줄이에요.', '내가 쓴 줄이면 눌러 주세요. 첫 화면에 모아 두고, 이번엔 내가 물어볼 차례예요.'); buttons(['내가 쓴 줄이에요', () => { wrote(s); answer(s, true); }], ['나도 써 보기', () => write(), true]); }
  else if (ok) { const old = took(s), was = before(r), saved = keep(s, was?.left ?? r.left, true, was?.week); say('친구가 인정했어요.', (saved ? '' : LOCKED) + '이번엔 내가 물어볼 차례예요.'); buttons(['다른 걸로 되묻기', () => pick()], ['같은 걸로 되묻기', ask, true], ['그림으로 저장', (b) => save(b, r, '인정'), 'thin']); flip(!old); }
  else if (tellOf(T, r.list).never) { h1.textContent = `${NAME}, 친구가 ${JOIN[1]}`; say(`“${JOIN[0]}” 하고 물어봤어요.`, `${{ 본: '보고', 읽은: '읽고', '해 본': '해 보고', '가 본': '가 보고' }[VERB] ?? '보고'} 나서 한 줄 써 보세요. 이 링크를 다시 열면 돼요.`); buttons(['다시 쓰기', again], ['친구에게 되묻기', ask, true]); }
  else { const w = open(part.get('w')), blank = tellOf(T, r.list).blank; say(w ? `“${w}” 이야기를 더 듣고 싶대요.` : `“${nextOf(s, blank)}” 하고 물어봤어요.`, w || blank || sour(s) ? '나만 아는 얘기를 하나 더 적어 보세요.' : `없었으면 제일 좋았던 ${OBJ} 적어도 돼요.`); buttons(['다시 쓰기', again]); }
}

// ── 이름 고르기 ──
let names = null, only = ''; // only: 고른 종류
const SORTS = [['', '전부'], ['영화', '영화'], ['드라마 방송', '드라마 · 방송'], ['책', '책'], ['만화 웹툰 애니', '만화 · 애니'], ['게임', '게임'], ['곳 축제', '여행지'], ['공연', '공연']];
const pairs = (s) => new Set([...s].map((_, i) => s.slice(i, i + 2)).filter((x) => x.length > 1));
const listOf = async () => (names ??= await get(BASE + 'titles.json')); 
async function pick(said = '', guess = []) { // said: 첫 화면에 적은 친구 말. 비우면 고른 이름으로 묻는다. guess: 친구 말에 스치듯 든 이름, 맨 앞에 보인다
  const then = said ? 'a=' + wrap(said) : 'send', to = (id, name, k) => (id ? `${BASE}t/${encodeURIComponent(id)}/#${then}` : `${BASE}any/#t=${wrap(name)}&k=${k}&${then}`);
  const d = $('#pick'), ul = $('.list', d), q = $('.find', d), sorts = $('.sorts', d); $('h2', d).textContent = said ? '무엇을 두고 한 말이에요?' : '무엇을 물어볼까요?'; if (!d.open) d.showModal();
  const note = (text) => el('li', { className: 'note', textContent: text });
  if (!names) {
    ul.replaceChildren(note(LIST_WAIT));
    if (!await attempt(listOf, { slow() {}, lost: () => ul.replaceChildren(note(LIST_LOST)) })) return;
  }
  const row = ([id, name, kind]) => el('li', {}, el('a', { href: to(id, name, { 책: 'r', 만화: 'r', 게임: 'p', 곳: 'g' }[kind] ?? 's') }, name, el('small', { textContent: kind === '곳' ? '여행지' : kind })));
  const missing = (name, more) => [note(more ? `찾는 이름이 여기 없으면 “${name}” 그대로 물어볼 수 있어요. 친구가 어쨌대요?` : NO_NAME(name, (name.at(-1).charCodeAt(0) - 0xac00) % 28 > 0 ? '은' : '는')),
    el('li', { className: 'kinds' }, ...Object.entries(KIND).map(([k, v]) => el('a', { href: to('', name.slice(0, 30), k) }, v.label, el('small', { textContent: v.hint }))))];
  const draw = () => {
    const s = flat(q.value), hit = !s ? names.filter((t) => !only || only.split(' ').includes(t[2])) : names.filter((t) => flat(t[1]).includes(s) || t[3]?.split('|').some((a) => a.includes(s)));
    sorts.hidden = !!s; sorts.replaceChildren(...SORTS.map(([k, label]) => { const b = el('button', { type: 'button', textContent: label, onclick: () => { only = k; draw(); ul.scrollTop = 0; } }); b.setAttribute('aria-pressed', k === only); return b; }));
    if (!s) { ul.replaceChildren(...(only ? hit : [...guess, ...hit.filter((t) => !guess.includes(t))]).map(row)); return; }
    const exact = (t) => flat(t[1]) === s || t[3]?.split('|').includes(s); hit.sort((a, b) => exact(b) - exact(a));
    if (hit.length) { ul.replaceChildren(...hit.slice(0, 80).map(row), ...(hit.some(exact) ? [] : missing(q.value.trim(), true))); return; }
    const mine = pairs(s), near = names.map((t) => [[...pairs(flat(t[1]))].filter((x) => mine.has(x)).length, t]).filter((x) => x[0] >= Math.max(1, mine.size / 2)).sort((a, b) => b[0] - a[0]).slice(0, 3);
    ul.replaceChildren(...missing(q.value.trim()), ...(near.length ? [note('비슷한 이름'), ...near.map((x) => row(x[1]))] : []));
  };
  q.oninput = draw; draw(); q.focus();
}
// ── 첫 화면에서 바로 쓰기 ──
if ($('#try')) {
  const box = $('#try .box'), note = $('#try .from'), go = (id, hash) => { location.href = `t/${encodeURIComponent(id)}/#${hash}`; };
  box.onkeydown = (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); $('#try').requestSubmit(); } };
  box.oninput = () => { note.hidden = true; box.style.height = 'auto'; box.style.height = box.scrollHeight + 4 + 'px'; };
  $('#try').onsubmit = async (e) => {
    e.preventDefault(); const talk = talkOf(box.value), s = (talk?.said ?? box.value).replace(/\s+/g, ' ').trim(), row = rowOf(talk?.who ?? '', s), tell = (text) => { note.textContent = text; note.hidden = false; };
    if (s && !unwrap(wrap(row))) { tell('글자가 없어요. 친구가 쓴 말을 넣어 주세요.'); return; }
    if (!s) { go(body.id, 'a=' + wrap($('#try').dataset.line)); return; } // 빈칸으로 누르면 예문을 지워 보인다
    if ([...s].length > MOST) { tell(`${MOST}자까지 맞춰 볼 수 있어요. 지금 ${[...s].length}자니까 보고 싶은 부분만 남겨 주세요.`); return; }
    if (!await attempt(listOf, { slow: () => tell(SLOW.join(' ')), lost: () => tell(LIST_LOST) })) return; note.hidden = true;
    const { sure, maybe } = namesIn(s, names), t = sure ?? talk?.all.slice().reverse().map((x) => namesIn(x, names).sure).find(Boolean); if (!t) { pick(row, maybe); return; } // 친구 말에 이름이 없으면 앞에서 오간 말에서 찾는다
    const rest = tokens(s).filter((x) => !x.link && !callsOf(t).some((n) => n.includes(flat(x.key)))); go(t[0], rest.length ? 'a=' + wrap(row) : 'send'); // “기생충 봤어”뿐이면 지울 말이 없으니 링크로 묻는다
  };
}
document.querySelectorAll('[data-pick]').forEach((b) => { b.onclick = () => pick(); });
document.querySelectorAll('[data-word]').forEach((b) => tap(b, (e) => { if (e?.ctrlKey || e?.metaKey) return; e?.preventDefault(); attempt(load, { slow: () => sorry(SLOW), lost: () => sorry() }).then((t) => { if (t) why({ key: b.dataset.word, word: b.textContent }); }); }));
document.querySelectorAll('dialog').forEach((d) => { d.onclick = (e) => { if (e.target === d || e.target.matches('.x')) d.close(); }; });

// ── 오늘의 한 줄 ── 한국 날짜로 하나씩 돌아간다. 빌드가 첫 짝을 그려 두고, 여기서 오늘 것으로 바꿔 쓴다
function daily() {
  const box = $('#today'), all = JSON.parse($('#days').textContent), [id, name, word, lines, verb] = all[today() % all.length], go = $('.btn', box); let old = false; try { old = localStorage.getItem(DONE) === id + ' ' + today(); } catch {}
  $('.name', box).textContent = name; $('.gone', box).textContent = word; go.href = `t/${encodeURIComponent(id)}/#today=${wrap(word)}`;
  $('.tell', box).replaceChildren(old ? '오늘 것은 썼어요. 내일은 다른 작품이 나와요.' : `안 ${verb} AI ${HANGUL[lines.length]}이 똑같이 한 말이라 금지어예요. `, ...(old ? [] : [el('span', { className: 'from' }, ...lines.flatMap(([ai, q], i) => [i ? ', ' : '', el('a', { href: source(q), textContent: $('#days').dataset.ai.split('|')[ai] })]), ' ', el('small', { textContent: weeksOf(lines.map(([, , w]) => [0, 0, 0, w]), false) }))]));
  if (old) go.textContent = '다시 써 보기';
}

// ── 시작 ──
function start() {
  if (Date.now() - Date.parse(body.week) > 15 * 864e5) { const old = el('p', { className: 'from', textContent: STALE(weekOf(body.week)) }); if (LIST) $('footer').prepend(old); else (HOME ? $('#try') : acts).after(old); } // 새 답은 한 주에 한 번 온다. 단추 바로 아래에 적는다
  if (LIST) return;
  if (HOME) { daily(); shelf(); return; }
  for (const k of ['a', 'y', 'n']) { const s = part.has(k) && unwrap(part.get(k)); if (s) { if (k === 'a') theirs(s); else answer(s, k === 'y'); return; } if (part.has(k)) { write(); say(...CUT); return; } }
  if (part.has('send')) { send(); return; }
  asked = part.has('ask'); write();
}
addEventListener('hashchange', () => { scrollTo(0, 0); location.reload(); });
if (free && part.has('t') && !open(part.get('t'))) { write(); say(CUT[0], CUT_NAME); acts.replaceChildren(); }
else start();
