#!/usr/bin/env python3
"""slides.html から、画面幅に合わせて縮むブラウザ表示用ページ slides_web.html を作る。"""
import re, pathlib
HERE = pathlib.Path(__file__).resolve().parent
s = (HERE / 'slides.html').read_text()
head = re.search(r'<head>(.*?)</head>', s, re.S).group(1).replace('<meta charset="utf-8">', '')
head = head.replace('<title>高齢者乳がん検診 講演スライド</title>', '<title>安佐地区における高齢者の乳がん検診の実情</title>\n<meta name="claude:viewport-fit-sides" content="cover">')
body = re.search(r'<body>(.*?)</body>', s, re.S).group(1)
extra = '''<style>
:root { --page:#E9EBEF; color-scheme: light; }
html, body { background: var(--page) !important; }
body { padding-left: max(16px, env(safe-area-inset-left, 0px)); padding-right: max(16px, env(safe-area-inset-right, 0px)); padding-block: 20px 40px; }
.deck { display:flex; flex-direction:column; gap:20px; max-width:1280px; margin:0 auto; }
.frame { width:100%; aspect-ratio:16/9; position:relative; overflow:hidden; border-radius:8px; box-shadow:0 2px 10px rgba(31,42,68,.15); background:#FCFCFB; }
.frame > .slide { position:absolute; top:0; left:0; transform-origin:0 0; page-break-after:auto; }
.deck-head { max-width:1280px; margin:0 auto 14px; font-size:15px; color:#5B6475; line-height:1.6; }
.deck-head b { color:#1F2A44; }
</style>'''
secs = re.findall(r'<section class="slide[^"]*".*?</section>', body, re.S)
frames = '\n'.join(f'<div class="frame">{x}</div>' for x in secs)
js = '''<script>
(function(){
  function fit(){ document.querySelectorAll('.frame').forEach(function(f){ f.firstElementChild.style.transform='scale('+(f.clientWidth/1280)+')'; }); }
  window.addEventListener('resize', fit); fit();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
})();
</script>'''
note = '<div class="deck-head"><b>安佐地区における高齢者の乳がん検診の実情</b>　安佐地区 医師向け講演（2027年1月28日・15分）。1〜15枚目が本編、16〜19枚目は区役所提供資料の図表です。オレンジの「要確認」タグは講演前に確認が必要な箇所です。</div>'
(HERE / 'slides_web.html').write_text(head.strip() + '\n' + extra + '\n' + note + '\n<div class="deck">\n' + frames + '\n</div>\n' + js + '\n')
print(len(secs), 'slides')
