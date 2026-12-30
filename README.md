# Torre das Runas

Jogo incremental de fantasia (3D, estilo desenho animado). Instale como aplicativo pelo navegador:

- Android (Chrome): menu ⋮ → "Instalar app"
- iPhone (Safari): Compartilhar → "Adicionar à Tela de Início"
- Computador (Chrome/Edge): ícone de instalar na barra de endereço

## Como o código está organizado

O jogo publicado é um arquivo só, `index.html`, mas ele é **montado** a partir dos pedaços em `src/`. Não edite o `index.html` à mão: mude `src/` e rode `python3 build.py`.

- `src/pagina.html`: o molde da página; cada linha `<!-- incluir ... -->` vira um arquivo de `src/`.
- `src/css/`: o estilo (base, tela cheia, botões e cards, animações dos ícones, abas/treinos/árvore).
- `src/corpo.html`: o HTML das telas e painéis.
- `src/js/`: o código, na ordem em que roda (dados, estado e salvamento, economia, telas, cena 3D, treinos, hordas, cliques, som, abas, mundo vivo, mascote, laço). Todos ficam dentro do mesmo `<script>`, como antes.
- `src/som-gerado.html`: o áudio já empacotado (fonte em `som/som.js`; para refazer: `python3 som/build-som.py src/som-gerado.html`).
- `sw.js`: busca a versão nova sempre que há internet e guarda uma cópia para jogar offline. Suba o número de `CACHE` a cada versão.

## Testes antes de publicar

`bash testes/antes-de-publicar.sh` roda todos, vários ao mesmo tempo, e mostra um resumo com o tempo de cada um. O registro completo fica em `testes/registros/`. Se algum falhar, refaça só ele depois do conserto: `bash testes/antes-de-publicar.sh reino abas`. Teste novo entra na lista de `testes/tudo.js` (se faltar, o comando avisa e para).

O que cada um confere:

1. `python3 build.py --conferir`: o `index.html` tem que ser exatamente o que `src/` monta.
2. `node testes/ritmo.js`: um robô joga 12 dias (5 toques por segundo, desperta na melhor hora) e confere em que hora chega em cada Marco. O relógio fica parado numa terça-feira sem festa, porque a Bênção do Dia e as festas mudam a produção. Com `--exato`, refaz todas as contas sem atalhos (bem mais lento, mesmo resultado). Se algum Marco chegar mais cedo que as metas de `testes/metas-ritmo.json`, falha.
3. `node testes/prints.js`: fotografa 13 telas (topo, as 9 abas, Árvore Rúnica, configurações e horda) em tamanho de celular e de PC, na versão da `main` e na nova, com o relógio parado e sorteios fixos, e compara pixel a pixel. As telas que mudaram vão lado a lado em `testes/prints/folha.png`. Com `--igual`, qualquer mudança faz falhar (para versões de arrumação).

4. `node testes/desempenho.js`: mede cada tela no PC (1366×768) e num perfil de celular (390×844, 3 pixels por ponto, processador 4× mais lento): chamadas de desenho por quadro, triângulos, geometrias e texturas, e o tempo da lógica do jogo por quadro. Depois faz a checagem de memória: dá voltas por tudo (abas, árvore, horda até o fim, noite, mercador, cometa, chuva) e falha se algo for criado e nunca jogado fora, mostrando a função que criou. Os limites ficam em `testes/metas-desempenho.json` (mediana e pico de desenhos, triângulos, memória de vídeo). As quatro medidas rodam ao mesmo tempo e sem pintar os pixels (o three.js monta e conta cada quadro igual). O robô não tem placa de vídeo: o peso do desenho é medido pelo número de desenhos, não pelo tempo.
5. `node testes/toques.js`: toca na torre com 1, 2 e 3 dedos e confere que cada dedo conta um toque, que deslizar dois dedos só mexe no zoom, que o limite é de 20 toques por segundo e que pegar peixe, cometa ou meteoro não mostra aviso rápido.

6. `node testes/copia.js`: guarda o progresso (código e arquivo), restaura em um aparelho novo, volta ao anterior e confere que código cortado, alterado ou estranho é recusado.
7. `node testes/festas.js`: abre o jogo na data de cada festa do ano, joga a atividade até o fim com toques na cena, confere contagem, prêmios, cartão e limpeza depois da festa, e tira prints em `testes/festas/`.
8. `node testes/reino.js`: Reino Vivo. Restaura e faz crescer os vilarejos, recebe carroças com toques na cena, atende pedidos, usa as flechas na horda, faz amizade com os reinos, joga as 5 batalhas da Fortaleza Sombria, confere que nada volta atrás no Despertar e tira prints em `testes/reino/`.
9. `node testes/desafios.js`: Desafios do Despertar. Escolhe e desperta pelos botões, confere a regra, a meta e o prêmio dos seis, a desistência, o tempo fora e tira prints em `testes/desafios/`.
10. `node testes/chefes.js`: golpes dos chefes. Defende e deixa passar cada golpe do Cavaleiro e do Lich, confere o dano, o chefe tonto e se o aviso fica ao alcance do dedo, e tira prints em `testes/chefes/`.
11. `node testes/ceu.js`: Céu do Arquimago. Acende as 12 estrelas, confere runas, missões, prêmios, as Estrelas Eternas e o Despertar. Tira prints em `testes/ceu/`.
12. `node testes/abas.js`: abas que abrem aos poucos. Num jogo novo, confere a ordem em que abas e cartões aparecem, as histórias, o Despertar e que quem já jogava não perde nada. Tira prints em `testes/abas/`.
13. `node testes/avisos.js`: lança os seis feitiços, a Sinfonia Arcana e termina duelos ganhando e perdendo, e confere que nenhum aviso aparece. Confere também que, no ícone do Reino Vivo, as pás giram no próprio eixo. Tira prints em `testes/avisos/`.
14. `node testes/fusao.js`: Fusão de Runas. Funde duas pedras de cada nível e usa o "Fundir tudo", e confere que o bônus sempre aumenta.
15. `node testes/hordas.js`: a torre forte pula as hordas fracas (sem pular chefe novo nem passar da metade da meta do desafio), a Colheita da Noite paga só em noite sem derrota e os feitiços crescem com a cadência. Tira prints em `testes/hordas/`.
16. `node testes/historia.js`: História da Torre. Confere que as páginas caem em ordem, uma por horda vencida ou Despertar, a leitura, o nome borrado, os prêmios e que o Despertar guarda o livro. Tira prints em `testes/historia/`.

## Ordem das versões

- O número (`VER` em `src/pagina.html`) e o `CACHE` de `sw.js` são postos só na hora de publicar, sempre um a mais do que está na `main`. Durante o trabalho, o branch não mexe neles.
- Uma versão por vez: antes de publicar, junte a `main` no branch, rode `python3 build.py`, rode os testes e só então abra o pedido.

Precisa de Node com Playwright e Chromium, e Python 3. O three.js dos testes vem do npm e fica em `testes/.cache/`.
