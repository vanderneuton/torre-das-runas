#!/bin/bash
# Roda tudo antes de publicar uma versão. Se algo falhar, a versão não sai.
#   bash testes/antes-de-publicar.sh            (versão normal: mostra as telas que mudaram)
#   bash testes/antes-de-publicar.sh --igual    (versão de arrumação: nenhuma tela pode mudar)
set -e
cd "$(dirname "$0")/.."
echo "== 1/3 index.html montado a partir de src/"
python3 build.py --conferir
echo "== 2/3 ritmo da economia (uns 5 minutos)"
node testes/ritmo.js
echo "== 3/3 prints fixos, comparados com a versão da main"
node testes/prints.js "$@"
echo "Tudo certo para publicar."
