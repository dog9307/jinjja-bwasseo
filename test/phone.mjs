// 휴대폰 화면을 잰다. → docs/phone.md, docs/screens.png
// 준비: node scripts/serve.mjs 를 띄우고, playwright-core · Chrome · ffmpeg가 있어야 한다.
// PLAYWRIGHT_FROM=<playwright-core가 깔린 package.json> node test/phone.mjs [--save]
// 너비 여섯 × 화면 열넷에서 옆 넘침 · 글자 크기 · 글자와 바탕의 대비 · 단추 크기를 재고, 막히거나 빈 화면 열여섯(화면 코드가 안 옴 · 느림 · 끊김 · 지난 자료 · 없는 이름 · 안 지워진 줄 · 잘린 링크)이 정말 나오는지 본다.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import path from 'node:path';

const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM || import.meta.url)('playwright-core');
const ROOT = fileURLToPath(new URL('..', import.meta.url)), RAW = mkdtempSync(path.join(tmpdir(), 'phone-')), U = 'http://127.0.0.1:4173/';
const PK = (s) => Buffer.from(s + String.fromCharCode(3), 'utf16le').toString('base64url'), T = (n) => U + 't/' + encodeURIComponent(n) + '/';
const MANY = '스릴러에 블랙코미디까지 완벽했음 빈부격차 메시지도 좋고', MINE = '피자 상자 접다가 혼나는 거 보고 우리 사장님 생각남', DATA = '**/usual.json', APP = '**/app.js';
const doubt = async (p) => { await p.locator('#acts button', { hasText: '글쎄' }).first().click(); await p.waitForTimeout(300); };
const type = (text) => async (p) => { await p.locator('#try .box').fill(text); await p.locator('#try .btn').first().click(); await p.waitForTimeout(3200); }; // 첫 화면 칸에 바로 써서 지운다
const SCREENS = { // 이름: [주소, 손짓]
  '첫 화면': [U], '첫 화면에서 지운 결과': [U, type('기생충 봤는데 ' + MANY)], '링크 보내기': [T('기생충') + '#send'], '한 줄 쓰기': [T('기생충') + '#ask'],
  '오늘의 한 줄 쓰기': [T('미생') + '#today=' + PK('바둑')], '오늘의 한 줄 결과': [T('미생') + '#today=' + PK('바둑'), async (p) => { await p.locator('.stage textarea').fill('옆 팀 과장님이랑 같이 보다가 둘 다 말이 없어짐'); await p.locator('#acts .btn').first().click(); await p.waitForTimeout(2600); }],
  '넘겨받은 한 줄 결과': [T('미생') + '#today=' + PK('바둑') + '&q=abcde&m=' + PK('민지\n옆 팀 과장님이랑 같이 보다가 둘 다 말이 없어짐'), async (p) => { await p.locator('.stage textarea').fill('장그래가 신발 짝짝이로 신은 거 보고 내 첫 출근날 생각나서 울었음'); await p.locator('#acts .btn').first().click(); await p.waitForTimeout(2600); }],
  '많이 지워진 결과': [T('기생충') + '#a=' + PK('민지\n' + MANY)], '글쎄, 되묻기': [T('기생충') + '#a=' + PK('민지\n' + MANY), doubt],
  '남은 말이 있는 결과': [T('기생충') + '#a=' + PK('준호\n' + MINE)], '인정받은 화면': [T('기생충') + '#y=' + PK(MINE), async (p) => { await p.locator('#acts button').first().click(); await p.waitForTimeout(2600); }],
  '이름 고르기': [U, async (p) => { await p.locator('[data-pick]').first().click(); await p.waitForTimeout(500); }], '모아 둔 한 줄': [T('기생충') + '#a=' + PK('준호\n' + MINE), async (p) => { await p.locator('#acts button', { hasText: '인정' }).first().click(); await p.waitForTimeout(600); await p.goto(U); await p.waitForTimeout(1500); }], '설명 쪽': [U + 'how/'],
};
const WIDTHS = [[320, 568], [360, 740], [375, 667], [390, 844], [412, 915], [430, 932]];

