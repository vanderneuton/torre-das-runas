#!/bin/bash
# Roda tudo antes de publicar uma versão, vários testes ao mesmo tempo. Se algo falhar, a versão não sai.
#   bash testes/antes-de-publicar.sh            (versão normal: mostra as telas que mudaram)
#   bash testes/antes-de-publicar.sh --igual    (versão de arrumação: nenhuma tela pode mudar)
#   bash testes/antes-de-publicar.sh reino abas (só esses, para refazer o que falhou)
exec node "$(dirname "$0")/tudo.js" "$@"
