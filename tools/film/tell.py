"""Grandma talks over a finished trailer. The picture is not touched, only the sound is mixed once more.

    python3 tools/film/tell.py trailer.mp4 out.mp4 --lang zh [--short]
"""
import argparse
import json
import os
import subprocess
import sys
import tempfile

import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'voice'))
import age                                                                                                    # noqa: E402

SR = 48000
# when, and which of her lines: a path into words()
LONG = [(5.9, 'hello'), (17.2, 'held.elephant'), (40.0, 'stand'), (47.7, 'asks.ship.1')]
SHORT = [(0.5, 'hello'), (11.6, 'held.elephant'), (22.4, 'asks.ship.1')]


def main():
    a = argparse.ArgumentParser()
    a.add_argument('film')
    a.add_argument('out')
    a.add_argument('--lang', default='zh')
    a.add_argument('--short', action='store_true')
    o = a.parse_args()
    js = "import('" + os.path.join(HERE, '../../src/town/words.js') + "').then(async(m)=>{const i=await import('" + os.path.join(HERE, '../../src/ui/i18n.js') + "'),v=await import('" + os.path.join(HERE, '../voice/lines.mjs') + "');i.lang.id='" + o.lang + "';const w=m.words();console.log(JSON.stringify(" + json.dumps([p for _, p in (SHORT if o.short else LONG)]) + ".map((p)=>{const t=p.split('.').reduce((q,k)=>q[k],w);return [v.keyOf(t),t]})))})"
    lines = json.loads(subprocess.run(['node', '-e', js], check=True, capture_output=True, text=True).stdout)
    with tempfile.TemporaryDirectory() as d:
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', o.film, '-vn', '-ac', '2', '-ar', str(SR), d + '/film.wav'], check=True)
        x, _ = sf.read(d + '/film.wav')
        duck, voice = np.zeros(len(x)), np.zeros(len(x))
        for (at, _), (key, text) in zip(SHORT if o.short else LONG, lines):
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', os.path.join(HERE, f'../../assets/voice/{o.lang}/{key}.mp3'), '-ac', '1', '-ar', str(SR), d + '/v.wav'], check=True)
            v, _ = sf.read(d + '/v.wav')
            v = age.level(age.phone(v, SR), SR, -17)
            i = int(at * SR)
            n = min(len(v), len(x) - i)
            voice[i:i + n] += v[:n]
            duck[max(0, i - int(.15 * SR)):i + n + int(.1 * SR)] = 1
            print(f'{at:5.1f} to {at + n / SR:5.1f}  {text}')
        k = np.exp(-1 / (.16 * SR))                                                                          # gets out of her way, and comes back
        g = np.zeros(len(x) // 48 + 1)
        q, kk = 0.0, k ** 48
        for j in range(len(g)):
            q = q * kk + duck[min(j * 48, len(duck) - 1)] * (1 - kk)
            g[j] = q
        g = 10 ** (-8 * np.interp(np.arange(len(x)), np.arange(len(g)) * 48, g) / 20)
        sf.write(d + '/mix.wav', np.clip(x * g[:, None] + voice[:, None], -1, 1), SR)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', o.film, '-i', d + '/mix.wav', '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', 'loudnorm=I=-15:TP=-1.2:LRA=11', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', o.out], check=True)


if __name__ == '__main__':
    main()
