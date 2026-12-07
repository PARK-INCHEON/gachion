#!/usr/bin/env python3
"""src/app.html(본문)로부터 배포용 index.html을 만든다.
사용: python3 tools/build.py   (저장소 루트에서)
- src/app.html 의 <title>~</style> 은 <head> 안으로, 나머지는 <body> 안으로 들어간다.
- 미리보기 전용 claude:* 메타 태그는 뺀다.
"""
import pathlib, re
root = pathlib.Path(__file__).resolve().parent.parent
src = (root / 'src/app.html').read_text(encoding='utf-8')
src = re.sub(r'<meta name="claude:[^"]*"[^>]*>\n', '', src)
i = src.index('</style>') + len('</style>\n')
head, body = src[:i], src[i:]
HEAD = '''<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#123474">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="다보 라이온스">
<link rel="manifest" href="manifest.json?v=dabo">
<link rel="icon" href="icon-192.png?v=dabo">
<link rel="apple-touch-icon" href="apple-touch-icon.png?v=dabo">
'''
out = HEAD + head + '</head>\n<body>\n' + body.rstrip('\n') + '\n</body>\n</html>\n'
(root / 'index.html').write_text(out, encoding='utf-8')
print('index.html 생성 완료', len(out), 'bytes')
