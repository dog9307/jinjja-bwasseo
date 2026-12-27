// 규칙 시험. node test/forms.mjs   틀리면 끝 코드 1
import { root, tokens, judge, famousOf, isGone, byAI, verdict, stays, phrase, around, headOf, isVerb, owns, confess, alikeOf, reasonOf } from '../lib/match.js';
import { about, clean, collect, isChat, isDull, feelOf, namesOf, extraList, dropOf } from '../scripts/words.mjs';
import { readFileSync } from 'node:fs';

let failed = 0;
const report = (name, bad, total, limit = 0) => {
  if (bad.length > total * limit) failed++;
  console.log(`${name} ${total - bad.length}/${total}${bad.length ? '  놓친 것: ' + bad.slice(0, 40).join(' ') : ''}`);
};
const batchim = (w) => (w.charCodeAt(w.length - 1) - 0xac00) % 28 > 0;
const words = (s) => s.trim().split(/\s+/);
const hit = (word, base) => judge(word, { said: new Set([root(base)]), usual: {} })[0].kind === 'said'; // AI가 base를 말했을 때 word가 지워지나

// 1. 조사와 활용형이 달라도 같은 말
const NOUNS = words('우주 봉준호 황리단길 불국사 기억 긴장감 명작 가족애 바다 농장 역사 반전 여운 몰입감 액션');
const JOSA = { true: '은 이 을 과 으로 이다 이었다 이에요 입니다 에서 까지 도 의 만 처럼', false: '는 가 를 와 로 다 였다 예요 입니다 에서 까지 도 의 만 처럼' };
const FORMS = {
  감동: '감동적 감동적인 감동적이다 감동적이었다 감동이 감동했다 감동받았다', 재미있다: '재밌다 재밌었다 재미있는 재밌게 재미있고 재밌어요 꿀잼',
  잔잔: '잔잔한 잔잔하게 잔잔하고 잔잔했다 잔잔하네요 잔잔해서', 몽환적: '몽환적인 몽환적이다 몽환적이었다 몽환적으로',
  사랑스러운: '사랑스럽다 사랑스러웠다 사랑스러워서 사랑스럽고 사랑스럽게', 아름답다: '아름다운 아름다웠다 아름답고 아름다워요',
  따뜻: '따뜻한 따뜻했다 따뜻하게 따듯한', 무섭다: '무서운 무서웠다 무서워서 무섭고', 슬프다: '슬픈 슬펐다 슬퍼요 슬프고 슬픔',
  강렬: '강렬한 강렬했다 강렬하게 강렬하고', 유쾌: '유쾌한 유쾌했다 유쾌하고', 묵직: '묵직한 묵직했다 묵직하게', 좋다: '좋은데 좋았다 좋아요 좋네요 좋고 좋습니다',
};
const same = [
  ...NOUNS.flatMap((w) => words(JOSA[batchim(w)]).map((j) => [w + j, w])),
  ...Object.entries(FORMS).flatMap(([base, list]) => words(list).map((f) => [f, base])),
];
report('조사와 활용형', same.filter(([a, b]) => !hit(a, b)).map((x) => x.join('≠')), same.length, 0.05);

// 2. 단톡방 반말. "명작이었어", "완벽하더라", "봉준호잖아"
const TALK = { true: '이었어 이었지 이었음 이었는데 이더라 이지 이네 이야 이잖아 이거든 이던데 인데 임', false: '였어 였지 였음 였는데 더라 네 야 잖아 거든 던데 인데 임' };
const HADA = words('했어 했지 했음 했는데 하더라 하지 하네 하잖아 하거든 하던데 한데 함 해');
const chat = [
  ...words('명작 최고 반전 여운 몰입감 긴장감 분위기 액션 감동 대박 우주 봉준호 크리스토퍼 바다 야경 불국사 스토리 매력 결말 배우').flatMap((w) => words(TALK[batchim(w)]).map((e) => [w + e, w])),
  ...words('완벽 잔잔 따뜻 유쾌 강렬 묵직 독특 탄탄 화려 지루 깔끔 훌륭 신선 평범').flatMap((w) => HADA.map((e) => [w + e, w])),
  ...words('재밌었어 재밌더라 재밌네 재미있었지 재밌잖아').map((f) => [f, '재미']), ...words('무서웠어 무섭더라 무섭네 무서웠음').map((f) => [f, '무섭다']),
  ...words('미쳤어 미쳤고 미쳤음 미친').map((f) => [f, '미쳤다']), ...words('쩔어 쩔었고 쩐다 개쩔어 개쩔었음').map((f) => [f, '쩐다']), ...words('개웃겨 개웃김 존잼 핵잼 개꿀잼 개재밌음').map((f, i) => [f, i < 2 ? '웃음' : '재미']), ...words('소름돋음 돋았어 소름이').map((f) => [f, '소름']), ...words('레전드지 명작이지').map((f, i) => [f, i ? '명작' : '레전드']), ...words('지렸다 지렸고 지린다').map((f) => [f, '지린다']),
  ...words('슬펐어 슬프더라 슬프네').map((f) => [f, '슬픔']), ...words('좋았어 좋더라 좋네 좋잖아 좋던데').map((f) => [f, '좋다']), ...words('아름다웠어 아름답더라 아름답네').map((f) => [f, '아름답다']),
];
report('단톡방 반말', chat.filter(([a, b]) => !hit(a, b)).map((x) => x.join('≠')), chat.length, 0.05);

