"""Grandma's voice: every line in the village as a small recording, assets/voice/<language>/<key>.mp3, and how long each
one takes, src/town/spoken.js.

    node lines.mjs > /tmp/lines.json
    python3 grandma.py /tmp/lines.json --model <kokoro-multi-lang-v1_1>                whatever is missing
    python3 grandma.py /tmp/lines.json --model … --lang zh --again                     all of them once more
    python3 grandma.py /tmp/lines.json --model … --ears <sense-voice>                  and let a recogniser listen to them

Needs pip install sherpa-onnx praat-parselmouth scipy soundfile, ffmpeg, and the speech model kokoro-multi-lang-v1_1
(Apache 2.0) from the releases of k2-fsa/sherpa-onnx. The voices are nobody's: they come out of the model and are aged here.
"""
import argparse
import difflib
import json
import os
import re
import subprocess
import tempfile

import numpy as np
import sherpa_onnx
import soundfile as sf

import age

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'assets', 'voice')
TABLE = os.path.join(HERE, '..', '..', 'src', 'town', 'spoken.js')
SR = 24000
# which voice of the model, how fast, and how old
VOICES = {
    '1': dict(sid=13, speed=.86, old=dict(tremor=.018, rough=.005, breath=.016, tilt=-2)),
    '2': dict(sid=29, speed=.84, old=dict(tremor=.024, rough=.008, formant=.96, breath=.02, tilt=-4)),
    '3': dict(sid=25, speed=.80, old=dict(semis=-1.6, tremor=.032, rough=.009, formant=.95, breath=.028, tilt=-4)),
    '4': dict(sid=57, speed=.84, old=dict(semis=-.6, tremor=.022, rough=.006, formant=.97, breath=.02, tilt=-3)),
    'en': dict(sid=2, speed=.86, old=dict(semis=.8, tremor=.020, rough=.005, breath=.018, tilt=-2)),
}


def spelled(lang, t):
    """how it has to be written for the model to say it right"""
    if lang == 'zh':
        return t.replace('大黄', '大煌')                                      # a dog, not the medicine: dà, not dài
    return re.sub(r'[‘’“”"]', '', re.sub(r"(?<=[A-Za-z])’(?=[A-Za-z])", "'", t))

NAMES = {'zhou': 'ʤ ˈ O', 'zhen': 'ʤ ˈ ʌ n', 'ming': 'm ˈ ɪ ŋ', 'xiaoman': 'ʃ ˈ W m ˌ ɑ n', 'huli': 'h ˈ u l i', 'pigtail': 'p ˈ ɪ ɡ t ˌ A l', 'shh': 'ʃ ʃ ʃ'}


def endings(d, words):
    """the dictionary only has the plain form of many words. Adds what is missing: names, 's, plurals, -ed"""
    known = {}
    for line in open(os.path.join(d, 'lexicon-us-en.txt'), encoding='utf8'):
        w, p = line.rstrip('\n').split(' ', 1)
        known.setdefault(w, p)
    known.update({k: v for k, v in NAMES.items() if k not in known})
    more = {k: v for k, v in NAMES.items()}
    for w in words:
        if w in known:
            continue
        short = next((s for s in (("'ll", ' ᵊ l'), ("'d", ' d'), ("'ve", ' v')) if w.endswith(s[0]) and w[:-len(s[0])] in known), None)
        if short:
            more[w] = known[w[:-len(short[0])]] + short[1]
            continue
        for tail, cut, put in (("'s", 2, ''), ('ies', 3, 'y'), ('ied', 3, 'y'), ('ed', 2, ''), ('ed', 1, ''), ('s', 1, '')):
            base = w[:-cut] + put
            if w.endswith(tail) and base in known:
                p = known[base]
                z = p.split()[-1]
                if tail.endswith('d'):
                    e = ' ᵻ d' if z in 'td' else ' t' if z in 'pkfθsʃʧ' else ' d'
                else:
                    e = ' ᵻ z' if z in 'szʃʒʧʤ' else ' s' if z in 'ptkfθ' else ' z'
                more[w] = p + e
                break
        else:
            print('nobody knows how to say', w)
    f = tempfile.NamedTemporaryFile('w', suffix='.txt', delete=False, encoding='utf8')
    f.write(''.join(f'{k} {v}\n' for k, v in more.items()))
    f.close()
    return f.name


def model(d, threads=2, words=()):
    f = lambda n: os.path.join(d, n)                                                                          # noqa: E731
    k = sherpa_onnx.OfflineTtsKokoroModelConfig(model=f('model.onnx'), voices=f('voices.bin'), tokens=f('tokens.txt'), lexicon=','.join([f('lexicon-us-en.txt'), endings(d, words), f('lexicon-zh.txt')]), data_dir=f('espeak-ng-data'), dict_dir=f('dict'))
    return sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(kokoro=k, num_threads=threads), rule_fsts=','.join(f(n) for n in ('date-zh.fst', 'number-zh.fst', 'phone-zh.fst')), max_num_sentences=1))


def trim(x):
    e = np.abs(x) > .012
    if not e.any():
        return x[:1]
    return x[max(0, np.argmax(e) - 400):len(x) - np.argmax(e[::-1]) + 900]


