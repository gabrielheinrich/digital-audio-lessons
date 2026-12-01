#!/usr/bin/env python3
"""Build the embedded audio assets for the lesson site.

Usage:  python3 tools/build_samples.py <dir with raw VSCO-2-CE wavs>

Reads the raw CC0 samples (VSCO 2 Community Edition, https://github.com/sgossner/VSCO-2-CE),
trims / normalizes single notes, sequences three short phrases, encodes everything to mp3
with ffmpeg and writes js/samples-data.js (base64) plus assets/audio/*.mp3.
Only numpy + ffmpeg are needed.
"""
import sys, os, base64, subprocess, json, wave, struct
import numpy as np

SR = 44100
RAW = sys.argv[1]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_AUDIO = os.path.join(ROOT, 'assets', 'audio')
OUT_JS = os.path.join(ROOT, 'js', 'samples-data.js')
os.makedirs(OUT_AUDIO, exist_ok=True)

def decode(name):
    p = os.path.join(RAW, name + '.wav')
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).astype(np.float64)

def trim_silence(x, thresh=0.01):
    idx = np.where(np.abs(x) > thresh)[0]
    start = max(0, idx[0] - int(0.01 * SR)) if len(idx) else 0
    return x[start:]

def fade(x, fin=0.005, fout=0.3):
    x = x.copy()
    n_in = int(fin * SR); n_out = int(fout * SR)
    if n_in: x[:n_in] *= np.linspace(0, 1, n_in)
    if n_out and len(x) > n_out: x[-n_out:] *= np.linspace(1, 0, n_out) ** 2
    return x

def normalize(x, peak=0.9):
    m = np.max(np.abs(x))
    return x * (peak / m) if m > 0 else x

def cut(x, seconds, fout=0.3):
    n = int(seconds * SR)
    return fade(x[:n], fout=fout) if len(x) > n else fade(x, fout=min(fout, len(x)/SR/4))

def pitch_shift(x, semitones):
    if semitones == 0: return x
    ratio = 2 ** (semitones / 12)
    n_out = int(len(x) / ratio)
    src_idx = np.arange(n_out) * ratio
    return np.interp(src_idx, np.arange(len(x)), x)

def place(mix, x, t, gain=1.0):
    s = int(t * SR); e = min(len(mix), s + len(x))
    if e > s: mix[s:e] += x[:e - s] * gain

def write_wav16(path, x):
    pcm = np.clip(np.round(x * 32767), -32768, 32767).astype('<i2')
    with wave.open(path, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())

def encode_mp3(x, name, kbps=96):
    wav = os.path.join(OUT_AUDIO, name + '.wav')
    mp3 = os.path.join(OUT_AUDIO, name + '.mp3')
    write_wav16(wav, x)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-codec:a', 'libmp3lame', '-b:a', f'{kbps}k', mp3], check=True)
    os.remove(wav)
    return mp3

# ---------------------------------------------------------------- single notes
notes = {}
def note(key, src, seconds, fout=0.3, desc='', midi=None, semis=0):
    x = normalize(cut(trim_silence(pitch_shift(decode(src), semis)), seconds, fout))
    notes[key] = dict(x=x, desc=desc, midi=midi)

note('violin_A4', 'violin_A4', 4.0, desc='Solo violin, A4 (440 Hz), arco vibrato', midi=69)
note('cello_C3',  'cello_C3',  4.0, desc='Cello section, C3, sustained', midi=48)
note('horn_C3',   'horn_C3',   4.0, desc='French horn, C3, sustained', midi=48)
note('flute_A4',  'flute_A4',  4.0, desc='Flute, A4 (440 Hz), vibrato', midi=69)
note('strings_E4','vlns_E4',   4.0, desc='Violin section, E4, sustained', midi=64)
note('piano_A4',  'piano_69',  4.0, fout=0.8, desc='Upright piano, A4 (440 Hz)', midi=69)
note('harp_A4',   'harp_A4',   3.0, fout=0.8, desc='Harp, A4 (440 Hz)', midi=69)
note('glock_C6',  'glock_C6',  3.0, fout=0.8, desc='Glockenspiel, C6', midi=84)
note('marimba_C4','marimba_C4',2.0, fout=0.5, desc='Marimba, C4', midi=60)
note('timpani',   'timpani',   2.5, fout=0.6, desc='Timpani hit')
note('snare',     'snare',     1.0, fout=0.2, desc='Snare drum hit')
note('bassdrum',  'bassdrum',  1.2, fout=0.3, desc='Orchestral bass drum hit')
note('claves',    'claves',    0.5, fout=0.1, desc='Claves')
note('cymbal',    'cymbal',    3.5, fout=1.0, desc='Crash cymbal')

# ---------------------------------------------------------------- phrases
def piano_note(midi, dur):
    # upright piano is sampled every 4 semitones at 45,49,...,77 -> shift the nearest one
    avail = [45, 49, 53, 57, 61, 65, 69, 73, 77]
    src = min(avail, key=lambda a: abs(a - midi))
    x = trim_silence(pitch_shift(decode(f'piano_{src}'), midi - src))
    return cut(x, dur, fout=min(0.6, dur / 3))

