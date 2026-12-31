// 한 줄에서 "안 겪은 AI도 한 말"을 찾는 규칙. 빌드(Node)와 화면(브라우저)이 같은 파일을 쓴다.
// 형태소 분석기 없이 낱말 끝의 조사와 어미만 떼어 뿌리를 맞춘다. 뜻은 모른다.

const PARTICLE = new RegExp('(' + [
  '에서는|에서도|에게서|으로서|으로써|이라는|이라고|이라서|이라도|이라면|이랑은|처럼은|까지도|부터는|이라길래|라길래|이길래|길래|에선|에겐|한텐|까진|보단|부턴',
  '에서|에게|한테|께서|으로|까지|부터|처럼|보다|마다|조차|마저|밖에|이나|이며|이고|이랑|이란|라는|라고|라서|라도|라면',
  '들이|들은|들의|들을|들도|은|는|이|가|을|를|의|에|도|로|와|과|만|랑|나|야|아|들',
].join('|') + ')$');

// 말끝. 단톡방에서 쓰는 반말("명작이었어", "최고더라", "완벽했지")까지 뗀다.
const PAST = '었|였|이었|했|하였|됐|되었|스러웠|적이었', TALK = '어요|어|다|다고|지|지요|죠|음|네|네요|는데|던데|거든|거든요|잖아|잖아요|더라|더라고|더라구|더라고요|던|습니다|으면|지만|고|는지|을까|나|냐|구나|다니|어서';
const NOW = '이|하|적이|스럽|되', SAY = '더라|더라고|더라구|더라고요|네|네요|던데|거든|거든요|잖아|잖아요|지|지만|죠|지요|다|다고|고|며|면|면서|구나|나|냐|게|던|기|는|는데|니까|다니';
const ENDING = new RegExp('(' + [
  `(${PAST})(${TALK})`, `(${NOW})(${SAY})`,
  '스러운|스러워|스러워서|스러워요|적인|적으로|적이에요|적이라서|적이라|적임|적',
  '입니다|합니다|됩니다|이에요|예요|이야|야|해요|돼요|되어|하네|하다가|해서|해야|해도|한데|한다|한다고|된다|인데|인데요|인듯|인가|인지|인거|이라니|라니|이라|이래|일까',
  '더라|더라고|더라구|네요|던데|거든|거든요|잖아|잖아요|구나|네|돼서',
  '할게|할게요|할래|할걸|할까|할|한|함|해|된|될|됨|임',
].join('|') + ')$');

// 겉모습은 달라도 같은 말로 볼 것. 뒤에 올 수 있는 글자까지 적어서 "감동란 · 눈물샘 · 굿즈"를 끌어들이지 않는다.
const JOSA = '($|이|을|은|도|과|의|에|으|만|뿐|까|보|처|하|했|한|해|할|함|임|입|인|였|야)';
const SAME = [
  [/^오름($|이|은|을|에|도|과|의|들|만|까지|처럼|투어|트레킹|정상|능선|군락)/, '오름'], // 제주의 오름. “오르다”가 아니다
  [/^(재밌|재미있|잼있|재밋|꿀잼)/, '재미'], [/^재미($|가|는|도|를|와|의|만|로|까|보|나|야|뿐|였|예)/, '재미'],
  [/^좋아(하|한|해|했)/, '좋아하다'], [/^(좋$|좋[았은다네고아음습지진던을더잖거게]|조[아았]$|조[아았][어요다서])/, '좋다'], [/^(굿|good|goood|굳)$/, '좋다'],
  [/^(지루|노잼)/, '지루'],
  [/^(슬프|슬펐|슬픈|슬퍼|슬픔)/, '슬픔'],
  [/^(무서|무섭|존무($|였|이|임))/, '무섭다'],
  [/^(녹색|초록색?)($|이|은|의|을|빛|불)/, '초록'], [/^(추리닝|츄리닝|트레이닝복|체육복)/, '트레이닝복'], [/^(pc방|피시방|피씨방)/, '피시방'], [/^룸메/, '룸메이트'], [/^(오스카(?!르)|아카데미)($|상|시상|에서|의|를|도|에|가|는)/, '아카데미'], [/^칸(국제)?영화제/, '칸영화제'],
  [/^(웃기|웃겨|웃긴|웃김|웃겼|웃음($|이|을|은|도|과|만|포|밖))/, '웃음'],
  [/^(아름다[운움웠워]|아름답)/, '아름답다'],
  [/^(따뜻|따듯)/, '따뜻'],
  [new RegExp('^감동' + JOSA), '감동'], [/^감동(적|받|먹|스|깊)/, '감동'],
  [/^(예쁘|예쁜|예뻐|예뻤|이쁘|이쁜|이뻐|이뻤)/, '예쁘다'],
  [/^(맛있|맛나[다고요는네])/, '맛있다'], [/^(멋있|멋지|멋진|멋져|멋졌|멋짐|머싯)/, '멋있다'], [/^(아쉽|아쉬[운웠워움울])/, '아쉽다'], [/^(괜찮|괜춘)/, '괜찮다'], [/^엄청(나|났|난|남)/, '엄청나다'], [/^인상(깊|적)/, '인상'], [/^감명/, '감명'], [/^충격(받|먹|이|적|$)/, '충격'], [/^깊(었|은|이|고|네|더|게|다)/, '깊다'], [/^찡(했|하|한|해)/, '찡하다'], [/^뻔(했|하|한|해)/, '뻔하다'], [/^흥미(롭|로[운웠워움울])/, '흥미'], [/^여유(롭|로[운웠워움울])/, '여유'], [/^(아까[운웠워울]|아깝)/, '아깝다'], [/^(안타까[운웠워움울]|안타깝)/, '안타깝다'], [/^짠(했|하|한(?!형)|해)/, '짠하다'], [/^(울었|울컥|울다|울더라|울던|운다$|우는$|우는데|우니까|울고|울면|울어$|울어서|울음($|이|을|은|도|바))/, '울다'], [/^설(렜|렘|렌|레($|다|는|던|고|네|더|서|여|였|었|이|임|지|면|며|게|잖|요))/, '설레다'], [/^우울/, '우울'], [/^야(해$|했|한$|하다|하네|하더)/, '야하다'], [/^(열받|빡[치쳤친쳐])/, '열받다'], [/^궁금/, '궁금'],
  [/^(덥[다고네더지]|더워|더웠|더운)/, '덥다'], [/^(춥[다고네더지게기거잖습]|추워|추웠|추운)/, '춥다'], [/^비[싸쌌싼쌈]/, '비싸다'], [/^죽(을$|는$|었(?!을)|고|어서|어$|다$|더|네)/, '죽다'], [/^마(셨|셔|신($|다|거|건|게|것)|시($|고|는|던|면|며|러|자$|니$|니까|네|더|기|지|려|다$|다가|잖))/, '마시다'],
  [/^먹(었|고|는|은$|던|어$|어서|어도|어봐|어봤|음|을만|을때|기|다$|다가|더|자$|자고)/, '먹다'], [/^(찍었|찍고|찍는|찍은|찍어|찍음|찍다)/, '찍다'], [/^(탔|타고($|서|다|가|왔|온|올|내|싶)|타는|타봤|타러|타서|타니($|까))/, '타다'], [/^(길더|길었|길어|길고($|도|긴)|긴데)/, '길다'], [/^(작[다고네더지아]|작은(?![가-힣]{2})|작았)/, '작다'], [/^(컸|크더|크네|크고$|크다$|커서$)/, '크다'], [/^(높[다고네더은지아]|높았)/, '높다'], [/^(넓[다고네더은지어]|넓었)/, '넓다'], [/^(불었|불더|불고$|불어서$)/, '불다'], [/^(걷[다고네더는]|걸었|걸어다|걸으)/, '걷다'], [/^힐링(되|돼|됐|된|하|했|이|$)/, '힐링'], [/^오글/, '오글'], [/^빡[세셌센셈]/, '빡세다'], [/^민망/, '민망'], [/^세련/, '세련'], [/^짜릿/, '짜릿'], [/^떨(리|려|렸|린)/, '떨리다'], [/^난리/, '난리'], [/^꿀맛/, '꿀맛'], [/^현타/, '현타'], [/^(맑[다은더고아네]|맑았)/, '맑다'], [/^끝내[주줬준]/, '끝내주다'], [/^몽환/, '몽환'], [/^로맨틱/, '로맨틱'],
  [/^신(나|났|난)($|[다어네는고요서던지더게])/, '신나다'],
  [new RegExp('^눈물' + JOSA), '눈물'], [/^눈물(나|났|날|난|남|콧|범|바|펑|줄)/, '눈물'], [/^(소름(돋|끼|이|$)|돋(았|는|네|음|아|더|고|게|던)|돋다$)/, '소름'], [/^(잘생겼|잘생긴|잘생김|존잘)/, '잘생기다'],
  [/^배(우(고|던$|다가|면서|기|려|러)|운|울|움|워|웠)/, '배우다'], // 배우(사람)와 가른다. "배우는"은 뒷말을 봐야 알 수 있어 tokens에서 본다
  [/^최고($|이|의|다|예|였|야|로|라|네|더|지|고|임|인|입|래|잖|거|던|ㅋ)/, '최고'],
  [/^(새로운|새롭|새로웠|새로워)/, '새롭다'], [/^(귀여|귀엽)/, '귀엽다'], [/^(놀라(?!스코)|놀랐|놀랍)/, '놀랍다'], [/^(어려[운웠워울움]|어렵)/, '어렵다'], [/^(쉬운|쉬웠|쉽)/, '쉽다'],
  [/^(미쳤|미쳐|미친$|미친다)/, '미쳤다'], [/^(쩔(?!쩔)|쩐다|쩐$|쩜$|쩌네|쩌는|쩐데)/, '쩐다'], [/^(지렸|지려|지린$|지린다|지림|지리네|지리는)/, '지린다'],
  [/^(가벼[운웠워]|가볍)/, '가볍다'], [/^(무거[운웠워]|무겁)/, '무겁다'], [/^(즐거[운웠워]|즐겁)/, '즐겁다'], [/^(지겨[운웠워]|지겹)/, '지겹다'], [/^(시끄러[운웠워]|시끄럽)/, '시끄럽다'],
];

// 줄거리에 자주 나오는 풀이말의 줄기. 활용한 꼴을 다 만들어 두고 한 말로 본다("쌓아 · 쌓아서 · 쌓은" = 쌓다). 이름씨와 꼴이 겹치는 줄기(배우 · 숨 · 입)는 뺐다
const STEMS = ('받 뛰 먹히 무너지 무너뜨리 긁 자르 벌리 피하 던지 뽑 품 쓰다듬 깎 맞대 부수 갇히 가두 밟 뜯 털 매달리 뺏 뺏기 빼앗 끌 나르 꿇 쌓 깨 훔치 구르 날리 꾸미 뒤돌아보 바꾸 바뀌 놔주 속이 붙이 떠들 돌려주 지우 되돌리 빠뜨리 칠하 읊 빌리 꼬시 길들이 핥 변하 떨어지 떨어뜨리 싸우 부르 도망치 도망가 뛰어내리 때리 오르 뒤집 뒤집히 춤추 달리 토하 굽 늙 들키 밤새우 건너 찢 태우 엎드리 벗 취하 앉 글쓰 짓밟 끌려가 모으 숨기 때우 캐 썰 업 죽이 헤엄치 쫓 쫓기 튀기 헤어지 살아남 잡아먹히 밀치 불태우 찔리 비틀거리 꺾 젓 뛰어들 두드리 쓰러뜨리 쓰러지 쳐내 숨차 넘어지 구하 구해주 젖 잡 잡히 살아나 태어나 사라지 돌아가 돌아오 지르 울리 묶 묻 찌르 쏘 훔쳐보 엿보 맡 감추 뒤쫓 부딪히 빨 씹 ' +
  '괴롭히 지키 이기 기다리 버리 부서지 가라앉 잠기 흔들리 잃 잃어버리 헤매 키우 낳 앓 세우 기어오르 떠오르 흐르 쏟아지 내리 얼어붙 타오르 빛나 바치 맞서 무찌르 물리치 깨어나 깨우 잠들 꿈꾸 돌아다니 껴안 끌어안 외우 가르치 깨닫 알아채 눈치채 털어놓 어울리 갈라지 합치 뚫 녹 삼키 뿌리 심 막아서 벌주 다투 화내 미루 흉내내 멈추 되살리 되찾 살리 겨루 물려받 이어받').split(' ');