const measure = () => { // 화면 안에서 돈다
  const rgb = (s) => { const m = s.match(/[\d.]+/g).map(Number); return m[3] === 0 ? null : m.slice(0, 3); }, lum = (c) => c.map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
  const back = (e) => { for (; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c) return c; } return [255, 255, 255]; };
  const top = document.querySelector('dialog[open]') ?? document.body, seen = (e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
  let font = 99, ratio = 99, low = ''; const walk = document.createTreeWalker(top, NodeFilter.SHOW_TEXT);
  for (let n; (n = walk.nextNode());) { const e = n.parentElement; if (!n.data.trim() || /SCRIPT|STYLE|NOSCRIPT|OPTION/.test(e.tagName) || !seen(e)) continue; const c = getComputedStyle(e), a = lum(rgb(c.color)), b = lum(back(e)), k = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); font = Math.min(font, parseFloat(c.fontSize)); if (k < ratio) { ratio = k; low = n.data.trim().slice(0, 14); } }
  for (const e of top.querySelectorAll('textarea, input')) { if (!e.placeholder || !seen(e)) continue; const a = lum(rgb(getComputedStyle(e, '::placeholder').color)), b = lum(back(e)), k = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); if (k < ratio) { ratio = k; low = e.placeholder.slice(0, 14); } } // 빈칸에 깔린 안내 글도
  const word = Math.min(...[...top.querySelectorAll('.say [role=button], [data-word]')].filter(seen).flatMap((e) => [...e.getClientRects()].map((r) => r.height)));
  const hit = [...top.querySelectorAll('button, dialog[open] .list a, .more a, .looked li > a, textarea, input')].filter(seen).map((e) => [e.getBoundingClientRect().height, e.textContent.trim().slice(0, 12)]).sort((a, b) => a[0] - b[0])[0];
  return { over: document.documentElement.scrollWidth - innerWidth, font, ratio, low, tap: hit?.[0] ?? null, small: hit?.[1], word: Number.isFinite(word) ? word : null };
};

const b = await chromium.launch({ channel: 'chrome' }), bad = [], rows = {}, shots = {};
const page = async (w, h) => { const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }), p = await c.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', (e) => bad.push(String(e))); return p; };
await Promise.all(WIDTHS.map(async ([w, h]) => {
  for (const [name, [url, act]] of Object.entries(SCREENS)) {
    const p = await page(w, h); await p.goto(url); await p.waitForTimeout(2600); if (act) await act(p);
    (rows[name] ??= {})[w] = await p.evaluate(measure);
    if (w === 390 && !/설명|고르기|보내기|에서 지운|모아|넘겨받은/.test(name)) { shots[name] = path.join(RAW, Object.keys(shots).length + '.png'); await p.screenshot({ path: shots[name] }); }
    await p.context().close();
  }
}));

