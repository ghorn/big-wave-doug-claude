# python3 -I tools/recordings.py            builds data/gulls.mp3 and data/sealions.mp3 from their public domain sources (NOTICE), about 115 MB to fetch. Needs ffmpeg with lame, and numpy.
# python3 -I tools/recordings.py FOLDER     the same, with the sources kept in FOLDER or taken from there
import hashlib, os, subprocess, sys, tempfile, urllib.request
import numpy as np
R = 32000; DATA = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'data')
# source on archive.org | seconds of it that are used | Hz below which all is taken out | kbit/s | Hz above which nothing is kept | what it gave when it was first built
FILES = {
    'gulls': ('aporee_64856_74890/SeagullsOrbetello.wav', [(2.05, 4.6), (9.05, 17.75), (51.65, 54.4), (63.85, 65.65), (161.0, 166.3), (189.75, 197.2)], 380, 48, 9000, 'cd4a1fe38debc3ad3b6739711ea2fe82561fe5cd7c0ccb73ed53c0fc7f8e3c20'),
    'sealions': ('aporee_74310_86958/CaliforniaSeaLionsatGoodridgePointinSaseenos.wav', [(16.3, 19.75), (157.5, 159.55), (59.95, 60.85), (66.4, 69.4), (69.6, 71.2)], 170, 40, 7000, 'fc6edf860c8f10baa76413eec650818c09f032f91b8e0d050864c5b095e7e92f'),
}
def without_hum(a, f0):
    n = len(a); f = np.fft.rfftfreq(2 * n, 1 / R); return np.fft.irfft(np.fft.rfft(a, 2 * n) / np.sqrt(1 + (f0 / np.maximum(f, 1)) ** 12))[:n]
def loudness(a, secs):
    k = int(secs * R); return np.sqrt(np.convolve(a * a, np.ones(k) / k, 'same'))
def quieter_between(a, least=0.12):
    e = loudness(a, 0.03); x = np.clip((20 * np.log10(e / (np.percentile(e, 10) + 1e-9) + 1e-9) - 5) / 9, 0, 1); w = np.hanning(int(0.05 * R)); return a * np.convolve(least + (1 - least) * x * x * (3 - 2 * x), w / w.sum(), 'same')
def cut(a, s, e):
    c = quieter_between(a[int(s * R):int(e * R)].copy()); r = int(0.04 * R); q = int(0.12 * R); c[:r] *= np.sin(np.linspace(0, np.pi / 2, r)) ** 2; c[-q:] *= np.cos(np.linspace(0, np.pi / 2, q)) ** 2
    c *= 0.22 / loudness(c, 0.05).max(); return np.where(abs(c) > 0.7, np.sign(c) * (0.7 + 0.25 * np.tanh((abs(c) - 0.7) / 0.25)), c)
with tempfile.TemporaryDirectory() as tmp:
    keep = sys.argv[1] if len(sys.argv) > 1 else tmp
    for name, (source, cuts, hum, kbps, top, was) in FILES.items():
        f = os.path.join(keep, source.replace('/', '_'))
        if not os.path.exists(f):
            with urllib.request.urlopen(urllib.request.Request('https://archive.org/download/' + source, headers={'User-Agent': 'sound-fetch/1.0'}), timeout=120) as r, open(f + '.part', 'wb') as o:
                while b := r.read(1 << 20): o.write(b)
            os.rename(f + '.part', f)
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(R), '-f', 's16le', '-'], stdout=subprocess.PIPE, check=True).stdout
        a = without_hum(np.frombuffer(raw, '<i2') / 32768, hum); gap = np.zeros(int(0.3 * R)); parts = [gap]
        for s, e in cuts: parts += [cut(a, s, e), gap]
        out = os.path.join(DATA, name + '.mp3'); pcm = (np.concatenate(parts) * 32767).astype('<i2').tobytes()
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(R), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', f'{kbps}k', '-cutoff', str(top), out], input=pcm, check=True)
        b = open(out, 'rb').read(); h = hashlib.sha256(b).hexdigest(); print(out, len(b), h, 'the same as ever' if h == was else 'not the same bytes as at first: another ffmpeg? Listen to it.')