let conjugated = null; // 활용한 꼴 → 줄기 + 다
const stemOf = (w) => (conjugated ??= new Map(STEMS.flatMap((s) => inflect(s).map((x) => [x, s + '다'])))).get(w);

const longest = (a, b) => (a.length < b.length ? a : b);
export function root(word) {
  let w = word.toLowerCase().replace(/^(개|존|핵|넘)(?=(쩔|쩐|쩜|쩌|웃|재밌|재미|잼|좋|무섭|무서|슬프|슬퍼|슬펐|잘생|예쁘|예뻐|이쁘|맛있|멋|지루|노잼|꿀잼|감동|소름|신기|귀엽|귀여|비싸|비싼|비쌌|추[워웠운움]|더[워웠운]|부럽|부러|불쌍|답답|짜증|피곤|힘들|심심|노답|빡세|빡쎄))/, '').replace(/^잼(있|$)/, '재미').replace(/(?<=[아어여와워해려져겨쳐켜혀라러])버(리|린|려|렸).*$/, '');
  for (const [re, same] of SAME) if (re.test(w)) return same;
  for (let i = 0; i < 3; i++) {
    const verb = stemOf(w); if (verb) return verb;
    if (/.(게임|타임|프레임|모임|책임|크라임|슬라임)$/.test(w)) break; // 이름씨의 '임'은 말끝이 아니다
    const cut = [PARTICLE, ENDING].map((re) => w.replace(re, '')).filter((x) => x !== w && x.length >= 2);
    if (!cut.length) break;
    w = cut.reduce(longest); // 둘 다 맞으면 더 길게 떼는 쪽: "운영하는" → 운영
  }
  return w;
}

// 뜻을 나르지 않는 말. 지우지도, 남은 말로 세지도 않는다.
const LINK = new Set((
  '그 이 저 것 거 게 걸 건 수 때 및 등 더 덜 좀 또 꼭 잘 참 막 다 못 안 왜 뭐 뭔 난 나 내 넌 너 네 제 저희 우리 그냥 정말 진짜 너무 아주 매우 많이 조금 약간 가장 제일 역시 완전 계속 다시 이미 아직 이제 지금 그때 ' +
  '그리고 그러나 하지만 그래서 그런데 근데 그래도 그렇게 이렇게 저렇게 어떻게 무엇 무슨 어떤 이런 그런 저런 같은 같이 같다 같아 같았 같음 있다 있는 있고 있어 있었 있음 있을 없다 없는 없고 없어 없었 없음 없을 아니 아닌 아니다 아니라 않다 않은 않는 않고 않아 않았다 않아요 않음 ' +
  '하다 하는 하고 했다 했 해 한 할 함 하면 되다 된 되는 되고 됐 보다 보고 보면 보니 보는 본 볼 봤 봤다 봤는데 봤어 봐 봐도 보세요 위해 위한 대한 대해 통해 따라 모든 모두 여러 다른 한번 번 두 세 하나 둘 번째 정도 만큼 때문 때문에 사람 사람들 느낌 생각 경우 ' +
  '이후 이전 오늘 어제 내일 요즘 최근 항상 언제나 자주 가끔 거의 특히 바로 먼저 나중 나중에 처음 마지막 등이 등을 등의 등은 이나 부터 까지 에서 에서는 에서도 에게 에게는 으로 으로는 이라는 함께 있습니다 있어요 있습니 없습니다 원한다면 원하면 원하신다면 고른다면 싶다면 찾는다면 좋아한다면 이유 기준 언급 목록 편만 선택 듯 싶다 싶은 싶어 싶네 ' +
  '이영화 이런영화 영화네요 영화라 영화지만 뭔가 이상 솔직히 많은 보기 보기엔 내내 보는내내 오랜만에 부분 자체 나오는 나온 나와 나와서 봤습니다 봤어요 봤네요 봤던 봤음 봤지만 봐야 봐서 보면서 보게 볼때 볼때마다 있지만 있어서 있었다 있었어 있는데 있을까 전혀 만드는 만든 만들어 사실 그저 주는 결국 전체 전체적으로 엄청 이걸 것을 것이 것은 것도 ' +
  '상당히 굉장히 다소 훨씬 절대 그대로 다만 그런지 모르겠다 같아요 같은데 차라리 된다 더욱 했는데 했지만 비해 안되는 오히려 그나마 도대체 대체 알고 물론 해서 다들 아님 아무리 일단 앞으로 라는 라고 의외로 살짝 그닥 그다지 좋겠다 모르고 몇번 특유의 것이다 원래 아무 한마디로 남는다 남는 든다 자기 갑자기 점점 확실히 이정도면 이정도 또한 말고 주고 알았는데 알게 본다 듯한 ' +
  '나랑 너랑 나한테 너한테 나만 너만 걔랑 걔한테 뭐든 밑에 하필 동안 중간중간 왠지 잘봤습니다 우연히 느끼게 느낄 느껴짐 느껴져 느껴져서 느껴졌어 느껴졌음 느껴졌다 느껴지더라 제발 나에게 서로 여전히 너무너무 합니다 분명 한데 하게 뭐지 보여주는 보여준 어디 같네요 같습니다 낫다 자꾸 있었지만 좀더 마치 그럼 현재 무조건 크게 느껴지는 언제 모르는 있었던 입니다 어느 그의 그녀의 그들의 뭔지 가는 전부 있게 거랑 것도 그거지 그거고 맨날 은근 은근히 걔가 걔네 나보다 하룻밤에 어쨌든 하여튼 괜히 둘이 둘이서 셋이 나서 나니까 이러는 말은 말이 말도 여기서 거기서 저기서 뒤로는 뭐시기 번은 매번 당연히 하도 나머지 겨우 저거 그분 막상 아무래도 다같이 본거 터짐 터진 터져 될까 할까 할래 남네 많아서 많은데 알아 과연 밖에 만들었다 그렇지만 빼고 불구하고 해주는 비교적 그렇고 그리 하나하나 높은 되어 뭐가 어디서 한번쯤 있다면 이런게 ' +
  '이하 이하였어 이상이었어 되더라 되네 되더라고 잘하더라 잘하네 잘했어 잘했다 잘해 났어 났다 났네 나더라 터졌어 터지더라 많더라 많았어 많네 많아 높더라 높았어 높아 가고 가봐 가봐라 몰랐어 몰랐다 모르겠어 봤거든 봤는데도 봤잖아 갔거든 갔잖아 갔었어 갔고 갔더니 갔지 갔네 읽었어 읽었는데 읽었거든 읽었잖아 읽고 읽다가 했거든 했잖아 ' +
  '싶고 싶었 싶었어 싶었는데 싶더라 싶던 싶어서 싶어졌고 싶어졌어 싶어짐 앞에 앞에서 뒤에 뒤에서 옆에 옆에서 위에 위에서 밑에서 안에서 됐잖아 되잖아 있잖아 없잖아 거지 거야 거라 거라서 거였어 거잖아 거네 거였지 나오고 나오는데 나왔 나왔어 나왔는데 나오면 나올 나올때 나오잖아 때마다 그만큼 덕분에 시작했는데 시작해서 시작했어 시작하고 끝났어 끝났는데 끝나 끝나니까 남아 다룬 다루는 얘기 얘기가 얘기도 책인데 책이라 책이야 이야기라 이야기라서 이야기야 이야기인데 이야긴데 얘긴데 ' +
  '정작 보고나서 읽고나서 하는데 전에 해준 왜이리 왜이렇게 드는 그걸 수도 드립니다 되었다 보았다 했던 하네요 이리 암튼 속에 굳이 빨리 이번 끝나고 진짜로 정말로 하다가 보다가 갔다가 가서 와서 왔어 왔고 왔더니 왔지 왔네 갔어 왔는데 갔는데 했어 됐어 ' +
  '먹다 타다 걷다 찍다 마시다 생각한다 생각하는 생각된다 아닐까 그건 이건 이게 그게 저게 여기 거기 누가 누구 내가 네가 니가 제가 나도 나는 나를 저도 저는 이거 그거 이것 그것 해도 하면서 하나로 가지 가지고 가능 관련 포함 해당 중에 중인 중요 다음 순 순으로 각각 별 적이 적은 적도 줄은 lt gt amp quot nbsp vs ' +
  '영화 영화다 영화를 영화는 영화가 영화의 영화로 영화중 드라마 작품 애니 애니메이션 책 소설 만화 웹툰 웹소설 게임 예능 방송 프로그램 편 장면 신 신은 신이 신에서 씬 씬은 씬이 생에 생애 인생 여행 여행지 도시 곳 축제 the a an of and in to is for on with it as'
).split(' '));
// 보다 · 하다 · 있다처럼 어디에나 붙는 풀이말은 어떤 꼴로 써도 이음말이다("가면 · 가게 · 남자"는 다른 말이라 뺀다)
const PLAIN_VERB = new RegExp('^(?!(가면|가게|가나|남자|오지|오기)$)(?:(?:하|되|보|가|오|나오|있|없|읽|이러|그러|저러|알|모르|남|싶|같|들어가|나가)(?:고|는|는데|던|던데|던거|더라|더라고|더라구|더라구요|니까|으니까|면|으면|면서|자|지|지만|잖아|잖아요|냐|네|네요|거든|려고|러|느라|다|다가|다니|게|기|겠어|겠냐|겠다|겠지|는지|는거|는게)'
  + '|(?:했|됐|되었|봤|갔|왔|나왔|있었|없었|읽었|이랬|그랬|알았|몰랐|맞았|남았|싶었|같았|들어갔|나갔|때였)(?:다|어|어요|고|는데|던|던데|던거|더라|더라고|더니|지|지만|잖아|잖아요|냐|네|네요|나|거든|으니까|을|을때|음|다가|다니|었어|는지|는거)'
  + '|(?:봤|갔|했|읽었|맞|진짜|진심|정말)(?:다니까|다니까요|이라니까|이라니깐|다고요|다구|다구요|이라고|이라구)|믿어(?:줘|라|봐|주라|도돼)?|맞(?:아|아요|지|네|는|는데|잖아|음|더라)|때(?:지|가|랑|는|도|가)|데(?:서|가|랑|는|도|서는))$');
// 날짜 · 개수처럼 아무나 쓰는 숫자 말. "1980년대"는 내용이라 센다.
const COUNT = /^\d+(월|일|시|분|점|박|번|명|개|살|층|편|위|장|잔|바퀴|시간|분간|번째|개월)?(에|은|는|이|가|을|를|의|도|만|쯤|정도|에는|부터|까지|동안|이나|째)?$/;
// 물음이 "제일 기억나는 장면은?"이라, 답을 여는 말 "기억나는 · 생각나"도 뜻이 없는 말로 본다
export const isLink = (word) => (word.length < 2 && !/[굿짱쩜띵]/.test(word)) || /^(기억|생각)(나|난|남|났|에$)/.test(word) || /^만(하|해|했|한)/.test(word) || LINK.has(word) || LINK.has(root(word)) || PLAIN_VERB.test(word) || COUNT.test(word) || /^[ㄱ-ㅎㅏ-ㅣ]+$/.test(word);

