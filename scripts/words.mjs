// 답 원문에서 "이름마다 AI가 한 말"을 모으는 공용 함수. 원본 응답은 저장소에 넣지 않는다.
import { root, tokens, isLink } from '../lib/match.js';

export const AI = {
  'openai/gpt-6-luna': 'ChatGPT',
  'serpapi/naver-ai-overview': '네이버 AI 브리핑',
  'anthropic/claude-haiku-5.5': 'Claude',
  'google/gemini-3.5-flash-lite': 'Gemini',
  'serpapi/google-ai-overview': '구글 AI 개요',
  'serpapi/naver-ai-mode': '네이버 AI탭',
};
export const NAMES = Object.values(AI);

const KIND = [ // GenRank 질문 카테고리 → 이름의 종류
  [/^content-film/, '영화'], [/^content-tv-anime/, '애니'], [/^content-tv-(variety|reality|talk|comedy)/, '방송'], [/^content-tv/, '드라마'],
  [/^content-books|^content-webnovels/, '책'], [/^content-manga/, '만화'], [/^content-webtoons/, '웹툰'],
  [/^content-gaming-esports/, null], [/^content-gaming/, '게임'],
  [/^places-(cities|cultural|entertainment|travel)/, '곳'], [/^places$/, '곳'], [/^events(-cultural|-entertainment)?$/, '축제'],
];
export const GROUP = { 영화: '이야기', 드라마: '이야기', 방송: '이야기', 애니: '이야기', 만화: '이야기', 웹툰: '이야기', 책: '이야기', 공연: '이야기', 게임: '게임', 곳: '곳', 축제: '곳' };

export function kindOf(question) {
  for (const c of question.categories || []) for (const [re, kind] of KIND) if (re.test(c.slug || c)) return kind;
  return null;
}