// 막혔을 때 나오는 말이 정말 나오는지
const says = {}, line = T('기생충') + '#a=' + PK('민지\n' + MANY);
const blocked = async (name, [url, act], how, after, what = DATA) => { const p = await page(390, 844); if (how) await p.route(what, how); await p.goto(url, { waitUntil: 'commit' }); await p.waitForTimeout(500); if (what !== APP) await p.waitForFunction(() => document.querySelector('footer') && !document.getElementById('boot')); await act?.(p); await p.waitForTimeout(after); says[name] = await p.locator(await p.locator('dialog[open]').count() ? 'dialog[open]' : '.stage').innerText(); await p.context().close(); };
const later = async (r) => { await new Promise((ok) => setTimeout(ok, 6000)); await r.continue().catch(() => {}); }, stop = (r) => r.abort(), typed = async (p) => { await p.locator('textarea').fill(MANY); await p.locator('#acts button', { hasText: '지워 보기' }).click(); };
await Promise.all([
  blocked('화면 코드가 늦음', [line], later, 4300, APP), blocked('화면 코드가 끊김', [line], stop, 3400, APP), blocked('첫 화면 코드가 끊김', [U, async (p) => { await p.locator('#try .box').fill('기생충 봤는데 완벽했음'); await p.locator('#try .btn').first().click(); }], stop, 700, APP),
  blocked('쓴 줄을 지울 때 느림', [T('기생충') + '#ask', typed], later, 3700), blocked('쓴 줄을 지울 때 끊김', [T('기생충') + '#ask', typed], stop, 700),
  blocked('금지어를 그대로 씀', [T('미생') + '#today=' + PK('바둑'), async (p) => { await p.locator('textarea').fill('바둑 두는 장면 보다가 할머니 생각나서 전화함'); await p.locator('#acts button').first().click(); }], null, 1200),
  blocked('낱말을 눌렀을 때 느림', [T('기생충'), (p) => p.locator('.words [data-word]').first().click()], later, 3700),
  blocked('하나도 안 지워진 줄', [T('기생충') + '#a=' + PK('민지\n옆자리 아저씨 코 골았음'), async (p) => { await p.waitForTimeout(1500); says.한마디 = await p.locator('.stage').innerText(); await doubt(p); }], null, 300),
  blocked('이름 없는 말', [U, type('마지막에 울었음')], null, 100), blocked('칸을 비우고 누름', [U, type('')], null, 100),
  blocked('잘린 링크', [T('기생충') + '#a=' + PK('민지\n' + MANY).slice(0, 21)], null, 700),
  (async () => { const p = await page(390, 844); await p.route(DATA, async (r) => { await new Promise((ok) => setTimeout(ok, 5000)); await r.continue().catch(() => {}); }); await p.goto(line); await p.waitForTimeout(3700); says['느린 응답(5초 늦춤)'] = await p.locator('.stage').innerText(); await p.waitForTimeout(4500); says['늦게라도 온 뒤'] = await p.locator('.stage').innerText(); await p.context().close(); })(),
  (async () => { const p = await page(390, 844); await p.route(DATA, (r) => r.abort()); await p.goto(line); await p.waitForTimeout(1500); says['끊김'] = await p.locator('.stage').innerText(); await p.context().close(); })(),
  (async () => { const p = await page(390, 844); await p.addInitScript(() => { const now = Date.now; Date.now = () => now() + 40 * 864e5; }); await p.goto(U); await p.waitForTimeout(500); says['새 답이 40일째 안 왔을 때'] = await p.locator('.stage').innerText(); await p.context().close(); })(),
  (async () => { const p = await page(390, 844); await p.goto(U); await p.locator('[data-pick]').first().click(); await p.waitForTimeout(500); await p.locator('.find').fill('없는영화이름'); await p.waitForTimeout(200); says['없는 이름'] = await p.locator('#pick .list').innerText(); await p.context().close(); })(),
]);
await b.close();
const want = { '느린 응답(5초 늦춤)': /오래 걸려요/, '늦게라도 온 뒤': /도 이렇게 말했어요/, 끊김: /불러오지 못했어요[\s\S]*다시 해 보기/, '새 답이 40일째 안 왔을 때': /새 답을 받지 못하고 있어요/, '없는 이름': /아직 목록에 없는 이름이에요/,
  '화면 코드가 늦음': /화면을 불러오는 데 오래 걸려요/, '화면 코드가 끊김': /화면을 다 불러오지 못했어요[\s\S]*다시 열기/, '첫 화면 코드가 끊김': /화면을 다 불러오지 못했어요[\s\S]*다시 열기/, '쓴 줄을 지울 때 느림': /오래 걸려요/, '쓴 줄을 지울 때 끊김': /불러오지 못했어요[\s\S]*다시 해 보기/, '금지어를 그대로 씀': /“바둑”이 들어 있어요/, '낱말을 눌렀을 때 느림': /오래 걸려요/, 한마디: /없는 말이에요/, '하나도 안 지워진 줄': /어느 장면이 기억나\?/, '잘린 링크': /링크가 중간에 잘렸어요/, '이름 없는 말': /무엇을 두고 한 말이에요\?/, '칸을 비우고 누름': /기생충, 친구가 쓴/ };
for (const k in want) if (!want[k].test(says[k]?.replace(/[\u2060\u200b]/g, '').replace(/\s/g, ' '))) bad.push(`${k}: 안내가 안 나옴 → ${says[k]?.replace(/\n+/g, ' / ').slice(0, 200)}`);