// 글 → 낱말마다 { word, at, key, link, tail }
// "재미없다", "감동적이지 않았다", "안 무섭다"는 원래 말과 뜻이 반대라 '!'를 붙여 다른 말로 센다. tail은 앞말에 딸린 부정어.
const BETWEEN = /^(하나도|전혀|별로|조금도|거의|그닥|그다지|아예|도무지|도통|딱히|크게|영|1도|절대|절대로|결코)$/, NOT = /^(없|아니|아닌|아닙|안$|못$)/;
const FEELS = /^(돋|느껴지|느끼|들|나|생기|되|남|와닿)(지|지는|지도|지가|진|질)$/, THING = /^(건|것은|것이|게|거|것도|건데)$/; // "소름이 돋지는 않았어", "놀라운 건 아니었어"
const FELT = /^(돋|느껴[지졌져]|느꼈|들[었더]|나[더네지요]|났|생[기겼]|와닿|남[았더])/; // "소름이 안 돋았어", "재미가 안 느껴져"
const HOW = /^(그렇게|이렇게|그리|별로|그다지|그닥|딱히|엄청|너무|막|많이|크게|하나도|전혀)$/; // "안 그렇게 무섭다"
const FOLKS = /(외국|한국|일본|중국|미국|영국|조선|연예|정치|현대|직장|유명|사회|언론|자연|원시|지구|유대|피고|주|애|시|범|상|미|연|노|군|거|죄|증|본|타)인$/; // 낱말 끝의 "인"이 사람인 말
export function tokens(text) {
  const out = [];
  const re = /[가-힣A-Za-z0-9]+|[ㄱ-ㅎㅏ-ㅣ]+/g; let end = 0;
  for (let m; (m = re.exec(text)); end = re.lastIndex) out.push({ word: m[0], at: m.index, gap: text.slice(end, m.index), key: root(m[0]), link: isLink(m[0]) }); // gap: 앞말과의 사이(띄어쓰기, 쉼표)

  const touching = (a, b) => b && /^\s+$/.test(text.slice(a.at + a.word.length, b.at));
  const negate = (t, stem, ...tails) => {
    t.key = '!' + root(stem); t.link = false;
    for (const x of tails) { x.tail = true; x.key = t.key; }
  };
  for (let i = 0; i < out.length; i++) {
    const t = out[i], next = out[i + 1], after = out[i + 2];
    if (t.tail) continue;
    if (/^칸(에서|에서도|에)?$/.test(t.word) && /^(상$|상을|영화제|국제영화제|황금|수상|기립|초청|레드|감독상|작품상|남우|여우|난리|간$|갔)/.test(next?.word || '') && !/^(한|두|세|네|몇|옆|앞|뒷|빈|첫|이|그|저|머리|꼬리|맨)$/.test(out[i - 1]?.word || '')) { t.key = '칸영화제'; t.link = false; if (/^(국제)?영화제/.test(next.word)) { next.tail = true; next.key = t.key; } continue; } // 열차 칸과 가른다
    if (/^(돈|시간)[이은도]?$/.test(t.word) && /^아(깝|까[웠움워운])/.test(next?.word || '') && !/^(않|안)/.test(after?.word || '')) { t.key = '돈아깝다'; t.link = false; next.tail = true; next.key = t.key; continue; } // "돈 아까웠어"는 안 본 AI가 안 하는 말이라 "끝나는 게 아깝다"와 가른다
    if (/^상(을|도|까지)?$/.test(t.word) && /^(받|탔|탄$|타고|타서|휩쓸|쓸어)/.test(next?.word || '')) { t.key = '수상'; t.link = false; next.tail = true; next.key = t.key; continue; } // "상 받은 거"
    if (/^[가-힣]{2,}인$/.test(t.word) && !FOLKS.test(t.word) && /^(줄|척|거|것|건|게|걸|듯|데|지|양)/.test(next?.word || '')) { t.key = root(t.word.slice(0, -1)); t.link = isLink(t.word.slice(0, -1)); } // "봉준호인 줄"
    if (t.word === '배우는' && /^(춤|거|게|데|법|중|장면|모습|동안|과정|순간|학생|아이)/.test(next?.word || '')) { t.key = '배우다'; continue; }
    if (t.key === '지루' && /^(틈|새)/.test(next?.word || '') && /^(적|거의)/.test(after?.word || '')) { negate(t, t.word, next, after); continue; } // "지루할 틈이 적다"
    if (t.key === '지루' && (out[i - 1]?.word === '자칫' || /^편견/.test(next?.word || ''))) { t.key = '!지루'; continue; } // "지루하다는 편견을 깬다", "자칫 지루할 수 있는 역사를 풀어낸다"는 그 작품이 지루하다는 말이 아니다
    if (t.key === '연기' && (/(소독|소독차|담배|향|불|굴뚝|모닥불|연막|촛불|숯불|고기)$/.test(out[i - 1]?.word || '') || /^(들어|나오|나서|나는|나던|피어|자욱|맡|마시|매워|매캐|냄새)/.test(next?.word || ''))) { t.key = '연기(불)'; continue; } // 배우의 연기가 아니다
    const glued = t.word.match(/^([가-힣]{2,}?|맛)(?:도|가|이|은|는)?없/);
    if (glued) { negate(t, glued[1] === '맛' ? '맛있다' : glued[1]); continue; }
    if (!touching(t, next)) continue;
    if (/^[안못]$/.test(t.word)) {
      if (HOW.test(next.word) && touching(next, after) && !after.link) { negate(after, after.word, t, next); i += 2; }
      else if (!next.link) { negate(next, next.word, t); i++; }
      continue;
    }
    if (BETWEEN.test(t.word) && /^[안못]$/.test(next.word)) { t.link = true; continue; } // "별로 안 무서웠어"
    if (t.word === '사람' && /^없/.test(next.word)) { negate(t, t.word, next); continue; } // "사람 없고 좋았음"
    if (/(꽃|단풍)[이은도]?$/.test(t.word)) { const fell = /^(다|이미|벌써)$/.test(next.word) && touching(next, after) ? after : next; if (/^(졌|지고|진$|떨어졌|떨어지고|시들)/.test(fell.word)) { negate(t, t.word, ...(fell === next ? [next] : [next, after])); continue; } } // "벚꽃 다 지고"
    if (t.link) continue;
    if (/^(틈|새|겨를)/.test(next.word) && touching(next, after) && /^없/.test(after.word)) negate(t, t.word, next, after);
    else if (FEELS.test(next.word) && touching(next, after) && /^(않|못)/.test(after.word)) negate(t, t.word, next, after);
    else if (/^[안못]$/.test(next.word) && touching(next, after) && FELT.test(after.word)) negate(t, t.word, next, after);
    else if (THING.test(next.word) && touching(next, after) && /^(아니|아닌|아닙)/.test(after.word)) negate(t, t.word, next, after);
    else if (/^(않|못[하한했해])/.test(next.word) && /(지|지는|지도|진|지가)$/.test(t.word)) negate(t, t.word.replace(/(지는|지도|지가|지|진)$/, '') + (/하(지|진|지는|지도|지가)$/.test(t.word) ? '다' : ''), next);
    else if (/^(없|아니|아닌|아닙)/.test(next.word) && !/뿐만?$/.test(t.word)) negate(t, t.word, next); // "재미뿐만 아니라"는 뒤집은 말이 아니다
    else if (t.key === '소름' && next.key === '소름') next.tail = true; // "소름이 돋았어"는 한 마디
    else if (BETWEEN.test(next.word) && touching(next, after)) { // "재미가 하나도 없었다"
      const far = out[i + 3];
      if (NOT.test(after.word) && !/^[안못]$/.test(after.word)) negate(t, t.word, next, after);
      else if (BETWEEN.test(after.word) && touching(after, far) && /^(없|아니|아닌)/.test(far.word)) negate(t, t.word, next, after, far);
    }
  }
  return out;
}

// 사람과 곳의 이름은 뿌리로 줄이지 않고 글자 그대로 맞춘다("고양이"를 "고양"으로 줄이면 딴말이 걸린다). 뒤에는 부르는 말과 조사만 올 수 있다
const NAME_TAIL = /^(님|씨|형|누나|언니|오빠|배우|감독|연기|얼굴|목소리)?(이랑|이나|이라고|이라는|이라|이다|이네|이야|이가|이는|이를|이도|이의|이|가|은|는|을|를|의|도|만|랑|하고|와|과|한테|에게|야|아|다|네|에서|에|로|으로|까지|부터|처럼|보다|라고|라는|나|고|이고|던데|더라|이더라|잖아|이잖아|이지|이죠|거든|이거든|인|인가|인지|인줄|인듯|에선|에겐|한텐|까진|보단|부턴|이길래|길래|이라길래|라길래|예요|이에요|인데|인데요|이면|면|(?:이었|였)(?:어|어요|고|는데|던데|지|지만|다|음|네|나|냐|던|구나|거든|잖아|더라|으면))?$/;
// 한 글자 이름은 홀로 쓰거나("잭 불쌍해") 조사가 붙었을 때("잭이랑")만 알아본다
const ONE = /^([가-힣])(이랑|랑|이|가|은|는|을|를|의|도|과|와|이가|이는|이도|이의|이를|이한테|한테|하고)$/, lone = (word) => (word.length === 1 && !LINK.has(word) ? word : word.match(ONE)?.[1]);
export function nameIn(word, names) {
  const one = lone(word); if (one && Object.hasOwn(names, one)) return one;
  for (let n = word.length; n > 1; n--) if (Object.hasOwn(names, word.slice(0, n)) && NAME_TAIL.test(word.slice(n))) return word.slice(0, n);
  return '';
}

// "우리 사장님", "내 동생"은 등장인물이 아니라 쓴 사람의 이야기다
const OURS = /^(우리|울|내|제|저희)$/, FOLK = /^(사장|회장|반장|팀장|실장|부장|과장|차장|대리|대표|원장|점장|이장|선생|쌤|담임|교수|기사|선배|후배|동기|친구|엄마|아빠|어머니|아버지|부모|할머니|할아버지|언니|오빠|누나|형|동생|남편|아내|와이프|신랑|여친|남친|여자친구|남자친구|애인|딸|아들|아이|애기|아기|조카|이모|삼촌|고모|사촌|가족|강아지|고양이|개|회사|학교|동네|집)(님|네|들|놈|부부)?(이랑|랑|이|가|은|는|을|를|도|한테|하고|에서|에|의|만)?$/;
const has = (set, k) => (set instanceof Set ? set.has(k) : Object.hasOwn(set, k));

