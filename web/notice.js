// 막히거나, 느리거나, 비었을 때를 모두 여기서 맡는다. 앞쪽은 언제 알리는지, 뒤쪽은 뭐라고 하는지다.
// 화면 코드(app.js)는 지울 말과 이름 목록을 attempt(받는 일, { slow, lost })로 받는다. 3초에 한 번, 10초에 한 번 말이 나온다. 모아 둔 줄은 못 받아도 줄은 그대로 보이고, 다시 맞춰 보지 못했다고 적는다.
//   느린 응답  3초가 지나도 안 오면 slow()  → SLOW
//   실패       10초가 지나거나 끊기면 lost() → LOST · LIST_LOST, 쓴 글은 그대로 두고 "다시 해 보기"가 나온다
//   빈 결과    맞대어 볼 말이 없으면 EMPTY, 찾는 이름이 없으면 NO_NAME(그 이름 그대로 물어볼 수 있다)
//   API 오류   새 답을 못 받은 채 15일이 지나면 STALE
//   화면 코드가 안 올 때는 이 파일도 못 쓴다. 그래서 BOOT 두 마디는 빌드가 모든 쪽의 HTML 안에 미리 넣어 둔다(scripts/build.mjs의 boot)
export async function attempt(job, { slow, lost }) { // 받은 것을 돌려준다. 못 받으면 lost()를 부르고 null
  const late = setTimeout(slow, 3000);
  try { return await job(); } catch { lost(); return null; } finally { clearTimeout(late); }
}
export const get = (url) => fetch(url, { signal: AbortSignal.timeout(10e3) }).then((r) => { if (!r.ok) throw Error(r.status); return r.json(); });

// 화면에 나오는 말. [큰 글씨, 작은 글씨]
// 이용자의 브라우저는 GenRank.com API를 부르지 않는다. API가 막히거나 하루 몫이 다 되면 배포가 지난 자료로 이어지고, 그게 길어지면 STALE이 뜬다.
export const SLOW = ['지울 말을 받는 데 오래 걸려요.', '조금만 기다려 주세요. 10초가 지나면 다시 해 볼 수 있어요.']; // 느린 응답: 3초가 넘었을 때
export const LOST = ['지울 말을 불러오지 못했어요.', '인터넷을 확인하고 다시 눌러 주세요.']; // 실패: 10초가 지났거나 끊겼을 때. "다시 해 보기" 단추가 같이 나온다
export const BOOT = [['화면을 불러오는 데 오래 걸려요.', '조금만 기다려 주세요.'], ['화면을 다 불러오지 못했어요.', '인터넷을 확인하고 다시 열어 주세요.']]; // app.js가 3초 넘게 안 올 때, 10초가 지났거나 끊겼을 때
export const STALE = (week) => `GenRank.com의 새 답을 받지 못하고 있어요. ${week}에 잰 답으로 지워요.`; // API 오류: 잰 주가 15일 넘게 그대로일 때
export const LIST_WAIT = '목록을 불러오는 중이에요.', LIST_LOST = '목록을 불러오지 못했어요. 닫고 다시 눌러 주세요.';
export const EMPTY = (when) => `이름과 누구나 쓰는 말만 있어요. ${when} 어땠는지 적어 보세요.`; // 빈 결과: 맞대어 볼 말이 하나도 없는 줄
export const NO_NAME = (name, josa) => `“${name}”${josa} 아직 목록에 없는 이름이에요. 그래도 물어볼 수 있어요. 친구가 어쨌대요?`; // 빈 결과: 찾는 이름이 없을 때
export const CUT = ['링크가 중간에 잘렸어요.', '친구에게 링크를 다시 보내 달라고 하거나, 여기서 새로 한 줄 써 보세요.'], CUT_NAME = '친구에게 링크를 다시 보내 달라고 해 보세요.';
export const LOCKED = '이 브라우저는 저장이 막혀 있어서 첫 화면에는 모으지 못했어요. ', NO_PICTURE = '그림을 만들지 못했어요. 다시 눌러 주세요';
