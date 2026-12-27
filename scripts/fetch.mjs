// GenRank API에서 새 주의 답을 받아 cache/answers.json에 모은다. 원본은 저장소에 올리지 않는다.
// node scripts/fetch.mjs                     이번 주 답(질문 여럿을 한 번에)
// node scripts/fetch.mjs --week=2026-12-13   지난 주 답(질문 하나씩) → cache/2026-12-13.json. 처음 쌓을 때만 쓴다
// 매주 받는 질문은 data/questions.json(200개). 처음 쌓을 때는 data/questions_first.json(작품, 게임, 여행지를 묻는 질문 전부와 매주 받는 질문)
// 키는 환경 변수 GENRANK_API_KEY로만 읽고 어디에도 적지 않는다.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';

const KEY = process.env.GENRANK_API_KEY;
if (!KEY) { console.error('GENRANK_API_KEY가 없습니다. 환경 변수에 키를 넣고 다시 돌려 주세요.'); process.exit(1); }

const API = 'https://www.genrank.com/api/v2/questions/'; // 질문 하나가 1회
const CONTEST = Date.now() < Date.parse('2027-01-20T00:00:00+09:00');               // 이날까지 분당 30 · 하루 1,000회, 그 뒤엔 분당 10 · 하루 100 · 월 1,000회
const PER_MINUTE = CONTEST && new Date(Date.now() + 9 * 3600e3).getUTCDay() ? 30 : 10; // 일요일은 재는 날이라 분당 10회
const PAST = process.argv.find((a) => a.startsWith('--week='))?.slice(7);
const BATCH = PAST ? 1 : PER_MINUTE, PAUSE = 62e3 / (PAST ? PER_MINUTE : 1);

const at = (f) => new URL('../' + f, import.meta.url), FILE = at(`cache/${PAST || 'answers'}.json`);
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const sunday = new Date(Date.now() + 9 * 3600e3); sunday.setUTCDate(sunday.getUTCDate() - sunday.getUTCDay());
const WEEK = PAST || sunday.toISOString().slice(0, 10); // 가장 최근 일요일(재는 날)

mkdirSync(at('cache/'), { recursive: true });
const db = existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : {}, plan = JSON.parse(readFileSync(at(PAST || process.argv.includes('--first') ? 'data/questions_first.json' : 'data/questions.json'), 'utf8'));
const has = (q) => (db[q]?.week_start || '') >= WEEK, todo = plan.filter((q) => !has(q));
console.log(`재는 주 ${WEEK} · 받을 것 ${todo.length}/${plan.length}`);

async function ask(slugs) {
  for (let n = 1; ; n++) {
    const list = slugs.map(encodeURIComponent).join(',');
    const r = await fetch(API + (PAST ? `${list}/results?language=ko&week=${PAST}` : `results?language=ko&slugs=${list}`), { headers: { authorization: 'Bearer ' + KEY, accept: 'application/json' }, signal: AbortSignal.timeout(60e3) })
      .catch((e) => ({ ok: false, status: e.name }));
    if (r.ok) {
      const left = (h) => (r.headers.get(h) === null ? Infinity : +r.headers.get(h));
      const body = await r.json();
      return { results: PAST ? [body] : body.results || [], today: left('x-quota-remaining'), month: left('x-quota-month-remaining') };
    }
    if (PAST && r.status === 404) return { results: [], today: Infinity, month: Infinity }; // 그 주에는 없던 질문
    const wait = +r.headers?.get?.('retry-after') || 0;
    if (r.status === 429 && wait > 300) return { results: [], today: 0, month: Infinity }; // 하루나 한 달 몫을 다 썼다. 자정까지 기다리지 않고 다음에 이어 받는다
    if (n === 4 || (r.status >= 400 && r.status < 429)) { console.error('API 오류', r.status); process.exit(1); }
    await sleep(Math.max(wait, 20 * n) * 1000);
  }
}

if (!existsSync(FILE)) writeFileSync(FILE, '{}');
let size = 1; // 먼저 하나만 물어 오늘과 이달에 남은 횟수를 본다
while (todo.length) {
  const { results, today, month } = await ask(todo.splice(0, size));
  for (const r of results) if (r.week_start >= (db[r.question.slug]?.week_start || '')) db[r.question.slug] = r;
  writeFileSync(FILE, JSON.stringify(db));
  if (size > 1 && results.length && results.every((r) => r.week_start < WEEK)) { console.log('이번 주 답이 아직 안 나왔습니다. 다음에 이어서 받습니다.'); break; }
  if (!PAST && month < todo.length) { console.log(`이달에 ${month}회 남아 이번 주를 다 못 받습니다. 지난 자료를 그대로 씁니다.`); break; }
  if (todo.length && today < 1) { console.log('오늘 몫을 다 썼습니다. 내일 이어서 받습니다.'); break; }
  size = Math.min(BATCH, today);
  if (todo.length) await sleep(PAUSE);
}
console.log(`${WEEK} 주 답 ${plan.filter(has).length}/${plan.length}`);