// 유명한 장면 · 대사. 장면은 낱말로 맞추고(words), 대사는 통째로, 또는 뜻이 있는 두 낱말이 이어질 때 맞춘다(lines: [글자만 이은 대사, 몇 번째]).
export function famousOf(list, { 장면: plain = new Set(), 장면조각: loose = plain } = {}) { // ["지하실(에 사는 남자)", "“너는 계획이 다 있구나”"] → { say, words, lines }. 괄호 안은 보여 주기만 한다
  const words = {}, lines = [], ones = {}; // ones: "팔 벌리기"의 팔처럼 장면에 든 한 글자 말. 세지는 않고, 옆말이 지워질 때 같이 흐린다
  list.forEach((x, i) => {
    const line = x.match(/^“(.+)”$/);
    if (line) {
      lines.push([flat(line[1]), i]); const short = line[1].replace(/(?<=\S\s\S+?)(으로|에서|에게|은|는|이|가|을|를|도)$/, ''); if (short !== line[1] && flat(short).length > 3) lines.push([flat(short), i]); // "진실의 방으로"는 "진실의 방"만 써도
      const said = tokens(line[1]); // 한 토막만 써도 알아본다("기러기 토마토"). 이음말과 보통 낱말은 빼고, 뜻이 있는 두 낱말이 나란할 때만
      said.forEach((t, n) => { const next = said[n + 1], solid = (x) => x && !x.link && !x.tail && x.word.length > 1 && !loose.has(x.key); if (solid(t) && solid(next)) lines.push([flat(t.word + next.word), i]); });
      return;
    }
    const only = x.replace(/\([^)]*\)/g, ' '), all = tokens(only), drop = all.length > 1 ? loose : x === only ? new Set() : plain, joined = flat(only);
    if (joined.length > (all.length > 1 ? 2 : 3)) lines.push([joined, i]); // 괄호 없이 홀로 적은 낱말은 흔한 말이어도 지운다. 띄어쓰기가 달라도 한 덩어리로 알아본다(시간 여행 · 시간여행)
    for (const t of all) {
      if (t.word.length === 1 && all.length > 1 && !LINK.has(t.word)) ones[t.word] = i;
      const one = t.word.match(/^([가-힣])(과|와|이랑|랑)$/)?.[1], key = one || (t.word.length > 1 ? (t.link ? '' : t.key) : all.length === 1 && !LINK.has(t.word) ? t.word : ''); // 한 글자는 "잭과 로즈"처럼 이어 부른 이름이거나 홀로 적은 것만
      if (key && !drop.has(key)) { words[key] ??= i; for (let n = 4; key.length > 5 && n < key.length; n++) if (/^[가-힣]+$/.test(key)) words[key.slice(-n)] ??= i; } // "수원왕갈비통닭"은 "왕갈비통닭"만 써도
    }
  });
  return { say: list.map((x) => x.replace(/(?<=\S)\(([^)]*)\)/g, '$1')), words, lines, ones };
}
// 한국어 위키백과의 그 글에 나온 낱말(data/wiki.json)을 유명한 말 자리에 더한다. 번호 -1이 그 표시다. 이미 있는 유명한 말이 먼저다
export const withWiki = (famous, words) => ({ ...famous, words: { ...Object.fromEntries((words || '').split(' ').filter(Boolean).map((k) => [k, -1])), ...famous.words } });
// 풀이말 줄기 → 활용한 꼴들. "벌리" → 벌리는 · 벌린 · 벌려 · 벌렸다 …
function inflect(stem) {
  const head = stem.slice(0, -1), code = stem.at(-1).charCodeAt(0) - 0xac00, c = Math.floor(code / 588), v = Math.floor(code % 588 / 28), t = code % 28;
  const put = (vowel, end) => head + String.fromCharCode(0xac00 + (c * 21 + vowel) * 28 + end), open = t === 0 || t === 8; // 받침이 없거나 ㄹ
  const past = { 20: 6, 8: 9, 13: 14, 18: head && [0, 8].includes(Math.floor((head.at(-1).charCodeAt(0) - 0xac00) % 588 / 28)) ? 0 : 4 }[v] ?? v; // 벌리 → 벌려, 모으 → 모아
  let went = put(past, 0), did = put(past, 20);
  if (!t && [11, 16, 19].includes(v)) { went = stem + '어'; did = stem + '었'; } // 뛰 → 뛰어
  else if (stem.endsWith('하')) { went = head + '해'; did = head + '했'; }
  else if (stem.endsWith('르')) { const last = head.at(-1), a = [0, 8].includes(Math.floor((last.charCodeAt(0) - 0xac00) % 588 / 28)), front = head.slice(0, -1) + String.fromCharCode(last.charCodeAt(0) + 8); went = front + (a ? '라' : '러'); did = front + (a ? '랐' : '렀'); } // 자르 → 잘라
  else if (t) { const a = [0, 8].includes(v); went = stem + (a ? '아' : '어'); did = stem + (a ? '았' : '었'); }
  const now = t === 8 ? put(v, 0) : stem, forms = [
    ...['다', '고', '던', '다가', '면서', '면', '지', '자', '더라', '기', '게', '려고', '러'].map((e) => stem + e), ...['는', '네', '는데', '는거', '니까'].map((e) => now + e),
    ...(open ? [put(v, 4), put(v, 8), put(v, 16), put(v, 4) + '다'] : [stem + '은', stem + '을', stem + '음', stem + '으면', stem + '으면서', stem + '으려고', stem + '는다']), ...['', '서', '요', '도', '줘', '야'].map((e) => went + e), ...['다', '어', '어요', '는데', '던', '지', '네', '고', '음', '더라', '습니다', '을'].map((e) => did + e)];
  return forms.filter((x) => x.length > 1);
}
// 같은 이름을 달리 적은 것인가: 자모로 풀어 셋 가운데 하나 넘게 다르면 다른 말이다("윈슬렛 · 윈즐릿"은 같고, "디카페인 · 디카프리오"는 다르다)
const jamo = (s) => [...s].flatMap((c) => { const n = c.charCodeAt(0) - 0xac00; return n < 0 || n > 11171 ? [c] : ['c' + Math.floor(n / 588), 'v' + Math.floor(n % 588 / 28), ...(n % 28 ? ['t' + n % 28] : [])]; });
function alike(a, b) {
  const x = jamo(a), y = jamo(b); let row = y.map((_, j) => j + 1);
  x.forEach((p, i) => { let left = i + 1, up = i; row = row.map((r, j) => { left = Math.min(left + 1, r + 1, up + (p !== y[j])); up = r; return left; }); });
  return row.at(-1) / Math.max(x.length, y.length) <= 0.34;
}
export const flat = (s) => s.toLowerCase().replace(/[^가-힣a-z0-9]/g, ''); // 띄어쓰기와 문장 부호를 뺀 글
const spans = (text, lines) => { // 글에 들어 있는 유명한 대사 → [시작, 끝, 몇 번째]. 같은 대사를 두 번 쓰면 두 번 다 찾는다
  const at = [], low = text.toLowerCase(), out = []; let bare = '';
  for (let i = 0; i < low.length; i++) if (/[가-힣a-z0-9]/.test(low[i])) { bare += low[i]; at.push(i); } // 이모지는 두 칸이라 글자가 아니라 칸으로 센다
  for (const [line, n] of lines) for (let i = bare.indexOf(line); line && i >= 0; i = bare.indexOf(line, i + line.length)) out.push([at[i], at[i + line.length - 1], n]);
  return out;
};

// said: 이 이름을 두고 AI가 한 말, names: 찾아보면 나오는 이름, famous: 유명한 장면 · 대사, usual: 어디에나 붙이는 말, title: 이름 자체, plain: 누구나 쓰는 말(세지도 지우지도 않는다) → 낱말마다 kind를 붙인다
export function judge(text, { said, usual, names = {}, famous = { words: {}, lines: [] }, title = new Set(), plain = new Set(), alike: kin = [] }) {
  const known = (k) => has(said, k) || has(famous.words, k) || has(usual, k) || has(title, k), kindOf = (k) => (has(said, k) ? 'said' : has(famous.words, k) ? 'famous' : 'usual');
  const list = tokens(text).map((t, i, all) => {
    const k = t.key;
    if (!t.link && FOLK.test(t.word) && OURS.test(all[i - 1]?.word || '')) return { ...t, kind: 'mine' };
    if (has(title, k)) return { ...t, kind: 'title' };
    const one = !t.tail && lone(t.word); if (one && has(names, one)) return { ...t, kind: 'name', key: one }; if (one && has(famous.words, one)) return { ...t, kind: 'famous', key: one };
    if (t.link) return { ...t, kind: 'link' };
    if (has(said, k)) return { ...t, kind: 'said' };
    const who = k[0] !== '!' && nameIn(t.word, names);
    if (who) return { ...t, kind: 'name', key: who };
    if (has(famous.words, k)) return { ...t, kind: 'famous' };
    if (has(usual, k)) return { ...t, kind: 'usual' };
    if (has(plain, k)) return { ...t, kind: 'link', plain: true };
    const whole = k === '배우다' || (k.at(-1) === '다' && !t.word.startsWith(k)); // 풀이말의 으뜸꼴은 붙여 쓴 말이 아니다
    for (let n = k.length - 1; n >= 2 && k[0] !== '!' && !whole; n--) { // 붙여 쓴 말: "우주영화" = 우주 + 영화
      const a = k.slice(0, n), b = root(k.slice(n));
      if (!known(a) || !(b.length < 2 ? /^[감성적들님씬신편다라]?$/.test(b) || (/^[밭길집방]$/.test(b) && has(famous.words, a)) || has(famous.words, b) || (b === '고' && (a.at(-1).charCodeAt(0) - 0xac00) % 28 === 0) || (b === '지' && n >= 3) : known(b) || LINK.has(b))) continue; // "우주다"는 우주, "역대급 · 우주선"은 다른 말
      const key = has(said, a) || has(famous.words, a) || has(usual, a) ? a : b;
      return has(title, key) || LINK.has(key) ? { ...t, kind: 'title' } : { ...t, kind: kindOf(key), key };
    }
    for (let n = t.word.length - 2; n >= 2 && k[0] !== '!' && !whole; n--) { // "공연보는데 · 맥주마심"처럼 붙여 쓴 풀이말
      const a = root(t.word.slice(0, n)), b = t.word.slice(n); if (known(a) && !has(title, a) && /^(보|봤|봄|먹|마[시셨심]|타[고는서]|탔|찍)/.test(b) && isLink(b)) return { ...t, kind: kindOf(a), key: a };
    }
    return { ...t, kind: 'mine' };
  });
  for (const t of list) if (t.tail) t.kind = list.find((x) => !x.tail && x.key === t.key)?.kind ?? t.kind;
  list.forEach((t, i) => { const no = list[i - 1]; if (t.key[0] === '!' && !t.tail && no?.tail && no.key === t.key && /^[안못]$/.test(no.word)) t.full = no.word + ' ' + t.word; }); // 따옴표에 넣을 때 “안”을 빼면 뜻이 뒤집힌다
  for (const [from, to, who] of spans(text, Object.keys(names).filter((n) => n.includes(' ')).map((n) => [flat(n), n]))) { // "브루스 윌리스"처럼 온전한 이름이 나란하면 통째로 한 마디
    const inside = list.filter((t) => t.at + t.word.length > from && t.at <= to), last = inside.at(-1), ai = inside.find((t) => t.kind === 'said');
    if (!inside.length || inside[0].at !== from || inside.some((t) => t.kind === 'title') || !NAME_TAIL.test(text.slice(to + 1, last.at + last.word.length))) continue;
    inside.forEach((t, i) => { t.kind = ai ? 'said' : 'name'; t.key = ai ? ai.key : who; t.tail = i > 0; });
  }
  list.forEach((t, i) => { // 이름 한쪽이 맞고 옆 낱말이 다른 쪽의 다른 표기면 함께 지운다("케이트 윈슬렛" = 케이트 윈즐릿)
    if (t.kind !== 'name' || t.tail || !Object.hasOwn(names, t.key)) return;
    const parts = names[t.key][0].split(' '), at = parts.indexOf(t.key); if (at < 0) return;
    for (const d of [1, -1]) {
      const x = list[i + d], part = parts[at + d]; if (!x || !part || x.kind !== 'mine' || x.tail) continue;
      const ends = d > 0 ? Array.from({ length: x.word.length - 1 }, (_, n) => n + 2) : [x.word.length];
      if (ends.some((n) => x.word[0] === part[0] && NAME_TAIL.test(x.word.slice(n)) && alike(x.word.slice(0, n), part))) { x.kind = 'name'; x.key = t.key; x.tail = true; }
    }
  });
  for (const [to, ways] of kin) { // 글자는 달라도 뜻이 같은 말: AI가 "빈부격차"라고 했으면 "부자랑 가난한 사람"도 그 말로 본다
    const key = to.find((k) => has(said, k)) ?? to.find((k) => has(famous.words, k)); if (!key || has(title, key)) continue; const kind = has(said, key) ? 'said' : 'famous';
    for (let i = 0; i < list.length; i++) {
      const on = ways.map((way) => follow(list, i, way)).filter(Boolean).sort((a, b) => b.length - a.length)[0]; if (!on) continue;
      const fresh = on.filter((t) => t.key !== key && t.kind !== 'title' && !(t.kind === 'said' || t.kind === 'name' || (t.kind === 'famous' && kind === 'famous'))); if (!fresh.some((t) => t.kind !== 'link' || t.plain) && on.some(isGone)) continue;
      fresh.forEach((t, n) => { Object.assign(t, { kind, key, like: true, plain: false, tail: n > 0 }); }); i = list.indexOf(on.at(-1));
    }
  }
  for (const [from, to, key] of spans(text, [...(usual instanceof Set ? usual : Object.keys(usual))].filter((k) => k.includes(' ')).map((k) => [flat(k), k]))) // "시간 가는 줄 몰랐어"처럼 이어진 감상
    list.filter((t) => t.at + t.word.length > from && t.at <= to && !isGone(t)).forEach((t, i) => { t.kind = 'usual'; t.key = key; t.tail = i > 0; });
  for (const [from, to, n] of spans(text, famous.lines)) { // 유명한 대사는 통째로 한 마디로 센다
    const inside = list.filter((t) => t.at + t.word.length > from && t.at <= to && !isGone(t));
    inside.forEach((t, i) => { t.kind = 'famous'; t.plain = false; t.key = '“' + n; t.tail = i > 0; });
  }
  list.forEach((t, i) => { const was = list[i - 1]?.word.at(-1); if (/^뻔(했|하|한|해)/.test(t.word) && was >= '가' && was <= '힣' && (was.charCodeAt(0) - 0xac00) % 28 === 8) { t.kind = 'mine'; t.key = t.word; } }); // "토할 뻔해서"는 뻔하다가 아니다
  list.forEach((t, i) => { if (t.kind === 'famous' && !t.tail && /에서$/.test(t.word) && /^(보다|보면|보는데|봤|본 |본$|틀어|읽다|읽으|읽었|읽는데)/.test(list[i + 1]?.word ?? '')) t.kind = 'mine'; }); // "소파에서 보다가"의 소파는 장면이 아니라 본 자리다
  list.forEach((t, i) => { // "노란 드레스 입고 보러 갔어 · 피자 먹으며 집에서 봤어 · 소파에 앉아서 봤어"는 작품 속 장면이 아니라 보러 간 사람 이야기다
    if (!/^(입고|신고|쓰고|들고|걸치고|먹으면서|먹으며|먹고|먹다가|마시면서|마시며|앉아|앉아서|누워|누워서|엎드려|엎드려서|기대서)$/.test(t.word)) return;
    let j = i + 1; while (list[j] && /에서$|^(같이|혼자|몰래|계속|다|막|또|밤새|둘이|다같이)$/.test(list[j].word)) j++;
    if (!/^(봤|보러|보다가|봄$|본$|본다|보는|보면서|읽었|읽다가|읽음$)/.test(list[j]?.word ?? '')) return;
    for (let k = i - 1; k >= 0 && list[k].kind === 'famous' && !/[^\s]/.test(list[k + 1].gap); k--) { list[k].kind = 'mine'; delete list[k].tail; }
  });
  const out = list.findIndex((t, i) => /^(끝나고|보고나서|읽고나서|나오면서|나와서|보고와서)$/.test(t.word) || (/^(보고|읽고|끝나고|하고)$/.test(t.word) && /^(나서|나니|나니까|와서|나와서)$/.test(list[i + 1]?.word ?? ''))); // "보고 나서 지하철 타는데"의 지하철은 장면이 아니라 쓴 사람 이야기다
  if (out >= 0) list.forEach((t, i) => { if (i > out && t.kind === 'famous' && !/[^\s]/.test(t.gap)) { t.kind = 'mine'; t.known = true; delete t.tail; } });
  list.forEach((t, i) => { // "피자 배달 늦어서", "노란 드레스 입은 사람이 앞자리에서"는 작품 속 장면이 아니라 보러 간 날 이야기다
    if (/^(배달|시켜|시켰|시킨|주문)/.test(t.word) && list[i - 1]?.kind === 'famous' && !/[^\s]/.test(t.gap)) { list[i - 1].kind = 'mine'; list[i - 1].known = true; delete list[i - 1].tail; }
    if (!/^(앞|옆|뒷|뒤)(자리|좌석|줄|사람)/.test(t.word) || !list.slice(Math.max(0, i - 2), i).some((x) => /^(입은|쓴|든|멘)$/.test(x.word))) return;
    for (let k = i - 1; k >= 0 && k > i - 6 && !/[^\s]/.test(list[k + 1].gap); k--) if (list[k].kind === 'famous') { list[k].kind = 'mine'; list[k].known = true; delete list[k].tail; }
  });
  list.forEach((t, i) => { const by = [list[i + 1], list[i - 1]].find((x) => x?.kind === 'famous'); if (t.kind === 'link' && by && famous.ones && Object.hasOwn(famous.ones, t.word)) { t.kind = 'famous'; t.plain = false; t.key = by.key; t.tail = true; } });
  for (const t of list) if (t.kind === 'famous' && famous.words[t.key] === -1) t.wiki = true;
  return list;
}

