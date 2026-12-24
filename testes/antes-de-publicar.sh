#!/bin/bash
# Roda tudo antes de publicar uma versão. Se algo falhar, a versão não sai.
#   bash testes/antes-de-publicar.sh            (versão normal: mostra as telas que mudaram)
#   bash testes/antes-de-publicar.sh --igual    (versão de arrumação: nenhuma tela pode mudar)
set -e
cd "$(dirname "$0")/.."
echo "== 1/10 index.html montado a partir de src/"
python3 build.py --conferir
echo "== 2/10 ritmo da economia (uns 5 minutos)"
node testes/ritmo.js
echo "== 3/10 prints fixos, comparados com a versão da main"
node testes/prints.js "$@"
echo "== 4/10 desempenho no PC e no celular, e checagem de memória (uns 5 minutos)"
node testes/desempenho.js
echo "== 5/10 toques com vários dedos, zoom e limite por segundo"
node testes/toques.js
echo "== 6/10 cópia de segurança do progresso"
node testes/copia.js
echo "== 7/10 festas do ano, cada uma na sua data"
node testes/festas.js
echo "== 8/10 Reino Vivo: vilarejos, reinos e Fortaleza Sombria"
node testes/reino.js
echo "== 9/10 Desafios do Despertar: regras, metas e prêmios"
node testes/desafios.js
echo "== 10/10 golpes dos chefes: defender, deixar passar e avisos na tela"
node testes/chefes.js
echo "Tudo certo para publicar."