// 마크다운 · 태그 · 각주 찌꺼기만 뗀다. 글자와 숫자는 원문 그대로 둔다(줄 머리 숫자는 "1. "처럼 목록 번호일 때만 뗀다)
export const clean = (s) => s
  .replace(/<\s*\/?\s*(?:InlineEntity|br|b|i|p|span|sup|sub|a|strong|em|ul|ol|li|div|table|tr|td|th)\b[^>]*>/gi, '')
  .replace(/\$\\[a-z]+\$/gi, ' ').replace(/\\([~\-*_.!#()[\]])/g, '$1').replace(/&lt;([^&<>]{1,40})&gt;/g, '<$1>').replace(/\s?\b(?=[\w-]*\d)(?=[\w-]*[a-z])(?=[\w-]*[A-Z])[\w-]{16,}\b/g, '')
  .replace(/\*\*|__|`/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\[([^\]\d][^\]]*)\]/g, '$1').replace(/https?:\S+|\bwww\.\S+|\b[\w-]+(?:\.[\w-]+)*\.(?:kr|jp|com|net|org|gov|edu|io|wiki|travel)\b\S*/g, ' ').replace(/\(\s*\)/g, '')
  .replace(/&(lt|gt|amp|quot|nbsp);/g, ' ').replace(/(\s*\[\d+\])+/g, '').replace(/[*_]{1,3}/g, '')
  .replace(/[\u{1F000}-\u{1FAFF}\u2190-\u21FF\u2600-\u27BF\u2B00-\u2BFF\uFE0F]|\p{Cf}/gu, '')
  .replace(/^\s*\|\s*|\s*\|\s*$/g, '').replace(/\s*\|\s*/g, ' · ').replace(/^[\s#>*\-•·]+/, '').replace(/^\d{1,2}[.)]\s+/, '').replace(/^[\s>*\-•·]+/, '')
  .replace(/\s+/g, ' ').trim();
export const plainName = (n) => n.replace(/[《》〈〉「」『』"']/g, '').replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();

// AI가 이용자에게 한 안내("취향을 알려주시면 추천해 드릴게요"), 면책 문구, 다른 작품에 견준 말. 이 작품을 두고 한 말이 아니다.
export const isChat = (s) => /(알려|말씀해|적어|골라|선택해)\s?(주시면|주세요|주시겠|줘)|(추천|정리|안내|소개|좁혀|찾아)\S*\s?(해\s?)?(드릴|드리겠|드려요|드립니다|드렸)|궁금하(시|신)|정확하지 않은|포함될 수 있(습|어)|AI (답변|생성)|출처:|검색 결과|^(참고|주의|팁|안내|요약|정리)(사항)?s?[:：]|(확인|참고)(하세요|해 주세요|하시기|하시면|을 권)|어떤 .{0,20}(좋아하|찾으|원하)(시|세)|기준으로 (정리|추천|골랐)|제가 (확인|추천|아는)/.test(s)
  || /함께 언급|다음으로 (꼽|많이|언급)|(전자|후자)(는|가|도)|두 (작품|영화|드라마|게임|곳) 모두|확인하지 못|확인하기 (어렵|어려)|확인되지 않|이번 (검색|답변|자료)|위 (목록|작품|순위)|순위(는|에서) .{0,12}(다를|달라)/.test(s)
  || /알려\s?(주면|줘)|골라\s?드릴|참고만|이 (두|세|네|다섯|여섯|일곱) (곳|편|권|작품|게임)(이|을|은|를)|TOP ?\d|베스트 ?\d|｜|�|(^|\s)[가-힣][a-z]{3,}/.test(s); // 뒤쪽은 블로그 글 제목과 깨진 글자("외modern")

// 띄어쓰기와 문장 부호가 달라도 같은 이름("탑건 매버릭" = "탑건: 매버릭")
const flats = new Map(), flat = (s) => flats.get(s) ?? flats.set(s, s.replace(/[\s:·,.!?~\-–—'"’‘“”]/g, '')).get(s); // 이름마다 같은 문장을 다시 재서 기억해 둔다
const quotedOther = (s, mine) => [...s.matchAll(/[《〈<「『]([^》〉>」』]{2,40})[》〉>」』]/g)].map((m) => m[1]).filter((n) => !mine.some((m) => n.includes(m) || m.includes(n)));
// 축제 이야기에 "베니스 카니발은"처럼 남의 축제가 주어나 제목으로 나오면 그 이름을 돌려준다("화려한 축제는"은 이름이 아니다)
const otherFest = (s, mine) => [...s.matchAll(/([가-힣]{2,}) (카니발|축제|페스티벌|영화제)(?=은|는|이|가|\s*[(:·]|$)/g)].filter((m) => !/(는|은|한|인|된|적|의|던|운|큰|진|리|표)$/.test(m[1]) && !mine.some((n) => n.includes(m[1]) || m[0].includes(n))).map((m) => m[0]);
const mentions = (text, name) => text.includes(name) || (name.length >= 4 && flat(text).includes(flat(name)));

const safe = (s) => s.replace(/[.*+?^$()|[\]{}\\]/g, '\\$&');
// "《시민 케인》을 제치고 1위에 올랐다"는 시민 케인을 이긴 다른 영화 이야기다
const beaten = (s, name) => new RegExp(safe(name) + `['"’”》〉』」]*(\\s?\\([^)]*\\))?['"’”》〉』」]*\\s?((을|를)\\s?(제치|꺾|누르|밀어내|넘어|넘고|따돌)|(와|과)의 차이|보다\\s)`).test(s);
// "시드니, 취리히, 오사카, 밴쿠버가 10위권"처럼 셋 넘게 늘어놓은 이름 가운데 하나일 뿐이면 그 이름을 두고 한 말이 아니다
function enlisted(s, mine) {
  const items = s.replace(/['"‘’“”《》〈〉「」『』]/g, '').replace(/\([^)]*\)/g, '').split(/,\s*/).map((x) => x.trim());
  if (items.length < 3) return false;
  const last = (x) => x.split(/[\s:]+/).at(-1), first = (x) => x.split(/\s+/)[0].replace(/(이|가|은|는|을|를|도|과|와|의|에)$/, '');
  const i = items.findIndex((x, n) => mine.some((m) => x === m || (n === 0 && x.endsWith(' ' + m)) || (n > 0 && x.startsWith(m) && /^\s?(등|이|가|은|는|을|를|와|과|도|에|$)/.test(x.slice(m.length)))));
  if (i < 0) return false;
  const name = (n) => { const x = items[n]; if (!x) return false; const w = n === 0 ? last(x) : n === items.length - 1 ? first(x) : x; return w.length >= 2 && w.length <= 10 && !/(다|요|며|고|서|한|는|은|인|된)$/.test(w); };
  return [i - 2, i - 1].every(name) || [i - 1, i + 1].every(name) || [i + 1, i + 2].every(name);
}

const paired = (s, name) => { const i = s.indexOf(name); return i > 0 && /[가-힣A-Za-z0-9]{2,}(이나|나|와|과|및) ?[《〈<「『"'‘“]?$/.test(s.slice(0, i)) && !/(하나|거나|언제나|누구나|어디나|에서나|이나마) ?$/.test(s.slice(0, i)); };

// 다른 작품을 함께 말한 문장에서, 이 작품을 두고 한 마디만 남긴다.
// "몰입감은 추격자, 여운은 살인의 추억" → "여운은 살인의 추억". 한 마디 안에 두 작품이 섞였으면 버린다.
export function about(line, mine, others, fest = false) {
  const foreign = others.filter((n) => mentions(line, n) && !mine.some((m) => m.includes(n)));
  const quoted = [...quotedOther(line, mine), ...(fest ? otherFest(line, mine) : [])];
  if (mine.some((m) => paired(line, m) || beaten(line, m)) || enlisted(line, mine)) return '';
  if (!foreign.length && !quoted.length) return line;
  const other = [...foreign, ...quoted];
  const keep = []; let on = false, wish = '';
  for (const piece of line.split(/(?<=[,;·/&])(?![^()]*\))\s*|\s+[—–-]\s+|\s+(?=반면|그리고|또는|혹은)|(?<=이고|하고|하며|이며|지만|는데|다면|라면)\s+/)) {
    if (/(다면|라면|[을를] 원하면)[,.]?$/.test(piece.trim())) { wish += piece + ' '; continue; } // "우주 배경을 원한다면 붕괴: 스타레일이"의 앞마디는 뒷마디의 주인을 따른다
    const part = wish + piece; wish = '';
    const me = mine.some((m) => part.includes(m)), them = other.some((n) => mentions(part, n));
    if (me && !them) on = true; else if (them) on = false;
    if (on) keep.push(part);
  }
  return keep.join(' ');
}

const WIDE = ['유럽', '동남아', '남미']; // 여러 나라를 묶어 부르는 말. 그 안의 나라(data/pick.txt의 안에)가 아니면 남의 이야기다. "일본, 유럽 역사를 보고 싶으면 이탈리아"
// 이 이름과 가를 남의 이름들. 경주 안의 황리단길은 곧 경주 이야기라, 지역은 지역끼리 명소는 명소끼리만 가른다.
function rivals(own, shelf, listed, fests) {
  const names = (list) => [...new Set(list.flatMap((t) => [t.name, ...t.also]))];
  // 짧은 이름(괴물, 소울)은 보통 낱말로도 쓰여서, 그 답에 작품으로 실렸을 때만 남으로 본다
  if (GROUP[own.kind] !== '곳') return [...new Set([...listed, ...names(shelf.filter((t) => GROUP[t.kind] !== '곳')).filter((n) => n.length >= 4)])];
  // 명소(국립중앙박물관)는 같은 답에 실린 다른 명소(전쟁기념관)와도 가른다. 그 명소가 있는 지역 이름은 남이 아니다
  const regions = new Set(names(shelf.filter((t) => t.region))), wide = own.region ? WIDE.filter((n) => !own.inside?.includes(n)) : [], near = own.region || own.kind === '축제' ? [] : listed.filter((n) => n.length >= 3 && !regions.has(n));
  return names(shelf.filter((t) => GROUP[t.kind] === '곳' && !!t.region === !!own.region && !own.inside?.includes(t.name))).concat(wide, own.kind === '축제' ? fests : [], near);
}

// 답 끝에 붙은 참고 글 목록("[3] [기사 제목](주소)")은 AI가 한 말이 아니라 남의 글 제목이라 뺀다. 지도 링크만 있는 줄은 AI가 꼽은 곳 이름이라 둔다
const REFER = /^\s*(?:\[\d+\]|[-*•])\s*\[.*\]\(https?:(?!\/\/map\.naver).*\)\s*$/;
// 답 하나를 문장으로 나눈다. 제목 줄 아래 딸린 설명을 알아보도록 빈 줄 · 글머리표 · 들여쓰기를 같이 적어 둔다.
function split(answer) {
  const out = []; let gap = false;
  for (const raw of answer.split('\n')) {
    if (!raw.trim() || REFER.test(raw)) { gap = true; continue; }
    const mark = { table: /^\s*\|/.test(raw), bullet: /^\s*([*\-•+]|\d+[.)])\s/.test(raw), indent: raw.match(/^\s*/)[0].length, head: /^\s*(#{1,6}\s|(\d+[.)]\s*)?\*\*[^*]+\*\*\s*$)/.test(raw) };
    const parts = raw.split(/(?<=[가-힣)"'”’][.!?])\s+/).map(clean).filter(Boolean);
    parts.forEach((text, i) => out.push({ text, ...mark, gap: gap && i === 0, first: i === 0 }));
    gap = false;
  }
  return out;
}

// i번째 문장이 이 이름의 제목 줄이면, 그 아래 딸린 설명 문장들
function under(lines, i, foreign, named) {
  const top = lines[i], out = [];
  if (!top.first || top.table || top.text.length > 60 || foreign(top.text) || !named(top.text)) return out;
  for (let j = i + 1; j < lines.length && out.length < 6; j++) {
    const x = lines[j];
    const bare = top.head || top.text.length <= 25; // 이름만 적힌 줄이면 한 줄 띄운 설명까지 본다
    if (x.first && (x.head || (x.gap && !x.bullet && (j > i + 1 || !bare)) || (top.bullet && x.bullet && x.indent <= top.indent))) break;
    if (foreign(x.text)) break;
    if (x.text.length >= 6 && !isChat(x.text)) out.push(x.text);
  }
  return out;
}

// 결과 → Map(slug → { slug, name, kinds, ai: { 모델: [{ text, use, q, week }] } }). text는 원문 문장, use는 그중 이 이름을 두고 한 마디
export function collect(results, titles = null) {
  const found = new Map();
  const shelf = titles && Object.values(titles).filter((t) => t.name);
  // 어느 답에든 실린 축제 이름. 리우 카니발 아래에 딸린 베니스 카니발 이야기를 가려낸다
  const fests = [...new Set(results.flatMap((r) => r.responses.flatMap((a) => a.entities || [])).map((e) => plainName(e.name)).filter((n) => / ?(축제|페스티벌|영화제|카니발|군항제)$/.test(n) && n.length >= 5))];
  for (const r of results) {
    const kind = kindOf(r.question); if (!kind) continue;
    for (const answer of r.responses) {
      if (!answer.response_text || !AI[answer.model_id]) continue;
      const lines = split(answer.response_text);
      const listed = (answer.entities || []).map((e) => plainName(e.name)).filter((n) => n.length >= 2);
      for (const e of answer.entities || []) {
        const name = plainName(e.name);
        if (name.length < 2 || (titles && !titles[e.slug])) continue;
        const own = titles && (titles[e.slug].same ? titles[titles[e.slug].same] : titles[e.slug]);
        const mine = [...new Set([name, ...(own ? [own.name, ...own.also] : [])])];
        const others = own ? rivals(own, shelf, listed, fests).filter((n) => !mine.includes(n)) : GROUP[kind] === '곳' ? [] : listed.filter((n) => n !== name);
        const t = found.get(e.slug) ?? found.set(e.slug, { slug: e.slug, name, kinds: {}, ai: {} }).get(e.slug);
        t.kinds[kind] = (t.kinds[kind] || 0) + 1;
        const foreign = (x) => others.some((n) => mentions(x, n) && !mine.some((m) => m.includes(n))) || quotedOther(x, mine).length > 0 || (own?.kind === '축제' && otherFest(x, mine).length > 0);
        if (own?.not && lines.some((l) => own.not.some((x) => l.text.includes(x)) && mine.some((n) => l.text.includes(n)))) continue; // 제목이 같은 다른 작품을 두고 한 답
        const add = (text, use) => { (t.from ??= new Set()).add([r.week_start, r.question.slug, answer.model_id].join('|')); if (use !== text) (t.beside ??= []).push({ text, week: r.week_start }); if (use) (t.ai[answer.model_id] ??= []).push({ text, use, q: r.question.slug, week: r.week_start }); };
        lines.forEach(({ text }, i) => {
          if (!mine.some((n) => text.includes(n)) || isChat(text)) return;
          add(text, about(text, mine, others, own?.kind === '축제'));
          for (const more of under(lines, i, foreign, (x) => mine.some((n) => x.indexOf(n) >= 0 && x.indexOf(n) <= 12))) if (!mine.some((n) => more.includes(n))) add(more, more);
        });
      }
    }
  }
  return found;
}

// 같은 이름으로 적힌 것을 합쳐, 고른 이름마다 { id, name, also, kind, ai }로 모은다
export function gather(results, titles) {
  const merged = new Map();
  for (const [slug, t] of collect(results, titles)) {
    const home = titles[slug].same || slug;
    const m = merged.get(home) ?? merged.set(home, { ...titles[home], ai: {}, beside: [], from: new Set() }).get(home); m.beside.push(...(t.beside ?? [])); for (const x of t.from ?? []) m.from.add(x); // from: 그 이름을 말한 답(주|질문|AI)
    for (const model in t.ai) {
      const list = m.ai[model] ??= [];
      for (const s of t.ai[model]) if (!list.some((x) => x.text === s.text)) list.push(s);
    }
  }
  return merged;
}

// 여러 주의 gather 결과를 하나로. 새 주의 문장이 앞에 온다
export function combine(weeks) {
  const all = new Map();
  for (const merged of weeks) for (const [id, t] of merged) {
    const m = all.get(id) ?? all.set(id, { ...t, ai: {}, beside: [], from: new Set() }).get(id); m.beside.push(...t.beside); for (const x of t.from) m.from.add(x);
    for (const model in t.ai) { const list = m.ai[model] ??= [], have = new Set(list.map((s) => s.use)); for (const s of t.ai[model]) if (!have.has(s.use)) { have.add(s.use); list.push(s); } }
  }
  return all;
}

// 손으로 고른 감상 말(data/feel.json) → 묶음마다 뿌리 목록
// 뒤집기: "재미없다 · 안 무섭다"처럼 뒤집어도 아무 데나 붙는 것. 원래 말과는 다른 말로 두고('!'), 따로 지운다
export const feelOf = (feel) => { const keys = (list = '') => [...new Set(list.split(' ').filter((w) => w && !isLink(w)).map(root))], back = keys(feel.뒤집기).map((k) => '!' + k); return Object.fromEntries(['모두', '이야기', '게임', '곳'].map((g) => [g, [...keys(feel[g]), ...(g === '모두' ? [...back, ...(feel.이은말 || '').split('|').filter(Boolean)] : [])]])); };

// 빼는 말(data/not_words.json) → 묶음마다 Set. 누구나 쓰는 보통 낱말이라 AI가 말했어도 지우지 않는다.
// 장면: 유명한 장면에서 뽑은 낱말 가운데 누구나 쓰는 것(엄마, 밤). 장면조각: 여러 낱말로 된 장면의 한 조각일 때만 안 지우는 것(우산은 지우고, 빨간 우산의 빨간은 안 지운다)
export const dropOf = (json) => Object.fromEntries(['이야기', '게임', '곳', '장면', '장면조각', '두루'].map((g) => [g, new Set([json.모두, json[g], g.startsWith('장면') ? json.이야기 + ' ' + json.장면 : ''].join(' ').split(' ').filter(Boolean).flatMap((w) => [w, root(w)]))]));

// 유명한 장면 · 대사(data/famous.txt) → Map(이름 → [장면, …])
export const famousList = (text) => new Map(text.split(/\r?\n/).filter((x) => x && !x.startsWith('#')).map((x) => x.split(' = ')).map(([name, list]) => [name, (list || '').split(' | ').map((v) => v.trim()).filter(Boolean)]));

// 그 이름의 유명한 말. 지역이면 그 안의 명소에서도 맨 앞 다섯씩 물려받는다(제주 ← 한라산의 백록담)
export function scenesFor(name, famous, fact, titles) {
  const own = famous.get(name) ?? [], all = Object.values(titles), spot = new Set(all.filter((t) => t.kind === '곳' && !t.region).map((t) => t.name)); if (!all.some((t) => t.name === name && t.region)) return own;
  const inside = [...new Set([...(fact?.names ?? []), ...(fact?.more ?? [])].filter((x) => x[1] === '명소').map((x) => x[0]).concat(own))].filter((x) => x !== name && spot.has(x) && famous.has(x));
  return [...new Set([...own, ...inside.flatMap((x) => famous.get(x).slice(0, 5)).filter((x) => x !== name)])];
}

// 이름을 어절로 나눈다. "송강호" → 송강호, "루브르 박물관" → 루브르. 보통 낱말은 뺀다
export const PLAIN = new Set(('대성당 대모 새매 생강 햇살 방울 빙고 안도 살림 다크 빈 장이 패치 보일 성당 교회 박물관 미술관 공원 국립공원 해상공원 시장 궁전 타워 다리 대교 광장 사원 거리 도서관 극장 호텔 기념관 기념비 기념물 정원 식물원 동물원 수족관 운하 해변 해안 해수욕장 호수 폭포 온천 유적 유적지 요새 성벽 신사 신궁 사찰 궁궐 전망대 오페라 하우스 묘지 마을 언덕 동상 감옥 코너 브리지 스퀘어 증권거래소 캐나다 스위스 ' +
  '국립 왕립 시립 중앙 국제 세계 현대 근대 고대 자연 자연사 역사 전쟁 평화 자유 독립 혁명 북부 남부 동부 서부 해협 지구 구시가지 ' +
  '소년 소녀 엄마 아빠 아버지 어머니 할머니 할아버지 남자 여자 아내 남편 부인 선생님 의사 형사 경찰 경감 요원 신부 왕자 공주 여왕 황제 황후 악마 천사 괴물 거인 요리사 감독 여행자 나이 머리 꼬마 킬러 버스 고양이 강아지 토끼 여우 늑대 ' +
  // 이름 조각이지만 혼자 쓰면 보통 낱말인 것(스콧 코피, 강새벽, 마인크래프트의 침대). 받은 조각을 한 번 다 읽고 골랐다
  '세로 레이 루스 시티 라이 파일 워드 하이 코피 데스 뉴스 머신 타임 가설 키스 닥터 포드 치수 새벽 기린 스즈 본드 리치 실버 포춘 우드 호프 랜드 커밍 무디 드링 페인 보트 시조 연표 아홉 백성 용사 수염 통역 도구 곤약 장구 대령 대협 박사 하라 모타 시도 리그 출입 금지 타이 바트 미니 동굴 신전 평원 와트 시인 회랑 종탑 가마 산타 군도 로열 렌즈 트윈 마왕 대왕 대마왕 캡틴 키드 피크 이터 하트 허트 스톰 기타 조이 러브 하버 비숍 벤더 베리 헬퍼 비버 리터 스카이 게이 이슬 아름 이도 지나 소가 마라 다니 보아 고도 이완 고어 렌드 ' +
  '파워 바이 미스 브랜드 수정 선생 분교 종합학원 노예 항아리 신학 연비 설탕 네온 검은 심연 뒤틀린 공허 랜턴 쌍둥이 모래시계 산딸기 줄기 목재 화로 침입자 감시인 운임 여울 북두 레이저 벤처 시그마 시스터즈 믹스 카오스 기사단 모험가 방랑자 행자 게임스 밀레니엄 사이언스 스쿨 엔드 기는 차가운 파란색 콘크리트 블록 가루 유황 진홍빛 얼룩덜룩한 침대 양탄자 석재 벽돌 삼각주 유광 강타 가속 조약돌 잔디 버튼 휩쓸기 신속한 잠행 가시 미지근한 감은 낙타 구리 매다는 표지판 원목 판자 압력판 양털 담장 생성 발효된 거미 도자기 실린 광산 수레 사슬 투구 울타리 코코아 낚싯대 익히지 대구 자작나무 벚나무 ' +
  '판다 해군 사신 그리드 도깨비 점장 워커 스탠드 티어 레인 영사 불면증 고릴라 신어 러스트 엔비 포스터 주머니 대나무 헬리콥터 어디로든 샌드위치 주니어 미스터 포테이토 짐수레 여성형 해적단 브라더 야만인 원자력 발전소 예수 서울특별시 동대구역 공작부인 플래시 폭시 풋맨 크로 에레 ' +
  '하나 구원 은혜 이모 장미 황혼 그녀 미래 우주 무명 주연 사임 수전 조준 유리 청산 가명 대쉬 다루 드림 베이 이율 다림 마크 가람 단정 위드 노구 영감 이상 하루 강도 수영 블루 유지 인지 전진 정식 보라 신비 모은 산들 ' +
  '비 상사 선배 부부 도리 처장 산 신 밤 조 칼 판 빔 싱 짐 햄 팀 필 콜 키 척').split(' '));
const CUT = new Set('트맨 널드 리아 리사 이랄 약돌 험가 랑자 라툴 블린 크랫 르카 비카 마이 깨비 생님 웰족 리성 도널 벳지 룡인 반블 퉁퉁'.split(' ')); // 성이 아닌데 성처럼 보여 잘못 잘린 것
const SURNAME = /^[김이박최정강조윤장임한오서신권황안송류유홍전고문손양배백허남심노하곽성차주우구민진지엄채원천방공현함변염여추도소석선설마길연위표명기반왕금옥육인맹제모탁국어은편용]/;
export const parts = (x) => {
  const list = x.name.split(/[^가-힣A-Za-z0-9]+/).filter((w) => /^[가-힣]{2,}$/.test(w) && !/의$/.test(w));
  if (x.role === '등장인물' && /^[가-힣]{3}$/.test(x.name) && SURNAME.test(x.name) && !CUT.has(x.name.slice(1))) list.push(x.name.slice(1)); // 성기훈 → 기훈
  return list;
};

// 직함과 부르는 말은 온전한 이름으로 썼을 때만 이름이다. "박 사장"의 사장을 홀로 두면 "우리 사장님 생각남"까지 지운다
const JOB = /^(사장|회장|반장|팀장|실장|부장|과장|대리|대표|원장|선생|교사|교수|박사|의사|간호사|검사|판사|변호사|형사|경찰|경감|경위|기사|기자|감독|작가|목사|신부|수녀|스님|장군|대장|대위|대령|소령|중사|상사|하사|병장|상병|일병|이병|의원|시장|대통령|사모|여사|부인|아저씨|아줌마|할머니|할아버지|이모|고모|삼촌|엄마|아빠|언니|누나|오빠|형|동생|선배|후배|친구|꼬마|마녀|공주|왕자|여왕)님?$/;
// 찾아보면 나오는 이름(data/facts.json의 한 칸) → { 어절: [온전한 이름, 역할, Claude에게 물은 것이면 1] }
export const namesOf = (fact) => Object.fromEntries([...(fact?.names || []).map((x) => [x]), ...(fact?.more || []).map((x) => [x, 1])].toReversed().flatMap(([[full, role, ...parts], ask]) => [...(full.includes(' ') ? [full] : []), ...parts.filter((p) => p === full || !JOB.test(p))].map((p) => [p, ask ? [full, role, 1] : [full, role]])));

// GenRank.com 답에 아직 안 나온 이름난 것(data/extra.txt) → [{ name, kind, also, famous: [장면, …], more: [[이름, 역할, 어절, …], …] }]
export const extraList = (text, drop) => text.split(/\r?\n/).filter((x) => x && !x.startsWith('#')).map((row) => {
  const [head, rest] = row.split(' = '), [scenes, cast = ''] = rest.split(' || '), at = head.match(/^(.+?), (영화|드라마|애니|만화|책|게임|곳)(?:, (.+))?$/), split = (v) => v.split(' | ').map((x) => x.trim()).filter(Boolean);
  const [, name, kind, also = ''] = at, own = (k) => !isLink(k) && !PLAIN.has(k) && ![k, root(k)].some((y) => drop[GROUP[kind]].has(y)) && !name.includes(k);
  return { id: name.replace(/[^가-힣A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase(), name, kind, also, famous: split(scenes), more: split(cast).map((x) => x.match(/^(.+?)\((.+)\)$/)).map(([, full, role]) => [full, role, ...new Set((full.length > 1 ? parts({ name: full, role }) : [full]).filter(own))]).filter((x) => x.length > 2 || x[0].includes(' ')) };
});

// 그 이름이 지루하다고 한 말인가. "미술 책은 지루하다는 편견을 깬다", "노잼 도시 이미지를 벗었다", "과금은 로블록스가 가장 낮고, 템빨은 다소 지루할 수 있다"(다른 게임)는 아니다
const SOUR = new Set(['지루', '따분', '실망', '지겹다', '별로']);
export const isDull = (use) => use.split(/,\s*/).some((x) => /(다소|좀|조금|꽤|너무) (지루|따분)(한|할 수|하)/.test(x) && !/^[가-힣A-Za-z0-9]{1,10}[은는] /.test(x.trim()));

// 이름 하나 → Map(뿌리 → { ai: Map(모델 → [문장, …]), face: { 겉모습: 수 } })
export function wordsOf(t, except = null) {
  const words = new Map();
  const self = new Set(tokens(t.name).map((x) => x.key));
  for (const [model, list] of Object.entries(t.ai)) {
    if (model === except) continue;
    for (const s of list) for (const { word, at, key, link, tail } of tokens(s.use)) {
      if (link || tail || self.has(key) || /^\d+$/.test(key)) continue;
      if (SOUR.has(key) && !isDull(s.use)) continue;
      if (key === '좋다' && /[가-힣]기(에|에도|에는|도)? $/.test(s.use.slice(0, at))) continue; // "보기 좋다"는 그 작품이 좋다는 말이 아니다
      const w = words.get(key) ?? words.set(key, { ai: new Map(), face: {} }).get(key);
      w.face[word] = (w.face[word] || 0) + 1;
      (w.ai.get(model) ?? w.ai.set(model, []).get(model)).push(s);
    }
  }
  return words;
}

// 어디에나 붙이는 말: 이야기 이름의 6%, 게임 15%, 곳 10% 넘게 되풀이된 말. 손으로 고른 감상 말(feel)은 이름의 2%에만 붙였어도 넣는다. except를 주면 그 모델의 답은 빼고 센다.
const SHARE = { 이야기: 0.06, 게임: 0.15, 곳: 0.1 }, FEEL_SHARE = 0.02, FEEL_MIN = 3;
export const isUsual = (n, size, g, k, feel) => n >= size * SHARE[g] || (n >= Math.max(FEEL_MIN, size * FEEL_SHARE) && !!feel && (feel.모두.includes(k) || feel[g].includes(k)));
export function usualOf(merged, drop, except = null, feel = null) {
  const seen = { 이야기: new Map(), 게임: new Map(), 곳: new Map() }, size = { 이야기: 0, 게임: 0, 곳: 0 };
  for (const t of merged.values()) {
    if (Object.keys(t.ai).filter((m) => m !== except).length < 3) continue;
    const g = GROUP[t.kind]; size[g]++;
    for (const [k, w] of wordsOf({ ...t, name: [t.name, ...t.also].join(' ') }, except)) {
      const u = seen[g].get(k) ?? seen[g].set(k, { n: 0 }).get(k); u.n++;
    }
  }
  const usual = {};
  for (const g in seen) usual[g] = new Map([...seen[g]].filter(([k, u]) => isUsual(u.n, size[g], g, k, feel) && !drop[g].has(k) && !drop.두루.has(k)).sort((a, b) => b[1].n - a[1].n));
  return { usual, size };
}