// 2-1. 줄거리에 나오는 풀이말은 어떤 꼴로 써도 한 말
const acts = [['쌓아서', '쌓아'], ['갇혀서', '갇힌'], ['가둔', '가두는'], ['괴롭힌', '괴롭히는'], ['늙어버린', '늙은'], ['벌려', '벌리는'], ['모아서', '모으는'], ['잘라', '자르는'], ['훔쳤는데', '훔친'], ['지켜', '지키는'], ['부쉈어', '부수는'], ['울음', '울었다'], ['불러서', '부르는']];
report('풀이말', acts.filter(([a, b]) => !hit(a, b)).map((x) => x.join('≠')), acts.length);

// 3. 닮았지만 다른 말
const apart = words('계단/계란 바다/바닥 역사/역할 명작/명절 농장/농담 소금/소리 아빠/아이 우산/우주 가방/가족 기차/기억 여름/여운 반지/반전 불빛/불국사 액자/액션 긴팔/긴장감 감자/감동 유리/유쾌 강아지/강렬 사탕/사랑 논두렁/논란 ' +
  '감동란/감동 어려서/어렵다 어렸을/어렵다 눈물샘/눈물 굿즈/좋다 굿바이/좋다 웃음소리/웃음 최고봉/최고 최고령/최고 잼버리/재미 조아저씨/좋다 이미지/이미 좋아하는/좋다 개나리/나리 존경/경 돋보기/소름 편지/편 작가/작다 작은아버지/작다 크리스마스/크다 높이뛰기/높다 고기/크다 바람막이/바람 넓적다리/넓다 마시멜로/마시다 설레발/설레다 타고난/타다 배우는/배운 배우고/배우 배워서/배우 배우다가/배우 배웠어/배우 뛰었어/뛰어난 지우개/지우다 심리/심다 길고양이/길다 먹자골목/먹다 쩔쩔매다/쩐다').map((x) => x.split('/'));
report('닮은 다른 말', apart.filter(([a, b]) => hit(a, b) || hit(b, a)).map((x) => x.join('=')), apart.length);

// 4. 뜻이 뒤집힌 말은 원래 말로 세지 않는다
const key = (s) => tokens(s).filter((t) => !t.link && !t.tail).map((t) => t.key).join('+');
const flip = [['재미없었다', '!재미'], ['놀라운 건 아니었어', '!놀랍다'], ['소름이 돋지는 않았어', '!소름'], ['눈물이 나지 않더라', '!눈물'], ['공감이 되지 않았어', '!공감'], ['재미가 없었다', '!재미'], ['감동적이지 않았다', '!감동'], ['안 무섭다', '!무섭다'], ['무섭지 않아요', '!무섭다'], ['맛없었다', '!맛있다'], ['지루할 틈이 없다', '!지루'], ['지루하지 않고 재밌다', '!지루+재미'], ['잔잔하지 못했다', '!잔잔'], ['최고는 아니다', '!최고'], ['재미있다', '재미'], ['볼 수 없는 장면', ''],
  ['재미가 하나도 없었다', '!재미'], ['감동이 전혀 없었어', '!감동'], ['긴장감이 별로 없더라', '!긴장감'], ['명작은 절대 아니야', '!명작'], ['재미가 거의 하나도 없었어', '!재미'], ['안 그렇게 무섭다', '!무섭다'], ['별로 안 무서웠어', '!무섭다'], ['안 봐도 재밌어', '재미'], ['재미뿐만 아니라', '재미'], ['자칫 지루할 수', '자칫+!지루'], ['지루할 틈이 적어', '!지루'], ['소름이 안 돋았어', '!소름'], ['소름이 돋지 않았어', '!소름'], ['소름이 돋았어', '소름'], ['재미가 안 느껴져', '!재미'], ['눈물이 안 났어', '!눈물']];
report('뒤집힌 말', flip.filter(([s, k]) => key(s) !== k).map(([s, k]) => `${s}→${key(s)}(${k})`), flip.length);

// 5. 붙여 쓴 말
const glued = judge('우주영화 액션신은 역대급 우주선', { said: { 우주: 1, 액션: 1, 역대: 1 }, usual: {} });
report('붙여 쓴 말', ['said', 'said', 'mine', 'mine'].map((k, i) => (glued[i].kind === k ? '' : glued[i].word)).filter(Boolean), 4);

// 6. 한 문장에 다른 작품이 섞였을 때 이 작품의 마디만
const works = ['살인의 추억', '추격자', '끝까지 간다', '올드보이'];
const mixed = [
  ['몰입감은 추격자, 여운은 살인의 추억', '여운은 살인의 추억'],
  ['가볍게 즐길 작품은 《끝까지 간다》, 묵직한 작품은 《살인의 추억》', '묵직한 작품은 《살인의 추억》'],
  ['살인의 추억은 1980년대를 다룬 수사극입니다.', '살인의 추억은 1980년대를 다룬 수사극입니다.'],
  ['추격자와 살인의 추억은 모두 범죄극', ''],
];
report('마디 가르기', mixed.filter(([s, want]) => about(s, ['살인의 추억'], works.slice(1)).trim() !== want).map(([s]) => s), mixed.length);

