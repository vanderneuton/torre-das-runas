# O que a versão em Unity tem de diferente do jogo do navegador, mudado por cima do dados.json. Rodar depois do exportar.js.
# No lugar do Toque no Compasso (a gema que piscava) entra o Combo do Cajado: tocar sem parar até 50, 75 ou 100 toques dá um prêmio.
import json
from pathlib import Path
F = Path(__file__).resolve().parent.parent / 'TorreDasRunas/Assets/Resources/dados.json'; cru = F.read_text(encoding='utf8'); D = json.loads(cru)
def poe(lista, id, **k): next(x for x in D[lista] if x['id'] == id).update(k)
def meta(n): return [{'t': 'compassos', 'id': '', 'n': n}]
poe('compassoMelhorias', 'max', nome='Fôlego do Cajado', texto='O cajado descansa menos entre um combo e outro.', icone='i_hourglass', mostra='Descanso', vale=[f'{30 - 4 * i} s' for i in range(7)])
poe('compassoMelhorias', 'prize', nome='Tesouro do Combo', texto='O Combo Completo dá mais mana e mais Fragmentos.', icone='i_gem')
poe('contratos', 'compassos', texto='Complete {n} combos do cajado', meta=3)
poe('conquistas', 'rit1', nome='Primeiro Combo', texto='Complete um combo do cajado', meta=meta(1)[0])
poe('conquistas', 'rit2', nome='Mão que Não Para', texto='Complete 25 combos do cajado', meta=meta(25)[0])
poe('conquistas', 'rit3', nome='Maestro do Cajado', texto='Complete 250 combos do cajado', meta=meta(250)[0])
poe('melhorias', 'metronomo', desc='O combo de toques espera +0,3 s antes de zerar.', req='Complete 3 combos do cajado', tipo='combo', cond=meta(3))
poe('melhorias', 'batuta', desc='O Combo Completo dá o dobro de mana.', req='Complete 20 combos do cajado', tipo='combo', cond=meta(20))
poe('melhorias', 'ritmo', desc='O combo de toques vai até 75 toques seguidos (até ×2,5 por toque) e o prêmio cresce junto.')
poe('melhorias', 'transe', desc='O combo vai até 100 toques (até ×3), o prêmio cresce junto e ele espera um pouco mais entre um toque e outro.')
# sem a Fenda das Sombras e os Nós de Ley restam 148 conquistas: o último selo pede todas
poe('melhorias', 'selo30', req='Ganhe todas as 148 conquistas', cond=[{'t': 'conquistas', 'id': '', 'n': 148}])
# o Manto de Aldren, prêmio de quem lê o livro História da Torre inteiro
if not any(c['id'] == 'aldren' for c in D['cosmeticos']): D['cosmeticos'].insert(max(i for i, c in enumerate(D['cosmeticos']) if c['tipo'] == 0) + 1, {'id': 'aldren', 'tipo': 0, 'nome': 'Manto de Aldren', 'meta': 'Leia o livro inteiro da História da Torre', 'conta': 'historia', 'n': 21, 'festa': False, 'placa': '#4a5470', 'cores': ['#4a5470', '#343c54', '#8a2230', '#c9d0e2']})
F.write_text(json.dumps(D, ensure_ascii=False, indent=1), encoding='utf8'); print('dados ajustados')
