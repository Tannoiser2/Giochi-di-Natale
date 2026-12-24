# Ritaglia i fogli 4x4 delle facce (kling/facce_<umore>.jpg) in carte-natale/img/facce/<id>_<umore>.webp
import cv2, numpy as np, os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
ID = 'nonna nonno zio zia papa mamma ragazzo ragazza bimbo bimba elfo babbo renna pupazzo gatto cane'.split()
BG, L, N = (202, 237, 251), 512, 288  # fondo crema (BGR), cella, lato finale
centri = {}
for um in ['normale', 'felice', 'triste', 'sorpreso']:
    F = cv2.resize(cv2.imread(f'{R}/kling/facce_{um}.jpg'), (L * 4, L * 4), interpolation=cv2.INTER_AREA)
    for i, n in enumerate(ID):
        r, c = divmod(i, 4)
        im = F[r * L:(r + 1) * L, c * L:(c + 1) * L][3:L - 5, 3:L - 3].copy(); h, w = im.shape[:2]
        # fondo piatto: si riempie partendo dai bordi
        m = np.zeros((h + 2, w + 2), np.uint8)
        for x, y in [(2, 2), (w - 3, 2), (2, h // 2), (w - 3, h // 2), (w // 2, 1)]:
            if abs(im[y, x].astype(int) - BG).max() < 30:
                cv2.floodFill(im, m, (x, y), 0, (9,) * 3, (9,) * 3, 4 | cv2.FLOODFILL_MASK_ONLY | cv2.FLOODFILL_FIXED_RANGE | (255 << 8))
        fondo = m[1:-1, 1:-1] > 0
        im[fondo] = BG
        if um == 'normale':
            xs = np.where((~fondo).sum(0) > 6)[0]; centri[n] = (xs[0] + xs[-1]) // 2
        S = int(L * 1.13); o = np.full((S, S, 3), BG, np.uint8); x0 = min(max(S // 2 - centri[n], 0), S - w)
        o[S - h:, x0:x0 + w] = im
        cv2.imwrite(f'{R}/carte-natale/img/facce/{n}_{um}.webp', cv2.resize(o, (N, N), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 84])