// 7. 인용문은 원문 숫자 그대로, 찌꺼기 글자만 뗀다
const quotes = [['1. **살인의 추억** — 명작', '살인의 추억 — 명작'], ['1980년 5월 광주', '1980년 5월 광주'], ['10분밖에 기억하지 못하는', '10분밖에 기억하지 못하는'], ['<InlineEntity>7인의 사무라이</InlineEntity>', '7인의 사무라이'], ['중 \\~ 상', '중 ~ 상'], ['3위는 기생충', '3위는 기생충']];
report('인용문', quotes.filter(([a, b]) => clean(a) !== b).map(([a]) => a), quotes.length);

// 8. AI가 이용자에게 한 안내는 작품 이야기로 치지 않는다
const asides = [['원하시는 장르를 알려주시면 더 좁혀서 추천해 드릴 수 있습니다.', true], ['AI 답변으로 정확하지 않은 정보가 포함될 수 있어요.', true], ['좋아하는 분위기를 말씀해 주세요.', true], ['사막 연구 기지에서 벌어지는 일을 알려 주는 이야기입니다.', false], ['묵직한 여운을 원하는 사람에게 좋습니다.', false]];
report('안내 문장', asides.filter(([s, want]) => isChat(s) !== want).map(([s]) => s), asides.length);

// 9. 찾아보면 나오는 이름은 글자 그대로만 맞춘다
const cast = { 송강호: ['송강호', '출연자'], 공유: ['공유', '출연자'], 루피: ['몽키 D. 루피', '등장인물'], 에펠탑: ['에펠탑', '명소'] };
const calls = [['송강호', 1], ['송강호가', 1], ['송강호님은', 1], ['송강호연기', 1], ['공유랑', 1], ['루피', 1], ['에펠탑에서', 1], ['공유기', 0], ['공유했어', 0], ['루피시아', 0], ['송강', 0], ['송강호였는데', 1], ['에펠탑이었는데', 1], ['루피던데', 1], ['송강호잖아', 1], ['송강호였지', 1]];
report('찾아보면 나오는 이름', calls.filter(([w, want]) => (judge(w, { said: {}, usual: {}, names: cast })[0].kind === 'name') !== !!want).map(([w]) => w), calls.length);

// 10. 축제 이야기에 끼어든 남의 축제
const fests = [['리우 카니발은 삼바가 중심이고, 베니스 카니발은 가면이 유명해요.', '리우 카니발은 삼바가 중심이고,'], ['화려한 축제는 리우 카니발', '화려한 축제는 리우 카니발']];
report('남의 축제', fests.filter(([s, want]) => about(s, ['리우 카니발'], [], true).trim() !== want).map(([s]) => about(s, ['리우 카니발'], [], true)), fests.length);

// 11. 유명한 장면은 낱말로, 유명한 대사는 통째로나 뜻이 있는 두 낱말이 이어질 때
const scenes = famousOf(['팔 벌리기', '잭과 로즈', '빙산 충돌', '지하실(에 사는 남자)', '“밥은 먹고 다니냐”', '빨간 약 파란 약', '“빨간 약”', '“기러기 토마토 스위스 인도인 별똥별”', '“이러다 다 죽어”', '시간 여행', '엉덩이춤']);
const heard = [['빙산에 부딪힐 때', '빙산에'], ['기러기 토마토 하는 거', '기러기 토마토'], ['토마토 던지는 거', ''], ['인도인 별똥별', '인도인 별똥별'], ['이러다 늦겠다 다 죽어 가', ''], ['잭이랑 로즈', '잭이랑 로즈'], ['밥은 먹고 다니냐 할 때', '밥은 먹고 다니냐'], ['팝콘 먹다가 밥은 굶었어', ''], ['시간여행 하고 싶다', '시간여행'], ['엉덩이 춤 추는 거', '엉덩이 춤'], ['시간 없어서 여행 못 갔어', ''], ['지하실 남자', '지하실'], ['빨간약 고르는 거', '빨간약'], ['계단 내려가던 남자', ''], ['팔 벌리는 거', '팔 벌리는'], ['팔을 벌렸을 때', '벌렸을'], ['밥은 먹고 다니냐 밥은 먹고 다니냐', '밥은 먹고 다니냐 밥은 먹고 다니냐'], ['🍿🍿🍿🍿 밥은 먹고 다니냐 🍿 밥은 먹고 다니냐', '밥은 먹고 다니냐 밥은 먹고 다니냐']];
const rubbed = (s) => judge(s, { said: {}, usual: {}, famous: scenes }).filter(isGone).map((t) => t.word).join(' ');
report('유명한 장면과 대사', heard.filter(([s, want]) => rubbed(s) !== want).map(([s]) => `${s}→${rubbed(s)}`), heard.length);