// data/alike.txt 한 줄의 오른쪽 하나(낱말 머리들)가 i번째 낱말부터 차례로 이어지나. 사이에 낱말 하나까지는 끼어도 된다
function follow(list, i, way) {
  const at = (t, p) => (p.length > 1 || (way.length > 1 && p === way.at(-1)) ? t.word.toLowerCase().startsWith(p) : t.word[0] === p && /^(이|가|은|는|을|를|의|도|에|만|이랑|랑)?$/.test(t.word.slice(1))), out = [];
  for (const p of way) {
    let j = out.length ? list.indexOf(out.at(-1)) + 1 : i; if (out.length && list[j] && !at(list[j], p) && !/[^\s]/.test(list[j].gap)) { if (list[j].kind === 'link') out.push(list[j]); j++; }
    if (!list[j] || !at(list[j], p) || (out.length && /[^\s]/.test(list[j].gap))) return null; out.push(list[j]);
  }
  return way.length > 1 || out[0].key[0] !== '!' ? out : null; // 사이에 낀 이음말도 한 덩어리로
}
// data/alike.txt → 묶음마다 [[AI가 쓴 말의 뿌리, …], [[낱말 머리, …], …]]
export const alikeOf = (text) => text.split(/\r?\n/).filter((x) => x && !x.startsWith('#')).reduce((a, x) => { const [, g, to, ways] = x.match(/^(.+?): (.+?) = (.+)$/); (a[g] ??= []).push([to.split(' ').map(root), ways.split(' | ').map((w) => w.trim().split(' '))]); return a; }, {});

export const isGone = (t) => t.kind === 'said' || t.kind === 'name' || t.kind === 'famous' || t.kind === 'usual';

// 한 글자 말이 줄 끝이나 줄 머리에 홀로 남지 않게 옆 말과 묶는다("다 같이", "먹던 게"). 글자 수는 그대로라 자리가 안 어긋난다
export const TALLY = /답\u00A0\d+개/; // glue를 거친 "AI의 답 109개"의 수. 화면은 여기에 그 이름의 GenRank.com 쪽을 건다
export const glue = (s) => s.replace(/AI의 답 (\d+)개에 없는/g, 'AI의\u00A0답\u00A0$1개에\u00A0없는').replace(/안 (가|해) (?=본|봤|봄)/g, '안\u00A0$1\u00A0').replace(/(?<=(^| )(다|안|못|더|좀|잘|한|두|세|그|이|저|내|난|넌|또|막|꼭|왜|참|몇|첫|맨|새)) (?=\S)/g, '\u00A0').replace(/ (?=(게|거|건|것|걸|데|때|줄|수|적|듯|뿐|번)(이|은|는|을|를|도|에|가|랑|만|지|야|임)?([\s.,!?~…]|$))/g, '\u00A0');

// 센 말(이음말, 이름, 딸린 부정어는 뺀다)
export const counted = (list) => list.filter((t) => !t.tail && t.kind !== 'link' && t.kind !== 'title');

// ── 누구랑 같은 말을 했나 ──
// t: { name, ai: AI 이름들, said: { 뿌리: [근거 문장 번호들, 겉모습, 말한 AI(비트)] }, common: [누구나 쓰는 말이라 안 지우지만 AI도 한 말], usual: { 뿌리: [수, 겉모습, AI, 문장, 질문, 주, 이름, 말한 AI(비트)] }, lines: [[AI, 문장, 질문, 주], …] }
export const minds = (bits) => { let n = 0; for (; bits; bits &= bits - 1) n++; return n; }; // 말한 AI의 수
export const HANGUL = ['', '하나', '둘', '셋', '넷', '다섯', '여섯'];
const ends = (s) => /[가-힣]$/.test(s) && (s.charCodeAt(s.length - 1) - 0xac00) % 28 > 0;
export const iga = (s) => s + (ends(s) ? '이' : '가'), neun = (s) => s + (ends(s) ? '은' : '는'), gwa = (s) => s + (ends(s) ? '과' : '와');
export const byAI = (w, t) => w.kind === 'said' || (w.kind === 'usual' && Object.hasOwn(t.usual, w.key)); // GenRank.com 답에서 온 말. 이 말에만 줄을 긋고, 나머지(이름 · 유명한 말 · 감상 말)는 흐리기만 한다

// 순위 · 수상 · 관객 얘기보다 본 것처럼 말하는 문장을, 토막 문장보다 온전한 문장을, 지난 주보다 이번 주 문장을 고른다
const CHART = /^\d+(위)?\s*·|( · .*){2}|검색된|검색 결과|자료에서는|일정 글|믿지 않|확인되지|확인해 (보|주)|찾지 못/;
const taste = (s, week, newest) => -(CHART.test(s) ? 1 : 0) - (/위(를|에|로|는|가|,|$)|순위|선정|투표|\d표|\d+(선|편)|설문/.test(s) ? 0.6 : 0) - (/수상|관객|점유율|시청률|흥행|개봉|영화제|아카데미|만 (명|부|장)|\d{4}년|가격|요금|원에/.test(s) ? 0.3 : 0) + (/압권|여운|몰입|인상|돋보|매력|감동|짜릿|긴장|눈물|빠져|완벽|훌륭|분위기|풍경|아름|재미|웃음|느껴|느낄|즐길|즐기/.test(s) ? 0.25 : 0)
  - (/…/.test(s) ? 0.2 : 0) - (/^(다만|또한|그리고|하지만|반면|단,)|원한다면|원하면|골라|고르|선택해|추천|언급|예정입니다/.test(s) ? 0.4 : 0) - (week < newest ? 0.6 : 0) - s.length / 1000;
const newestOf = (t) => t.lines.reduce((a, l) => (l[3] > a ? l[3] : a), '');
const keysIn = (s) => new Set(tokens(s).filter((x) => !x.tail).map((x) => x.key));
const mineSaid = (list) => [...new Map(counted(list).filter((w) => w.kind === 'said').map((w) => [w.key, w])).values()];

// 이 이름을 두고 내 말을 가장 많이 같이 한 AI 하나와 그 AI의 문장(둘까지). n은 보여 주는 문장에 든 말만 센다. 그래야 화면에서 세어 보면 맞는다
export function nearest(list, t) {
  const words = mineSaid(list), keys = new Set(words.map((w) => w.key)), newest = newestOf(t); if (!words.length) return null;
  const top = t.ai.map((_, ai) => {
    const own = t.lines.filter((l) => l[0] === ai && l[1]).map((l) => ({ l, hit: [...keysIn(l[1])].filter((k) => keys.has(k)), v: taste(l[1], l[3], newest) })), lines = [], seen = new Set(); let score = 0;
    while (lines.length < 2) {
      let best = null; for (const x of own) { const n = x.hit.filter((k) => !seen.has(k)).length; if (n && !(best?.v >= n + x.v)) best = { ...x, v: n + x.v }; }
      if (!best) break; lines.push(best.l); score += best.v; best.hit.forEach((k) => seen.add(k));
    }
    return { ai, lines, n: seen.size, score };
  }).sort((a, b) => b.n - a.n || a.lines.length - b.lines.length || b.score - a.score)[0];
  return top.n ? { ...top, keys, words } : null;
}

