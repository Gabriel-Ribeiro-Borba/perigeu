#!/usr/bin/env python3
"""Grava as principais notícias com a Duda, a única voz do site: sintética, criada para o Perigeu, em português do Brasil (content/voz/duda.flac).
Dois modelos abertos (Apache-2.0) repetem a mesma voz: Qwen3-TTS, mais leve, em quase todos os idiomas; VoxCPM2, mais pesado, no árabe e no hindi.
Lê data/ia/roteiro.json ({clipes: [{id, pt, en, es}]}) e escreve data/ia/voz-<grupo>/*.mp3 e indice.json. Só grava o que ainda não existe.
Uso: python3 scripts/voz.py <segundos> <idiomas> <grupo>   (cada grupo de idiomas é uma máquina). Com 0 segundos só confere: o último número é quantas faltam, e nenhuma biblioteca é necessária."""
import hashlib, json, os, re, sys, time

FIM = time.time() + float(sys.argv[1] if len(sys.argv) > 1 else 150)
RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'ia'); LINGUAS = (sys.argv[2] if len(sys.argv) > 2 else 'pt').split(','); SAIDA = os.path.join(RAIZ, 'voz-' + (sys.argv[3] if len(sys.argv) > 3 else 'pt')); os.makedirs(SAIDA, exist_ok=True)
VOZ = 'duda-1'  # mude o número se trocar a voz ou o jeito de gravar: tudo é regravado
AMOSTRA = os.path.join(RAIZ, '..', '..', 'content', 'voz', 'duda.flac'); CURTA = AMOSTRA.replace('duda.flac', 'duda-ref.flac')
DITO = 'Bom dia, gente! Que notícia boa de contar... Hoje cedo, o presidente recebeu a primeira-ministra em Brasília, e os dois, finalmente, chegaram a um acordo. E olha, isso mexe diretamente com a sua vida, viu? O gás de cozinha pode ficar mais barato já em janeiro. Quer entender como? Então fica aqui comigo no Perigeu, que eu te conto tudinho.'
QWEN = {'pt': 'Portuguese', 'en': 'English', 'es': 'Spanish', 'fr': 'French', 'de': 'German', 'it': 'Italian', 'ru': 'Russian', 'ja': 'Japanese', 'zh': 'Chinese'}
FALA = {'pt': [(r'\bEUA\b', 'Estados Unidos'), (r'\bONU\b', 'Ônu'), (r'\bUE\b', 'União Europeia'), (r'US\$\s?([\d.,]+)', r'\1 dólares'), (r'R\$\s?([\d.,]+)', r'\1 reais'), (r'\bIA\b', 'inteligência artificial'), (r'\bPIB\b', 'pibe')],
        'en': [(r'US\$\s?([\d.,]+)', r'\1 dollars')], 'es': [(r'\bEE\.?\s?UU\.?', 'Estados Unidos'), (r'US\$\s?([\d.,]+)', r'\1 dólares'), (r'\bIA\b', 'inteligencia artificial')]}

def arruma(t, l):
    for a, b in FALA.get(l, []): t = re.sub(a, b, t)
    return re.sub(r'\s+', ' ', t.replace('“', '').replace('”', '').replace('"', '').replace('‘', "'").replace('’', "'")).strip()

rot = json.load(open(os.path.join(RAIZ, 'roteiro.json'))); arq = os.path.join(SAIDA, 'indice.json')
try: ind = json.load(open(arq))
except Exception: ind = {'clipes': {}}

def motor():
    """Devolve grava(texto, idioma, semente) -> (som, taxa). O modelo só é baixado quando há o que gravar."""
    global np, sf, torch
    import numpy as np, soundfile as sf, torch
    if LINGUAS[0] in QWEN:
        from qwen_tts import Qwen3TTSModel
        m = Qwen3TTSModel.from_pretrained('Qwen/Qwen3-TTS-12Hz-0.6B-Base', device_map='cpu', dtype=torch.bfloat16 if 'avx512' in open('/proc/cpuinfo').read() else torch.float32)
        ref = m.create_voice_clone_prompt(ref_audio=AMOSTRA, ref_text=DITO)
        def grava(t, l, k): torch.manual_seed(k); w, sr = m.generate_voice_clone(text=t, language=QWEN[l], voice_clone_prompt=ref, max_new_tokens=600); return w[0], sr
    else:
        from voxcpm import VoxCPM
        m = VoxCPM.from_pretrained('openbmb/VoxCPM2', load_denoiser=False)
        def grava(t, l, k): torch.manual_seed(k); return m.generate(text=t, reference_wav_path=CURTA, cfg_value=2.0, inference_timesteps=6), m.tts_model.sample_rate
    return grava

def apara(a, sr):
    """Tira o silêncio das pontas e iguala o volume."""
    a = np.asarray(a, dtype=np.float32).squeeze(); p = float(np.max(np.abs(a)) or 1); a = a / p * .89; v = np.where(np.abs(a) > .012)[0]
    return a[max(0, v[0] - int(.06 * sr)):v[-1] + int(.18 * sr)] if len(v) else a

grava = None; novos = faltam = 0; usa = set(); clipes = {}
for c in rot['clipes']:
    for l in LINGUAS:
        t = c.get(l)
        if not t: continue
        t = arruma(t, l); nome = hashlib.sha1(f'{VOZ}|{l}|{t}'.encode()).hexdigest()[:14] + '.mp3'; f = os.path.join(SAIDA, nome)
        if not os.path.exists(f):
            if time.time() > FIM: faltam += 1; continue
            # duração esperada: letra latina ~15 por segundo; ideogramas ~5. Muito fora disso, o modelo se perdeu e tenta de novo
            esp = len(t) / (5 if l in ('ja', 'zh') else 14) + .4; bom = None
            for k in (3, 11, 29):
                try: grava = grava or motor(); a, sr = grava(t, l, k); a = apara(a, sr)
                except Exception as e: print('pulou', l, str(e)[:90]); break
                if esp * .5 < len(a) / sr < esp * 1.75 + 1: bom = a; break
                print('refaz', l, round(len(a) / sr, 1), 'esperado', round(esp, 1))
                if time.time() > FIM: break
            if bom is None: continue
            sf.write(f, bom, sr, format='MP3'); novos += 1
        clipes.setdefault(c['id'], {})[l] = nome; usa.add(nome)
for f in os.listdir(SAIDA):
    if f.endswith('.mp3') and f not in usa: os.remove(os.path.join(SAIDA, f))
json.dump({'gen': int(time.time()), 'clipes': clipes}, open(arq, 'w')); print(novos, 'gravações novas;', len(usa), 'no ar; faltam', faltam)
