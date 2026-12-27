// 이름마다 대표 그림(web/og/*.png, 1200×630)을 찍는다. 이름을 더했을 때만 돌리면 된다.
// 준비: node scripts/serve.mjs 를 띄우고, playwright-core · Chrome · ffmpeg가 있어야 한다.
// PLAYWRIGHT_FROM=<playwright-core가 깔린 package.json> node scripts/og.mjs [--all]
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { readFileSync, mkdirSync, mkdtempSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import path from 'node:path';

const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM || import.meta.url)('playwright-core');
const ROOT = fileURLToPath(new URL('..', import.meta.url)), OUT = path.join(ROOT, 'web/og'), RAW = mkdtempSync(path.join(tmpdir(), 'og-'));
mkdirSync(OUT, { recursive: true });
const titles = JSON.parse(readFileSync(path.join(ROOT, 'site/titles.json'), 'utf8')).map(([id, name, kind]) => ({ id, name, kind })); // 빌드한 목록: 답에 아직 안 나온 이름난 것까지
const ASK = { 책: ['읽은', '읽었어'], 만화: ['읽은', '읽었어'], 게임: ['해 본', '해 봤어'], 곳: ['가 본', '가 봤어'], 축제: ['가 본', '가 봤어'] };

const browser = await chromium.launch(process.env.CI ? {} : { channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.goto('http://127.0.0.1:4173/how/');
await page.evaluate(() => {
  document.body.innerHTML = '<div style="position:fixed;inset:0;background:#fff;padding:66px 74px;display:flex;flex-direction:column;justify-content:space-between"><div id="big" style="font-weight:800;letter-spacing:-.05em;line-height:1.16;color:#111"></div><div id="small" style="font-size:34px;color:#5f5f5f;letter-spacing:-.02em"></div></div>';
});

async function shoot(file, parts, size, small) { // parts: [글, 지울까?]
  await page.evaluate(([list, px, foot]) => {
    const big = document.querySelector('#big'); big.style.fontSize = px + 'px';
    big.replaceChildren(...list.map(([text, gone]) => { const s = document.createElement('span'); s.textContent = text; s.style.whiteSpace = 'pre-line'; if (gone) s.style.cssText += 'color:#767676;text-decoration:line-through .06em #111'; return s; }));
    document.querySelector('#small').textContent = foot;
  }, [parts, size, small]);
  await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(60);
  await page.screenshot({ path: path.join(RAW, 'x.png') });
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(RAW, 'x.png'), '-pix_fmt', 'gray', '-compression_level', '9', path.join(OUT, file + '.png')]);
}

await page.waitForTimeout(500);
await shoot('home', [['역시 '], ['봉준호', true], [', '], ['긴장감 최고', true], ['!\n근데 옆자리 아저씨가\n코 골아서 다 깸']], 104, '진짜 봤어? — 안 본 AI도 하는 말은 지워져요');
let made = 1;
for (const t of titles) {
  if (existsSync(path.join(OUT, t.id + '.png')) && !process.argv.includes('--all')) continue;
  const [verb, did] = ASK[t.kind] || ['본', '봤어'], long = t.name.length;
  await shoot(t.id, [[`${t.name},\n진짜 ${did}?`]], long > 18 ? 84 : long > 14 ? 96 : long > 9 ? 118 : 150, `안 ${verb} AI도 하는 말은 지워져요`);
  made++;
}
await browser.close(); console.log('그림', made);