// AI 넷 넘게 똑같이 한 말 하나와, 그 말이 든 문장을 AI마다 하나씩
export function chorus(list, t) {
  const newest = newestOf(t); let best = null;
  for (const w of mineSaid(list)) if (minds(t.said[w.key][2]) >= 4 && !t.said[w.key][3]) { // 넷째 칸: 머리글에 놓으면 어색한 말("받으며 · 떠난")
    const lines = t.ai.map((_, ai) => t.lines.filter((l) => l[0] === ai && l[1] && keysIn(l[1]).has(w.key)).sort((a, b) => taste(b[1], b[3], newest) - taste(a[1], a[3], newest))[0]).filter(Boolean);
    if (lines.length >= 4 && !(best?.lines.length >= lines.length)) best = { word: w, lines };
  }
  return best;
}
// 글에서 고른 말이 있는 자리 [시작, 끝]. "칸 영화제"의 영화제처럼 뒤에 딸린 말까지 한 덩어리로
export function hits(text, on) {
  const out = []; let key = null;
  for (const w of tokens(text)) {
    if (w.tail) { if (key && w.key === key) out.at(-1)[1] = w.at + w.word.length; continue; }
    key = on(w.key) ? w.key : null; if (key) out.push([w.at, w.at + w.word.length]);
  }
  return out;
}
// 문장을 그 말 앞 · 그 말 · 그 말 뒤로 나눈다. 여러 문장을 그 말에 맞춰 줄 세울 때 쓴다
export function around(text, key, own = null) { // own: 친구 줄에서 뜻이 같은 말이 있는 자리
  const [from, to] = own ?? hits(text, (k) => k === key)[0], left = text.slice(0, from);
  return [left.length > 26 ? left.slice(-26).replace(/^\S*\s/, '… ') : left, text.slice(from, to), text.length > to + 60 ? text.slice(to, to + 60).replace(/\s\S*$/, ' …') : text.slice(to)];
}

const dayOf = (w, year = Date.now() - Date.parse(w) > 183 * 864e5) => (year ? w.slice(0, 4) + '년 ' : '') + w.split('-').slice(1).map(Number).join('월 ') + '일'; // 반년이 넘어 어느 해인지 헷갈릴 것에만 연도를 붙인다. 1월에 보는 12월 답은 그대로 짧게
export const weekOf = (week) => dayOf(week) + ' 주', weeksOf = (lines, year = true) => [...new Set(lines.map((l) => l[3]))].sort().map((w, i, all) => dayOf(w, year && !i || i > 0 && w.slice(0, 4) !== all[i - 1].slice(0, 4))).join(', ') + ' 주';

// 겹친 말이 하나도 없을 때 옆에 놓을 문장: 여러 AI가 똑같이 한 말이 많이 든, 가장 AI다운 문장. 줄마다 다른 문장이 나오게 앞의 셋 가운데서 고른다
export function facing(list, t) {
  const newest = newestOf(t), of = (s) => [...keysIn(s)].filter((k) => Object.hasOwn(t.said, k)).reduce((a, k) => a + minds(t.said[k][2]) - 1, 0);
  const best = new Map(); for (const l of t.lines) if (l[1] && !CHART.test(l[1])) { const v = Math.min(8, of(l[1])) / 2 + 4 * taste(l[1], l[3], newest) + (/(다|요|죠)[.!]?$/.test(l[1]) ? 1 : 0) - (l[1].replace(/\([^)]*\)|[^가-힣]/g, '').length < 24 ? 3 : 0); if (!(best.get(l[0])?.v >= v)) best.set(l[0], { v, l }); }
  const top = [...best.values()].sort((a, b) => b.v - a.v).filter((x, i, all) => i < 3 && x.v > all[0].v - 1.5); if (!top.length) return null;
  const { l } = top[list.reduce((a, w) => a + w.word.length, 0) % top.length]; return { ai: l[0], lines: [l], keys: new Set() };
}

// 겹친 말이 없을 때 맞세울 것: AI 넷 넘게 똑같이 한 말 하나와 그 문장들. 본 것처럼 말한 문장이 많은 말부터, 줄마다 다른 말이 나오게 앞의 셋 가운데서 고른다
const DULL = /판매|점유|순위|관객|시청|조회|평점|발행|부수|병원|대학교|제작비|매출|누적|플랫폼|넷플릭스|티빙|웨이브|왓챠|디즈니|한국|국내|미국|일본|세계|글로벌|시리즈|시즌|출시|개봉|방영|작가|감독|배우|장르|원작|작품|영화|드라마|소설|게임|여행|관광|방문|기묘|느긋|애틋|몰려|연간|단행본|생존|심사위원|평론가|멤버|회원|시스템|생활|표현|배경|방대|단순|머릿|제품|최소|기본기|소통|몰라|대화|안에|재료|밤에|낮에|경기|수도권|경남|유럽|아시아|무료|실내|체험|여름|학교|인연|구성|편집|촬영|공개|개념|원칙|혁신|행동|변화|유발|시장|전략|추리|감각|향수|판타지|스포츠|스타들|상처|교류|리조트|파티|조직|특집|머물|몸이|전직|행사|지형|억양|나들이/; // 이야깃거리가 못 되는 말
export function refrain(list, t) {
  const newest = newestOf(t), mine = new Set(list.map((w) => w.key)), sets = t.lines.map((l) => (l[1] ? keysIn(l[1]) : new Set())), all = [];
  for (const [key, [, face, bits, odd]] of Object.entries(t.said)) {
    if (minds(bits) < 4 || odd || mine.has(key) || !/^[가-힣]{2,}$/.test(face) || !face.startsWith(key) || (face !== key && /(한|된|적|의|로|과|까지)$/.test(face)) || DULL.test(face) || VERBAL.test(key) || t.name.replace(/\s/g, '').includes(key) || Object.hasOwn(t.usual, key)) continue; // 이름씨이고, 제목이나 두루 붙이는 말이 아닌 것
    const best = new Map(); t.lines.forEach((l, i) => { if (!sets[i].has(key)) return; const v = taste(l[1], l[3], newest); if (!(best.get(l[0])?.v >= v)) best.set(l[0], { v, l }); });
    if (best.size >= 4) all.push({ word: { key, word: key }, lines: [...best].sort((a, b) => a[0] - b[0]).map((x) => x[1].l), v: best.size + [...best.values()].reduce((a, x) => a + x.v, 0) / best.size * 2 });
  }
  const top = all.sort((a, b) => b.v - a.v).filter((x, i) => i < 3 && x.v > all[0].v - 1); return top.length ? top[list.reduce((a, w) => a + w.word.length, 0) % top.length] : null;
}

// 남은 말. 한 글자 이름씨("딸 · 칼")와 누구나 쓰는 말("가족")도 화면에 검게 남으니 센다
const VERBAL = /(다|다가|고|는|던|음|서|데|면|네|니|게|해|함|어|워|러|려|며|까|듯|던데|거든|잖아|더라|한|할|된|될|란|린|긴|운|은|을|됨|림|낌)$|[았었였했됐갔왔봤]/;
const SOLO = /^(숨|딸|칼|비|집|밤|물|술|차|손|발|코|귀|돈|빵|밥|국|떡|책|꽃|문|방|불|별|달|산|강|숲|길|땅|돌|흙|똥|뱀|쥐|곰|닭|총|활|약|병|침|땀|피|뼈|털|옷|컵|껌|빛|춤|창|벽|탑|절|섬|역|형|능)(이랑|랑|이|가|은|는|을|를|의|도|과|와|에|에서|로|으로|만|까지)?$/;
export const isStay = (w) => !w.tail && (w.kind === 'mine' || !!w.plain || (w.kind === 'link' && SOLO.test(w.word))), stays = (list) => [...new Map(list.filter(isStay).map((w) => [w.key, w])).values()];

