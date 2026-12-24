# Altre nonne e altri nonni per i giocatori finti: gli stessi disegni con il vestito di un altro colore, e girati.
import cv2, numpy as np, os
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img', 'facce')
Y, X = np.mgrid[0:288, 0:288]
def tinta(im, dove, h, s=1.0, v=1.0):
    q = cv2.cvtColor(im, cv2.COLOR_BGR2HSV).astype(np.float32); m = cv2.GaussianBlur(dove.astype(np.float32), (0, 0), .7)[..., None]
    n = q.copy(); n[..., 0] = h; n[..., 1] = np.clip(n[..., 1] * s, 0, 255); n[..., 2] = np.clip(n[..., 2] * v, 0, 255)
    n = cv2.cvtColor(n.astype(np.uint8), cv2.COLOR_HSV2BGR)
    return (im * (1 - m) + n * m).astype(np.uint8)
for um in ['normale', 'felice', 'triste', 'sorpreso']:
    for base, var in [('nonna', [('nonna2', 88, True), ('nonna3', 172, False)]), ('nonno', [('nonno2', 62, True), ('nonno3', 112, False)])]:
        im = cv2.imread(f'{D}/{base}_{um}.webp'); H, S, V = [a.astype(int) for a in cv2.split(cv2.cvtColor(im, cv2.COLOR_BGR2HSV))]
        for nome, vest, gira in var:
            if base == 'nonna':
                o = tinta(im, (H > 125) & (H < 168) & (S > 70) & (Y > 200), vest, .85)
            else:
                o = tinta(im, (H < 22) & (S > 85) & (V < 212) & (Y > 196) & (((X - 166) / 74) ** 2 + ((Y - 160) / 74) ** 2 > 1) & ~((X > 134) & (X < 200) & (Y < 246)), vest, .75, .95)
            cv2.imwrite(f'{D}/{nome}_{um}.webp', cv2.flip(o, 1) if gira else o, [cv2.IMWRITE_WEBP_QUALITY, 84])
