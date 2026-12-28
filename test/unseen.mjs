// AI가 명작이라고 부른 작품을 세고, "직접 봤다"거나 "직접 보지는 않았다"고 밝힌 답이 있는지 센다. → data/unseen.json
// node test/unseen.mjs [--save] [--list]
// 작품 · 게임 · 여행지를 묻는 답을 쌓아 둔 주만큼 모두 뒤진다. 넓게 거른 다음(--list) 걸린 문장을 하나씩 읽고 정했다.
// 원본 답(cache/)이 다 있어야 해서 매주 자동으로 돌리지 않는다. 화면에는 잰 주를 같이 적는다.
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { AI, NAMES, GROUP, clean, kindOf, gather, combine } from '../scripts/words.mjs';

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
const READ = ['데이비드 애튼버러가 출연하며, 넷플릭스 작품 페이지에는 현재 거주 국가에서 시청할 수 없다고 표시돼 있어요.', '주인공 강백호가 농구를 한 번도 해본 적 없지만, 첫눈에 반한 채소연의 권유로 농구를 시작합니다.', '그는 이전에 본 적 없는 살인 사건을 맡게 됩니다.', '다만 넷플릭스 작품 페이지에는 현재 한국에서 시청할 수 없다고 표시돼 있어, 시청 전 이용 가능 여부를 확인하는 편이 좋아요.', '2027년 스팀 출시 예정으로, 지금 바로 플레이할 수는 없어요.', '제공된 자료에서는 피시에서 플레이할 수 없는 콘솔 독점작으로 분류돼 있어, 닌텐도 콘솔 보유자에게 특히 의미가 있어요.', '실전 전략 및 인공지능 활용 책'];
const TOLD = { '저는 직접 읽어보지 않았습니다.': '무림서부' }; // 읽어 보니 정말 "안 봤다"고 밝힌 문장과, 앞뒤를 읽어 확인한 작품 이름
// 자기가 겪었다는 말. "골라 봤어요 · 정리해 봤습니다"처럼 해 보았다는 뜻인 "봤"은 뺀다
const SEEN = /(제가|저는|저도|저희가|나는|내가|나도|직접|개인적으로)[^.]{0,24}(봤|보았|본 (작품|영화|드라마|애니|만화|웹툰|책|곳|적이 있)|읽었|읽은|가 ?봤|가 ?본|다녀왔|다녀온|해 ?봤|해 ?본|플레이했|플레이한|즐겼|울었|웃었|느꼈)|(봤|보았|읽었|다녀왔|플레이했|울었|웃었|졸았|잠들었|소름 ?돋았|눈물(이|을) ?(났|흘렸|쏟았))(어요|습니다|는데|거든요|지만|네요|어\b)/;
const TRIED = /(골라|모아|정리해|뽑아|찾아|추려|섞어|추천해|꼽아|소개해|나눠|나누어|묶어|담아|살펴|준비해|적어|선정해|비교해|엄선해|구성해|짚어|선별해|넣어|확인해|엮어|알아|선택해|검색해|조사해|돌아|둘러|좁혀|분류해|맞춰|떠올려|생각해|꾸려|써|들여다|따져|챙겨|안내해) ?(봤|보았|본)/g;
const NOT_ME = ['미국 올랜도 디즈니월드 직접 가본 사람의 테마파크 4개 비교 총정리 · 어디를 가야 할까?', '직접 다녀온 세계 최고의 여행지 10곳｜오로라부터 우유니·갈라파고스까지', '한 목록은 소프라노스를 최고작으로 꼽고, 브레이킹 배드, 더 와이어, 왕좌의 게임, 프렌즈가 뒤를 잇는다고 봤습니다.', '한 평가에서는 세계관 설명이 촘촘해 도전을 원하는 독자에게 적합하다고 봤습니다.', '정부는 기온이 평년 수준이면 최대 수요가 90.6기가와트에 머물 것으로 봤습니다.', '[한국영화 역대 흥행 TOP10｜1,690만 명이 봤는데도 2위?', '한 자료는 10월 중순부터 11월 초까지, 다른 자료는 11월 4일 전후를 절정으로 봤습니다.', '같은 매체는 Metacritic 기준 93점으로 Minecraft와 함께 최상위권에 있다고 봤습니다.', '비평가 선정 기준: Collider는 10편 순위에서 미야자키 하야오의 <센과 치히로의 행방불명>을 최고작으로 보았습니다.', '"그동안 책 너무 안 읽었는데..." 빠르게 교양 쌓을 수 있는 6권 책 추천', '한 검색 결과는 이창동 감독의 초기작들과, 홍상수 감독의 짧은 러닝타임 작품들이 입문에 적합하다고 봤습니다.', '시즌 4에서는 베트남 하노이, 하이퐁, 사파를 다녀왔어요.', '출시 전 국산 인디게임 4종 직접 해봤어요!｜2026 코리아 인디게임 쇼케이스 서포터즈 후기 & 개발자 인터뷰', '요즘 일본과 국내에서 가장 화제가 되고 있는 인기 일본 만화는 크게 판매량과 화제성을 휩쓴 메가 히트작과 차세대 기대주로 급부상 중인 신예작으로 나눌 수 있습니다.', '내가 가본 나라 추천 · 다락방이야기들](', '미국 뉴욕타임스가 2026년 기자들이 직접 다녀온 최고의 여행지 12곳 중 하나로 선정했습니다.', '《냄새나는 세계사》를 읽은 뒤에는 “옛날에는 왜 지금과 다르게 씻었을까?”처럼 책 속 질문을 하나 골라 답해 보는 것도 좋아요.', '다른 평론가는 모든 형식을 통틀어 가장 훌륭한 SF 책 중 하나라고 봤습니다.', '[애니 플라잉 위치 다 봤습니다 (12/12)](', '“단순한 조폭풍물은 아니고 그 안에 진한 여운이 남는 드라마가 있어요 전 게임하면서 몇 번 울었어요.”', '《헌터 내가 해봤는데 별거 없더라》: 전생 천마가 꿈꾸는 건물주 생활', '문피아 판타지 웹소설 추천 《헌터 내가 해봤는데 별거 없더라》 심층 리뷰 · 1336화 완결, 조회 796만·좋아요 25만', '직접 다녀온 동남아 휴양지 3곳](', '내일 눈꽃산행 추천을 AI에게 물어 보았습니다.']; // 걸린 문장을 하나씩 읽고 적어 둔 것. 줄거리, 남의 평, 옮겨 온 후기와 글 제목이다
const DID = []; // 읽어 보니 정말 AI가 "내가 봤다"고 한 문장
// 자기가 겪고 고른 듯이 말한 답
const MINE = /(^|[\s“"])제 (취향|픽|원픽|최애)|(^|\s)저라면 |(^|\s)저는 [^.]*(고르겠|꼽겠|꼽을|선택하|추천할게|추천해요|추천합니다|추천하고 싶|권할게|한 표|이요\.?$|입니다\.?$|찍어볼|요\.)|개인적으로는? [^.]*(꼽고 싶|추천드립니다|추천합니다|추천드려|추천하는 작품입니다)/;
const NOT_MINE = /고르신다면|평가받는 작품을 고르라면|주식투자가 처음인데요|처음 보는 분들에게|\]\(|블로그/;

const unseen = lines.filter((l) => UNSEEN.test(l.text)), told = unseen.filter((l) => (l.text in TOLD)), unread = unseen.filter((l) => !READ.includes(l.text) && !(l.text in TOLD)), mine = lines.filter((l) => MINE.test(l.text) && !NOT_MINE.test(l.raw)), slim = ({ n, raw, ...l }) => l;
const seen = lines.filter((l) => SEEN.test(l.text.replace(TRIED, ''))), did = seen.filter((l) => DID.includes(l.text)), unsure = seen.filter((l) => !NOT_ME.includes(l.text) && !DID.includes(l.text));

// 명작이라고 부른 작품. "고전 명작부터 최근작까지"나 "코난 도일의 명작 소설 속 셜록"처럼 다른 것을 이르는 말이 섞여서, 그 작품이 명작이라고 맺은 꼴만 센다. 그래서 실제보다 적은 수다. 이름마다 그 말이 든 가장 새 문장 하나를 원문 링크와 같이 남긴다
const RAVE = /명작(입니다|이에요|예요|이다|이자|이며|이고|이라고|이라는|이라 (불|평)|으로 (꼽|평가|불|남|거론|통|자리|유명|인정|손꼽|여겨|기억|언급|사랑)|( 중)? ?(하나|의 하나)|\s*[.!]|$| ·)/, CALM = /(할리우드|디즈니|원작|숨은|이런|같은|다른) 명작|명작(과|부터|이나)|명작 (감상|영화|소설|동화|만화|드라마)/, titles = read('data/titles.json'), kinds = new Map(D.titles.map((t) => [t.id, t]));
const weeks = [...older.map((w) => only(`cache/${w}.json`, w)), only('cache/answers.json', D.week)], known = [...combine(weeks.map((rs) => gather(rs, titles))).values()].filter((t) => kinds.has(t.id) && GROUP[kinds.get(t.id).kind] !== '곳');
const NOT_THIS = ['블레이드 러너 2049', '천국의 아이들', '다큐프라임']; // 읽어 보니 이름이 비슷하거나 딸린 다른 작품을 두고 한 말
const rave = known.filter((t) => !NOT_THIS.includes(kinds.get(t.id).name)).map((t) => { const all = Object.entries(t.ai).flatMap(([m, ls]) => ls.filter((l) => RAVE.test(l.use) && !CALM.test(l.use) && !(/[,、] ?[《〈<「『‘“']/.test(l.use) && l.use.length > 90)).map((l) => ({ ai: NAMES.indexOf(AI[m]), q: l.q, week: l.week, text: l.use }))); if (!all.length) return null; const last = all.sort((x, y) => (x.week < y.week) - (x.week > y.week) || x.text.length - y.text.length)[0]; return { id: t.id, name: kinds.get(t.id).name, by: new Set(all.map((l) => l.ai)).size, ...last }; }).filter(Boolean).sort((x, y) => y.by - x.by || x.name.localeCompare(y.name, 'ko'));
if (process.argv.includes('--list')) { for (const l of unseen) console.log(unread.includes(l) ? '안 읽음' : told.includes(l) ? '★' : '-', NAMES[l.ai], l.week, l.q, '|', l.text); console.log(); for (const l of seen) console.log(unsure.includes(l) ? '봤다? 안 읽음' : did.includes(l) ? '★봤다' : '봤다 아님', NAMES[l.ai], l.week, l.q, '|', l.text); console.log(); for (const l of rave) console.log('명작', l.by, l.name, NAMES[l.ai], l.week, l.q, '|', l.text); console.log(); for (const l of mine) console.log('취향', NAMES[l.ai], l.week, l.q, '|', l.text); }
const out = { week: D.week, from: D.from, questions: new Set(asked.map((r) => r.question.slug)).size, answers: answers.length, lines: lines.length, caught: unseen.length, told: told.length, confess: told.map((l) => ({ ...slim(l), name: TOLD[l.text] })), seen: seen.length, did: did.length, works: known.length, rave: rave.length, mine: new Set(mine.map((l) => l.n)).size, by: NAMES.map((_, i) => new Set(mine.filter((l) => l.ai === i).map((l) => l.n)).size), read: unseen.map(slim), eyed: seen.map(slim), say: mine.map(slim), raved: rave };
console.log(JSON.stringify({ ...out, read: out.read.length, eyed: out.eyed.length, say: out.say.length, raved: out.raved.length }));
const fresh = [...unread, ...unsure];
if (fresh.length) { console.error('아직 안 읽은 문장이 걸렸습니다. --list로 보고 READ · TOLD나 NOT_ME · DID에 적어 주세요.\n' + fresh.map((l) => `${NAMES[l.ai]} ${l.week} ${l.q} | ${l.text}`).join('\n')); process.exit(1); }
if (process.argv.includes('--save')) writeFileSync(at('data/unseen.json'), JSON.stringify(out, null, 1) + '\n');
