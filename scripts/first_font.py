# 첫 화면에 보이는 글자만 담은 글꼴을 CSS 안에 넣는다. → web/font/first.css
# 글꼴 조각이 늦게 와서 화면이 밀리는 것을 막는다. 첫 화면 문구를 고쳤을 때만 다시 돌린다.
#   pip install fonttools brotli && node scripts/build.mjs && python scripts/first_font.py
import re, html, io, base64, pathlib
from fontTools import subset
from fontTools.ttLib import TTFont
ROOT = pathlib.Path(__file__).resolve().parent.parent
def seen(path, end):  # 첫 화면에 보이는 글: 머리부터 end 앞까지
    s = (ROOT / 'site' / path).read_text(encoding='utf-8'); s = s[s.index('<body'):]; s = s[:s.index(end)]
    s += ' '.join(re.findall(r'placeholder="([^"]*)"', s)); return html.unescape(re.sub(r'<[^>]+>', ' ', s))
need = set(seen('index.html', '<section id="kept"') + seen('t/기생충/index.html', '<ul class="six"') + seen('t/제주/index.html', '<ul class="six"'))
need |= set('지워 보기 친구에게 물어보기 친구 말 붙여 넣기 링크 보내기 내가 먼저 써 보기 친구 별명 (안 적어도 돼요) 고쳐 쓸 줄 0123456789 abcdefghijklmnopqrstuvwxyz ABCDEFGHIJKLMNOPQRSTUVWXYZ .,?!“”‘’「」·…')
css = (ROOT / 'web/font/font.css').read_text(encoding='utf-8'); out = []; total = 0
for face in re.findall(r'@font-face\{(.*?)\}', css, re.S):
    if 'Wanted Sans Variable' not in face: continue
    file = re.search(r'url\((w/[^)]+)\)', face)[1]; font = TTFont(ROOT / 'web/font' / file); mine = sorted(set(map(ord, need)) & set(font.getBestCmap()))
    if not mine: continue
    need -= set(map(chr, mine)); o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['kern', 'liga', 'calt', 'ccmp', 'mark', 'mkmk']
    s = subset.Subsetter(o); s.populate(unicodes=mine); s.subset(font); font.flavor = 'woff2'; b = io.BytesIO(); font.save(b); total += len(b.getvalue())
    out.append('@font-face{font-family:"Wanted Sans Variable";font-style:normal;font-weight:400 1000;src:url(data:font/woff2;base64,' + base64.b64encode(b.getvalue()).decode() + ') format("woff2");unicode-range:' + ','.join(f'U+{c:x}' for c in mine) + '}')
(ROOT / 'web/font/first.css').write_text('\n'.join(out) + '\n', encoding='utf-8')
print(len(out), '조각', total // 1024, 'KB, 못 찾은 글자', ''.join(sorted(need)).strip())
