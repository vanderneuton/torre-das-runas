# gera app/index.html a partir do jogo publicado
import sys
src = open(sys.argv[1]).read()
head = '''<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#0d1120">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icon-192.png">
<link rel="apple-touch-icon" href="icon-192.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Torre">
'''
tail = '''
<script>
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
</script>
'''
body = src.replace('<meta name="claude:viewport-fit-sides" content="cover">', '')
# o resto do arquivo (title, style, corpo) já é válido dentro do head/body implícitos
open(sys.argv[2], 'w').write(head + body + tail + '</html>\n')