const every = Object.entries(rows).flatMap(([n, r]) => Object.entries(r).map(([w, m]) => ({ n, w, ...m }))), min = (k) => every.filter((m) => m[k] != null).sort((x, y) => x[k] - y[k])[0];
for (const m of every) if (m.over > 0) bad.push(`${m.n} ${m.w}px 옆 넘침 ${m.over}`);
const f = min('font'), r = min('ratio'), t = min('tap');
console.log(`화면 ${every.length}개 · 옆 넘침 ${every.filter((m) => m.over > 0).length} · 가장 작은 글자 ${f.font}px(${f.n}) · 가장 낮은 대비 ${r.ratio.toFixed(2)}(${r.n} “${r.low}”) · 가장 낮은 단추 ${Math.round(t.tap)}px(${t.n} “${t.small}”)`);
console.log('막혔을 때', Object.keys(want).length + '가지', bad.length ? bad : '모두 나옴');
if (process.argv.includes('--save') && !bad.length) {
  mkdirSync(path.join(ROOT, 'docs'), { recursive: true });
  const pick = ['첫 화면', '한 줄 쓰기', '많이 지워진 결과', '글쎄, 되묻기', '남은 말이 있는 결과', '인정받은 화면'].map((k) => shots[k]);
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...pick.flatMap((x) => ['-i', x]), '-filter_complex', pick.map((_, i) => `[${i}]scale=390:-1,pad=iw+28:ih+28:14:14:0xd9d9d9[p${i}]`).join(';') + ';' + pick.map((_, i) => `[p${i}]`).join('') + `hstack=${pick.length}`, '-compression_level', '9', path.join(ROOT, 'docs/screens.png')]);
  const D = JSON.parse(readFileSync(path.join(ROOT, 'data/words.json'), 'utf8'));
  writeFileSync(path.join(ROOT, 'docs/phone.md'), `# 휴대폰 화면을 잰 값

\`node test/phone.mjs --save\`가 실제 Chrome에서 재서 쓴 파일입니다(${D.week} 주 자료). 카톡에서 링크로 여는 도구라 휴대폰 화면을 먼저 만들고 컴퓨터 화면을 나중에 맞췄습니다.

![휴대폰 화면 여섯: 첫 화면과 오늘의 한 줄, 한 줄 쓰기, 많이 지워진 결과, 글쎄 뒤 되묻기, 남은 말이 있는 결과, 인정받은 화면](screens.png)

| 화면 | 옆 넘침(너비 여섯) | 가장 작은 글자 | 가장 낮은 대비 | 가장 낮은 단추 |
|---|---|---|---|---|
${Object.entries(rows).map(([n, x]) => { const v = Object.values(x), lo = (k) => Math.min(...v.map((m) => m[k] ?? Infinity)); return `| ${n} | ${v.every((m) => m.over <= 0) ? '없음' : '있음'} | ${Math.round(lo('font'))}px | ${lo('ratio').toFixed(2)}:1 | ${Number.isFinite(lo('tap')) ? Math.round(lo('tap')) + 'px' : '-'} |`; }).join('\n')}

- 너비 ${WIDTHS.map((x) => x[0]).join(', ')}px에서 화면 ${Object.keys(rows).length}가지를 모두 열어 쟀습니다(${every.length}번).
- 대비는 WCAG 2 셈법이고, 본문 글자의 기준(AA)은 4.5:1입니다. 지워진 말도 읽을 수 있게 ${r.ratio.toFixed(2)}:1 아래로 흐리지 않습니다.
- 단추 높이는 단추, 목록 줄, 글 쓰는 칸을 모두 잰 것 가운데 가장 낮은 값입니다. 글 속에서 누르는 낱말은 글줄 안에 있어 가장 낮은 것이 ${Math.floor(Math.min(...every.map((m) => m.word ?? Infinity)))}px이고, 글 속 링크는 뺐습니다.

## 막혔을 때 나오는 말

같은 스크립트가 응답을 일부러 늦추고 끊어서, 안내가 정말 나오는지 봅니다. 언제 뭐라고 알릴지는 \`web/notice.js\` 한 파일이 맡고, 그 파일조차 안 올 때의 말은 HTML 안에 있습니다.

| 일부러 한 일 | 화면에 나온 말 |
|---|---|
| 화면 코드(\`app.js\`)를 늦춤 | 화면을 불러오는 데 오래 걸려요. 조금만 기다려 주세요. |
| 화면 코드를 끊음 | 화면을 다 불러오지 못했어요. 인터넷을 확인하고 다시 열어 주세요. + "다시 열기". 첫 화면 칸에 쓰던 글은 그대로 남음 |
| 지울 말 파일을 5초 늦춤 | 지울 말을 받는 데 오래 걸려요. 조금만 기다려 주세요. (온 뒤에는 그대로 결과로 이어짐) |
| 지울 말 파일을 끊음 | 지울 말을 불러오지 못했어요. 인터넷을 확인하고 다시 눌러 주세요. + "다시 해 보기" |
| 한 줄을 써서 지울 때 늦추고 끊음 | 위와 같은 두 가지. 쓴 글은 그대로 남음 |
| 오늘의 금지어를 넣어서 씀 | “바둑”이 들어 있어요. 오늘의 금지어예요. 빼고 다시 써 보세요. |
| 낱말을 눌러 근거를 볼 때 늦춤 | 지울 말을 받는 데 오래 걸려요. |
| 하나도 안 지워지는 줄을 보냄 | 안 본 AI의 답에 없는 말이에요. + "글쎄…"를 누르면 "어느 장면이 기억나?" |
| 링크를 중간에서 자름 | 링크가 중간에 잘렸어요. |
| 새 답이 40일째 안 온 것처럼 날짜를 옮김 | GenRank.com의 새 답을 받지 못하고 있어요. 몇 월 며칠 주에 잰 답으로 지워요. |
| 첫 화면 칸에 이름 없는 말을 넣음 | 무엇을 두고 한 말이에요? + 이름 고르는 목록 |
| 첫 화면 칸을 비우고 누름 | 예문을 지운 결과로 이어짐 |
| 목록에 없는 이름을 찾음 | 아직 목록에 없는 이름이에요. 그래도 물어볼 수 있어요. |
`);
  console.log('docs/phone.md · docs/screens.png 씀');
}
process.exit(bad.length ? 1 : 0);
