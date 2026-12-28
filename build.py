#!/usr/bin/env python3
"""Monta o index.html do jogo a partir dos pedaços em src/.

O código do jogo fica separado em src/ (estilo, telas, economia, cena 3D, salvamento...).
src/pagina.html é o molde: cada linha "<!-- incluir ARQUIVO -->" vira o conteúdo de src/ARQUIVO.
Todos os pedaços de js/ ficam dentro do MESMO <script> (o mesmo escopo de antes), então separar
não muda nada no jogo.

Uso:
  python3 build.py                 monta index.html
  python3 build.py --conferir      só confere se o index.html está igual ao que src/ monta (erro se não)
  python3 build.py --teste SAIDA   monta uma cópia para os testes, com o gancho window.__sim
"""
import hashlib
import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent
SRC = RAIZ / 'src'
MARCA = re.compile(r'^<!-- incluir (\S+) -->$')
# usado só na cópia de teste: deixa o robô da economia rodar código dentro do jogo
GANCHO_TESTE = 'window.__sim = s => eval(s)();\n'


def selo_das_artes():
    """muda sempre que o código que desenha as artes muda"""
    h = hashlib.sha1()
    for a in sorted((SRC / 'js').glob('*.js')):
        if a.name.startswith(('03-', '05-', '08-', '09-', '15-', '16-')):
            h.update(a.read_bytes())
    return h.hexdigest()[:12]


def montar(teste=False):
    saida = []
    for linha in (SRC / 'pagina.html').read_text(encoding='utf-8').split('\n')[:-1]:
        m = MARCA.match(linha)
        if not m:
            saida.append(linha + '\n')
            continue
        nome = m.group(1)
        texto = (SRC / nome).read_text(encoding='utf-8')
        if not texto.endswith('\n'):
            texto += '\n'
        if teste and nome.endswith('ganchos-de-teste.js'):
            texto = GANCHO_TESTE + texto
        saida.append(texto)
    return ''.join(saida).replace('__ARTE_SELO__', selo_das_artes())


def main(args):
    if args[:1] == ['--conferir']:
        if (RAIZ / 'index.html').read_text(encoding='utf-8') != montar():
            print('ERRO: index.html não bate com src/. Mude o código em src/ e rode: python3 build.py')
            return 1
        print('ok: index.html igual ao que src/ monta')
        prontas = RAIZ / 'artes-prontas.js'
        if not prontas.exists() or selo_das_artes() not in prontas.read_text(encoding='utf-8')[:200]:
            print('ERRO: artes-prontas.js está velho. Rode: node gerar-artes.js')
            return 1
        print('ok: artes prontas em dia')
        return 0
    if args[:1] == ['--teste']:
        destino = Path(args[1])
        destino.parent.mkdir(parents=True, exist_ok=True)
        # a cópia fica em outra pasta: aponta para as artes prontas daqui
        destino.write_text(montar(teste=True).replace('src="artes-prontas.js', 'src="%s/artes-prontas.js' % RAIZ.as_uri()), encoding='utf-8')
        print('cópia de teste:', destino)
        return 0
    (RAIZ / 'index.html').write_text(montar(), encoding='utf-8')
    print('index.html montado (%d KB)' % ((RAIZ / 'index.html').stat().st_size // 1024))
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