def say(tts, text, v, seed):
    out = []
    for i, (p, gap) in enumerate(age.pieces(text)):
        if p:
            x = trim(np.array(tts.generate(p, sid=v['sid'], speed=v['speed']).samples))
            y = age.old(age.pauses(x, SR), SR, seed=seed * 10 + i, **v['old'])
            a, b = int(.02 * SR), min(len(y) // 3, int(.09 * SR))
            y[:a] *= np.linspace(0, 1, a)
            y[-b:] *= np.linspace(1, 0, b) ** 1.5
            out.append(y)
        out.append(np.zeros(int(gap * SR)))
    # the same quiet room all the way through, so that the silences aren't holes
    x = age.level(np.concatenate(out[:-1]), SR, -19)
    room = age.room(len(x), SR, seed) * np.minimum(1, np.minimum(np.arange(len(x)), np.arange(len(x))[::-1]) / (.12 * SR))
    return x + room


def bare(t):
    return re.sub(r'[^\u4e00-\u9fffa-z0-9 ]', '', t.lower().replace('’', '').replace('-', ' '))


def alike(a, b):
    """how much of it was understood. Chinese is compared by sound: 他 and 它 are the same to the ear"""
    try:
        from pypinyin import lazy_pinyin
        zh = re.search(r'[\u4e00-\u9fff]', a)
        a, b = (bare(t).replace(' ', '') for t in (a, b))
        a, b = (lazy_pinyin(t) if zh else t for t in (a, b))
    except ImportError:
        a, b = bare(a), bare(b)
    return difflib.SequenceMatcher(None, list(a), list(b)).ratio()


def takes(text, v):
    """other ways to say it, for when nobody understood the first"""
    for k in (.94, .78, 1.02, .86):
        yield text, {**v, 'speed': k}
    end = re.sub(r'[。.]$', '', text)
    for t in (end + '！', end + '，', end):
        yield t, {**v, 'speed': .84}


def listen(ears, x, text):
    s = ears.create_stream()
    s.accept_waveform(SR, x.astype(np.float32))
    ears.decode_stream(s)
    return alike(text, s.result.text), s.result.text


def main():
    a = argparse.ArgumentParser()
    a.add_argument('lines')
    a.add_argument('--model', required=True)
    a.add_argument('--ears')
    a.add_argument('--lang', default='zh,en')
    a.add_argument('--voice', default='1')
    a.add_argument('--again', action='store_true')
    a.add_argument('--only')
    o = a.parse_args()
    lines, table = json.load(open(o.lines, encoding='utf8')), {}
    tts = model(o.model, words={w.strip("'").lower() for _, t in lines['en'] for q in re.findall(r"[A-Za-z][A-Za-z'’-]*", t) for w in q.replace('’', "'").split('-')})
    if os.path.exists(TABLE):
        table = json.loads(open(TABLE, encoding='utf8').read().split('SPOKEN = ')[1].rstrip(';\n'))
    ears = sherpa_onnx.OfflineRecognizer.from_sense_voice(model=os.path.join(o.ears, 'model.int8.onnx'), tokens=os.path.join(o.ears, 'tokens.txt'), num_threads=2, use_itn=False) if o.ears else None
    for lang in o.lang.split(','):
        os.makedirs(os.path.join(OUT, lang), exist_ok=True)
        done, v = table.get(lang, {}), VOICES['en' if lang == 'en' else o.voice]
        for i, (key, text) in enumerate(lines[lang]):
            path = os.path.join(OUT, lang, key + '.mp3')
            if o.only and not re.search(o.only, text):
                continue
            if not o.again and not o.only and key in done and os.path.exists(path):
                continue
            t = spelled(lang, text)
            x, note = say(tts, t, v, i + 1), ''
            if ears:
                r, h = listen(ears, x, text)
                if r < .93:
                    for n, (tt, vv) in enumerate(takes(t, v)):
                        y = say(tts, tt, vv, i + 1)
                        q, g = listen(ears, y, text)
                        if q > r + .02:
                            x, r, h = y, q, g
                        if r >= .97:
                            break
                note = f'{r:.2f} {h}' if r < .93 else ''
            with tempfile.NamedTemporaryFile(suffix='.wav') as w:
                sf.write(w.name, x, SR)
                subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w.name, '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '40k', path], check=True)
            done[key] = round(len(x) / SR, 1)
            print(lang, key, done[key], text[:60], '|', note, flush=True)
            if i % 10 == 9:
                table[lang] = done
                write(table)
        table[lang] = {k: done[k] for k, _ in lines[lang] if k in done}
        gone = {k for k, _ in lines[lang]}
        for f in os.listdir(os.path.join(OUT, lang)):
            if f[:-4] not in gone:
                os.remove(os.path.join(OUT, lang, f))
    write(table)


def write(table):
    with open(TABLE, 'w', encoding='utf8') as fh:
        fh.write('// How long Grandma takes to say each of her lines, in seconds. Written by tools/voice/grandma.py; the keys are made in voice.js.\nexport const SPOKEN = ' + json.dumps(table, separators=(',', ':')) + ';\n')


if __name__ == '__main__':
    main()