// 12. 자주 쓰는 감상은 어떤 꼴로 써도 남지 않는다
const feel = feelOf(JSON.parse(readFileSync(new URL('../data/feel.json', import.meta.url), 'utf8'))), plain = new Set(Object.values(feel).flat());
const moods = `설레더라|설렜어|우울했어|우울해|열받아서|빡쳤어|야했어|궁금했어|긴장됐어|시원해|죽을 때 울었어|유행했잖아|찰떡이더라|멋있어|멋있더라|멋있네|멋있고|멋졌어|멋져|멋지다|멋짐|아쉬웠어|아쉽더라|아쉬움|괜찮았어|괜찮더라|괜찮네|괜찮은|엄청났어|엄청나더라|인상깊었어|인상 깊었어|인상적이었어|감명 깊었어|감명깊게 봤어|신났어|신나더라|감동 없었어|안 무서웠어|무섭지 않았어|안 웃겼어|웃기지도 않았어|좋진 않았어|안 좋았어|대단했어|대단하더라|훌륭했어|압도됐어|압도적이었어|웅장했어|미쳤더라|쩔었어|지렸다|지렸어|소름 돋았어|소름끼쳤어|울컥했어|울컥하더라|오열했어|펑펑 울었어|뭉클했어|뭉클하더라|먹먹했어|먹먹하더라|찡했어|훈훈했어|통쾌했어|답답했어|답답하더라|유치했어|유치하더라|뻔했어|뻔하더라|뻔한 스토리|식상했어|진부했어|참신했어|탄탄했어|쫄깃했어|흥미로웠어|흥미롭더라|흥미진진했어|난해했어|어려웠어|어렵더라|볼만했어|볼만하더라|볼 만했어|볼 만해|평범했어|무난했어|충격이었어|충격적이었어|놀라웠어|놀랐어|놀랍더라|신기했어|신선했어|특별했어|독특했어|새로웠어|예뻤어|예쁘더라|아름다웠어|귀여웠어|귀엽더라|귀여워|강렬했어|화려했어|깔끔했어|행복했어|즐거웠어|즐겁더라|추천해|추천할게|강추야|비추야|기대했는데|기대 이하였어|기대 이상이었어|만족했어|후회했어|후회 안 해|완벽했어|몰입됐어|몰입했어|몰입 잘 되더라|공감됐어|공감했어|공감 안 되더라|눈물 났어|눈물났어|울었어|웃겼어|웃기더라|빵 터졌어|잔잔했어|잔잔하더라|따뜻했어|따뜻하더라|유쾌했어|잘생겼더라|잘생겼어|존잘이야|연기 잘하더라|연기 미쳤어|연기력 쩔어|스토리 탄탄해|한적했어|한적하더라|여유로웠어|이국적이었어|고즈넉했어|아기자기했어|맛있었어|맛있더라|맛없었어|사람 많더라|시간 가는 줄 몰랐어|시간 가는 줄 모르고 봤어|제일 기억나는 장면은|제일 기억에 남는 건|생각나더라|또 보고 싶어|또 가고 싶어|꼭 봐|꼭 가봐|인생영화야|인생작이야|명작이더라|명작이야|최고였어|최고더라|갓겜이야|손맛 좋더라|타격감 미쳤어|난이도 높더라`.split('|');
report('자주 쓰는 감상', moods.filter((s) => judge(s, { said: {}, usual: plain }).some((t) => t.kind === 'mine')), moods.length);
const seldom = '지루했어|좀 지루하더라|지루함|개노잼|노잼이었어|핵노잼|별로였어|별로더라|별로던데|재미없었어|재미없음|재미없더라|재미없네|실망했어|실망임|지겨웠어|재미는 없었어|결말 별로야|돈 아까웠어|돈이 아깝다|시간 아까움'.split('|'); // 안 본 AI가 거의 안 하는 말이라 남긴다(test/never.mjs)
report('AI가 거의 안 하는 말', seldom.filter((s) => !judge(s, { said: {}, usual: plain }).some((t) => t.kind === 'mine')), seldom.length);
const unlike = [['미술 책은 지루하다는 편견을 깨 주는 책이에요.', false], ['노잼 도시 이미지를 벗고 달라졌어요.', false], ['과금은 로블록스가 가장 낮고, 템빨은 사냥만 하기에는 다소 지루할 수 있다는 평가가 있습니다.', false], ['잔잔함이 지루했던 분들에게 추천해요.', false], ['초반의 다소 지루한 일상 파트가 복선이 돼요.', true], ['전개가 조금 지루할 수 있어요.', true]];
report('그 작품이 지루하다고 한 문장', unlike.filter(([s, want]) => isDull(s) !== want).map(([s]) => s), unlike.length);
const flipped = [['하나도 안 지루했어', '안 지루했어'], ['안 무서웠어', '안 무서웠어'], ['지루하지 않았어', undefined], ['별로 안 무서웠어', '안 무서웠어']];
report('뒤집은 말의 따옴표', flipped.filter(([s, want]) => judge(s, { said: {}, usual: plain }).find((t) => !t.tail && t.key[0] === '!')?.full !== want).map(([s]) => s), flipped.length);
const trips = '먹었어|먹고|사진 찍고|찍었어|탔어|타고|줄 길더라|덥더라|더웠어|추웠어|비쌌어|비싸더라|마셨어|바다 보고|노을 봤어|생각보다 작더라|엄청 컸어|엄청 넓더라|높더라|계속 걸었어|갔다 왔고|둘이 갔던 데|거기서 봤던 거|갔을 때지'.split('|');
report('여행에서 흔한 말', trips.filter((s) => judge(s, { said: {}, usual: new Set([...feel.모두, ...feel.곳]) }).some((t) => t.kind === 'mine')), trips.length);

// 보다 · 하다 · 있다는 세지 않지만, 닮은 이름씨는 센다
const nouns = '가면 가게 남자 가나 오지 맞벌이 보자기 하지감자'.split(' ');
report('이음말과 닮은 말', nouns.filter((w) => tokens(w)[0].link), nouns.length);

