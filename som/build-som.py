# empacota som/som.js (com @audiorective/core) e embute no HTML entre <!--SOM--> e <!--/SOM-->
# uso: python3 som/build-som.py torre-das-runas.html   (precisa de: npm i @audiorective/core esbuild, em BUILD)
import subprocess, sys, os, re
BUILD = os.environ.get('BUILD', '/home/user/sombuild')
here = os.path.dirname(os.path.abspath(__file__))
out = subprocess.check_output([os.path.join(BUILD, 'node_modules/.bin/esbuild'), os.path.join(here, 'som.js'), '--bundle', '--minify',
  '--format=iife', '--global-name=TorreSom', '--target=es2020', '--legal-comments=none'], cwd=BUILD, env=dict(os.environ, NODE_PATH=os.path.join(BUILD, 'node_modules'))).decode()
html = open(sys.argv[1]).read()
block = '<!--SOM--><script>/* som: gerado de som/som.js com @audiorective/core */\n' + out.replace('</script', '<\\/script') + '</script><!--/SOM-->'
if '<!--SOM-->' in html: html = re.sub(r'<!--SOM-->.*?<!--/SOM-->', lambda m: block, html, flags=re.S)
else: html = html.replace('<script src="https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js"></script>', '<script src="https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js"></script>\n' + block, 1)
open(sys.argv[1], 'w').write(html); print('som embutido:', len(out), 'bytes')