// 남은 말 가운데 한 토막을 쓴 그대로 고른다("우리 사장님 생각남"). 지워진 말과 문장 부호에서 끊고, 끝까지 이어지는 짧은 마디를 고른다
const OPEN = /^(진짜|근데|그런데|그리고|그냥|정말|너무|완전|역시|나는|난|나|내가|하필|그때|갑자기|아니|그래서|그래도|하지만)$/, LOOSE = /^(정작|결국|겨우|이미|벌써|진짜|근데|그런데|그리고|그냥|정말|너무|완전|역시|나는|난|나|내가|내|제일|가장|좀|막|더|또|안|못|잘|다|그|이|저|하필|왜|뭐|우리|저희|제|그때|갑자기|아니|그래서|그래도|하지만)$/, LEAN = /^(안|못|한|두|세|네|첫|다|막|같이|혼자|둘이|셋이|둘이서|셋이서|다들|다같이|옆|맨|온|몇|뭔|무슨|어떤|이런|그런|아무)$/, TURN = /(고|서|며|다가|는데|은데|던데|때|면|니까|길래|보고|거나|지만|자마자|느라|려고|뻔|더라|더라고)$/, SELF = /^(난|나는|내가|나도|나만|나만의)$/;
const SHUT = /(다|요|음|함|됨|임|했|네|냐|지)$/, AGAIN = /^(나|저|너|우리집|우리|엄마|아빠|친구|동생)?(도|까지)$|^(뒤로|뒤에|때|동안|채로)$|^(장면|부분|대목)(이지|이야|임|인데|이잖아|이더라|에서|이)?$/; // 말이 맺어진 끝 · 말이 덜 끝난 끝
const FIX = /^(안|못|뭔|무슨|어떤|이런|그런|저런|한|두|세|네|첫|옆|맨|온|몇|우리|내|제|저희|그|이|저|아무)$/, NOT_VERB = /^(독서|순서|질서|정서|부서|유서|문서|용서|낙서|경찰서|소방서|계산서|냉장고|사고|광고|창고|최고|재고|금고|같이|전기세)$/;
// 앞말에 매달린 풀이말인가("올라서 · 껴서 · 없이 · 쓰는 거 · 우는지"). 이런 말로 토막을 시작하면 말이 중간에서 잘린다
const hangs = (w, next) => !NOT_VERB.test(w) && (!!stemOf(w) || /^(없이|말고|대신)$/.test(w) || /[^에게께]서$/.test(w) || /(는지|은지|린지|[런른]지|는데|은데|던데|더라|더라고|니까|길래|자마자|다가|면서|려고)$/.test(w) || /[^사광창최금재장]고$/.test(w) || (/^(거|게|데|뻔|줄|때|척|동안|순간|것|건|걸|적|만큼|중)([은는이가을를도에]|에서)?$/.test(next ?? '') && w.at(-1) >= '가' && [4, 8].includes((w.charCodeAt(w.length - 1) - 0xac00) % 28)));
const bareNoun = (w) => isStay(w) && w.word.length > 1 && w.key === w.word && !NOT_NOUN.test(w.word), NOT_NOUN = /^(어제|오늘|그날|요즘|방금|아까|계속|같이|혼자|다들|둘이|셋이|매일|맨날|항상|자꾸|이미|벌써|처음|마지막|아침|점심|저녁|주말|우리)$|^(?!라면$).*(다|요|음|함|임|게|고|서|면|데|지|나|씀|봄|만)$/; // 토씨 없이 뒷말에 붙는 이름씨("라면 받침으로"의 라면)
function midway(list, i) { // 이 낱말에서 시작하면 앞말이 잘리나
  let j = i - 1; if (j < 0 || /[^\s]/.test(list[i].gap)) return false; if (FIX.test(list[j].word) || /[가-힣]의$/.test(list[j].word)) return true; if (bareNoun(list[j]) && /(으로|로|을|를)$/.test(list[i].word)) return true; const k = /^(안|못|다|막)$/.test(list[i].word) ? i + 1 : i; if (!list[k] || !hangs(list[k].word, list[k + 1]?.word)) return false;
  while (j > 0 && LOOSE.test(list[j].word) && !/[^\s]/.test(list[j].gap)) j--; return !TURN.test(list[j].word) && !LOOSE.test(list[j].word);
}
const NOUNS = /^(마음|처음|그림|웃음|울음|얼음|걸음|모임|게임|느낌|아침|점심|요즘|사람|바람|이름|가슴|구름|여름|보름|시험|경험|모험|보험|위험|다음|죽음|젊음|믿음|기침|도움|싸움|.+[러거려고]움|강남|호남|영남|성남|하남|베트남|장남|차남|미남|전남|경남|충남|책임|튀김|.*(공|영|소|질|색|물|일|장난|자신|긴장|몰입|기대|만족|타격|예|체|정|독|현)감|지침|방침|시침|만남|나눔|재봄|올봄|이번봄|새봄|늦봄|초봄)$/;
const CLOSED = (w) => (/[가-힣](감|음|함|됨|임|짐|림|남|움|김|탐|봄|옴|줌|침|켬|끔|뺌|깸|샘|씀|잠듦)$/.test(w) && !NOUNS.test(w)) || /[았었였했됐갔왔봤랐났졌쳤꼈렸겼켰셨샀탔컸썼][어다]$/.test(w); // 말이 여기서 맺어졌나
const CLOCK = /^(시간|시간이나|시간을|시간씩|하루|이틀|사흘|며칠|번이나|아침|점심|저녁|주말에?|요즘)$/; // 홀로는 이야기가 못 되는 말
export const phrase = (...args) => piece(...args).text;
export function piece(list, common = [], beside = []) { // common: 누구나 쓰는 말이라 안 지웠지만 AI도 그 이름을 두고 한 말, beside: AI가 다른 이름과 섞어 말해 누구 이야기인지 모르는 말
  const runs = [[]]; for (const w of list) { if (isGone(w) || w.known || w.kind === 'title' || (w.plain && common.includes(w.key)) || beside.includes(w.key)) { runs.at(-1).cut = true; runs.push([]); continue; } if (/[^\s]/.test(w.gap) || (/^(뻔|뿐)$/.test(runs.at(-1).at(-1)?.word ?? '') && !/^(했|하)/.test(w.word) && !(w.word === '한' && !/^(마리|번|명|개|줄|입|잔|시간|바퀴|장)/.test(list[list.indexOf(w) + 1]?.word ?? '마리'))) || CLOSED(runs.at(-1).at(-1)?.word ?? '')) runs.push([]); runs.at(-1).push(w); }
  let best = null; const kept = new Set(stays(list).map((w) => w.key)), solid = (w) => w && kept.has(w.key) && isStay(w);
  for (const run of runs) {
    while (run.length && (LOOSE.test(run.at(-1).word) || /^[ㄱ-ㅎㅏ-ㅣ]+$/.test(run.at(-1).word))) run.pop(); // 끝의 ㅋㅋ와 이음말은 뺀다
    for (let i = run.length - 1; i >= 0; i--) for (let j = run.length; j > i; j--) {
      const cut = run.slice(i, j), head = cut[0], next = cut[1], last = cut.at(-1); if ((j < run.length || run.cut) && !TURN.test(last.word) && !(j === run.length && SHUT.test(last.word))) continue; if (AGAIN.test(last.word)) continue; // 마디가 끝나는 자리에서만 자른다
      if (midway(list, list.indexOf(head)) || /^(버[리린렸려]|놓[은았아]|준$|줬|봄$|데(까지|서|가|는|도|만|에|에서)?$|때(부터|까지|마다|는|도|에|만)?$|뻔[하한했]|거[를가는도]?$|적[이은도]?$|(얘기|이야기)(라|이라|인데)?$)/.test(head.word) || (/[가-힣]때$/.test(head.word) && !/^(그|이|어릴|학생|학교|방학|휴가|군대|초딩|중딩|고딩|신혼)때$/.test(head.word)) || /^(무슨|말고)$/.test(next?.word ?? '') || !solid(head) && !(next && solid(next) && (OURS.test(head.word) || LEAN.test(head.word))) && !(next && SELF.test(head.word))) continue;
      const text = cut.map((w, n) => (n ? w.gap : '') + w.word).join('').replace(/\s+/g, ' '), n = new Set(cut.filter((w) => solid(w) && !CLOCK.test(w.word)).map((w) => w.key)).size; if (cut.length < 2 || text.length > 20 || text.replaceAll(" ", "").length < 5 || !cut.some((w) => w.kind === 'mine')) continue;
      const v = Math.min(3, n) * 2 + (i === 0 || OPEN.test(run[i - 1].word) || TURN.test(run[i - 1].word) ? 2 : 0) + (j === run.length ? 2 : TURN.test(last.word) ? -1 : 0) + (OURS.test(head.word) || SELF.test(head.word) ? 1 : 0) - Math.max(0, text.length - 14) * 0.4 - (TURN.test(last.word) ? 1.5 : 0) - (i && run[i - 1].word.length === 1 && solid(run[i - 1]) ? 2 : i && bareNoun(run[i - 1]) && bareNoun(head) ? 1.5 : 0) + run[i].at / 1000; // "능 이름"처럼 한 글자 이름씨를 떼어 놓지 않는다
      if (TURN.test(last.word) && (n < 2 || text.replaceAll(' ', '').length < 7) || /^(거기|여기|저기|어디)서$/.test(last.word) || (last !== list.at(-1) && !stemOf(last.word) && /[가-힣](이|가|을|를|은|는)$/.test(last.word) && last.word !== last.key)) continue; if (!best || v > best.v) best = { v, n, text };
    }
  }
  return best?.v >= 4 ? best : { v: 0, n: 0, text: '' }; // 싱거운 토막("아빠랑 봤는데")은 짚지 않는다
}

// 풀이말인가. 글자 끝만 보면 "바다 · 마을 · 런던"도 풀이말 같아서, 뿌리가 으뜸꼴로 바뀐 말과 꾸미는 꼴만 본다
const VERBS = new Set([...SAME.map((x) => x[1]).filter((x) => x.endsWith('다')), ...STEMS.map((s) => s + '다')]);
export const isVerb = (key, face) => VERBS.has(key) || key[0] === '!' || /(하|되|시키|스럽|스러|로우|로)[는운]$|[가-힣]{2}(적인|로운|스러운|있는|없는)$/.test(face) || (face !== key && /[한된할될]$/.test(face) && face.slice(0, -1) === key);
// 여러 AI가 똑같이 한 말의 머리글: "안 본 AI 여섯은 다 “봉준호” 얘기를 했어요"
export const headOf = (side, t, verb) => {
  const { key, word } = side.word, face = t.said[key]?.[1] ?? word;
  return `${side.shared || side.bare ? '' : '대신 '}안 ${verb} AI ${side.lines.length > 5 ? '여섯은 다' : HANGUL[side.lines.length] + '은'} “${face}”${isVerb(key, face) ? `${ends(face) ? '이라는' : '라는'} 말을` : side.bare ? ' 얘기도' : ' 얘기를'} 했어요`;
};

// "~하는 얘기잖아 · ~을 담은 영화"처럼 줄거리를 간추린 줄인가. 내 이야기("엄마가 운 영화")는 뺀다
const SUMS = /^(얘기|이야기|내용|영화|작품|드라마|소설|책|게임|스토리|줄거리|설정)(이?잖아|임|이야|야|인데|이?였어|이?였음|이었어|이었음|이네|네|이다|다|이지|지|인거|이라|라)?$/;
const retold = (list) => {
  const [was, last] = list.filter((w) => !/^[ㄱ-ㅎㅏ-ㅣ]+$/.test(w.word)).slice(-2), c = last && SUMS.test(last.word) ? was.word.charCodeAt(was.word.length - 1) - 0xac00 : -1;
  return c >= 0 && c % 28 === 4 && !list.some((w) => OURS.test(w.word) || SELF.test(w.word) || (FOLK.test(w.word) && w.kind === 'mine')); // 꾸미는 꼴은 받침이 ㄴ이다: 사는 · 담은 · 꼬집은 · 만든
};

const THING_OF = { 이야기: '작품', 게임: '게임', 곳: '곳' };
const denies = (list) => list.some((w) => /^(안|못)$|^(아님|아냐|아니|않|없)|^안(갔|봤|읽었|해봤)/.test(w.word)); // "우도는 안 갔어"처럼 뜻이 뒤집힌 줄에는 AI가 쓴 줄 같다고 하지 않는다

// "안 봤어", "책은 안 읽음"처럼 스스로 안 겪었다고 털어놓았나. "끝까지 안 봤어 · 안 본 사람"은 아니다
const MEDIUM = { 본: /^(영화|드라마|애니|이거|그거|이건|그건|아직|아직도|나|난|나는|저는|전|사실|사실은|솔직히|실은|근데|미안|한|번도|한번도|하나도)(는|은|도)?$/, 읽은: /^(책|소설|원작|만화|이거|그거|이건|그건|아직|아직도|나|난|나는|저는|전|사실|사실은|솔직히|실은|근데|미안|한|번도|한번도|하나도)(는|은|도)?$/ };
const DONE = { 본: /^(봤|봄$)/, 읽은: /^(읽|봤|봄$)/, '해 본': /^(해봤|했|해봄|함$|해$)/, '가 본': /^(가봤|갔|가봄|감$|가$)/ };
export function owns(list, verb) {
  const me = MEDIUM[verb] ?? MEDIUM.본, did = DONE[verb] ?? DONE.본;
  for (let i = 0; i < list.length; i++) {
    const w = list[i].word, glued = w.match(/^[안못](.+)$/)?.[1], next = glued ?? (/^[안못]$/.test(w) ? list[i + 1]?.word : ''); if (!next || !did.test(next) || /(면|을|던|을걸|거든요?|다는|단|다고|다니까?|다며|냐고?)$/.test(next)) continue;
    if (/^(해|가)$/.test(next) && !/^(봤|봄$)/.test(list[i + 2]?.word ?? '')) continue; // "안 가 봤어"
    let j = i, ok = true; while (ok && j > 0 && !/[^\s]/.test(list[j].gap) && !(/(어|음|다|요|[^까]지|네|데)$|^하다가$/.test(list[j - 1].word) && list[j - 1].word !== '다')) { j--; ok = list[j].kind === 'title' || me.test(list[j].word); }
    if (ok) return true;
  }
  return false;
}
// 털어놓은 말의 갈래: 안 = 안 겪었다, 요약 = 요약본만 봤다, 기억 = 기억이 안 난다("결말은 기억 안 나는데 옆자리 아저씨가 …"처럼 딴 이야기가 더 있으면 아니다)
export function confess(list, verb) {
  const s = list.map((w) => w.word).join(' ');
  if (owns(list, verb)) return '안';
  if (/(요약본?|결말 포함|쇼츠|릴스|짤|클립|리뷰 영상|예고편)(으로|로|만|으로만|로만) ?(대충 |다 )?(봤|봄|보고|본 |본$|읽)/.test(s)) return '요약';
  if (/(요약본|요약 ?영상|결말 ?포함|리뷰 ?영상|예고편)(을|를|만|밖에)? ?(영상(을|만)? )?(안 )?(봤|봄|읽)(어|음|다|지|네|거든|어요)?( [ㄱ-ㅎㅏ-ㅣ]+| 미안)*$/.test(s) && stays(list).length < 6) return '요약'; // "미안 사실 요약본 봤어"
  return /기억(이|은|도|에)? ?(하나도 |잘 |전혀 |거의 |별로 )?(안 ?(나|남|난)|없)/.test(s) && stays(list).filter((w) => !/^기억/.test(w.word)).length < 2 ? '기억' : '';
}
const CONFESSED = { 요약: '요약본만 봤대요.', 기억: '기억이 안 난대요.' };
export const NOT_YET = { 본: '안 봤', 읽은: '안 읽었', '해 본': '안 해 봤', '가 본': '안 가 봤' };