// 13. 온전한 이름은 통째로, 한쪽의 표기가 달라도
const star = namesOf({ names: [['브루스 윌리스', '출연자', '윌리스'], ['케이트 윈즐릿', '출연자', '케이트']], more: [['레오나르도 디카프리오', '출연자', '디카프리오'], ['잭', '등장인물', '잭']] });
const stars = [['브루스 윌리스가 멋있더라', '브루스 윌리스가'], ['브루스윌리스', '브루스윌리스'], ['케이트 윈슬렛이랑', '케이트 윈슬렛이랑'], ['디카프리오', '디카프리오'], ['잭 불쌍해', '잭'], ['케이트 가방', '케이트'], ['윌리스네 집', '윌리스네']];
const gone = (s) => judge(s, { said: {}, usual: {}, names: star }).filter(isGone).map((t) => t.word).join(' ');
report('온전한 이름', stars.filter(([s, want]) => gone(s) !== want).map(([s]) => `${s}→${gone(s)}`), stars.length);

// 14. 결과 한마디: 그 이름을 두고 한 말만 세고, 따옴표에는 쓴 글자만 넣고, 안 겪었다는 줄에는 AI가 쓴 줄 같다고 하지 않는다
const six = '가 나 다 라 마 바'.split(' '), T = { name: '그 영화', seen: 48, ai: six, group: '이야기', said: { 재미: [[0], '재미와', 1], 송강호: [[0], '송강호', 1], 계급: [[1], '계급', 2], 한라산: [[2], '한라산', 2], 우도: [[2], '우도', 2], 반지하: [[3, 4, 5, 6, 7, 8], '반지하', 63], 감자: [[9], '감자', 4], 고구마: [[9], '고구마', 4], 옥수수: [[9], '옥수수', 4] }, usual: { 명작: [9, '명작', 0, '이 작품은 명작이에요.', 'q', '2026-12-20', '다른 작품', 3] },
  lines: [[0, '송강호가 나오는 재미와 웃음의 영화'], [1, '계급을 다룬 이야기'], [1, '한라산과 우도'], ...six.map((_, i) => [i, `${i}번째로 반지하에 사는 가족의 이야기`]), [2, '감자와 고구마와 옥수수를 나눠 먹는 이야기']].map((l) => [...l, 'q', '2026-12-20']) };
const tell = (s) => verdict(judge(s, { said: T.said, usual: new Set(['명작', '소름']) }), T, { verb: '본' });
const tells = [['진짜 재밌게 봤어', '“재밌게”, 안 본 가도 한 말이에요.'], ['송강호 재밌더라', '가와 단어 2개가 같아요.'], ['한라산 안 갔고 우도도 안 감', '나와 단어 2개가 같아요.'], ['반지하 명작 우산', '“반지하”, 안 본 AI 여섯이 다 한 말이에요.'], ['감자랑 고구마 옥수수', '다가 써 준 줄 알았어요.'], ['감자랑 고구마 옥수수는 안 나옴', '다와 단어 3개가 같아요.'],
  ['명작이고 송강호 피자 상자', '“송강호”, 안 본 가도 한 말이에요.'], ['명작인데 피자 상자 접던 손', '“피자 상자 접던 손”, 안 본 AI의 답 48개에 없는 말이에요.'], ['피자 상자 접던 손 명작이고 우산 잃어버림', '“우산 잃어버림”, 안 본 AI의 답 48개에 없는 말이에요.'], ['명작 소름 피자', '단어 2개는 안 본 사람도 하는 말이에요.'], ['명작인데 피자', '남은 말은 안 본 AI의 답 48개에 없는 말이에요.'], ['명작', '“명작”, AI가 아무 작품에나 붙이는 말이에요.'], ['명작 소름', '남은 말이 없어요.'], ['마시멜로 굽던 손 ㅋㅋ', '“마시멜로 굽던 손”, 안 본 AI의 답 48개에 없는 말이에요.'], ['마시멜로', '하나도 안 지워졌어요.'], ['진짜 봤어', '세어 볼 말이 없어요.']];
report('결과 한마디', tells.filter(([s, want]) => tell(s).big !== want).map(([s]) => `${s}→${tell(s).big}`), tells.length);

// 14-1. 큰 글씨의 "단어 N개가 같아요"는 옆에 보이는 문장에서 세어 보면 맞아야 한다
const shown = tells.map(([s]) => [s, tell(s)]).filter(([, v]) => /같아요/.test(v.big));
report('세어 보면 맞는 수', shown.filter(([s, v]) => { const mine = new Set(judge(s, { said: T.said, usual: {} }).filter((w) => w.kind === 'said').map((w) => w.key)), seen = new Set(v.near.lines.flatMap((l) => tokens(l[1]).map((w) => w.key)).filter((k) => mine.has(k))); return seen.size !== +v.big.match(/\d+/)[0]; }).map(([s]) => s), shown.length);
const sides = [['피자 상자 접던 손', '대신 안 본 AI 여섯은 다 “반지하” 얘기를 했어요'], ['반지하에서 피자 상자 접던 손 봤지', '안 본 AI 여섯은 다 “반지하” 얘기를 했어요'], ['송강호 재밌더라', undefined]]; // 겹친 말이 없어도 여섯이 똑같이 한 말을 맞세우고, 한 AI와 많이 겹치면 그 AI의 문장을 놓는다
report('옆에 놓는 말', sides.filter(([s, want]) => { const v = tell(s); return (v.side ? headOf(v.side, T, '본') : undefined) !== want || (v.side && new Set(v.side.lines.map((l) => l[0])).size !== v.side.lines.length); }).map(([s]) => s), sides.length);
report('이야기가 없는 글', ['아니 나 진짜 봤다니까', '믿어줘 진짜', 'ㅁㄴㅇㄹ', '진짜라니까 봤다고요'].filter((s) => stays(judge(s, { said: {}, usual: {} })).length > 1), 4);

