#!/bin/bash
# Roda tudo antes de publicar uma versão. Se algo falhar, a versão não sai.
#   bash testes/antes-de-publicar.sh            (versão normal: mostra as telas que mudaram)
#   bash testes/antes-de-publicar.sh --igual    (versão de arrumação: nenhuma tela pode mudar)
set -e
cd "$(dirname "$0")/.."
echo "== 1/6 index.html montado a partir de src/"
python3 build.py --conferir
echo "== 2/6 ritmo da economia (uns 5 minutos)"
node testes/ritmo.js
echo "== 3/6 prints fixos, comparados com a versão da main"
node testes/prints.js "$@"
echo "== 4/6 desempenho no PC e no celular, e checagem de memória (uns 5 minutos)"
node testes/desempenho.js
echo "== 5/6 toques com vários dedos, zoom e limite por segundo"
node testes/toques.js
echo "== 6/6 cópia de segurança do progresso"
node testes/copia.js
echo "Tudo certo para publicar."
