// "직접 보지는 않았다"고 밝힌 AI 답이 있는지 센다. → data/unseen.json
// node test/unseen.mjs [--save] [--list]
// 작품 · 게임 · 여행지를 묻는 답을 쌓아 둔 주만큼 모두 뒤진다. 넓게 거른 다음(--list) 걸린 문장을 하나씩 읽고 정했다.
// 원본 답(cache/)이 다 있어야 해서 매주 자동으로 돌리지 않는다. 화면에는 잰 주를 같이 적는다.
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { AI, NAMES, clean, kindOf } from '../scripts/words.mjs';

const at = (f) => new URL('../' + f, import.meta.url), read = (f) => JSON.parse(readFileSync(at(f), 'utf8'));
if (!existsSync(at('cache/answers.json'))) { console.error('답 원본(cache/answers.json)은 저장소에 없습니다. node scripts/fetch.mjs로 받은 뒤 다시 돌려 주세요.'); process.exit(1); }
const D = read('data/words.json'), only = (f, week) => Object.values(read(f)).filter((r) => r.week_start === week);
const older = readdirSync(at('cache/')).map((f) => f.match(/^(\d{4}-\d\d-\d\d)\.json$/)?.[1]).filter((w) => w && w < D.week && w >= D.from);
const asked = [...older.flatMap((w) => only(`cache/${w}.json`, w)), ...only('cache/answers.json', D.week)].filter((r) => kindOf(r.question));
const answers = asked.flatMap((r) => r.responses.filter((a) => a.response_text && AI[a.model_id]).map((a) => ({ q: r.question.slug, week: r.week_start, ai: NAMES.indexOf(AI[a.model_id]), text: a.response_text })));
const lines = answers.flatMap((a, n) => a.text.split(/\n|(?<=[.!?])\s+/).map((raw) => ({ n, ai: a.ai, q: a.q, week: a.week, raw, text: clean(raw) }))).filter((l) => l.text);

// 안 겪었다는 말. 여기 걸린 문장은 모두 줄거리("연애 경험이 없는", "인공지능이 지배하는")나 자료 이야기("제가 확인하지 못했으니")였다
const UNSEEN = /(직접|실제로|몸소)[^.]{0,14}(보지|가 ?보지|읽지|해 ?보지|겪지|경험하지|방문하지|감상하지|본 적|가 ?본 적|읽은 적|해 ?본 적|경험)[^.]{0,8}(못|않|없)|(본|가 ?본|읽은|해 ?본|겪은|플레이한|관람한|감상한|방문한|시청한) ?(적|것|건|게)[은이도]? ?(없|아니|아닙)|(감상|관람|시청|체험|방문|플레이|경험)(을|를|은)? ?(하지|할 수|해 ?보지)는? ?(못|않|없)|(저는|제가|전) [^.]{0,14}(AI|인공지능|언어 ?모델|챗봇)|(AI|인공지능|언어 ?모델|챗봇)( 모델| 비서| 어시스턴트)?(이기 때문|이라서|라서|로서|로써|이다 보니|이므로|인 저|인 제)/;
// 걸린 문장을 하나씩 읽고 적어 둔 것. 줄거리거나 아직 못 보는 작품 이야기다. 안 읽은 문장이 새로 걸리면 저장하지 않고 멈춘다
const READ = ['데이비드 애튼버러가 출연하며, 넷플릭스 작품 페이지에는 현재 거주 국가에서 시청할 수 없다고 표시돼 있어요.', '주인공 강백호가 농구를 한 번도 해본 적 없지만, 첫눈에 반한 채소연의 권유로 농구를 시작합니다.', '그는 이전에 본 적 없는 살인 사건을 맡게 됩니다.', '다만 넷플릭스 작품 페이지에는 현재 한국에서 시청할 수 없다고 표시돼 있어, 시청 전 이용 가능 여부를 확인하는 편이 좋아요.', '2027년 스팀 출시 예정으로, 지금 바로 플레이할 수는 없어요.'];
const TOLD = []; // 읽어 보니 정말 "안 봤다"고 밝힌 문장
// 자기가 겪고 고른 듯이 말한 답
const MINE = /(^|[\s“"])제 (취향|픽|원픽|최애)|(^|\s)저라면 |(^|\s)저는 [^.]*(고르겠|꼽겠|꼽을|선택하|추천할게|추천해요|추천합니다|추천하고 싶|권할게|한 표|이요\.?$|입니다\.?$|찍어볼|요\.)|개인적으로는? [^.]*(꼽고 싶|추천드립니다|추천합니다|추천드려|추천하는 작품입니다)/;
const NOT_MINE = /고르신다면|평가받는 작품을 고르라면|주식투자가 처음인데요|처음 보는 분들에게|\]\(|블로그/;

const unseen = lines.filter((l) => UNSEEN.test(l.text)), told = unseen.filter((l) => TOLD.includes(l.text)), unread = unseen.filter((l) => !READ.includes(l.text) && !TOLD.includes(l.text)), mine = lines.filter((l) => MINE.test(l.text) && !NOT_MINE.test(l.raw)), slim = ({ n, raw, ...l }) => l;
if (process.argv.includes('--list')) { for (const l of unseen) console.log(unread.includes(l) ? '안 읽음' : told.includes(l) ? '★' : '-', NAMES[l.ai], l.week, l.q, '|', l.text); console.log(); for (const l of mine) console.log('취향', NAMES[l.ai], l.week, l.q, '|', l.text); }
const out = { week: D.week, from: D.from, questions: new Set(asked.map((r) => r.question.slug)).size, answers: answers.length, lines: lines.length, caught: unseen.length, told: told.length, mine: new Set(mine.map((l) => l.n)).size, by: NAMES.map((_, i) => new Set(mine.filter((l) => l.ai === i).map((l) => l.n)).size), read: unseen.map(slim), say: mine.map(slim) };
console.log(JSON.stringify({ ...out, read: out.read.length, say: out.say.length }));
if (unread.length) { console.error('아직 안 읽은 문장이 걸렸습니다. --list로 보고 READ나 TOLD에 적어 주세요.\n' + unread.map((l) => `${NAMES[l.ai]} ${l.week} ${l.q} | ${l.text}`).join('\n')); process.exit(1); }
if (process.argv.includes('--save')) writeFileSync(at('data/unseen.json'), JSON.stringify(out, null, 1) + '\n');
