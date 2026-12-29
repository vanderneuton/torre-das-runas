# Unity
- `TorreDasRunas/`: o projeto que o Unity abre.
- `ferramentas/exportar.js` e `ferramentas/preparar.py`: tiram os modelos, números, textos e desenhos do jogo atual (`src/`) e gravam em `TorreDasRunas/Assets/Resources`. Rodar de novo quando o jogo atual mudar (`exportar.js dados` refaz só números, textos e ícones).
- `ferramentas/conferir-contas.js`: compara as contas do Unity com as do jogo atual (precisa do .NET 8).

O eixo z troca de sinal em relação ao three.js. O espaço de cor é Gamma, porque as cores do jogo são somadas direto em sRGB.