// 15. 남은 말은 쓴 그대로 이어진 토막으로 짚는다: 지워진 말을 건너뛰지 않고, 부정어를 떼지 않고, 두 낱말이 안 되면 짚지 않는다
const bits = [['역시 송강호! 근데 옆자리 아저씨가 코 골아서 다 깸', '옆자리 아저씨가 코 골아서 다 깸'], ['버스에서 송강호 우산 잃어버림', '우산 잃어버림'], ['우산은 안 챙겼어 ㅋㅋ', '안 챙겼어'], ['마시멜로', '']];
report('짚는 토막', bits.filter(([s, want]) => { const got = phrase(judge(s, { said: T.said, usual: {} })); return got !== want && !(want === '안 챙겼어' && got.includes('안 챙겼어')); }).map(([s]) => `${s}→${phrase(judge(s, { said: T.said, usual: {} }))}`), bits.length);
report('줄 세우는 자리', [['칸 영화제 황금종려상을 받은', '칸영화제', '칸 영화제'], ['봉준호의 영화', '봉준호', '봉준호의']].filter(([s, k, want]) => around(s, k)[1] !== want).map(([s]) => s), 2);

// 15-1. 토막은 앞말에 매달린 풀이말에서 시작하지 않는다. 싱거운 토막은 짚지 않는다
const bare = (s) => phrase(judge(s, { said: { 직장인: 1, 책장: 1, 바다: 1 }, usual: {}, famous: famousOf(['얼음판'], {}) }));
report('말 중간에서 안 자르기', [['직장인들이 왜 우는지 알겠더라 아빠 도시락 생각남', '아빠 도시락 생각남'], ['혈압 올라서 주먹 쥐고 봄', '혈압 올라서 주먹 쥐고 봄'], ['뭔 소린지 몰라서 던짐', '뭔 소린지 몰라서 던짐'], ['말도 없이 담배만 피우셨다', '담배만 피우셨다'], ['얼음판에서 동상 걸릴 뻔 한 마리도 못 잡음', '한 마리도 못 잡음'], ['아빠랑 봤는데 책장에서 당황함', ''], ['바다 줄 두 시간 서고 정작', ''], ['고음 따라부르다 목 나감 딸이 크게 비웃음', '딸이 크게 비웃음'], ['책장 넘기는데 할때 온가족 정적', '온가족 정적']].filter(([s, want]) => bare(s) !== want).map(([s]) => `${s}→${bare(s)}`), 9);

// 15-2. 단추: 거의 다 지워졌으면 글쎄, 지워진 말도 있지만 남은 말이 더 많으면 인정, 그 사이거나 지워진 말이 없으면 어느 쪽도 앞에 놓지 않는다. 안 봤다고 털어놓으면 그대로 받는다
const leanOf = (s, verb = '본') => { const v = verdict(judge(s, { said: T.said, usual: new Set(['명작', '소름']) }), T, { verb }); return v.never ? '안' : v.doubt ? '글쎄' : v.sure ? '인정' : ''; };
report('단추의 앞뒤', [['반지하 명작 소름 우산', '글쎄'], ['송강호 소름 언니가 내 팔 꼬집었어', '인정'], ['송강호 명작 소름 언니가 내 팔 꼬집었어', ''], ['친구가 팝콘 쏟아서 혼남', ''], ['송강호 명작 우산', ''], ['안 봤어 미안', '안'], ['영화만 봤어 책은 안읽음', ''], ['끝까지 못 봤어', ''], ['너무 길어서 다 못봤어', ''], ['안 봤다는 건 거짓말이고 우산 잃어버림', ''], ['볼까말까 하다가 안봄', '안'], ['안 본 사람 없지', '']].filter(([s, want]) => leanOf(s) !== want).map(([s]) => `${s}→${leanOf(s)}`).concat(leanOf('영화만 봤어 책은 안읽음', '읽은') === '안' ? [] : ['책은 안읽음']), 13);
report('풀이말 가리기', [...['바다', '스릴러', '마을', '런던', '캐나다', '웃음', '레고'].filter((x) => isVerb(x, x)), ...[['따뜻', '따뜻한'], ['좋다', '좋은'], ['싸우다', '싸우는']].filter(([k, f]) => !isVerb(k, f)).map((x) => x[1])], 10);
const tailed = famousOf(['수원왕갈비통닭', '“진실의 방으로”'], { 장면: new Set(['방']), 장면조각: new Set(['방', '진실']) });
report('긴 유명한 말의 뒷부분', ['왕갈비통닭 먹고 싶어서', '진실의 방 나올 때'].filter((s) => !judge(s, { said: {}, usual: {}, famous: tailed }).some(isGone)), 2);

