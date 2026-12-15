# Appikonen och startbilden, ritade i pixlar (64×64 → 1024, RGB utan alfa) och startbilden 2732×2732.
#   python tools/ikon.py  → assets/ui/appicon.png + app/ios/App/App/Assets.xcassets/Splash.imageset/*.png
from PIL import Image
import random, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = dict(ink=(15,20,22), d1=(22,30,32), d2=(30,40,42), d3=(40,52,52), moss=(61,79,74), sage=(110,130,112),
         pale=(217,227,201), brass0=(240,222,140), brass=(200,180,90), brass2=(150,128,58), brass3=(96,80,36),
         red0=(214,84,72), red=(158,42,43), red2=(104,26,30), lake=(42,76,74), white=(240,244,230), eye=(236,240,170))
S = 64
im = Image.new('RGB', (S, S), P['ink']); px = im.load()
rnd = random.Random(6)
def r(x, y, w, h, c):
    for yy in range(y, y + h):
        for xx in range(x, x + w):
            if 0 <= xx < S and 0 <= yy < S: px[xx, yy] = P[c] if isinstance(c, str) else c
# bakgrund: natt, dimma som rasteras ner mot sjön
for y in range(S):
    for x in range(S):
        t = y / S
        if t > 0.62 and (x + y) % 2 == 0: px[x, y] = P['d2']
        if t > 0.78 and (x + y) % 2 == 0: px[x, y] = P['lake']
        elif t > 0.78: px[x, y] = P['d2']
        if 0.30 < t < 0.62 and (x * 3 + y * 5) % 7 == 0: px[x, y] = P['d1']
# två ögon som lyser i mörkret, uppe till vänster
for ex in (9, 19):
    for yy in range(6, 17):
        for xx in range(ex - 4, ex + 9):
            if (xx + yy) % 2 == 0 and (xx - ex - 2) ** 2 + (yy - 11) ** 2 * 3 < 40: px[xx, yy] = P['d3']
    r(ex, 10, 6, 2, 'eye'); r(ex + 1, 9, 4, 1, 'eye'); r(ex + 1, 12, 4, 1, 'brass'); r(ex + 2, 10, 2, 2, 'red2')
# nyckelns bricka: röd, rundad, med en 6:a och ett mässingshål
def tag(x, y):
    w, h = 26, 34
    for yy in range(h):
        for xx in range(w):
            cut = (yy < 3 and (xx < 3 - yy or xx > w - 4 + yy)) or (yy > h - 4 and (xx < yy - (h - 4) or xx > w - 1 - (yy - (h - 4))))
            if cut: continue
            edge = xx in (0, w - 1) or yy in (0, h - 1) or (yy < 3 and (xx == 3 - yy or xx == w - 4 + yy)) or (yy > h - 4 and (xx == yy - (h - 4) or xx == w - 1 - (yy - (h - 4))))
            px[x + xx, y + yy] = P['ink'] if edge else (P['red0'] if xx < 3 or yy < 2 else P['red'] if xx < w - 3 else P['red2'])
    # hålet
    r(x + 10, y + 4, 6, 6, 'ink'); r(x + 11, y + 5, 4, 4, 'brass'); r(x + 12, y + 6, 2, 2, 'ink')
    # siffran 6, stor, i blek emalj
    six = ['.######.', '##....##', '##......', '##......', '#######.', '##....##', '##....##', '##....##', '.######.']
    for j, row in enumerate(six):
        for i, ch in enumerate(row):
            if ch == '#':
                for dy in range(2):
                    px[x + 5 + i * 2, y + 13 + j * 2 + dy] = P['pale']; px[x + 6 + i * 2, y + 13 + j * 2 + dy] = P['pale']
tag(30, 20)
# mässingsringen och nyckeln som hänger snett ner till vänster
for a in range(0, 360, 8):
    import math
    cx, cy = 43, 18
    x = round(cx + 5 * math.cos(math.radians(a))); y = round(cy + 4 * math.sin(math.radians(a)))
    if y < 22: px[x, y] = P['brass0'] if a > 180 else P['brass']
# nyckeln: bow (ring), skaft och skägg
def key(x0, y0):
    for yy in range(-5, 6):
        for xx in range(-5, 6):
            d = xx * xx + yy * yy
            if 12 <= d <= 30: px[x0 + xx, y0 + yy] = P['brass0'] if xx + yy < 0 else P['brass'] if d < 26 else P['brass2']
            if 31 <= d <= 36: px[x0 + xx, y0 + yy] = P['ink']
    for i in range(22):
        x, y = x0 - 4 - i, y0 + 4 + i
        px[x, y] = P['brass0']; px[x + 1, y] = P['brass']; px[x + 1, y + 1] = P['brass2']; px[x - 1, y] = P['ink']; px[x + 2, y + 1] = P['ink']
    # skägget
    for i, ln in ((15, 4), (18, 3), (21, 5)):
        x, y = x0 - 4 - i, y0 + 4 + i
        for k in range(1, ln):
            px[x + 1 + k, y - 1 + k] = P['brass']; px[x + 2 + k, y - 1 + k] = P['brass2']
key(31, 22)
# fönsterljus i receptionen nere till höger
pass
big = im.resize((1024, 1024), Image.NEAREST)
os.makedirs(os.path.join(ROOT, 'assets', 'ui'), exist_ok=True)
big.save(os.path.join(ROOT, 'assets', 'ui', 'appicon.png'))
# startbilden: mörk med ikonens motiv i mitten (×8)
sp = Image.new('RGB', (2732, 2732), P['ink'])
mid = im.resize((512, 512), Image.NEAREST)
sp.paste(mid, ((2732 - 512) // 2, (2732 - 512) // 2))
d = os.path.join(ROOT, 'app', 'ios', 'App', 'App', 'Assets.xcassets', 'Splash.imageset')
for n in ('splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png'): sp.save(os.path.join(d, n))
im.resize((256, 256), Image.NEAREST).save(os.path.join(ROOT, 'img', 'ikon-256.png'))
print('ok')
