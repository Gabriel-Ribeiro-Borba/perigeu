#!/usr/bin/env python3
"""Grava as principais notícias com voz neural aberta (Supertonic 3, licença OpenRAIL-M), na própria máquina do robô.
Lê data/ia/roteiro.json ({clipes: [{id, pt, en, es}]}) e escreve data/ia/voz/*.mp3 e indice.json. Só grava o que ainda não existe.
Uso: python3 scripts/voz.py <segundos>"""
import hashlib, json, os, re, sys, time
import numpy as np, soundfile as sf
from supertonic import TTS

FIM = time.time() + float(sys.argv[1] if len(sys.argv) > 1 else 150)
RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'ia'); SAIDA = os.path.join(RAIZ, 'voz'); os.makedirs(SAIDA, exist_ok=True)
VOZES = ['F2']  # uma só apresentadora: a voz feminina mais expressiva entre as testadas, escolhida a pedido do dono
FALA = {'pt': [(r'\bEUA\b', 'Estados Unidos'), (r'\bONU\b', 'Ônu'), (r'\bUE\b', 'União Europeia'), (r'US\$\s?([\d.,]+)', r'\1 dólares'), (r'R\$\s?([\d.,]+)', r'\1 reais'), (r'\bIA\b', 'inteligência artificial'), (r'\bPIB\b', 'pibe')],
        'en': [(r'US\$\s?([\d.,]+)', r'\1 dollars')], 'es': [(r'\bEE\.?\s?UU\.?', 'Estados Unidos'), (r'US\$\s?([\d.,]+)', r'\1 dólares'), (r'\bIA\b', 'inteligencia artificial')]}

def arruma(t, l):
    for a, b in FALA.get(l, []): t = re.sub(a, b, t)
    return re.sub(r'\s+', ' ', t.replace('“', '').replace('”', '').replace('"', '').replace('‘', "'").replace('’', "'")).strip()

rot = json.load(open(os.path.join(RAIZ, 'roteiro.json'))); arq = os.path.join(SAIDA, 'indice.json')
try: ind = json.load(open(arq))
except Exception: ind = {'clipes': {}}
tts = TTS(auto_download=True); est = {v: tts.get_voice_style(voice_name=v) for v in VOZES}; novos = 0; usa = set(); clipes = {}
for l in ('pt', 'en', 'es'):
    for i, c in enumerate(rot['clipes']):
        t = c.get(l)
        if not t: continue
        t = arruma(t, l); v = VOZES[i % len(VOZES)]; nome = hashlib.sha1(f'{v}|{l}|{t}'.encode()).hexdigest()[:14] + '.mp3'; f = os.path.join(SAIDA, nome)
        if not os.path.exists(f):
            if time.time() > FIM: continue
            a, _ = tts.synthesize(t, voice_style=est[v], lang=l, total_steps=16, speed=1.08)
            a = np.asarray(a, dtype=np.float32).squeeze(); p = float(np.max(np.abs(a)) or 1); a = a / p * .89; sf.write(f, a, tts.sample_rate, format='MP3'); novos += 1
        clipes.setdefault(c['id'], {})[l] = nome; usa.add(nome)
for f in os.listdir(SAIDA):
    if f.endswith('.mp3') and f not in usa: os.remove(os.path.join(SAIDA, f))
json.dump({'gen': int(time.time()), 'clipes': clipes}, open(arq, 'w')); print(novos, 'gravações novas;', len(usa), 'no ar')
