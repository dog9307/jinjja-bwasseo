# 자료를 받고 쌓는 법

[README](../README.md)에서 이어집니다. 쓴 API 두 가지는 README에 있습니다.

새 답을 받으려면 환경 변수 `GENRANK_API_KEY`에 키를 넣고 `node scripts/fetch.mjs`, `node scripts/titles.mjs`, `node scripts/extract.mjs` 순서로 돌립니다. 처음부터 여러 주를 쌓으려면 `node scripts/fetch.mjs --week=2026-12-13`처럼 지난 주를 하나씩 받아 둔 다음 `node scripts/titles.mjs --first`와 `node scripts/extract.mjs --first`를 한 번씩 돌립니다. 답변 원본은 저장소에 없어서 `extract.mjs`와 `test/measure.mjs`, `test/never.mjs`는 `fetch.mjs`로 받은 뒤에만 돌아갑니다.

- 키는 이 스크립트만 환경 변수로 읽습니다. 배포할 때는 GitHub Actions Secret에 두고, 화면으로 가는 코드와 `site/`에는 없습니다. 이용자의 브라우저는 GenRank API를 부르지 않습니다.
- 응답의 `x-quota-remaining`, `x-quota-month-remaining`을 보고 하루와 이달에 남은 횟수 안에서만 받습니다. 질문의 95%가 새 주로 모였을 때만 자료를 갈고, 그 전에는 지난주 자료와 지난주 날짜를 그대로 보여 줍니다.
- AI가 한 말은 열두 주 동안 둡니다. 지금은 5주 치(2026년 11월 29일 주부터)가 쌓여 있습니다. 이번 주에 안 나온 말도 지난 열두 주 안에 했으면 지웁니다. 근거 문장은 말마다 셋까지, 지난 주에만 한 말은 하나만 싣습니다. 옮겨 싣는 원문을 줄이려고 한 문장이 여러 말의 근거가 되게 고릅니다.
- 링크 미리보기 그림(`node scripts/og.mjs`)과 휴대폰 화면(`node test/phone.mjs`)을 새로 찍을 때만 준비물이 있습니다. Chrome, ffmpeg, 그리고 playwright-core가 깔린 폴더의 package.json 길을 적은 환경 변수 `PLAYWRIGHT_FROM`입니다. 찍어 둔 그림이 저장소에 있어서 빌드와 배포에는 필요 없습니다.

## 무엇을 담고 무엇이 어디에 남나

답변 원본은 저장소에 넣지 않습니다. 말마다 근거가 되는 짧은 문장과 원문 주소, 잰 주만 담습니다. 보내는 링크는 `s/<짧은 이름>/`이고, 열면 `t/<이름>/` 쪽으로 넘어갑니다. 친구가 쓴 글은 주소의 `#` 뒤에만 있어서 서버로 가지 않고, 인정한 한 줄은 그 브라우저의 `localStorage`에만 100개까지 있습니다. 내가 쓴 줄은 글 대신 짧은 해시만 남겨, 그 링크를 다시 열었을 때 내 줄인지 알아봅니다. 친구가 보낸 줄은 물음 하나에 여섯 개까지, 물음 서른 개까지 그 브라우저에 남겨 두어 한 링크로 모을 때 씁니다. 마지막에 쓴 별명도 그 브라우저에 남아 다음에 채워집니다.