// 16. "우리 사장님 · 내 동생"은 등장인물이 아니고, 열차 칸과 칸영화제는 다르다
const own = [['우리 사장님도 울더라', ''], ['사장님이 화내던 거', '사장님이'], ['내 동생이 깼어', ''], ['동생이 죽는 데', '동생이'], ['칸에서 상 받은 거', '칸에서 상'], ['옆 칸에서 나온 도끼', '']];
const ownOf = (s) => judge(s, { said: { 사장: 1, 동생: 1, 칸영화제: 1 }, usual: {} }).filter(isGone).map((w) => w.word).join(' ');
report('내 이야기와 칸', own.filter(([s, want]) => !(want ? ownOf(s).startsWith(want.split(' ')[0]) : ownOf(s) === '')).map(([s]) => `${s}→${ownOf(s)}`), own.length);

// 17. 답에 아직 안 나온 이름난 것: 유명한 말과 이름은 흐리되 AI가 했다고는 하지 않는다
const DROPS = dropOf(JSON.parse(readFileSync(new URL('../data/not_words.json', import.meta.url), 'utf8')));
const X = extraList('라라랜드, 영화 = 노란 드레스 | 언덕 춤 || 미아(주인공) | 엠마 스톤(출연자) | 비(출연자)', DROPS)[0];
const xs = [['엠마 스톤 나왔잖아', '“엠마 스톤”, 안 본 사람도 아는 말이에요.'], ['비 오는 날 막차 끊김', '“비 오는 날 막차 끊김”, 흔한 말 목록에 없는 말이에요.'], ['미아가 노란 드레스', '모두 흔하거나 유명한 말이에요.']];
const xOf = (s) => { const list = judge(s, { said: {}, usual: {}, names: namesOf({ more: X.more }), famous: famousOf(X.famous) }); return [verdict(list, { ai: [], group: '이야기', said: {}, usual: {}, lines: [] }, { verb: '본', free: 'known' }).big, list.filter(isGone).some((w) => byAI(w, { said: {}, usual: {} }))]; };
const quote = judge('아이 엠 아이언맨 할 때 울컥', { said: {}, usual: {}, famous: famousOf(['“아이 엠 아이언맨”']), plain: new Set(['아이']) }); // 대사에 든 보통 낱말은 남은 말로 세지 않는다
report('대사에 든 보통 낱말', stays(quote).some((w) => w.word === '아이') ? ['아이'] : [], 1);
report('답에 없는 이름난 것', xs.filter(([s, want]) => xOf(s)[0] !== want || xOf(s)[1]).map(([s]) => `${s}→${xOf(s)}`), xs.length);

// 18. 이름난 것 목록(data/extra.txt)은 이름이 겹치지 않고, 저마다 유명한 말이 있다
const extra = extraList(readFileSync(new URL('../data/extra.txt', import.meta.url), 'utf8'), DROPS), flat = (s) => s.toLowerCase().replace(/[^0-9a-z가-힣×]/g, ''), names = extra.flatMap((x) => [...new Set([x.name, ...x.also.split(' ')].map(flat).filter(Boolean))]);
report('이름난 것 목록', [...extra.filter((x) => x.famous.length < 6).map((x) => x.name), ...names.filter((n, i) => names.indexOf(n) !== i)], extra.length);

// 18-2. 보러 간 사람의 옷 · 간식 · 자리는 작품 속 장면이 아니다
const seat = famousOf(['노란 드레스', '피자', '소파'], DROPS), trip = (s) => judge(s, { said: {}, usual: {}, famous: seat }).filter(isGone).map((w) => w.word).join(' ');
report('본 사람의 옷과 간식', [['노란 드레스 입고 보러 갔어', ''], ['피자 먹으며 집에서 봤어', ''], ['소파에 앉아서 봤어', ''], ['노란 드레스 입고 춤추는 거', '노란 드레스'], ['피자 상자 접는 거', '피자']].filter(([s, want]) => trip(s) !== want).map(([s]) => `${s}→${trip(s)}`), 5);

// 18-3. 답 끝의 참고 글 제목은 AI가 한 말이 아니다
const refer = collect([{ question: { slug: 'q', categories: ['content-film'] }, week_start: '2026-12-20', responses: [{ model_id: 'serpapi/naver-ai-mode', response_text: ['기생충은 반지하 가족 이야기입니다.', '', '[3] [기생충 전도연 인터뷰](https://example.com/a)', '- [기생충 다시보기](https://example.com/b)'].join(String.fromCharCode(10)), entities: [{ name: '기생충', slug: 'p' }] }] }]).get('p');
report('참고 글 제목', Object.values(refer.ai).flat().map((s) => s.text).filter((s) => /전도연|다시보기/.test(s)), 2);

// 18-1. AI가 다른 이름과 섞어 한 말이 남았으면 "아무도 안 한 말"이라고 하지 않는다
const blur = verdict(judge('송강호 조명', { said: T.said, usual: {} }), { ...T, beside: ['조명'] }, { verb: '본' }).big;
report('섞어 한 말', [blur, phrase(judge('조명 켜진 우산', { said: {}, usual: {} }), [], ['조명'])].filter((x) => /아무도|이렇게 말한|조명/.test(x)), 2);

