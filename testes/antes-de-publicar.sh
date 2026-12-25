#!/bin/bash
# Roda tudo antes de publicar uma versão. Se algo falhar, a versão não sai.
#   bash testes/antes-de-publicar.sh            (versão normal: mostra as telas que mudaram)
#   bash testes/antes-de-publicar.sh --igual    (versão de arrumação: nenhuma tela pode mudar)
set -e
cd "$(dirname "$0")/.."
echo "== 1/14 index.html montado a partir de src/"
python3 build.py --conferir
echo "== 2/14 ritmo da economia (uns 5 minutos)"
node testes/ritmo.js
echo "== 3/14 prints fixos, comparados com a versão da main"
node testes/prints.js "$@"
echo "== 4/14 desempenho no PC e no celular, e checagem de memória (uns 5 minutos)"
node testes/desempenho.js
echo "== 5/14 toques com vários dedos, zoom e limite por segundo"
node testes/toques.js
echo "== 6/14 cópia de segurança do progresso"
node testes/copia.js
echo "== 7/14 festas do ano, cada uma na sua data"
node testes/festas.js
echo "== 8/14 Reino Vivo: vilarejos, reinos e Fortaleza Sombria"
node testes/reino.js
echo "== 9/14 Desafios do Despertar: regras, metas e prêmios"
node testes/desafios.js
echo "== 10/14 golpes dos chefes: defender, deixar passar e avisos na tela"
node testes/chefes.js
echo "== 11/14 Céu do Arquimago: estrelas, missões e prêmios"
node testes/ceu.js
echo "== 12/14 abas que abrem aos poucos, num jogo novo"
node testes/abas.js
echo "== 13/14 feitiços e duelo sem avisos, e o moinho do ícone do Reino Vivo"
node testes/avisos.js
echo "== 14/14 Fusão de Runas: fundir sempre aumenta o bônus"
node testes/fusao.js
echo "Tudo certo para publicar."