def build_piano_phrase():
    q = 0.6  # quarter note at 100 bpm
    total = 11.0
    mix = np.zeros(int(total * SR))
    chords = [  # (start, [midi...])
        (0 * q, [45, 52, 57, 60]),   # Am
        (4 * q, [41 + 12, 57, 60, 65]),  # F (F3 A3 C4 F4)
        (8 * q, [48, 55, 60, 64]),   # C
        (12 * q, [43, 47, 50, 55]),  # G
    ]
    for t, ch in chords:
        for m in ch:
            place(mix, piano_note(m, 4 * q + 1.5), t, 0.45)
    melody = [(0, 76), (1, 72), (2, 71), (3, 69), (4, 69), (5, 72), (6, 76), (7, 74),
              (8, 72), (9, 71), (10, 67), (11, 64), (12, 74), (13, 71), (14, 67)]
    for i, m in melody:
        dur = 3.0 if i == 14 else q * 1.6
        place(mix, piano_note(m, dur), i * q, 0.7)
    return normalize(fade(mix, fout=1.5))

def build_orchestra_phrase():
    total = 10.0
    mix = np.zeros(int(total * SR))
    def s(name, secs, fin=0.4, fout=1.2, semis=0):
        x = trim_silence(pitch_shift(decode(name), semis))
        x = cut(x, secs, fout=fout)
        return fade(x, fin=fin, fout=fout)
    place(mix, s('timpani', 2.5, fin=0.0, fout=0.6), 0.0, 0.9)
    place(mix, s('timpani', 2.5, fin=0.0, fout=0.6), 4.8, 0.7)
    place(mix, s('cymbal', 3.5, fin=0.0, fout=1.5), 4.8, 0.25)
    for n, g in [('cello_C3', 0.5), ('cello_G3', 0.4), ('horn_C3', 0.35)]:
        place(mix, s(n, 8.0, fin=0.5, fout=2.0), 0.0, g)
    for n, g in [('vlns_C4', 0.3), ('vlns_E4', 0.3), ('vlns_G4', 0.3)]:
        place(mix, s(n, 7.5, fin=0.8, fout=2.0), 0.5, g)
    arp = ['harp_E3', 'harp_A4', 'harp_C5', 'harp_E5', 'harp_G5', 'harp_E5', 'harp_C5', 'harp_A4',
           'harp_D4', 'harp_F4', 'harp_A4', 'harp_C5', 'harp_E5', 'harp_C5', 'harp_A4', 'harp_F4',
           'harp_E3', 'harp_B3', 'harp_E5', 'harp_G5', 'harp_B3', 'harp_D4', 'harp_G5', 'harp_E5']
    for i, n in enumerate(arp):
        place(mix, s(n, 2.0, fin=0.0, fout=0.8), 1.2 + i * 0.3, 0.5)
    return normalize(fade(mix, fout=2.0))

def build_drum_loop():
    e = 60 / 110 / 2  # eighth note at 110 bpm
    total = 16 * e
    mix = np.zeros(int(total * SR) + SR // 2)
    kick = normalize(cut(trim_silence(decode('bassdrum')), 1.0, fout=0.3))
    snare = normalize(cut(trim_silence(decode('snare')), 0.8, fout=0.2))
    clv = normalize(cut(trim_silence(decode('claves')), 0.4, fout=0.1))
    for i in [0, 6, 8, 10, 14]: place(mix, kick, i * e, 0.9)
    for i in [4, 12, 15]: place(mix, snare, i * e, 0.8 if i != 15 else 0.4)
    for i in range(16): place(mix, clv, i * e, 0.35 if i % 2 else 0.6)
    # loop-friendly: cut to exact length
    mix = mix[:int(total * SR)]
    return normalize(mix)

phrases = {
    'piano_phrase': dict(x=build_piano_phrase(), desc='Upright piano, short chord progression with melody'),
    'orchestra_phrase': dict(x=build_orchestra_phrase(), desc='Timpani, cello, horn, violins and harp'),
    'drum_loop': dict(x=build_drum_loop(), desc='Bass drum, snare and claves, 2 bars at 110 bpm'),
}

# ---------------------------------------------------------------- encode + embed
entries = {}
for key, d in list(notes.items()) + list(phrases.items()):
    mp3 = encode_mp3(d['x'], key)
    b = open(mp3, 'rb').read()
    entries[key] = dict(mime='audio/mpeg', desc=d['desc'], midi=d.get('midi'), seconds=round(len(d['x']) / SR, 2),
                        b64=base64.b64encode(b).decode('ascii'))
    print(f'{key:20s} {len(d["x"])/SR:5.2f}s  {len(b)/1024:6.1f} KB')

# a tiny real 16-bit WAV so the "audio in memory" page can show genuine file bytes
snip = notes['violin_A4']['x'][int(1.0 * SR): int(1.0 * SR) + 4410]  # 0.1 s
wavpath = os.path.join(OUT_AUDIO, 'violin_snippet.wav')
write_wav16(wavpath, snip)
entries['wav_snippet'] = dict(mime='audio/wav', desc='0.1 s of the violin as a real 16-bit mono WAV file', midi=69,
                              seconds=0.1, b64=base64.b64encode(open(wavpath, 'rb').read()).decode('ascii'))

with open(OUT_JS, 'w') as f:
    f.write('// Generated by tools/build_samples.py. Audio: VSCO 2 Community Edition (CC0).\n')
    f.write('window.SAMPLE_DATA = ' + json.dumps(entries) + ';\n')
print('wrote', OUT_JS, os.path.getsize(OUT_JS) // 1024, 'KB')