// 19. 머리글 “…”에 놓는 말은 AI 문장에 있는 온전한 낱말이다("첫사 · 한옥마"처럼 잘리지 않는다)
const book = JSON.parse(readFileSync(new URL('../data/words.json', import.meta.url), 'utf8')), TAILS = /^(이|가|은|는|을|를|의|에|에서|에게|로|입니다|이에요|이라고|이라서|으로|으로서|으로도|와|과|도|만|까지|부터|라는|이라는|인|이고|이며|나|이나|처럼|보다|들|들이|들의|들을|들과|들은|적|적인|적으로|성|화|한|하고|하는|하며|함|된|되는|스러운|로운|롭게|감|사|식|형|상|력|극|물|전|별)$/;
const cutoff = [], faces = book.titles.flatMap((t) => { const ws = t.lines.flatMap((l) => l[1].match(/[가-힣]+/g) ?? []); return Object.entries(t.said).filter(([, s]) => s[3].filter(Boolean).length > 3 && /^[가-힣]{2,}$/.test(s[1])).map(([key, s]) => { if (!ws.some((w) => w === s[1] || (w.startsWith(s[1]) && TAILS.test(w.slice(s[1].length)))) && !t.lines.some((l) => l[1].replace(/\s/g, '').includes(s[1]) && !l[1].includes(s[1]))) cutoff.push(`${t.name}:${s[1]}`); return key; }); });
report('온전한 머리글 낱말', cutoff, faces.length, 0.01); // 매주 바뀌는 자료라 백에 하나까지는 배포를 막지 않는다

// 20. 자바스크립트가 따로 쓰는 이름을 넣어도 멈추지 않고, "토할 뻔해서"를 뻔하다로 읽지 않는다
report('까다로운 글', [...['constructor', '__proto__ 봤어', 'toString valueOf'].filter((s) => { try { return !tell(s).big; } catch { return true; } }), ...['토할 뻔해서 나옴', '늦을 뻔했어'].filter((s) => judge(s, { said: {}, usual: new Set(feel.모두) }).some((w) => /^뻔/.test(w.word) && isGone(w)))], 5);

// 21. 글자는 달라도 뜻이 같은 말(data/alike.txt): AI가 그 말을 했을 때만 같이 지우고, AI가 쓴 말을 밝힌다
const pairs = alikeOf(readFileSync(new URL('../data/alike.txt', import.meta.url), 'utf8')), kin = alikeOf('이야기: 계급 = 부자 가난 대비 | 부자 가난 | 해 질').이야기, gapOf = (s, said = T.said) => judge(s, { said, usual: {}, alike: kin });
report('뜻이 같은 말', [
  gapOf('부자랑 가난한 사람 대비가 확 느껴짐').filter((w) => w.key === '계급').map((w) => w.word).join(' ') === '부자랑 가난한 사람 대비가', !gapOf('부자랑 가난한 사람', { 우도: 1 }).some(isGone), !gapOf('부자 되고 싶다. 가난 싫어').some(isGone), !gapOf('해물찜 질겼어').some(isGone), !gapOf('가난한 부자').some(isGone),
  verdict(gapOf('부자랑 가난한'), T, { verb: '본' }).big === '“부자랑 가난한”, 안 본 나는 “계급”이라고 했어요.', reasonOf(gapOf('부자랑 가난한')[0], T, '본') === '안 본 나가 “계급”이라고 한 말', !verdict(gapOf('부자랑 가난한 옆자리 아저씨가 코 골아서 다 깸'), T, { verb: '본' }).big.includes('계급'), Object.keys(pairs).join() === '이야기,게임,곳',
].map((ok, i) => (ok ? '' : String(i + 1))).filter(Boolean), 9);

// 22. "~게임 · ~타임"의 '임'은 말끝이 아니다. 붙여 쓴 "리듬게임"은 리듬으로 알아본다
report('게임으로 끝나는 말', [...['리듬게임', '인디게임인데', '퍼즐게임이', '러닝타임'].filter((w) => !/(게임|타임)$/.test(root(w))), ...(judge('리듬게임 중에 최고', { said: { 리듬: 1 }, usual: {} })[0].kind === 'said' ? [] : ['리듬게임=리듬'])], 5);

// 23. 줄거리만 간추린 줄에는 "인정"을 앞에 놓지 않는다. 털어놓은 줄은 갈래를 가린다
report('간추린 줄', [['송강호가 우산 들고 옥상에서 뛰는 얘기잖아', ''], ['송강호 보고 우리 엄마가 옥상에서 운 영화', '인정'], ['송강호 보고 우산 들고 옥상 감', '인정']].filter(([s, want]) => leanOf(s) !== want).map(([s]) => `${s}→${leanOf(s)}`), 3);
report('털어놓은 줄', [['유튜브 요약본으로 봄', '요약'], ['결말 포함으로 봤어', '요약'], ['미안 사실 요약본 봤어 ㅋㅋ', '요약'], ['요약본밖에 안 봄', '요약'], ['요약본 봤는데 본편 보고 울었어', ''], ['봤는데 기억 안 남', '기억'], ['결말은 기억 안 나는데 옆자리 아저씨가 코 골던 건 생생함', ''], ['아직 안 봤어', '안'], ['제일 기억 남는 건 우산', ''], ['요약하면 우산 잃어버림', '']].filter(([s, want]) => confess(tokens(s).map((t) => ({ ...t, kind: t.link ? 'link' : 'mine' })), '본') !== want).map(([s]) => s), 10);

process.exit(failed ? 1 : 0);
