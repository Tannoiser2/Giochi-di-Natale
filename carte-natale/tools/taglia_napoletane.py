# Ritaglia le 40 carte napoletane da un'unica scansione (righe: denari, coppe, bastoni, spade; colonne: 1-7, fante, cavallo, re)
# e rimette ogni figura al centro di una carta bianca pulita. Uso: python3 tools/taglia_napoletane.py scansione.jpg
import sys, os
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
im = Image.open(sys.argv[1]).convert('RGB'); W, H = im.size
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'mazzi', 'napoletane')
X = [x * W / 1920 for x in (0, 187, 379, 569, 759, 951, 1146, 1339, 1534, 1730, 1920)]
Y = [y * H / 1313 for y in (0, 322, 653, 983, 1313)]
w, h, S = 320, 500, 4
masc = Image.new('L', (w * S, h * S), 0); ImageDraw.Draw(masc).rounded_rectangle((0, 0, w * S - 1, h * S - 1), 18 * S, fill=255); masc = masc.resize((w, h), Image.LANCZOS)
for r, s in enumerate('dcbs'):
    if s == 's': X[3] = 556 * W / 1920           # nella riga delle spade il bordo e' un po' piu' a sinistra
    for c in range(10):
        q = im.crop((round(X[c]), round(Y[r]), round(X[c + 1]), round(Y[r + 1])))
        a = np.asarray(q).astype(int)
        forte = (a.min(2) < 150)                      # inchiostro vero, non le ombre grigie dei bordi
        lab, n = nd.label(nd.binary_dilation(forte, iterations=3))
        tieni = np.zeros(forte.shape, bool)
        for i, sl in enumerate(nd.find_objects(lab), 1):
            m = lab == i; hh, ww = sl[0].stop - sl[0].start, sl[1].stop - sl[1].start
            bordo = sl[0].start < 5 or sl[1].start < 3 or sl[0].stop > a.shape[0] - 4 or sl[1].stop > a.shape[1] - 3
            if (forte & m).sum() < 25 or (bordo and (forte & m).sum() < 1500): continue
            tieni |= m
        ys, xs = np.where(tieni); bx = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
        b = a.copy(); b[~nd.binary_dilation(tieni, iterations=2)] = 255
        # il fondo quasi bianco diventa bianco pieno
        lum = b.min(2, keepdims=True); b = np.where(lum > 225, 255, b)
        f = Image.fromarray(b.astype('uint8')).crop(bx)
        k = min(1.56 * 1920 / W, 284 / f.width, 456 / f.height)
        f = f.resize((round(f.width * k), round(f.height * k)), Image.LANCZOS)
        carta = Image.new('RGB', (w, h), 'white'); carta.paste(f, ((w - f.width) // 2, (h - f.height) // 2))
        ImageDraw.Draw(carta).rounded_rectangle((1, 1, w - 2, h - 2), 18, outline='#c9c0ac', width=2)
        carta.putalpha(masc); carta.save(f'{OUT}/{s}{c + 1}.webp', quality=90)