// 결과 한마디와 옆에 놓을 것. doubt: 거의 다 지워졌고 AI와 겹친 말이 여럿인가("글쎄"가 앞), sure: 지워진 말도 있고 짚을 만한 이야기도 남았나("인정"이 앞). 둘 다 아니면 어느 단추도 앞에 놓지 않는다, side: AI 넷 넘게 똑같이 한 말과 그 문장들(shared면 이 줄에도 있는 말), near: 같은 말을 가장 많이 한 AI와 그 문장, face: 둘 다 없을 때 마주 놓을 AI의 한 문장
// verb: 본 · 읽은 · 해 본 · 가 본, free: 목록에 없는 이름. 유명한 말을 물어 둔 이름이면 'known'
export function verdict(list, t, { verb, free = false }) { // t.seen: 그 이름을 말한 AI 답의 수. 어디까지 찾아봤는지를 그대로 밝힌다. blank: 겹친 말이 없거나 감상 말뿐이라, 그 작품 이야기인지 모르는 줄
  const gone = [...new Map(counted(list).filter(isGone).map((w) => [w.key, w])).values()], left = stays(list), all = gone.length + left.length, any = `아무 ${THING_OF[t.group] ?? '작품'}에나`, cut = piece(list, t.common, t.beside), ai = gone.filter((w) => byAI(w, t)).length, never = confess(list, verb),
    over = !left.length ? ai > 0 || gone.length > 1 : cut.n > 1 ? gone.length > left.length * 2 : gone.length > left.length || (gone.length === left.length && left.length < 3 && gone.length > 1), // 이어진 두 낱말이 넘게 남았으면 세 배쯤 지워져야 거의 다 지워졌다고 본다
    cold = over || (!left.length && gone.length > 0), few = gone.length < 3 && left.length > 0, blank = all > 0 && !cold && gone.every((w) => w.kind === 'usual'), sure = !free && t.seen > 4 && !!cut.text && !blank && !over && !never && !retold(list) && left.filter((w) => w.kind === 'mine').length > 1 && (gone.length < 3 ? left.length >= gone.length : left.length > gone.length); // 셋 이상 지워졌으면 남은 말이 더 많아야 “인정”을 권한다
  const whole = (w) => { let j = list.indexOf(w), s = w.full ?? w.word; while (list[++j]?.tail && list[j].key === w.key) s += ' ' + list[j].word; return s; }; // “엠마 스톤”, “밥은 먹고 다니냐”처럼 이어진 말은 통째로
  const near = nearest(list, t), name = near && t.ai[near.ai], says = (w) => { const s = whole(w); return s === w.word && w.kind === 'said' && s.startsWith(t.said[w.key][1]) ? t.said[w.key][1] : s; }; // 따옴표에는 쓴 사람이 쓴 글자만 넣는다
  const ghost = near?.n > 2 && gone.length >= all * 0.6 && !denies(list) && over, bit = !cold && cut.text, heard = Object.keys(t.said ?? {}), rest = !cold && gone.length && left.length && !left.some((w) => (w.plain && (t.common ?? []).includes(w.key)) || t.beside?.includes(w.key) || (w.key.replace('!', '').length > 1 && heard.some((k) => k.startsWith(w.key.replace('!', ''))))) && !bit; // rest: 짚을 토막이 없으면 남은 말을 통째로 가리킨다. AI도 한 보통 낱말이나 AI가 한 말의 앞부분(“치킨집”의 “치킨”)이 남았으면 그렇게 말하지 않는다
  const same = near && !ghost && !(over && near.n > 2) ? chorus(list, t) : null, six = over && same, none = free || !t.seen ? '흔한 말 목록에 없는 말이에요' : t.seen < 10 ? `안 ${verb} AI의 답에 아직 없는 말이에요` : `안 ${verb} AI의 답 ${t.seen}개에 없는 말이에요`; // AI 답이 없는 이름은 유명한 말하고만 맞춰 본 것이라 그렇게 말하지 않는다
  const doubt = over && !few && !never && !free && (ghost || !!six || (left.length ? ai > 1 && !cut.text : ai > 0)); // “글쎄”는 AI와 겹친 말로만 앞세운다. 흐린 말뿐이거나 이어진 이야기가 남아 있으면 두 단추를 같은 무게로 둔다
  const big = never ? CONFESSED[never] ?? `${NOT_YET[verb] ?? '안 봤'}대요.` : !all ? '세어 볼 말이 없어요.'
    : ghost ? `안 ${verb} ${name}도 이렇게 말했어요.`
    : six ? `“${says(six.word)}”, 안 ${verb} AI ${six.lines.length > 5 ? '여섯이 다' : `${HANGUL[six.lines.length]}이 똑같이`} ${six.word.like ? `${called(six.word, t)} 했어요` : '한 말이에요'}.`
    : rest ? `남은 말은 ${none}.`
    : !cold ? (bit ? `“${bit}”, ${none}.` : gone.length ? '지워지고도 남은 말이 있어요.' : '하나도 안 지워졌어요.')
    : near?.n > 1 ? `${gwa(name)} 단어 ${near.n}개가 같아요.`
    : !left.length && gone.length > 1 ? (ai && !free ? '남은 말이 없어요.' : '모두 흔하거나 유명한 말이에요.')
    : left.length < 3 && gone.length > 2 ? `단어 ${all}개 가운데 ${gone.length}개는 안 ${verb} 사람도 하는 말이에요.`
    : near ? ((w) => `“${says(w)}”, 안 ${verb} ${w.like ? `${neun(name)} ${called(w, t)} 했어요` : `${name}도 한 말이에요`}.`)(near.words.find((w) => keysIn(near.lines[0][1]).has(w.key)))
    : gone.length > 1 ? `단어 ${gone.length}개는 안 ${verb} 사람도 하는 말이에요.`
    : `“${whole(gone[0])}”, ${byAI(gone[0], t) ? `AI가 ${any} 붙이는 말이에요.` : `안 ${verb} 사람도 ${gone[0].kind === 'usual' ? '하는' : '아는'} 말이에요.`}`;
  const small = !all ? '' : free === 'known' ? 'GenRank.com이 모은 답에 아직 없는 이름이라, 흔한 말과 유명한 말만 지웠어요.' : free ? `목록에 없는 이름이라 ${any} 붙는 말만 지웠어요.` : '';
  const foil = free || same || (near && over) ? null : refrain(list, t), side = same ? { ...same, shared: true } : foil && { ...foil, bare: !left.length && gone.length > 0 }; // bare: 친구 줄이 다 지워졌으니 ‘대신’이라고 맞세우지 않는다
  if (never) return { big, small, doubt, sure, never, blank: false, near: null, side: null, face: null }; // 털어놓은 줄에는 맞대어 볼 문장이 없다
  return { big, small, doubt, sure, never, blank, near, side, face: near || free || side ? null : facing(list, t) };
}

// 뜻만 같은 말이면 AI가 쓴 말을 밝힌다: “빈부격차”라고
const called = (w, t) => { const face = t.said[w.key][1]; return `“${face}”${ends(face) ? '이라고' : '라고'}`; };
// 지워진 말마다 까닭 한마디
export function reasonOf(w, t, verb) {
  const bits = w.kind === 'said' ? t.said[w.key][2] : 0, n = minds(bits);
  if (w.plain) return 'AI도 했지만 누구나 쓰는 말';
  if (n) return `안 ${verb} ${n > 1 ? `AI ${HANGUL[n]}이` : iga(t.ai[Math.log2(bits)])} ${w.like ? called(w, t) + ' ' : ''}한 말`;
  return byAI(w, t) ? `AI가 아무 ${THING_OF[t.group] ?? '작품'}에나 붙이는 말` : { name: '찾아보면 나오는 이름', famous: w.wiki ? '위키백과에도 있는 말' : '유명해서 아는 말', usual: t.group === '곳' ? '여행 얘기에 흔한 말' : '흔한 감상 말' }[w.kind];
}
// 지워진 말마다 [낱말, 쓴 그대로의 글자]. 이어진 대사와 이름은 한 덩어리로
export function goneIn(list, text, common = []) { // common: 누구나 쓰는 말이라 안 지웠지만 AI도 한 말. 지운 말 뒤에 같이 밝힌다
  const seen = new Set(), rows = [], more = [];
  list.forEach((w, i) => { if (w.plain && !w.tail && common.includes(w.key) && !seen.has(w.key)) { seen.add(w.key); more.push([w, w.word]); return; } if (!isGone(w) || w.tail || seen.has(w.key)) return; seen.add(w.key); let j = i; while (list[j + 1]?.tail && list[j + 1].key === w.key) j++; rows.push([w, text.slice(w.full ? list[i - 1].at : w.at, list[j].at + list[j].word.length)]); });
  return [...rows, ...more];
}
export const knit = (s) => s.replace(/(?<=[<《〈「『(‘“'])(?=\S)/g, '\u2060'); // 여는 괄호가 줄 끝에 홀로 남지 않게

// ── 첫 화면 칸에 넣은 말에서 작품 이름과 말한 사람 찾기 ──
// 카카오톡 PC에서 복사하면 줄마다 앞에 이름과 시각이 붙는다. 여러 줄이면 맨 나중에 말한 사람의 이어진 말을 쓴다
const KAKAO = /^\s*\[([^\]\n]{1,20})\] \[(?:오전|오후) \d{1,2}:\d\d\] (.*(?:\n(?!\s*\[[^\]\n]{1,20}\] \[(?:오전|오후) ).*)*)/gm;
export const talkOf = (text) => { const all = [...text.matchAll(KAKAO)].map((m) => [m[1].slice(0, 10), m[2].trim()]).filter(([, x]) => x && !/^(이모티콘|사진( \d+장)?|동영상|삭제된 메시지입니다\.?)$/.test(x)); if (!all.length) return null; const who = all.at(-1)[0]; let n = all.length; while (n && all[n - 1][0] === who) n--; return { who, said: all.slice(n).map((x) => x[1]).join(' '), all: all.map((x) => x[1]) }; };
const SAW = '(을|를|은|는|에|도)?\\s?(어제|방금|드디어|이제|다|또|진짜|완전)?\\s?(봤|보고|보는|본|봄|읽|갔|다녀|해 ?봤|해 ?봄|깼|정주행|재밌|재미|어땠|어때|(?<=\\s)가 ?[봤봄])';
export const callsOf = (t) => [flat(t[1]), ...(t[3]?.split('|') ?? []).filter((x) => x.length > 1)].filter(Boolean); // 온전한 이름과 줄임말
// 친구 말에 든 이름. sure: 바로 뒤에 봤다는 말이 오거나, 따옴표로 묶였거나, 줄 맨 앞에 온 이름. maybe: "완전 겨울왕국이야"처럼 스치듯 나온 긴 이름이라 다시 묻는다
export function namesIn(s, names) {
  const all = flat(s), found = { sure: [], maybe: [] };
  for (const t of names) for (const x of callsOf(t)) if (all.includes(x)) {
    const w = [...x].join('[^가-힣a-z0-9]{0,3}') + '[^가-힣a-z0-9\\s]?', hit = (re) => new RegExp(re, 'i').test(s);
    if (hit('(^|\\s)' + w + SAW) || hit('[「『<《“"]' + w + '[」』>》”"]') || (x.length > 2 && x !== '아저씨' && hit('^' + w + '(\\s|은|는|에서|$|[?!.,])'))) found.sure.push([x.length, t]); else if (x.length > 3) found.maybe.push([x.length, t]);
  }
  const best = (list) => [...new Set(list.sort((a, b) => b[0] - a[0]).map((x) => x[1]))]; return { sure: best(found.sure)[0], maybe: best(found.maybe).slice(0, 3) }; // 더 길게 맞은 이름이 먼저다
}
