# Depois do exportar.js: troca os ícones para PNG (o Unity não lê webp) e tira as letras do jogo em TTF.
import base64, re, io
from pathlib import Path
from PIL import Image
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
AQUI = Path(__file__).resolve().parent; RES = AQUI.parent / 'TorreDasRunas/Assets/Resources'
USA = {'i_ab_lib', 'i_ab_tre', 'i_target', 'i_note', 'i_hourglass', 'i_ab_pet', 'i_carinho', 'i_meat', 'i_mana', 'i_r1', 'i_ab_fam', 'i_ab_upg', 'i_ab_awk', 'i_hand', 'i_star', 'i_gear', 'i_paw', 'i_chain', 'i_orb', 'i_moon', 'i_sun', 'i_crown', 'i_spark', 'i_shard', 'i_flame', 'i_bolt', 'i_floco', 'i_heart', 'i_chain', 'i_swirl', 'i_arrow', 'i_veloz', 'i_punho', 'i_fosso', 'i_bag', 'i_shield', 'i_cup', 'i_ab_war', 'i_skull', 'i_sword', 'i_banner', 'i_note', 'i_ab_rel', 'i_feather', 'i_pena', 'i_lock', 'i_cadeado', 'i_gem', 'i_bo_furia', 'i_bo_chuva', 'i_potion', 'i_ab_cos', 'i_shop'}
USA |= set(re.findall(r'"(i_\w+)"', (RES / 'dados.json').read_text(encoding='utf8'))) # os que os dados citam
for p in (RES / 'Icones').glob('*.webp'):
    if p.stem.startswith(('fam_', 'b_', 'n_')) or p.stem in USA: Image.open(p).convert('RGBA').save(p.with_suffix('.png'))
    p.unlink()
(RES / 'Letras').mkdir(exist_ok=True)
css = (AQUI.parents[1] / 'src/css/00-letras.css').read_text()
for m in re.finditer(r"font-family: '([^']+)'.*?base64,([A-Za-z0-9+/=]+)\)(.*?)}", css, re.S):
    if 'U+0000-00FF' not in m[3]: continue
    f = TTFont(io.BytesIO(base64.b64decode(m[2]))); f.flavor = None
    if 'fvar' in f: f = instantiateVariableFont(f, {'wght': 800})
    f.save(RES / 'Letras' / (m[1].replace(' ', '') + '.ttf'))
print(sorted(p.name for p in (RES / 'Icones').iterdir()), [p.name for p in (RES / 'Letras').iterdir()])
